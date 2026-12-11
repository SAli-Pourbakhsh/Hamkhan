/**
 * Page Controller for PG-02 (Register) and PG-03 (Login)
 */
document.addEventListener('hamkhan:ready', () => {
    // Password show/hide toggles
    document.querySelectorAll('[data-toggle-pwd]').forEach(btn => {
        btn.addEventListener('click', () => {
            const target = document.getElementById(btn.getAttribute('data-toggle-pwd'));
            if (!target) return;
            const isPwd = target.type === 'password';
            target.type = isPwd ? 'text' : 'password';
            btn.textContent = isPwd ? 'مخفی' : 'نمایش';
        });
    });

    // Update quick-login display names on language switch
    function syncQuickLoginNames() {
        document.querySelectorAll('[data-quick-name]').forEach(el => {
            const uid = Number(el.getAttribute('data-quick-name'));
            const u = MockDataService.getUserById(uid);
            if (u && window.HamkhanI18n) {
                el.textContent = HamkhanI18n.formatUserName(u);
            }
        });
    }
    syncQuickLoginNames();
    document.addEventListener('hamkhan:langchange', syncQuickLoginNames);

    // ---- PG-02: Register ----
    const regForm = document.getElementById('registerForm');
    if (regForm) {
        const pwdInput = document.getElementById('regPassword');
        const bar = document.getElementById('pwdStrengthBar');
        const lbl = document.getElementById('pwdStrengthLabel');

        pwdInput?.addEventListener('input', () => {
            const res = HamkhanValidation.passwordStrength(pwdInput.value);
            bar.style.width = `${(res.score / 4) * 100}%`;
            lbl.textContent = `قدرت رمز عبور: ${res.label}`;
        });

        regForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const fullName = document.getElementById('regFullName').value.trim();
            const email = document.getElementById('regEmail').value.trim();
            const affiliation = document.getElementById('regAffiliation').value.trim();
            const pwd = pwdInput.value;
            const confirmPwd = document.getElementById('regConfirmPassword').value;
            const alertBox = document.getElementById('registerAlert');

            let hasErr = false;
            const setErr = (id, msg) => {
                document.getElementById(id).textContent = msg;
                if (msg) hasErr = true;
            };
            setErr('errRegFullName', fullName.length < 3 ? 'نام کامل باید حداقل ۳ کاراکتر باشد.' : '');
            setErr('errRegEmail', !HamkhanValidation.isValidEmail(email) ? 'فرمت ایمیل معتبر نیست.' : '');
            setErr('errRegAffiliation', affiliation.length < 3 ? 'وابستگی دانشگاهی یا علمی را وارد کنید.' : '');
            setErr('errRegPassword', pwd.length < 8 ? 'رمز عبور باید حداقل ۸ کاراکتر باشد.' : '');
            setErr('errRegConfirmPassword', pwd !== confirmPwd ? 'رمز عبور و تکرار آن یکسان نیستند.' : '');

            if (hasErr) return;

            const result = MockDataService.registerUser({ fullName, email, academicAffiliation: affiliation });
            if (!result.ok) {
                alertBox.className = 'hk-alert hk-alert-danger';
                alertBox.textContent = result.error;
                HamkhanUI.showToast(result.error, 'error');
                return;
            }
            MockAuth.setPassword(result.data.email, pwd);
            MockAuth.loginAsEmail(result.data.email);
            alertBox.className = 'hk-alert hk-alert-info';
            alertBox.textContent = 'ثبت‌نام با موفقیت انجام شد! در حال انتقال به داشبورد پژوهشگر...';
            HamkhanUI.showToast('حساب پژوهشگر با موفقیت ایجاد شد.', 'success');
            setTimeout(() => { window.location.href = '/Researcher/Dashboard'; }, 700);
        });
    }

    // ---- PG-03: Login ----
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        const alertBox = document.getElementById('loginAlert');

        function redirectByRole(user) {
            window.location.href = user.role === 'Administrator' ? '/Admin/Overview' : '/Researcher/Dashboard';
        }

        loginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const email = document.getElementById('loginEmail').value.trim();
            const pwd = document.getElementById('loginPassword').value;

            document.getElementById('errLoginEmail').textContent = !HamkhanValidation.isValidEmail(email) ? 'ایمیل معتبر وارد کنید.' : '';
            document.getElementById('errLoginPassword').textContent = pwd.length < 4 ? 'رمز عبور باید حداقل ۴ کاراکتر باشد.' : '';
            if (!HamkhanValidation.isValidEmail(email) || pwd.length < 4) return;

            const res = MockAuth.loginWithPassword(email, pwd);
            if (!res.ok) {
                alertBox.className = 'hk-alert hk-alert-danger';
                alertBox.textContent = res.error;
                HamkhanUI.showToast(res.error, 'error');
                return;
            }
            const displayName = window.HamkhanI18n ? HamkhanI18n.formatUserName(res.user) : res.user.fullName;
            HamkhanUI.showToast(`خوش آمدید، ${displayName}`, 'success');
            setTimeout(() => redirectByRole(res.user), 400);
        });

        document.querySelectorAll('[data-quick-login-user]').forEach(btn => {
            btn.addEventListener('click', () => {
                const uid = Number(btn.getAttribute('data-quick-login-user'));
                const res = MockAuth.loginAsUserId(uid);
                if (res.ok) redirectByRole(res.user);
            });
        });
    }
});
