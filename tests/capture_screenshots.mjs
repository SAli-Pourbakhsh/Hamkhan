#!/usr/bin/env node
/**
 * HAMKHAN Phase 3 Automated Screenshot Capture Script (Zero-Dependency CDP)
 * Captures 12 retina-quality PNG screenshots using Chrome/Edge DevTools Protocol.
 *
 * Usage:
 *   node ./tests/capture_screenshots.mjs --base-url http://localhost:5000
 */

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

if (typeof fetch !== 'function' || typeof WebSocket !== 'function') {
    console.error('ERROR: This script requires Node.js 22+ with built-in global fetch and WebSocket.');
    process.exit(1);
}

function parseArgs(argv) {
    const opts = {
        baseUrl: 'http://localhost:5000',
        outDir: path.resolve(__dirname, '..', 'Screenshots'),
        browserPath: ''
    };

    for (let i = 0; i < argv.length; i++) {
        const arg = argv[i];
        if (arg === '--base-url' && argv[i + 1]) {
            opts.baseUrl = argv[++i];
        } else if (arg.startsWith('--base-url=')) {
            opts.baseUrl = arg.slice('--base-url='.length);
        } else if (arg === '--out-dir' && argv[i + 1]) {
            opts.outDir = path.resolve(argv[++i]);
        } else if (arg.startsWith('--out-dir=')) {
            opts.outDir = path.resolve(arg.slice('--out-dir='.length));
        } else if (arg === '--browser-path' && argv[i + 1]) {
            opts.browserPath = argv[++i];
        } else if (arg.startsWith('--browser-path=')) {
            opts.browserPath = arg.slice('--browser-path='.length);
        }
    }

    opts.baseUrl = opts.baseUrl.replace(/\/+$/, '');
    return opts;
}

function findBrowserExecutable(explicitPath) {
    if (explicitPath) {
        if (fs.existsSync(explicitPath)) return explicitPath;
        throw new Error(`Specified --browser-path does not exist: ${explicitPath}`);
    }

    const candidates = [
        'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
        'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
        path.join(process.env.LOCALAPPDATA || '', 'Google', 'Chrome', 'Application', 'chrome.exe'),
        'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
        'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
    ];

    for (const candidate of candidates) {
        if (candidate && fs.existsSync(candidate)) {
            return candidate;
        }
    }

    throw new Error(
        'Could not locate Google Chrome or Microsoft Edge. Pass --browser-path "<path-to-chrome.exe>".'
    );
}

function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

function isPortAvailable(port) {
    return new Promise((resolve) => {
        const srv = net.createServer();
        srv.once('error', () => resolve(false));
        srv.once('listening', () => {
            srv.close(() => resolve(true));
        });
        srv.listen(port, '127.0.0.1');
    });
}

function getFreePort(preferred = 9223) {
    return isPortAvailable(preferred).then((free) => {
        if (free) return preferred;
        return new Promise((resolve, reject) => {
            const srv = net.createServer();
            srv.once('error', reject);
            srv.listen(0, '127.0.0.1', () => {
                const addr = srv.address();
                const port = typeof addr === 'object' && addr ? addr.port : 9224;
                srv.close(() => resolve(port));
            });
        });
    });
}

async function checkServerHealth(baseUrl) {
    try {
        const res = await fetch(`${baseUrl}/api/system/health`, { method: 'GET' });
        if (res.status !== 200) {
            throw new Error(`Health endpoint returned HTTP ${res.status}`);
        }
    } catch (err) {
        console.error(`ERROR: HAMKHAN server is not reachable at ${baseUrl}/api/system/health.`);
        console.error('Please start the application first with "dotnet run" in the Hamkhan directory, then re-run this script.');
        console.error(`Details: ${err.message}`);
        process.exit(1);
    }
}

async function resetDataset(baseUrl) {
    const res = await fetch(`${baseUrl}/api/system/reset`, {
        method: 'POST',
        headers: { 'X-Demo-User-Id': '2' }
    });
    if (res.status !== 200) {
        throw new Error(`POST /api/system/reset failed with HTTP ${res.status}`);
    }
    return true;
}

async function seedAuditEvents(baseUrl) {
    await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            email: 'amirreza.kazemi@example.com',
            password: 'WrongPassword@999'
        })
    });

    await fetch(`${baseUrl}/api/auth/change-password`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'X-Demo-User-Id': '3'
        },
        body: JSON.stringify({
            currentPassword: 'Hamkhan@1234',
            newPassword: 'TempPass@2026',
            confirmPassword: 'TempPass@2026'
        })
    });
}

