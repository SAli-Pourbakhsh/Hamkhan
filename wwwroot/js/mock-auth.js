/**
 * HAMKHAN Client-Side Demo Session Manager (Phase 2 Simulation ONLY)
 * Clearly separated from real ASP.NET Core Identity (planned for Phase 3+).
 */
(function () {
    const SESSION_KEY = 'hamkhan_demo_user_id';

    function getCurrentUser() {
        const db = window.MockDataService?.getDb();
        if (!db) return null;
        const id = localStorage.getItem(SESSION_KEY);
        if (!id) return null;
        return MockDataService.getUserById(Number(id));
    }

    function loginAsEmail(email) {
        const user = MockDataService.getUserByEmail(email);
        if (!user) return { ok: false, error: 'کاربری با این ایمیل در داده‌های نمونه یافت نشد.' };
        if (!user.isActive) return { ok: false, error: 'این حساب کاربری توسط مدیر سامانه غیرفعال شده است.' };
        localStorage.setItem(SESSION_KEY, String(user.userId));
        return { ok: true, user };
    }

    function loginAsDemoRole(role) {
        const users = MockDataService.getUsers();
        const target = users.find(u => u.role === role && u.isActive);
        if (!target) return { ok: false, error: 'حساب آزمایشی فعال یافت نشد.' };
        localStorage.setItem(SESSION_KEY, String(target.userId));
        return { ok: true, user: target };
    }

    function logout() {
        localStorage.removeItem(SESSION_KEY);
        window.location.href = '/Account/Login';
    }

    function ensureSessionForPage(pageId) {
        const publicPages = ['PG-01', 'PG-02', 'PG-03'];
        if (publicPages.includes(pageId)) return getCurrentUser();

        let user = getCurrentUser();
        // Auto-select default demo user if visiting a protected page directly during QA/review
        if (!user) {
            const isAdminPage = ['PG-14', 'PG-15', 'PG-16', 'PG-17'].includes(pageId);
            const res = loginAsDemoRole(isAdminPage ? 'Administrator' : 'Researcher');
            user = res.ok ? res.user : null;
        }
        return user;
    }

    window.MockAuth = { getCurrentUser, loginAsEmail, loginAsDemoRole, logout, ensureSessionForPage };
})();
