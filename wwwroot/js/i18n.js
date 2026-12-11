/**
 * HAMKHAN Bilingual Localization Engine (Persian fa/RTL & English en/LTR)
 * Persists language preference in localStorage under 'hamkhan_lang'.
 */
(function () {
    const LANG_KEY = 'hamkhan_lang';

    const USER_EN_NAMES = {
        1: 'Amirreza Kazemi',
        2: 'Dr. Atieh Naderi',
        3: 'Reza Hosseini',
        4: 'Sara Rezaeinejad',
        5: 'Amirhossein Moradi',
        6: 'Negin Heidari'
    };

    const DICT = {
        fa: {
            brand_name: 'هم‌خوان',
            brand_full: 'سامانه هم‌خوان',
            brand_tagline: 'پلتفرم مدیریت و مطالعه مشارکتی مقالات علمی',
            nav_researcher_section: 'فضای پژوهشگر',
            nav_sharing_section: 'اشتراک‌گذاری و تعامل',
            nav_admin_section: 'پنل مدیریت سامانه',
            nav_account_section: 'حساب کاربری',
            nav_dashboard: 'داشبورد پژوهشگر',
            nav_reading_list: 'کتابخانه شخصی',
            nav_explorer: 'جست‌وجوی مقالات',
            nav_add_article: 'افزودن / مدیریت مقاله',
            nav_workspace: 'فضای خلاصه‌نویسی و یادداشت',
            nav_manage_shares: 'مدیریت اشتراک‌گذاری‌ها',
            nav_shared_with_me: 'مقالات اشتراکی با من',
            nav_feedback: 'نظرات و ارزیابی علمی',
            nav_admin_overview: 'داشبورد مدیریت',
            nav_admin_users: 'مدیریت کاربران',
            nav_admin_categories: 'مدیریت دسته‌بندی‌ها',
            nav_admin_reports: 'گزارش‌های تحلیلی',
            nav_profile: 'پروفایل و تنظیمات',
            theme_light: 'روشن',
            theme_dark: 'تیره',
            theme_system: 'سیستم',
            btn_reset_demo: 'بازنشانی دمو',
            btn_logout: 'خروج',
            btn_login: 'ورود به سامانه',
            btn_register: 'ثبت‌نام رایگان',
            btn_back_home: 'بازگشت به صفحه اصلی',
            role_researcher: 'پژوهشگر',
            role_admin: 'مدیر سامانه',
            workspace_researcher: 'فضای کاری پژوهشگر هم‌خوان',
            workspace_admin: 'پنل مدیریت سامانه هم‌خوان',
            notif_title: 'اعلان‌ها',
            notif_mark_all: 'خواندن همه',
            notif_empty: 'اعلان جدیدی وجود ندارد.',
            notif_unread_suffix: 'خوانده‌نشده',
            confirm_title: 'تأیید عملیات',
            confirm_cancel: 'انصراف',
            confirm_ok: 'تأیید و ادامه',
            landing_nav_features: 'امکانات',
            landing_nav_workflow: 'روند کار',
            landing_nav_privacy: 'امنیت و حریم خصوصی',
            landing_hero_badge: 'پلتفرم تخصصی پژوهشگران و تیم‌های علمی',
            landing_hero_title: 'مطالعه مقالات علمی، از کتابخانه شخصی تا هم‌اندیشی کنترل‌شده',
            landing_hero_desc: 'هم‌خوان به پژوهشگران کمک می‌کند مقالات علمی را سازمان‌دهی کنند، خلاصه‌های ساختاری بنویسند، یادداشت‌های کاملاً شخصی نگه دارند و با مجوزهای دقیق پنج‌گانه، روی مقالات با استاد راهنما و هم‌تیمی‌ها تعامل علمی داشته باشند.',
            landing_cta_start: 'شروع رایگان به‌عنوان پژوهشگر',
            landing_cta_login: 'ورود به فضای کاری',
            landing_cta_explore: 'مشاهده محیط سامانه',
            login_badge: 'محیط آزمایشی تعاملی',
            login_title: 'ورود به سامانه هم‌خوان',
            login_subtitle: 'با ایمیل و رمز عبور حساب خود وارد شوید یا از کارت‌های ورود سریع زیر استفاده کنید.',
            login_email: 'ایمیل',
            login_password: 'رمز عبور',
            login_remember: 'مرا به خاطر بسپار',
            login_role_hint: 'هدایت خودکار بر اساس نقش',
            login_submit: 'ورود به سامانه',
            login_quick_title: 'ورود سریع با حساب‌های آماده:',
            login_no_account: 'حساب کاربری ندارید؟',
            login_register_link: 'ثبت‌نام پژوهشگر',
            register_title: 'ثبت‌نام پژوهشگر جدید',
            register_subtitle: 'حساب پژوهشگری خود را در کمتر از یک دقیقه بسازید و کتابخانه علمی خود را مدیریت کنید.',
            footer_copy: 'سامانه مدیریت و مطالعه مشارکتی مقالات علمی هم‌خوان (HAMKHAN) — دانشگاه صنعتی قم'
        },
        en: {
            brand_name: 'HAMKHAN',
            brand_full: 'HAMKHAN Platform',
            brand_tagline: 'Collaborative Research Reading Platform',
            nav_researcher_section: 'Researcher Space',
            nav_sharing_section: 'Sharing & Collaboration',
            nav_admin_section: 'Administration',
            nav_account_section: 'Account',
            nav_dashboard: 'Dashboard',
            nav_reading_list: 'My Reading List',
            nav_explorer: 'Article Explorer',
            nav_add_article: 'Add / Edit Article',
            nav_workspace: 'Summary & Notes Workspace',
            nav_manage_shares: 'Manage Shares',
            nav_shared_with_me: 'Shared With Me',
            nav_feedback: 'Feedback & Reviews',
            nav_admin_overview: 'Admin Overview',
            nav_admin_users: 'User Management',
            nav_admin_categories: 'Categories',
            nav_admin_reports: 'Analytical Reports',
            nav_profile: 'Profile & Settings',
            theme_light: 'Light',
            theme_dark: 'Dark',
            theme_system: 'System',
            btn_reset_demo: 'Reset Demo',
            btn_logout: 'Sign Out',
            btn_login: 'Sign In',
            btn_register: 'Register',
            btn_back_home: 'Back to Home',
            role_researcher: 'Researcher',
            role_admin: 'Administrator',
            workspace_researcher: 'HAMKHAN Researcher Workspace',
            workspace_admin: 'HAMKHAN Administration Panel',
            notif_title: 'Notifications',
            notif_mark_all: 'Mark all read',
            notif_empty: 'No notifications yet.',
            notif_unread_suffix: 'unread',
            confirm_title: 'Confirm Action',
            confirm_cancel: 'Cancel',
            confirm_ok: 'Confirm',
            landing_nav_features: 'Features',
            landing_nav_workflow: 'Workflow',
            landing_nav_privacy: 'Privacy & Control',
            landing_hero_badge: 'Built for Academic Researchers & Labs',
            landing_hero_title: 'Research Reading, From Personal Library to Controlled Collaboration',
            landing_hero_desc: 'HAMKHAN helps researchers organize academic papers, write structured summaries, keep strictly private study notes, and collaborate with advisors and peers through granular 5-permission sharing.',
            landing_cta_start: 'Start as Researcher',
            landing_cta_login: 'Sign In to Workspace',
            landing_cta_explore: 'Explore Platform',
            login_badge: 'Interactive Demo Environment',
            login_title: 'Sign in to HAMKHAN',
            login_subtitle: 'Enter your email and password or choose one of the ready-to-use demo accounts below.',
            login_email: 'Email Address',
            login_password: 'Password',
            login_remember: 'Remember me',
            login_role_hint: 'Role-based redirect',
            login_submit: 'Sign In',
            login_quick_title: 'Quick Demo Sign-In:',
            login_no_account: "Don't have an account?",
            login_register_link: 'Create researcher account',
            register_title: 'Create Researcher Account',
            register_subtitle: 'Set up your academic profile in under a minute and start organizing your reading list.',
            footer_copy: 'HAMKHAN Collaborative Research Reading Platform — Qom University of Technology'
        }
    };

    function getLang() {
        const stored = localStorage.getItem(LANG_KEY);
        return stored === 'en' ? 'en' : 'fa';
    }

    function t(key, fallback) {
        const lang = getLang();
        return (DICT[lang] && DICT[lang][key]) || (DICT.fa && DICT.fa[key]) || fallback || key;
    }

    function formatUserName(user) {
        if (!user) return getLang() === 'en' ? 'Guest' : 'مهمان';
        if (getLang() === 'en') {
            if (USER_EN_NAMES[user.userId]) return USER_EN_NAMES[user.userId];
            if (user.fullNameEn) return user.fullNameEn;
        }
        return user.fullName || '';
    }

    function formatRole(role) {
        return role === 'Administrator' ? t('role_admin') : t('role_researcher');
    }

    function updateBrandLogos(lang) {
        document.querySelectorAll('[data-brand-logo]').forEach(img => {
            const variant = img.getAttribute('data-brand-logo'); // 'auto' | 'dark' | 'light'
            let isDark = variant === 'dark';
            if (variant === 'auto') {
                const theme = document.documentElement.getAttribute('data-theme') || 'system';
                isDark = theme === 'dark' || (theme === 'system' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
            }
            const file = lang === 'en'
                ? (isDark ? '/assets/brand/logo-en-dark.svg' : '/assets/brand/logo-en-light.svg')
                : (isDark ? '/assets/brand/logo-fa-dark.svg' : '/assets/brand/logo-fa-light.svg');
            img.setAttribute('src', file);
            img.setAttribute('alt', lang === 'en' ? 'HAMKHAN Logo' : 'لوگوی هم‌خوان');
        });
    }

    function applyToDom(lang) {
        const effective = lang || getLang();
        const dir = effective === 'en' ? 'ltr' : 'rtl';
        document.documentElement.setAttribute('lang', effective);
        document.documentElement.setAttribute('dir', dir);

        document.querySelectorAll('[data-i18n]').forEach(el => {
            const key = el.getAttribute('data-i18n');
            const val = DICT[effective]?.[key];
            if (val) el.textContent = val;
        });

        document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
            const key = el.getAttribute('data-i18n-placeholder');
            const val = DICT[effective]?.[key];
            if (val) el.setAttribute('placeholder', val);
        });

        document.querySelectorAll('[data-set-lang]').forEach(btn => {
            btn.classList.toggle('active', btn.getAttribute('data-set-lang') === effective);
            btn.setAttribute('aria-pressed', btn.getAttribute('data-set-lang') === effective ? 'true' : 'false');
        });

        updateBrandLogos(effective);
    }

    function setLang(lang) {
        const next = lang === 'en' ? 'en' : 'fa';
        localStorage.setItem(LANG_KEY, next);
        applyToDom(next);
        document.dispatchEvent(new CustomEvent('hamkhan:langchange', { detail: { lang: next, dir: next === 'en' ? 'ltr' : 'rtl' } }));
    }

    document.addEventListener('DOMContentLoaded', () => {
        applyToDom(getLang());
        document.querySelectorAll('[data-set-lang]').forEach(btn => {
            btn.addEventListener('click', () => setLang(btn.getAttribute('data-set-lang')));
        });
    });

    // Keep brand logos synced when theme switches
    const observer = new MutationObserver(() => updateBrandLogos(getLang()));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    window.HamkhanI18n = { getLang, setLang, t, formatUserName, formatRole, applyToDom, updateBrandLogos };
})();
