/**
 * HAMKHAN Application Bootstrapper
 */
document.addEventListener('DOMContentLoaded', async () => {
    try {
        await window.MockDataService.init();
        const pageId = document.body.getAttribute('data-page-id') || '';
        const user = window.MockAuth ? window.MockAuth.ensureSessionForPage(pageId) : null;

        if (window.HamkhanI18n) {
            window.HamkhanI18n.applyToDom();
        }

        let allowed = true;
        if (window.HamkhanNav && !['PG-01', 'PG-02', 'PG-03'].includes(pageId)) {
            allowed = window.HamkhanNav.initNavigation(user);
        }

        if (allowed) {
            document.dispatchEvent(new CustomEvent('hamkhan:ready', { detail: { user, pageId } }));
        }
    } catch (err) {
        console.error('HAMKHAN init error:', err);
        if (window.HamkhanUI) {
            HamkhanUI.showToast('خطا در بارگذاری داده‌های سامانه: ' + err.message, 'error');
        }
    }
});
