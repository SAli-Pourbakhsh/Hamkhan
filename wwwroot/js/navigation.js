/**
 * HAMKHAN Navigation, Active Link Highlighting, Role Guards, Notifications & Mobile Drawer
 */
(function () {
    function updateHeaderUser(user) {
        const nameEl = document.getElementById('hkHeaderUserName');
        const roleEl = document.getElementById('hkHeaderUserRole');
        const avatarEl = document.getElementById('hkHeaderAvatar');
        const ctxTitle = document.getElementById('hkHeaderContextTitle');
        const roleBadge = document.getElementById('hkHeaderRoleBadge');

        if (user) {
            const displayName = window.HamkhanI18n ? HamkhanI18n.formatUserName(user) : user.fullName;
            const roleLabel = window.HamkhanI18n ? HamkhanI18n.formatRole(user.role) : (user.role === 'Administrator' ? 'مدیر سامانه' : 'پژوهشگر');
            const wsLabel = window.HamkhanI18n
                ? HamkhanI18n.t(user.role === 'Administrator' ? 'workspace_admin' : 'workspace_researcher')
                : (user.role === 'Administrator' ? 'پنل مدیریت سامانه هم‌خوان' : 'فضای کاری پژوهشگر هم‌خوان');

            if (nameEl) nameEl.textContent = displayName;
            if (roleEl) roleEl.textContent = roleLabel;
            if (avatarEl) avatarEl.textContent = displayName.trim().charAt(0);
            if (roleBadge) roleBadge.textContent = wsLabel;
        }

        if (ctxTitle && document.title) {
            ctxTitle.textContent = document.title.split('|')[0].trim();
        }
    }

    function initNavigation(user) {
        const pageId = document.body.getAttribute('data-page-id') || '';

        // Highlight active link
        document.querySelectorAll('[data-nav-page]').forEach(link => {
            link.classList.toggle('active', link.getAttribute('data-nav-page') === pageId);
        });

        updateHeaderUser(user);
        document.addEventListener('hamkhan:langchange', () => updateHeaderUser(user));

        // Initialize interactive Notification Center
        if (window.HamkhanNotifications && user) {
            HamkhanNotifications.init(user);
        }

        // Hide admin-only nav links for Researcher
        const isAdmin = user && user.role === 'Administrator';
        document.querySelectorAll('[data-admin-only]').forEach(el => {
            el.classList.toggle('d-none', !isAdmin);
        });

        // Guard admin routes when logged in as Researcher
        const adminPages = ['PG-14', 'PG-15', 'PG-16', 'PG-17'];
        if (adminPages.includes(pageId) && !isAdmin) {
            const main = document.getElementById('hkMainContent');
            if (main) {
                main.innerHTML = `
                    <div class="hk-card" style="max-width:560px; margin:2rem auto; text-align:center;">
                        <span class="hk-badge badge-danger mb-3">دسترسی محدود به مدیر سامانه</span>
                        <h2 class="mb-2">این بخش ویژه مدیر سامانه است</h2>
                        <p class="text-muted mb-4">حساب فعلی شما دارای نقش «پژوهشگر» است. برای مشاهده پنل مدیریت، می‌توانید با حساب آزمایشی مدیر سامانه وارد شوید.</p>
                        <div class="d-flex justify-content-center gap-2 flex-wrap">
                            <a href="/Researcher/Dashboard" class="hk-btn hk-btn-secondary">بازگشت به داشبورد پژوهشگر</a>
                            <button type="button" class="hk-btn hk-btn-primary" id="hkSwitchToAdminBtn">ورود به‌عنوان مدیر سامانه</button>
                        </div>
                    </div>`;
                document.getElementById('hkSwitchToAdminBtn')?.addEventListener('click', () => {
                    MockAuth.loginAsDemoRole('Administrator');
                    window.location.reload();
                });
            }
            return false;
        }

        // Mobile Drawer toggle
        const sidebar = document.getElementById('hkSidebar');
        const overlay = document.getElementById('hkSidebarOverlay');
        const openBtn = document.getElementById('hkMobileMenuBtn');
        const closeBtn = document.getElementById('hkSidebarCloseBtn');

        function toggleDrawer(show) {
            sidebar?.classList.toggle('open', show);
            overlay?.classList.toggle('show', show);
            document.body.style.overflow = show ? 'hidden' : '';
        }
        openBtn?.addEventListener('click', () => toggleDrawer(true));
        closeBtn?.addEventListener('click', () => toggleDrawer(false));
        overlay?.addEventListener('click', () => toggleDrawer(false));

        // Logout & Quick Demo Reset
        document.getElementById('hkLogoutBtn')?.addEventListener('click', () => MockAuth.logout());
        document.getElementById('hkQuickResetBtn')?.addEventListener('click', async () => {
            const ok = await HamkhanUI.confirmAction('بازنشانی داده‌های نمونه', 'آیا مایلید تمام تغییرات آزمایشی به حالت اولیه بازگردانده شوند؟');
            if (ok) {
                MockAuth.resetPasswords?.();
                window.HamkhanNotifications?.reset();
                await MockDataService.resetDemoData(true);
                setTimeout(() => window.location.reload(), 350);
            }
        });

        return true;
    }

    window.HamkhanNav = { initNavigation, updateHeaderUser };
})();
