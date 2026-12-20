/**
 * HAMKHAN Theme Manager — Light / Dark / System (Automatic)
 */
(function () {
    const STORAGE_KEY = 'hamkhan_theme';
    const VALID = ['light', 'dark', 'system'];
    let initialized = false;

    function getTheme() {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (VALID.includes(saved)) return saved;
        const attr = document.documentElement.getAttribute('data-theme');
        return VALID.includes(attr) ? attr : 'system';
    }

    function syncThemeButtons(theme) {
        document.querySelectorAll('[data-set-theme]').forEach(btn => {
            const isActive = btn.getAttribute('data-set-theme') === theme;
            btn.classList.toggle('active', isActive);
            btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
        });
    }

    function applyTheme(mode) {
        const theme = VALID.includes(mode) ? mode : 'system';
        if (document.documentElement.getAttribute('data-theme') !== theme) {
            document.documentElement.setAttribute('data-theme', theme);
        }
        localStorage.setItem(STORAGE_KEY, theme);
        syncThemeButtons(theme);

        // Swap Persian light/dark brand logos according to surface & theme
        const isDark = theme === 'dark' || (theme === 'system' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
        document.querySelectorAll('[data-brand-logo]').forEach(img => {
            const modeAttr = img.getAttribute('data-brand-logo');
            if (modeAttr === 'dark') {
                img.src = '/assets/brand/logo-fa-dark.svg';
            } else if (modeAttr === 'light') {
                img.src = '/assets/brand/logo-fa-light.svg';
            } else {
                img.src = isDark ? '/assets/brand/logo-fa-dark.svg' : '/assets/brand/logo-fa-light.svg';
            }
        });
    }

    function initTheme() {
        if (initialized) {
            syncThemeButtons(getTheme());
            return;
        }
        initialized = true;
        applyTheme(getTheme());

        document.addEventListener('click', (e) => {
            const btn = e.target.closest('[data-set-theme]');
            if (!btn) return;
            applyTheme(btn.getAttribute('data-set-theme'));
        });

        // Keep switcher buttons synchronized if data-theme changes externally
        const observer = new MutationObserver(() => {
            const attrTheme = document.documentElement.getAttribute('data-theme');
            if (VALID.includes(attrTheme)) {
                syncThemeButtons(attrTheme);
            }
        });
        observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

        if (window.matchMedia) {
            window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
                if (getTheme() === 'system') applyTheme('system');
            });
        }
    }

    window.HamkhanTheme = { getTheme, applyTheme, initTheme, syncThemeButtons };
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initTheme);
    } else {
        initTheme();
    }
})();