async function waitForDebugTarget(port, timeoutMs = 15000) {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
        try {
            const res = await fetch(`http://127.0.0.1:${port}/json/list`);
            if (res.ok) {
                const targets = await res.json();
                const pageTarget = targets.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
                if (pageTarget) return pageTarget.webSocketDebuggerUrl;
            }
        } catch {
            // Wait until browser debugging endpoint is ready
        }
        await sleep(200);
    }
    throw new Error(`Timed out waiting for Chrome DevTools target on port ${port}`);
}

class CdpClient {
    constructor(wsUrl) {
        this.wsUrl = wsUrl;
        this.ws = null;
        this.nextId = 1;
        this.pending = new Map();
        this.listeners = new Map();
        this.inFlightRequests = new Set();
        this.lastActivityAt = Date.now();
    }

    connect() {
        return new Promise((resolve, reject) => {
            const ws = new WebSocket(this.wsUrl);
            this.ws = ws;

            ws.addEventListener('open', () => resolve());
            ws.addEventListener('error', (ev) => {
                reject(new Error(`CDP WebSocket error: ${ev?.message || 'connection failed'}`));
            });
            ws.addEventListener('close', () => {
                for (const [, p] of this.pending) {
                    p.reject(new Error('CDP WebSocket closed unexpectedly'));
                }
                this.pending.clear();
            });
            ws.addEventListener('message', (ev) => {
                let msg;
                try {
                    msg = JSON.parse(typeof ev.data === 'string' ? ev.data : String(ev.data));
                } catch {
                    return;
                }

                if (msg.id) {
                    const entry = this.pending.get(msg.id);
                    if (entry) {
                        this.pending.delete(msg.id);
                        if (msg.error) {
                            entry.reject(new Error(`CDP ${msg.error.code}: ${msg.error.message}`));
                        } else {
                            entry.resolve(msg.result || {});
                        }
                    }
                    return;
                }

                if (msg.method) {
                    if (msg.method === 'Network.requestWillBeSent' && msg.params?.requestId) {
                        this.inFlightRequests.add(msg.params.requestId);
                        this.lastActivityAt = Date.now();
                    } else if (
                        (msg.method === 'Network.loadingFinished' || msg.method === 'Network.loadingFailed') &&
                        msg.params?.requestId
                    ) {
                        this.inFlightRequests.delete(msg.params.requestId);
                        this.lastActivityAt = Date.now();
                    }

                    const handlers = this.listeners.get(msg.method);
                    if (handlers) {
                        for (const fn of [...handlers]) {
                            fn(msg.params || {});
                        }
                    }
                }
            });
        });
    }

    send(method, params = {}) {
        const id = this.nextId++;
        return new Promise((resolve, reject) => {
            this.pending.set(id, { resolve, reject });
            this.ws.send(JSON.stringify({ id, method, params }));
        });
    }

    once(method, timeoutMs = 15000) {
        return new Promise((resolve, reject) => {
            let timer = null;
            const handler = (params) => {
                if (timer) clearTimeout(timer);
                this.off(method, handler);
                resolve(params);
            };
            this.on(method, handler);
            timer = setTimeout(() => {
                this.off(method, handler);
                reject(new Error(`Timed out waiting for CDP event ${method}`));
            }, timeoutMs);
        });
    }

    on(method, fn) {
        if (!this.listeners.has(method)) this.listeners.set(method, new Set());
        this.listeners.get(method).add(fn);
    }

    off(method, fn) {
        const set = this.listeners.get(method);
        if (set) set.delete(fn);
    }

    async evaluate(expression) {
        const res = await this.send('Runtime.evaluate', {
            expression,
            awaitPromise: true,
            returnByValue: true
        });
        if (res.exceptionDetails) {
            const text = res.exceptionDetails.exception?.description || res.exceptionDetails.text || 'JS error';
            throw new Error(`Runtime.evaluate failed: ${text}`);
        }
        return res.result ? res.result.value : undefined;
    }

    async waitForNetworkIdle(idleMs = 500, timeoutMs = 10000) {
        const deadline = Date.now() + timeoutMs;
        let zeroSince = this.inFlightRequests.size === 0 ? Date.now() : null;

        while (Date.now() < deadline) {
            if (this.inFlightRequests.size === 0) {
                if (zeroSince === null) zeroSince = Date.now();
                if (Date.now() - zeroSince >= idleMs) return;
            } else {
                zeroSince = null;
            }
            await sleep(50);
        }
    }

    close() {
        try {
            this.ws?.close();
        } catch {
            // Ignore close error
        }
    }
}

