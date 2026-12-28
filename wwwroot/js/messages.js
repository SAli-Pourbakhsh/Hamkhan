/**
 * HAMKHAN Central Persian Message & Error Code Catalog (Phase 3)
 * Maps all English API error codes, field validation codes, audit action codes, and notification codes to Persian UI messages.
 */
(function () {
    const ERROR_CODES = {
        UNAUTHORIZED: 'برای دسترسی به این بخش ابتدا وارد حساب کاربری خود شوید.',
        FORBIDDEN: 'شما مجوز دسترسی به این منبع یا عملیات را ندارید.',
        FORBIDDEN_COMMENT: 'شما مجوز ثبت، ویرایش یا حذف نظر روی این اشتراک را ندارید.',
        FORBIDDEN_FILE_ACCESS: 'مجوز مشاهده یا دانلود این فایل پیوست برای شما فعال نیست.',
        FORBIDDEN_PRIVATE_NOTE: 'یادداشت‌های خصوصی تنها برای مالک مدخل مطالعه قابل دسترسی هستند.',
        FORBIDDEN_REVIEW: 'ثبت ارزیابی سه‌معیاره تنها برای گیرنده اشتراک فعال دارای مجوز نظر مجاز است.',
        ACCOUNT_INACTIVE: 'حساب کاربری شما غیرفعال شده است و امکان دسترسی به سامانه وجود ندارد.',
        INVALID_CREDENTIALS: 'ایمیل یا رمز عبور نادرست است.',
        USER_NOT_FOUND: 'کاربر موردنظر یافت نشد.',
        DUPLICATE_EMAIL: 'این نشانی ایمیل قبلاً در سامانه ثبت شده است.',
        INVALID_CURRENT_PASSWORD: 'رمز عبور فعلی واردشده صحیح نیست.',
        INVALID_OLD_PASSWORD: 'رمز عبور فعلی واردشده صحیح نیست.',
        VALIDATION_ERROR: 'لطفاً خطاهای مشخص‌شده در فرم را بررسی و اصلاح کنید.',
        ARTICLE_NOT_FOUND: 'مقاله موردنظر یافت نشد.',
        DUPLICATE_DOI: 'مقاله‌ای با این شناسه DOI قبلاً در سامانه ثبت شده است.',
        SIMILAR_ARTICLE_FOUND: 'مقاله مشابهی بدون DOI در سامانه یافت شد. در صورت اطمینان ثبت را تأیید کنید.',
        INVALID_CATEGORY_SELECTION: 'حداقل یک دسته‌بندی علمی معتبر و فعال انتخاب کنید.',
        ALREADY_IN_READING_LIST: 'این مقاله قبلاً در کتابخانه شخصی شما ثبت شده است.',
        USER_ARTICLE_NOT_FOUND: 'مدخل موردنظر در کتابخانه شخصی یافت نشد.',
        INVALID_STATUS_TRANSITION: 'تغییر وضعیت مستقیم از «در صف مطالعه» به «تکمیل‌شده» مجاز نیست. ابتدا وضعیت را به «در حال مطالعه» تغییر دهید.',
        SUMMARY_NOT_FOUND: 'خلاصه‌ای برای این مقاله ثبت نشده است.',
        NOTE_NOT_FOUND: 'یادداشت خصوصی موردنظر یافت نشد.',
        SELF_SHARE_NOT_ALLOWED: 'امکان اشتراک‌گذاری مقاله با حساب کاربری خودتان وجود ندارد.',
        RECIPIENT_NOT_FOUND: 'کاربر گیرنده یافت نشد.',
        RECIPIENT_INACTIVE: 'حساب کاربر گیرنده غیرفعال است و امکان اشتراک‌گذاری با او وجود ندارد.',
        RECIPIENT_INVALID_ROLE: 'اشتراک‌گذاری مقاله تنها با کاربران دارای نقش پژوهشگر مجاز است.',
        DUPLICATE_ACTIVE_SHARE: 'این مقاله در حال حاضر با همین کاربر به‌صورت فعال به اشتراک گذاشته شده است.',
        SHARE_NOT_FOUND: 'رکورد اشتراک‌گذاری موردنظر یافت نشد.',
        SHARE_REVOKED: 'این اشتراک لغو شده است و امکان ثبت عملیات جدید روی آن وجود ندارد.',
        COMMENT_PERMISSION_DENIED: 'مجوز ثبت نظر روی این اشتراک برای شما فعال نیست.',
        COMMENT_NOT_FOUND: 'نظر موردنظر یافت نشد.',
        REVIEW_ALREADY_EXISTS: 'ارزیابی ساختاریافته برای این اشتراک قبلاً ثبت شده است (هر اشتراک حداکثر یک ارزیابی).',
        REVIEW_FORBIDDEN: 'ثبت ارزیابی سه‌معیاره تنها برای گیرنده اشتراک فعال دارای مجوز نظر مجاز است.',
        FILE_REQUIRED: 'انتخاب فایل PDF الزامی است.',
        FILE_TOO_LARGE: 'حجم فایل انتخاب‌شده بیش از حد مجاز (۲۰ مگابایت) است.',
        INVALID_FILE_TYPE: 'تنها فایل‌های معتبر PDF با امضای استاندارد (%PDF) قابل بارگذاری هستند.',
        ATTACHMENT_NOT_FOUND: 'فایل پیوست موردنظر یافت نشد.',
        FILE_MISSING_ON_DISK: 'فایل فیزیکی پیوست روی سرور یافت نشد.',
        ATTACHMENT_FILE_MISSING: 'فایل فیزیکی پیوست روی سرور یافت نشد.',
        CANNOT_DEACTIVATE_SELF: 'مدیر سامانه نمی‌تواند حساب کاربری خودش را غیرفعال کند.',
        SELF_DEACTIVATION_NOT_ALLOWED: 'مدیر سامانه نمی‌تواند حساب کاربری خودش را غیرفعال کند.',
        LAST_ADMIN_CANNOT_DEACTIVATE: 'امکان غیرفعال‌سازی آخرین مدیر فعال سامانه وجود ندارد.',
        CATEGORY_NOT_FOUND: 'دسته‌بندی موردنظر یافت نشد.',
        DUPLICATE_CATEGORY_SLUG: 'دسته‌بندی دیگری با این نامک (Slug) قبلاً ثبت شده است.',
        DUPLICATE_CATEGORY_NAME: 'دسته‌بندی دیگری با این نام قبلاً ثبت شده است.',
        NO_REPLACEMENT_AVAILABLE: 'امکان حذف تنها دسته‌بندی دارای مقاله وجود ندارد. ابتدا دسته‌بندی جدیدی بسازید.',
        REPLACEMENT_CATEGORY_REQUIRED: 'برای حذف دسته‌بندی دارای مقاله، انتخاب دسته‌بندی جایگزین الزامی است.',
        REPORT_NOT_FOUND: 'گزارش درخواستی یافت نشد.',
        NOTIFICATION_NOT_FOUND: 'اعلان موردنظر یافت نشد.',
        INTERNAL_SERVER_ERROR: 'خطای داخلی سرور رخ داد. لطفاً دوباره تلاش کنید.',
        NETWORK_ERROR: 'ارتباط با سرور برقرار نشد. لطفاً وضعیت اتصال را بررسی کنید.'
    };

    const FIELD_CODES = {
        REQUIRED: 'وارد کردن این فیلد الزامی است.',
        TOO_SHORT: 'مقدار واردشده کوتاه‌تر از حد مجاز است.',
        TOO_LONG: 'مقدار واردشده طولانی‌تر از حد مجاز است.',
        INVALID_FULL_NAME: 'نام کامل باید بین ۳ تا ۱۲۰ کاراکتر باشد.',
        INVALID_EMAIL: 'فرمت نشانی ایمیل معتبر نیست.',
        INVALID_AFFILIATION: 'وابستگی دانشگاهی یا علمی باید بین ۲ تا ۲۰۰ کاراکتر باشد.',
        PASSWORD_MIN_8: 'رمز عبور باید حداقل ۸ کاراکتر باشد.',
        PASSWORD_MIN_LENGTH: 'رمز عبور باید حداقل ۸ کاراکتر باشد.',
        PASSWORD_TOO_SHORT: 'رمز عبور واردشده کوتاه‌تر از حد مجاز است.',
        PASSWORD_MISMATCH: 'رمز عبور و تکرار آن یکسان نیستند.',
        CURRENT_PASSWORD_REQUIRED: 'وارد کردن رمز عبور فعلی الزامی است.',
        INVALID_ARTICLE_TITLE: 'عنوان مقاله باید بین ۳ تا ۳۰۰ کاراکتر باشد.',
        AUTHORS_REQUIRED: 'وارد کردن حداقل یک نویسنده الزامی است.',
        INVALID_PUBLICATION_YEAR: 'سال انتشار باید بین ۱۹۰۰ تا ۲۱۰۰ باشد.',
        INVALID_YEAR: 'سال انتشار باید بین ۱۹۰۰ تا ۲۱۰۰ باشد.',
        INVALID_DOI_FORMAT: 'فرمت شناسه DOI معتبر نیست (باید با 10. شروع شود).',
        INVALID_EXTERNAL_URL: 'فرمت نشانی اینترنتی معتبر نیست (باید با http یا https شروع شود).',
        INVALID_URL: 'فرمت نشانی اینترنتی معتبر نیست (باید با http یا https شروع شود).',
        CATEGORIES_REQUIRED: 'انتخاب حداقل یک دسته‌بندی علمی الزامی است.',
        INVALID_SUMMARY_TITLE: 'عنوان خلاصه باید بین ۲ تا ۲۰۰ کاراکتر باشد.',
        INVALID_SUMMARY_CONTENT: 'متن خلاصه باید حداقل ۵ کاراکتر باشد.',
        NOTE_TEXT_REQUIRED: 'متن یادداشت خصوصی نمی‌تواند خالی باشد.',
        INVALID_PAGE_REFERENCE: 'شماره صفحه ارجاع باید عدد مثبت معتبر باشد.',
        INVALID_USER_ARTICLE_ID: 'شناسه مدخل مطالعه نامعتبر است.',
        INVALID_RECIPIENT_ID: 'شناسه کاربر گیرنده نامعتبر است.',
        COMMENT_TEXT_REQUIRED: 'متن نظر نمی‌تواند خالی باشد.',
        SECTION_TITLE_REQUIRED: 'برای نظر بخش‌محور، عنوان بخش الزامی است.',
        SECTION_PAGE_REQUIRED: 'برای نظر بخش‌محور، شماره صفحه معتبر الزامی است.',
        PAGE_NUMBER_REQUIRED: 'برای نظر بخش‌محور، شماره صفحه معتبر الزامی است.',
        INVALID_SCORE_RANGE: 'امتیاز هر معیار باید عددی بین ۱ تا ۵ باشد.',
        INVALID_RANGE: 'مقدار واردشده خارج از بازه مجاز است.',
        INVALID_CATEGORY_NAME: 'نام دسته‌بندی باید بین ۲ تا ۱۰۰ کاراکتر باشد.',
        INVALID_CATEGORY_SLUG: 'نامک (Slug) باید تنها شامل حروف کوچک انگلیسی، عدد و خط تیره باشد.',
        INVALID_SLUG: 'نامک باید تنها شامل حروف کوچک انگلیسی، عدد و خط تیره باشد.',
        INVALID_CATEGORY_DESCRIPTION: 'توضیحات دسته‌بندی بیش از حد مجاز طولانی است.',
        FILE_REQUIRED: 'انتخاب فایل PDF الزامی است.',
        FILE_TOO_LARGE: 'حجم فایل انتخاب‌شده بیش از حد مجاز (۲۰ مگابایت) است.',
        INVALID_FILE_EXTENSION: 'پسوند فایل باید .pdf باشد.',
        INVALID_CONTENT_TYPE: 'نوع محتوای فایل باید application/pdf باشد.',
        INVALID_PDF_MAGIC_BYTES: 'فایل انتخاب‌شده یک PDF معتبر نیست (امضای %PDF نامعتبر است).',
        MIN_ONE_REQUIRED: 'انتخاب یا ورود حداقل یک مورد الزامی است.',
        INVALID_VALUE: 'مقدار واردشده نامعتبر است.'
    };

    const AUDIT_ACTIONS = {
        LOGIN_FAILED: 'تلاش ناموفق برای ورود',
        PASSWORD_CHANGED: 'تغییر رمز عبور حساب',
        SHARE_CREATED: 'ایجاد اشتراک‌گذاری مقاله',
        SHARE_REVOKED: 'لغو اشتراک‌گذاری مقاله',
        PDF_UPLOADED: 'بارگذاری فایل PDF',
        PDF_UPLOAD_REJECTED: 'رد بارگذاری فایل نامعتبر',
        USER_STATUS_TOGGLED: 'تغییر وضعیت فعال/غیرفعال کاربر',
        CATEGORY_DELETED: 'حذف دسته‌بندی علمی',
        SYSTEM_RESET: 'بازنشانی داده‌های نمایشی سامانه'
    };

    function translateError(code, fallbackMessage) {
        if (code && ERROR_CODES[code]) return ERROR_CODES[code];
        return fallbackMessage || ERROR_CODES.INTERNAL_SERVER_ERROR;
    }

    function translateFieldError(code) {
        if (!code) return '';
        return FIELD_CODES[code] || ERROR_CODES[code] || code;
    }

    function formatAuditAction(code) {
        if (!code) return 'رویداد سامانه';
        return AUDIT_ACTIONS[code] || code;
    }

    function formatNotification(n) {
        if (!n) return { title: 'اعلان جدید', body: '' };
        const actor = n.actorName || 'کاربر سامانه';
        const subject = n.subjectTitle || '';

        switch (n.code) {
            case 'NOTIF_NEW_SHARE':
                return {
                    title: `اشتراک‌گذاری جدید از ${actor}`,
                    body: `${actor} مقاله «${subject}» را با شما به اشتراک گذاشت.`
                };
            case 'NOTIF_NEW_COMMENT':
                return {
                    title: `نظر علمی جدید از ${actor}`,
                    body: `${actor} روی مقاله «${subject}» نظر جدیدی ثبت کرد.`
                };
            case 'NOTIF_NEW_REVIEW':
                return {
                    title: 'ارزیابی سه‌معیاره ثبت شد',
                    body: `${actor} ارزیابی ساختاریافته برای «${subject}» ثبت کرد.`
                };
            case 'NOTIF_PASSWORD_CHANGED':
                return {
                    title: 'رمز عبور حساب تغییر یافت',
                    body: 'رمز عبور حساب کاربری شما با موفقیت در سرور به‌روزرسانی شد.'
                };
            case 'NOTIF_WEEKLY_REPORT':
                return {
                    title: 'گزارش تحلیلی سامانه آماده است',
                    body: 'شاخص‌های تجمیعی مقالات، مطالعه و تعاملات علمی در پنل گزارش‌ها به‌روزرسانی شد.'
                };
            default:
                return {
                    title: 'اعلان سامانه هم‌خوان',
                    body: subject ? `${actor}: ${subject}` : actor
                };
        }
    }

    window.HamkhanMessages = {
        ERROR_CODES,
        FIELD_CODES,
        AUDIT_ACTIONS,
        translateError,
        translateFieldError,
        formatAuditAction,
        formatNotification
    };
})();
