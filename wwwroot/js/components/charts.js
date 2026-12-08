/**
 * HAMKHAN Lightweight Data-Driven SVG & CSS Charts (No External Library Needed)
 */
(function () {
    function renderBarChart(container, items, suffix = '') {
        if (!container) return;
        if (!items || items.length === 0) {
            container.innerHTML = '<div class="hk-empty-state">داده‌ای برای نمایش نمودار در این فیلتر وجود ندارد.</div>';
            return;
        }
        const maxVal = Math.max(...items.map(i => Number(i.value) || 0), 1);
        container.innerHTML = items.map(item => {
            const pct = Math.round(((Number(item.value) || 0) / maxVal) * 100);
            const color = item.color || '';
            const styleFill = color ? `width:${pct}%; background:${color};` : `width:${pct}%;`;
            return `
                <div class="hk-bar-row">
                    <div class="hk-bar-label" title="${HamkhanUI.escapeHtml(item.label)}">${HamkhanUI.escapeHtml(item.label)}</div>
                    <div class="hk-bar-track"><div class="hk-bar-fill" style="${styleFill}"></div></div>
                    <div class="hk-bar-val">${HamkhanUI.toPersianDigits(item.value)}${suffix}</div>
                </div>`;
        }).join('');
    }

    function renderDonutChart(container, segments, centerLabel = '') {
        if (!container) return;
        const total = segments.reduce((s, x) => s + (Number(x.value) || 0), 0);
        if (total === 0) {
            container.innerHTML = '<div class="hk-empty-state">داده‌ای برای نمایش نمودار موجود نیست.</div>';
            return;
        }
        const radius = 56;
        const circumference = 2 * Math.PI * radius;
        let offset = 0;

        const circles = segments.map(seg => {
            const frac = (Number(seg.value) || 0) / total;
            const dash = frac * circumference;
            const el = `<circle cx="75" cy="75" r="${radius}" fill="transparent" stroke="${seg.color}" stroke-width="18"
                stroke-dasharray="${dash} ${circumference - dash}" stroke-dashoffset="${-offset}" transform="rotate(-90 75 75)" />`;
            offset += dash;
            return el;
        }).join('');

        const legend = segments.map(seg => {
            const pct = Math.round(((Number(seg.value) || 0) / total) * 100);
            return `<div class="d-flex align-items-center justify-content-between gap-2 mb-2" style="font-size:0.86rem;">
                <span class="d-flex align-items-center gap-2">
                    <span style="width:11px;height:11px;border-radius:3px;background:${seg.color};display:inline-block;"></span>
                    <span>${HamkhanUI.escapeHtml(seg.label)}</span>
                </span>
                <strong>${HamkhanUI.toPersianDigits(seg.value)} (${HamkhanUI.toPersianDigits(pct)}٪)</strong>
            </div>`;
        }).join('');

        container.innerHTML = `
            <div class="d-flex align-items-center justify-content-between flex-wrap gap-3">
                <svg width="150" height="150" viewBox="0 0 150 150" aria-label="نمودار دایره‌ای توزیع">
                    <circle cx="75" cy="75" r="${radius}" fill="transparent" stroke="var(--border-color)" stroke-width="18" />
                    ${circles}
                    <text x="75" y="72" text-anchor="middle" fill="var(--text-primary)" font-size="18" font-weight="800">${HamkhanUI.toPersianDigits(total)}</text>
                    <text x="75" y="92" text-anchor="middle" fill="var(--text-muted)" font-size="10.5">${HamkhanUI.escapeHtml(centerLabel)}</text>
                </svg>
                <div style="flex:1; min-width:170px;">${legend}</div>
            </div>`;
    }

    window.HamkhanCharts = { renderBarChart, renderDonutChart };
})();