async function setViewport(cdp, width, height, mobile = false) {
    await cdp.send('Emulation.setDeviceMetricsOverride', {
        width,
        height,
        deviceScaleFactor: 2,
        mobile
    });
}

async function navigateAndWait(cdp, url) {
    cdp.inFlightRequests.clear();
    const loadPromise = cdp.once('Page.loadEventFired', 15000);
    await cdp.send('Page.navigate', { url });
    await loadPromise;
    await cdp.waitForNetworkIdle(500, 10000);
}

async function reloadAndWait(cdp) {
    cdp.inFlightRequests.clear();
    const loadPromise = cdp.once('Page.loadEventFired', 15000);
    await cdp.send('Page.reload', { ignoreCache: false });
    await loadPromise;
    await cdp.waitForNetworkIdle(500, 10000);
}

async function waitForFontsAndPolish(cdp) {
    const fontInfo = await cdp.evaluate(`(async () => {
        const timeout = new Promise((r) => setTimeout(() => r('timeout'), 5000));
        try {
            await Promise.race([document.fonts.ready, timeout]);
        } catch {}
        let vazirmatnLoaded = false;
        try {
            for (const f of document.fonts) {
                if (String(f.family || '').toLowerCase().includes('vazirmatn') && f.status === 'loaded') {
                    vazirmatnLoaded = true;
                    break;
                }
            }
        } catch {}
        return { vazirmatnLoaded };
    })()`);

    await sleep(800);

    await cdp.evaluate(`(() => {
        const container = document.getElementById('hkToastContainer');
        if (container) container.innerHTML = '';
        document.querySelectorAll('.hk-toast').forEach((el) => el.remove());
        window.scrollTo(0, 0);
    })()`);

    return Boolean(fontInfo?.vazirmatnLoaded);
}

async function inspectPageHealth(cdp, expectedTheme) {
    return await cdp.evaluate(`(() => {
        const scrollWidth = document.documentElement.scrollWidth;
        const innerWidth = window.innerWidth;
        const overflowPx = Math.max(0, scrollWidth - innerWidth);
        const bodyText = document.body ? (document.body.innerText || '') : '';
        const forbidden = ['[object Promise]', 'undefined', 'NaN', 'User #'];
        const foundBad = forbidden.filter((token) => bodyText.includes(token));
        const theme = document.documentElement.getAttribute('data-theme') || '';
        const scrollHeight = document.documentElement.scrollHeight;
        return {
            overflowPx,
            foundBad,
            theme,
            themeOk: theme === ${JSON.stringify(expectedTheme)},
            scrollHeight
        };
    })()`);
}

async function captureShot(cdp, baseUrl, outDir, shot) {
    const width = shot.width || 1440;
    const height = shot.height || 900;
    const mobile = Boolean(shot.mobile);

    await setViewport(cdp, width, height, mobile);

    await cdp.evaluate(`localStorage.setItem('hamkhan_theme', ${JSON.stringify(shot.theme)});`);

    const targetUrl = `${baseUrl}${shot.path}`;
    const currentUrl = await cdp.evaluate('window.location.href');
    if (currentUrl === targetUrl) {
        await reloadAndWait(cdp);
    } else {
        await navigateAndWait(cdp, targetUrl);
    }

    const appliedTheme = await cdp.evaluate(`document.documentElement.getAttribute('data-theme') || ''`);
    if (appliedTheme !== shot.theme) {
        await cdp.evaluate(`localStorage.setItem('hamkhan_theme', ${JSON.stringify(shot.theme)});`);
        await reloadAndWait(cdp);
    }

    const vazirmatnLoaded = await waitForFontsAndPolish(cdp);
    const health = await inspectPageHealth(cdp, shot.theme);

    if (shot.fullPage && !mobile) {
        const fullHeight = Math.min(Math.max(health.scrollHeight || 900, 900), 2600);
        await setViewport(cdp, width, fullHeight, false);
        await sleep(400);
        await cdp.evaluate('window.scrollTo(0, 0);');
    }

    const shotRes = await cdp.send('Page.captureScreenshot', { format: 'png' });
    const pngBuffer = Buffer.from(shotRes.data, 'base64');
    const outFile = path.join(outDir, shot.file);
    fs.writeFileSync(outFile, pngBuffer);

    if (shot.fullPage && !mobile) {
        await setViewport(cdp, 1440, 900, false);
    } else if (mobile) {
        await setViewport(cdp, 1440, 900, false);
    }

    return {
        file: shot.file,
        sizeKb: (pngBuffer.length / 1024).toFixed(1),
        overflowPx: health.overflowPx,
        foundBad: health.foundBad,
        theme: health.theme,
        themeOk: health.themeOk,
        vazirmatnLoaded
    };
}

