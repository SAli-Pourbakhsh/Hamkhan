/**
 * Page Controller for PG-02 (Register) and PG-03 (Login) — Phase 3 Real API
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

    function getSafeReturnUrl() {
        const params = new URLSearchParams(window.location.search);
        const ret = params.get('returnUrl');
        if (ret && ret.startsWith('/') && !ret.startsWith('//')) {
            return ret;
        }
        return null;
    }

    function redirectByRole(user) {
        const ret = getSafeReturnUrl();
        if (ret) {
            window.location.href = ret;
            return;
        }
        window.location.href = user.role === 'Administrator' ? '/Admin/Overview' : '/Researcher/Dashboard';
    }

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

        regForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const fullName = document.getElementById('regFullName').value.trim();
            const email = document.getElementById('regEmail').value.trim();
            const affiliation = document.getElementById('regAffiliation').value.trim();
            const pwd = pwdInput.value;
            const confirmPwd = document.getElementById('regConfirmPassword').value;
            const alertBox = document.getElementById('registerAlert');

            let hasErr = false;
            const setErr = (id, msg) => {
                const el = document.getElementById(id);
                if (el) el.textContent = msg;
                if (msg) hasErr = true;
            };
            setErr('errRegFullName', fullName.length < 3 ? 'نام کامل باید حداقل ۳ کاراکتر باشد.' : '');
            setErr('errRegEmail', !HamkhanValidation.isValidEmail(email) ? 'فرمت ایمیل معتبر نیست.' : '');
            setErr('errRegAffiliation', affiliation.length < 3 ? 'وابستگی دانشگاهی یا علمی را وارد کنید.' : '');
            setErr('errRegPassword', pwd.length < 8 ? 'رمز عبور باید حداقل ۸ کاراکتر باشد.' : '');
            setErr('errRegConfirmPassword', pwd !== confirmPwd ? 'رمز عبور و تکرار آن یکسان نیستند.' : '');

            if (hasErr) return;

            const result = await ApiService.register({
                fullName,
                email,
                academicAffiliation: affiliation,
                password: pwd,
                confirmPassword: confirmPwd
            });

            if (!result.ok) {
                if (result.fieldErrors) {
                    const f = result.fieldErrors;
                    if (f.fullName?.length) setErr('errRegFullName', HamkhanMessages.translateFieldError(f.fullName[0]));
                    if (f.email?.length) setErr('errRegEmail', HamkhanMessages.translateFieldError(f.email[0]));
                    if (f.academicAffiliation?.length) setErr('errRegAffiliation', HamkhanMessages.translateFieldError(f.academicAffiliation[0]));
                    if (f.password?.length) setErr('errRegPassword', HamkhanMessages.translateFieldError(f.password[0]));
                    if (f.confirmPassword?.length) setErr('errRegConfirmPassword', HamkhanMessages.translateFieldError(f.confirmPassword[0]));
                }
                alertBox.className = 'hk-alert hk-alert-danger';
                alertBox.textContent = result.error;
                HamkhanUI.showToast(result.error, 'error');
                return;
            }

            alertBox.className = 'hk-alert hk-alert-info';
            alertBox.textContent = 'ثبت‌نام با موفقیت انجام شد! در حال انتقال به داشبورد پژوهشگر...';
            HamkhanUI.showToast('حساب پژوهشگر با موفقیت ایجاد شد.', 'success');
            setTimeout(() => redirectByRole(result.data), 500);
        });
    }

    // ---- PG-03: Login ----
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        const alertBox = document.getElementById('loginAlert');

        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('loginEmail').value.trim();
            const pwd = document.getElementById('loginPassword').value;

            document.getElementById('errLoginEmail').textContent = !HamkhanValidation.isValidEmail(email) ? 'ایمیل معتبر وارد کنید.' : '';
            document.getElementById('errLoginPassword').textContent = pwd.length < 4 ? 'رمز عبور باید حداقل ۴ کاراکتر باشد.' : '';
            if (!HamkhanValidation.isValidEmail(email) || pwd.length < 4) return;

            const res = await ApiService.login(email, pwd);
            if (!res.ok) {
                alertBox.className = 'hk-alert hk-alert-danger';
                alertBox.textContent = res.error;
                HamkhanUI.showToast(res.error, 'error');
                return;
            }

            const displayName = res.data.fullName;
            HamkhanUI.showToast(`خوش آمدید، ${displayName}`, 'success');
            setTimeout(() => redirectByRole(res.data), 350);
        });

        document.querySelectorAll('[data-quick-login-user]').forEach(btn => {
            btn.addEventListener('click', async () => {
                const uid = Number(btn.getAttribute('data-quick-login-user'));
                const res = await ApiService.demoLogin(uid);
                if (!res.ok) {
                    alertBox.className = 'hk-alert hk-alert-danger';
                    alertBox.textContent = res.error;
                    HamkhanUI.showToast(res.error, 'error');
                    return;
                }
                HamkhanUI.showToast(`ورود آزمایشی با حساب ${res.data.fullName} انجام شد.`, 'success');
                setTimeout(() => redirectByRole(res.data), 300);
            });
        });
    }
});
