/**
 * HAMKHAN Client-Side Demo Session & Password Manager (Phase 2 Simulation)
 * Passwords are stored ONLY in client-side localStorage (never in hamkhan.seed.json).
 */
(function () {
    const SESSION_KEY = 'hamkhan_demo_user_id';
    const PWD_STORE_KEY = 'hamkhan_demo_passwords';
    const DEFAULT_DEMO_PWD = 'Hamkhan@1234';

    function getPasswordStore() {
        try {
            const raw = localStorage.getItem(PWD_STORE_KEY);
            return raw ? JSON.parse(raw) : {};
        } catch (e) {
            return {};
        }
    }

    function savePasswordStore(store) {
        try {
            localStorage.setItem(PWD_STORE_KEY, JSON.stringify(store));
        } catch (e) { /* ignore */ }
    }

    function getExpectedPassword(email) {
        const key = String(email || '').trim().toLowerCase();
        const store = getPasswordStore();
        return store[key] || DEFAULT_DEMO_PWD;
    }

    function setPassword(email, newPassword) {
        const key = String(email || '').trim().toLowerCase();
        if (!key || !newPassword) return false;
        const store = getPasswordStore();
        store[key] = String(newPassword);
        savePasswordStore(store);
        return true;
    }

    function changePassword(email, currentPassword, newPassword) {
        const expected = getExpectedPassword(email);
        if (String(currentPassword) !== expected) {
            return { ok: false, error: 'رمز عبور فعلی نادرست است. (رمز پیش‌فرض حساب‌های نمونه: Hamkhan@1234)' };
        }
        if (!newPassword || String(newPassword).length < 8) {
            return { ok: false, error: 'رمز عبور جدید باید حداقل ۸ کاراکتر باشد.' };
        }
        setPassword(email, newPassword);
        return { ok: true };
    }

    function resetPasswords() {
        localStorage.removeItem(PWD_STORE_KEY);
    }

    function getCurrentUser() {
        const db = window.MockDataService?.getDb();
        if (!db) return null;
        const id = localStorage.getItem(SESSION_KEY);
        if (!id) return null;
        return MockDataService.getUserById(Number(id));
    }

    function loginAsEmail(email) {
        const user = MockDataService.getUserByEmail(email);
        if (!user) return { ok: false, error: 'کاربری با این ایمیل در سامانه یافت نشد.' };
        if (!user.isActive) return { ok: false, error: 'این حساب کاربری توسط مدیر سامانه غیرفعال شده است.' };
        localStorage.setItem(SESSION_KEY, String(user.userId));
        return { ok: true, user };
    }

    function loginWithPassword(email, password) {
        const user = MockDataService.getUserByEmail(email);
        if (!user) return { ok: false, error: 'کاربری با این ایمیل در سامانه یافت نشد.' };
        if (!user.isActive) return { ok: false, error: 'این حساب کاربری توسط مدیر سامانه غیرفعال شده است.' };
        const expected = getExpectedPassword(user.email);
        if (String(password) !== expected) {
            return { ok: false, error: 'رمز عبور واردشده نادرست است. (رمز پیش‌فرض دمو: Hamkhan@1234)' };
        }
        localStorage.setItem(SESSION_KEY, String(user.userId));
        return { ok: true, user };
    }

    function loginAsUserId(userId) {
        const user = MockDataService.getUserById(Number(userId));
        if (!user) return { ok: false, error: 'حساب کاربری موردنظر یافت نشد.' };
        if (!user.isActive) return { ok: false, error: 'این حساب کاربری غیرفعال است.' };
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
        if (!user) {
            const isAdminPage = ['PG-14', 'PG-15', 'PG-16', 'PG-17'].includes(pageId);
            const res = loginAsDemoRole(isAdminPage ? 'Administrator' : 'Researcher');
            user = res.ok ? res.user : null;
        }
        return user;
    }

    window.MockAuth = {
        DEFAULT_DEMO_PWD,
        getCurrentUser,
        loginAsEmail,
        loginWithPassword,
        loginAsUserId,
        loginAsDemoRole,
        setPassword,
        changePassword,
        resetPasswords,
        logout,
        ensureSessionForPage
    };
})();