async function browserApiPost(cdp, endpoint, bodyObj = null) {
    const res = await cdp.evaluate(`(async () => {
        const opts = {
            method: 'POST',
            credentials: 'same-origin',
            headers: {}
        };
        if (${bodyObj !== null ? 'true' : 'false'}) {
            opts.headers['Content-Type'] = 'application/json';
            opts.body = ${JSON.stringify(bodyObj !== null ? JSON.stringify(bodyObj) : '')};
        }
        const r = await fetch(${JSON.stringify(endpoint)}, opts);
        return { ok: r.ok, status: r.status };
    })()`);
    if (!res?.ok) {
        throw new Error(`Browser POST ${endpoint} failed with HTTP ${res?.status}`);
    }
}

function cleanOldPngs(outDir) {
    fs.mkdirSync(outDir, { recursive: true });
    for (const entry of fs.readdirSync(outDir)) {
        if (entry.toLowerCase().endsWith('.png')) {
            fs.rmSync(path.join(outDir, entry), { force: true });
        }
    }
}

async function removeDirWithRetry(dirPath) {
    for (let attempt = 0; attempt < 5; attempt++) {
        try {
            fs.rmSync(dirPath, { recursive: true, force: true });
            return;
        } catch {
            await sleep(250);
        }
    }
}

function printSummaryTable(results) {
    const cols = [
        { header: 'Screenshot', width: 34, get: (r) => r.file },
        { header: 'Size(KB)', width: 10, get: (r) => r.sizeKb },
        { header: 'Theme', width: 8, get: (r) => (r.themeOk ? r.theme : `${r.theme}!`) },
        { header: 'Overflow', width: 16, get: (r) => (r.overflowPx === 0 ? 'OK' : `OVERFLOW +${r.overflowPx}px`) },
        { header: 'TextCheck', width: 22, get: (r) => (r.foundBad.length === 0 ? 'OK' : `BAD: ${r.foundBad.join(',')}`) }
    ];

    const pad = (str, w) => String(str).padEnd(w, ' ');
    const line = cols.map((c) => '-'.repeat(c.width)).join('+-');
    console.log('');
    console.log(cols.map((c) => pad(c.header, c.width)).join('| '));
    console.log(line);
    for (const r of results) {
        console.log(cols.map((c) => pad(c.get(r), c.width)).join('| '));
    }
    console.log('');
}

