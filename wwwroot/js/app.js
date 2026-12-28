/**
 * HAMKHAN Application Bootstrapper (Phase 3 — Real Server Session)
 */
document.addEventListener('DOMContentLoaded', async () => {
    try {
        const pageId = document.body.getAttribute('data-page-id') || '';
        const publicPages = ['PG-01', 'PG-02', 'PG-03'];
        let user = null;

        if (!publicPages.includes(pageId)) {
            const meRes = await window.ApiService.getMe();
            if (!meRes.ok || !meRes.data) {
                const returnUrl = encodeURIComponent(window.location.pathname + window.location.search);
                if (meRes.code === 'ACCOUNT_INACTIVE' && window.HamkhanUI) {
                    HamkhanUI.showToast(meRes.error, 'error');
                }
                window.location.href = `/Account/Login?returnUrl=${returnUrl}`;
                return;
            }
            user = meRes.data;
        }

        let allowed = true;
        if (window.HamkhanNav && !publicPages.includes(pageId)) {
            allowed = window.HamkhanNav.initNavigation(user);
        }

        if (allowed) {
            document.dispatchEvent(new CustomEvent('hamkhan:ready', { detail: { user, pageId } }));
        }
    } catch (err) {
        console.error('HAMKHAN init error:', err);
        if (window.HamkhanUI) {
            HamkhanUI.showToast('خطا در بارگذاری سامانه: ' + (err?.message || ''), 'error');
        }
    }
});
