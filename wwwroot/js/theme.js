/**
 * HAMKHAN Theme Manager — Light / Dark / System (Automatic)
 */
(function () {
    const STORAGE_KEY = 'hamkhan_theme';
    const VALID = ['light', 'dark', 'system'];

    function getTheme() {
        const saved = localStorage.getItem(STORAGE_KEY);
        return VALID.includes(saved) ? saved : 'system';
    }

    function applyTheme(mode) {
        const theme = VALID.includes(mode) ? mode : 'system';
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem(STORAGE_KEY, theme);

        document.querySelectorAll('[data-set-theme]').forEach(btn => {
            btn.classList.toggle('active', btn.getAttribute('data-set-theme') === theme);
        });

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
        applyTheme(getTheme());
        document.addEventListener('click', (e) => {
            const btn = e.target.closest('[data-set-theme]');
            if (!btn) return;
            applyTheme(btn.getAttribute('data-set-theme'));
        });
        if (window.matchMedia) {
            window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
                if (getTheme() === 'system') applyTheme('system');
            });
        }
    }

    window.HamkhanTheme = { getTheme, applyTheme, initTheme };
    document.addEventListener('DOMContentLoaded', initTheme);
})();