async function main() {
    const opts = parseArgs(process.argv.slice(2));
    const browserExe = findBrowserExecutable(opts.browserPath);

    console.log(`HAMKHAN Screenshot Capture | BaseUrl: ${opts.baseUrl}`);
    console.log(`Output directory: ${opts.outDir}`);
    console.log(`Browser: ${browserExe}`);

    await checkServerHealth(opts.baseUrl);
    cleanOldPngs(opts.outDir);

    console.log('Resetting demo dataset to canonical seed...');
    await resetDataset(opts.baseUrl);

    const debugPort = await getFreePort(9223);
    const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hamkhan-cdp-'));
    let browserProc = null;
    let cdp = null;
    let finalResetOk = false;
    let anyVazirmatnLoaded = false;
    const results = [];

    try {
        const chromeArgs = [
            `--remote-debugging-port=${debugPort}`,
            `--user-data-dir=${userDataDir}`,
            '--headless=new',
            '--disable-gpu',
            '--no-first-run',
            '--no-default-browser-check',
            '--disable-extensions',
            '--disable-component-update',
            '--disable-background-networking',
            '--hide-scrollbars',
            '--window-size=1440,900',
            'about:blank'
        ];

        browserProc = spawn(browserExe, chromeArgs, {
            stdio: 'ignore',
            windowsHide: true
        });

        const wsUrl = await waitForDebugTarget(debugPort, 15000);
        cdp = new CdpClient(wsUrl);
        await cdp.connect();

        await cdp.send('Page.enable');
        await cdp.send('Runtime.enable');
        await cdp.send('Network.enable');
        await cdp.send('Emulation.enable').catch(() => {});
        await cdp.send('Browser.setDownloadBehavior', { behavior: 'deny' }).catch(() => {});
        await cdp.send('Page.setDownloadBehavior', { behavior: 'deny' }).catch(() => {});

        // Navigate once to origin so localStorage is accessible
        await setViewport(cdp, 1440, 900, false);
        await navigateAndWait(cdp, `${opts.baseUrl}/`);

        const publicShots = [
            { file: '01-landing-dark.png', path: '/', theme: 'dark', width: 1440, height: 900, fullPage: false },
            { file: '02-login-dark.png', path: '/Account/Login', theme: 'dark', width: 1440, height: 900, fullPage: false }
        ];

        for (const shot of publicShots) {
            console.log(`Capturing ${shot.file}...`);
            const r = await captureShot(cdp, opts.baseUrl, opts.outDir, shot);
            if (r.vazirmatnLoaded) anyVazirmatnLoaded = true;
            results.push(r);
        }

        // Sign in as Researcher (UserId = 1)
        await browserApiPost(cdp, '/api/auth/demo-login', { userId: 1 });

        const researcherShots = [
            { file: '03-dashboard-dark.png', path: '/Researcher/Dashboard', theme: 'dark', width: 1440, height: 900, fullPage: true },
            { file: '04-dashboard-light.png', path: '/Researcher/Dashboard', theme: 'light', width: 1440, height: 900, fullPage: false },
            { file: '05-explorer-search-dark.png', path: '/Researcher/ArticleExplorer', theme: 'dark', width: 1440, height: 900, fullPage: false },
            { file: '06-add-article-dark.png', path: '/Researcher/AddEditArticle', theme: 'dark', width: 1440, height: 900, fullPage: true },
            { file: '07-workspace-dark.png', path: '/Researcher/Workspace?userArticleId=201', theme: 'dark', width: 1440, height: 900, fullPage: true },
            { file: '08-manage-shares-dark.png', path: '/Sharing/ManageShares', theme: 'dark', width: 1440, height: 900, fullPage: true },
            { file: '09-feedback-review-dark.png', path: '/Sharing/Feedback?shareId=501', theme: 'dark', width: 1440, height: 900, fullPage: true },
            { file: '12-mobile-dashboard-390.png', path: '/Researcher/Dashboard', theme: 'dark', width: 390, height: 844, fullPage: false, mobile: true }
        ];

        for (const shot of researcherShots) {
            console.log(`Capturing ${shot.file}...`);
            const r = await captureShot(cdp, opts.baseUrl, opts.outDir, shot);
            if (r.vazirmatnLoaded) anyVazirmatnLoaded = true;
            results.push(r);
        }

        // Record 2 real operational audit log events before admin screenshots
        console.log('Recording sample audit log events (LOGIN_FAILED, PASSWORD_CHANGED)...');
        await seedAuditEvents(opts.baseUrl);

        // Logout researcher and sign in as Administrator (UserId = 2)
        await browserApiPost(cdp, '/api/auth/logout');
        await browserApiPost(cdp, '/api/auth/demo-login', { userId: 2 });

        const adminShots = [
            { file: '10-admin-overview-audit-dark.png', path: '/Admin/Overview', theme: 'dark', width: 1440, height: 900, fullPage: true },
            { file: '11-admin-reports-csv-dark.png', path: '/Admin/Reports', theme: 'dark', width: 1440, height: 900, fullPage: true }
        ];

        for (const shot of adminShots) {
            console.log(`Capturing ${shot.file}...`);
            const r = await captureShot(cdp, opts.baseUrl, opts.outDir, shot);
            if (r.vazirmatnLoaded) anyVazirmatnLoaded = true;
            results.push(r);
        }
    } finally {
        if (cdp) cdp.close();
        if (browserProc && !browserProc.killed) {
            try {
                browserProc.kill();
            } catch {
                // Ignore kill errors
            }
        }
        await sleep(300);
        await removeDirWithRetry(userDataDir);

        try {
            finalResetOk = await resetDataset(opts.baseUrl);
        } catch (err) {
            console.error(`WARNING: Final dataset reset failed: ${err.message}`);
        }
    }

    printSummaryTable(results);

    const hasIssues = results.some((r) => r.overflowPx > 0 || r.foundBad.length > 0 || !r.themeOk);
    console.log(`Captured: ${results.length}/12 screenshots in ${opts.outDir}`);
    console.log(`Vazirmatn font loaded: ${anyVazirmatnLoaded ? 'YES' : 'NO (fallback font used)'}`);
    console.log(`Final dataset reset: ${finalResetOk ? 'SUCCESS' : 'FAILED'}`);
    console.log(`Overall status: ${hasIssues || results.length !== 12 || !finalResetOk ? 'COMPLETED WITH WARNINGS' : 'ALL CLEAN'}`);
}

main().catch((err) => {
    console.error(`FATAL ERROR: ${err.message}`);
    process.exit(1);
});
