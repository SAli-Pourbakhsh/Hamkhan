<div align="center" dir="rtl">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="wwwroot/assets/brand/logo-fa-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="wwwroot/assets/brand/logo-fa-light.svg" />
  <img src="wwwroot/assets/brand/logo-fa-light.svg" alt="لوگوی سامانه هم‌خوان (HAMKHAN)" width="220" />
</picture>

# هم‌خوان (HAMKHAN)

**سامانه تحت وب مدیریت مطالعه، خلاصه‌نویسی ساختاریافته، یادداشت‌برداری محرمانه و هم‌اندیشی کنترل‌شده پیرامون مقالات علمی**<br />
*فاز سوم: طراحی و پیاده‌سازی منطق کسب‌وکار (`Business Logic`) روی `ASP.NET Core MVC`*

<p align="center">
  <img src="https://img.shields.io/badge/.NET-10_LTS-0C1829?style=for-the-badge&logo=dotnet&logoColor=2DD4BF" alt=".NET 10 LTS" />
  <img src="https://img.shields.io/badge/ASP.NET_Core-MVC-0D6E6E?style=for-the-badge&logo=dotnet&logoColor=FFFFFF" alt="ASP.NET Core MVC" />
  <img src="https://img.shields.io/badge/Phase_3-Complete-166534?style=for-the-badge" alt="Phase 3 Complete" />
  <img src="https://img.shields.io/badge/REST_API-59_Endpoints-1D4ED8?style=for-the-badge" alt="59 API Endpoints" />
  <img src="https://img.shields.io/badge/Tests-35%2F35_Passing-166534?style=for-the-badge" alt="35 of 35 Tests Passing" />
  <img src="https://img.shields.io/badge/Extra_NuGet-Zero-0C1829?style=for-the-badge" alt="Zero Extra NuGet" />
  <img src="https://img.shields.io/badge/CSS3-Custom_RTL-0D6E6E?style=for-the-badge&logo=css3&logoColor=2DD4BF" alt="Custom RTL CSS3" />
</p>

<p align="center">
  <a href="#ویژگیهای-کلیدی-و-قابلیتهای-امتیازی">ویژگی‌ها</a> •
  <a href="#پیشنمایش-تصویری-سامانه">پیش‌نمایش</a> •
  <a href="#معماری-فناوریها-و-ساختار-پوشهها">معماری</a> •
  <a href="#پیشنیازها-و-راهنمای-اجرای-محلی">اجرا روی سیستم</a> •
  <a href="#حسابهای-آزمایشی">حساب‌های آزمایشی</a> •
  <a href="#اجرای-آزمونهای-خودکار-tc-01tc-35">آزمون خودکار</a> •
  <a href="#مرجع-فشرده-rest-api-59-endpoint-و-قوانین-کسبوکار">ساختار API</a>
</p>

<img src="Screenshots/01-landing-dark.png" alt="صفحه فرود سامانه هم‌خوان در تم تاریک" width="100%" />

*صفحه فرود سامانه هم‌خوان (`PG-01`) با تم تاریک، چیدمان تمام‌راست‌چین (`RTL`) و اتصال مستقیم به سرویس‌های زنده فاز سوم*

</div>

<div dir="rtl">

## معرفی پروژه و نقشه راه فازها

**هم‌خوان (`HAMKHAN`)** یک بستر پژوهشی تحت وب برای سازمان‌دهی مطالعه مقالات علمی، پیگیری پیشرفت مطالعه، نگارش خلاصه ساختاری و یادداشت‌های کاملاً خصوصی، بارگذاری امن فایل‌های `PDF` و اشتراک‌گذاری کنترل‌شده با پژوهشگران همکار است.

در **فاز سوم**، تمامی داده‌های ایستای سمت کلاینت حذف شده و هر ۱۷ صفحه `Razor` (`PG-01..PG-17`) از طریق `wwwroot/js/services/api-service.js` به **۵۹ نقطه پایانی `REST API`** و **۱۰ سرویس مستقل از HTTP** در `ASP.NET Core MVC` متصل شده‌اند. مطابق مرزبندی رسمی فاز سوم، پیاده‌سازی بدون پایگاه‌داده رابطه‌ای، `Entity Framework Core` یا `ASP.NET Core Identity` انجام شده و قرارداد داده `JSON` نسخه `1.0.0` به‌صورت کامل حفظ گردیده است تا انتقال به فاز چهارم صرفاً با جایگزینی ۸ ریپازیتوری انجام شود.

| فاز | عنوان و محدوده اصلی | وضعیت |
| :--- | :--- | :---: |
| **فاز ۱** | تحلیل نیازمندی‌ها (`UC-01..UC-05`، `FR-01..FR-22`، `BR-01..BR-20`) و مدل دامنه | ✅ تکمیل‌شده |
| **فاز ۲** | طراحی ۱۷ صفحه `Razor` واکنش‌گرا، `CSS3` سفارشی (`RTL`) و قرارداد قفل‌شده `JSON v1.0.0` | ✅ تکمیل‌شده |
| **فاز ۳** | پیاده‌سازی منطق کسب‌وکار (`Business Logic`)، `59 Endpoint API`، اعتبارسنجی دولایه و `35` تست خودکار | ✅ تکمیل‌شده |
| **فاز ۴** | لایه پایگاه‌داده رابطه‌ای (`EF Core`) و احراز هویت `ASP.NET Core Identity` | ⏳ در صف اجرا |
| **فاز ۵** | تکمیل نهایی، بهینه‌سازی و استقرار | ⏳ در صف اجرا |

---

## ویژگی‌های کلیدی و قابلیت‌های امتیازی

### 📚 هسته مطالعه و پژوهشگر
- **کاوشگر و مدیریت مقالات (`PG-06..PG-08`):** جست‌وجوی متنی، فیلتر ترکیبی دسته‌بندی و سال انتشار، صفحه‌بندی سمت سرور (`NFR-05`)، بررسی یکتایی `DOI` (`BR-03`) و هشدار تشابه عنوان/نویسنده (`BR-04`).
- **ماشین حالت مطالعه (`BR-07`):** تفکیک مقاله مرجع (`Article`) از فهرست مطالعه شخصی (`UserArticle`)، ثبت خودکار با وضعیت `TO_READ` (`BR-05/06`)، منع پرش مستقیم `TO_READ -> COMPLETED` با کد `400 INVALID_STATUS_TRANSITION` و تنظیم خودکار `CompletedAt`.
- **فضای کار مطالعه (`PG-09`):** ثبت حداکثر یک خلاصه ساختاری برای هر `UserArticle` (`BR-08`) و مدیریت یادداشت‌های شخصی با محرمانگی مطلق (`BR-09`).
- **حذف امن فهرست شخصی (`BR-18`):** حذف یک رکورد از `UserArticle` بدون آسیب به مقاله مرجع مشترک در سامانه.

### 🤝 اشتراک‌گذاری ۵ مجوزه و بازخورد علمی
- **کنترل دسترسی ریزدانه (`BR-10..BR-12`):** اشتراک‌گذاری با ۵ پرچم اختیاری `canViewMetadata`، `canViewArticleFile`، `canViewSummary`، `canComment` و `canViewReadingProgress` همراه با منع اشتراک با خود (`SELF_SHARE_NOT_ALLOWED`)، منع اشتراک فعال تکراری (`409`) و حذف مدیران از فهرست گیرندگان (`400 RECIPIENT_INVALID_ROLE`).
- **لغو دسترسی با حفظ تاریخچه (`BR-13/14`):** لغو آنی اشتراک (`PUT /api/shares/{shareId}/revoke`)، مسدودسازی ثبت دیدگاه جدید (`403 SHARE_REVOKED`) و حفظ خواندنی دیدگاه‌ها و ارزیابی‌های پیشین.
- **دیدگاه و ارزیابی ۳ معیاره (`BR-15..BR-17`):** ثبت دیدگاه عمومی و بخشی (الزام عنوان بخش و شماره صفحه در دیدگاه بخشی) و حداکثر یک ارزیابی ۳ معیاره (ارتباط، شفافیت، روش‌شناسی از `1` تا `5`) با محاسبه میانگین کل در سرور.

### 🔐 امنیت، حریم خصوصی و پنل مدیریت
- **حریم خصوصی مطلق (`BR-09`، `BR-19`):** یادداشت‌های شخصی (`PersonalNotes`) در اشتراک‌گذاری، پنل مدیریت و خروجی `GET /api/system/export` هرگز افشا نمی‌شوند و دسترسی غیرمالک با `403 FORBIDDEN_PRIVATE_NOTE` مسدود می‌شود.
- **بارگذاری امن `PDF` (`BR-20`):** بررسی پسوند `.pdf`، نوع `application/pdf`، سقف حجم `20MB` و امضای باینری `%PDF` (`Magic Bytes`) پیش از ذخیره با نام امن `{guid}.pdf` در `App_Data/Uploads/` و کنترل مجوز هنگام دانلود.
- **پنل مدیریت و ۵ گزارش (`PG-14..PG-17`):** مدیریت کاربران با منع غیرفعال‌سازی خود مدیر (`CANNOT_DEACTIVATE_SELF`)، حذف ایمن دسته‌بندی با انتقال مقالات به دسته جایگزین و حفظ `assignedAt`، و تولید ۵ گزارش مدیریتی `RPT-01..RPT-05`.

### ✨ ۳ قابلیت امتیازی پیاده‌سازی‌شده در فاز ۳
1. **سرآیندهای امنیتی HTTP (`SecurityHeadersMiddleware`):** تزریق خودکار `X-Content-Type-Options: nosniff`، `X-Frame-Options: DENY` و `Referrer-Policy` در تمام پاسخ‌ها (`TC-28`).
2. **خروجی استاندارد `CSV` گزارش‌های مدیریتی:** مسیر `GET /api/admin/reports/{reportCode}/export` برای `RPT-01..RPT-05` با رمزگذاری `UTF-8 BOM` سازگار با Excel فارسی (`TC-29`).
3. **سامانه ممیزی عملیاتی حافظ حریم خصوصی (`AuditLogStore`):** ثبت ۲۰۰ رویداد کلیدی اخیر (`LOGIN_FAILED`، `PASSWORD_CHANGED`، `SHARE_CREATED`، `SHARE_REVOKED`، `PDF_UPLOADED`، `PDF_UPLOAD_REJECTED`، `USER_STATUS_TOGGLED`، `CATEGORY_DELETED`، `SYSTEM_RESET`) در `App_Data/audit.runtime.json` بدون ذخیره متن یادداشت‌ها یا خلاصه‌ها (`TC-30`).

---

## پیش‌نمایش تصویری سامانه

### مقایسه تم تاریک و روشن — داشبورد پژوهشگر (`PG-04`)

<table>
  <tr>
    <td align="center" width="50%">
      <img src="Screenshots/03-dashboard-dark.png" alt="داشبورد پژوهشگر در تم تاریک" width="100%" />
      <br />
      <sub><b>تم تاریک (Dark Mode)</b> — داشبورد پژوهشگر (<code>PG-04</code>)</sub>
    </td>
    <td align="center" width="50%">
      <img src="Screenshots/04-dashboard-light.png" alt="داشبورد پژوهشگر در تم روشن" width="100%" />
      <br />
      <sub><b>تم روشن (Light Mode)</b> — داشبورد پژوهشگر (<code>PG-04</code>)</sub>
    </td>
  </tr>
</table>

### نماهای کلیدی عملیاتی سامانه

<table>
  <tr>
    <td align="center" width="50%">
      <img src="Screenshots/05-explorer-search-dark.png" alt="کاوشگر مقالات با جستجو و فیلتر" width="100%" />
      <br />
      <sub><b>کاوشگر مقالات (<code>PG-06</code>)</b> — جست‌وجو، فیلتر و صفحه‌بندی سمت سرور</sub>
    </td>
    <td align="center" width="50%">
      <img src="Screenshots/07-workspace-dark.png" alt="فضای کار مطالعه، خلاصه و یادداشت خصوصی" width="100%" />
      <br />
      <sub><b>فضای کار مطالعه (<code>PG-09</code>)</b> — وضعیت مطالعه، خلاصه ساختاری و یادداشت محرمانه</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="Screenshots/08-manage-shares-dark.png" alt="مدیریت اشتراک‌گذاری ۵ مجوزه" width="100%" />
      <br />
      <sub><b>مدیریت اشتراک‌گذاری‌ها (<code>PG-10</code>)</b> — کنترل ۵ سطح مجوز و لغو آنی دسترسی</sub>
    </td>
    <td align="center" width="50%">
      <img src="Screenshots/10-admin-overview-audit-dark.png" alt="نمای کلی پنل مدیریت و گزارش ممیزی" width="100%" />
      <br />
      <sub><b>پنل مدیریت و ممیزی (<code>PG-14</code>)</b> — شاخص‌های کلان و جدول <code>Audit Log</code></sub>
    </td>
  </tr>
</table>

<details>
<summary><b>مشاهده سایر نماهای سامانه (ورود، بازخورد، گزارش‌ها و نمای موبایل ۳۹۰px)</b></summary>

<table>
  <tr>
    <td align="center" width="50%">
      <img src="Screenshots/02-login-dark.png" alt="صفحه ورود و انتخاب سریع حساب آزمایشی" width="100%" />
      <br />
      <sub><b>صفحه ورود (<code>PG-03</code>)</b> — احراز هویت با کوکی <code>HttpOnly</code> و ورود سریع آزمایشی</sub>
    </td>
    <td align="center" width="50%">
      <img src="Screenshots/09-feedback-review-dark.png" alt="صفحه دیدگاه‌ها و ارزیابی ۳ معیاره" width="100%" />
      <br />
      <sub><b>بازخورد و ارزیابی (<code>PG-12</code>)</b> — دیدگاه‌های عمومی/بخشی و ارزیابی ۳ معیاره</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="Screenshots/11-admin-reports-csv-dark.png" alt="گزارش‌های مدیریتی و خروجی CSV" width="100%" />
      <br />
      <sub><b>گزارش‌های مدیریتی (<code>PG-17</code>)</b> — گزارش‌های <code>RPT-01..RPT-05</code> و خروجی <code>CSV</code></sub>
    </td>
    <td align="center" width="50%">
      <img src="Screenshots/12-mobile-dashboard-390.png" alt="نمای واکنش‌گرای موبایل ۳۹۰ پیکسل" width="300" />
      <br />
      <sub><b>نمای موبایل (<code>390px</code>)</b> — واکنش‌گرایی کامل بدون سرریز افقی</sub>
    </td>
  </tr>
</table>

</details>

---

## معماری، فناوری‌ها و ساختار پوشه‌ها

پروژه با الگوی **تک‌پارچه لایه‌ای (`Layered Monolith`)** طراحی شده است. تمامی پاسخ‌های سرور از قرارداد یکپارچه `ApiResponse<T>` با فیلدهای `success`، `code`، `message`، `data`، `fieldErrors` و `traceId` پیروی می‌کنند و کلیدهای انگلیسی خطا در کلاینت توسط `wwwroot/js/messages.js` (`102` کلید پیام) به پیام‌های فارسی تبدیل می‌شوند.

| لایه / مؤلفه | فناوری و آمار واقعی استخراج‌شده از کدبیس |
| :--- | :--- |
| **پلتفرم و چارچوب** | `ASP.NET Core MVC` روی `.NET 10 LTS` — **۰ پکیج `NuGet` اضافه** و **۰ خطا/هشدار بیلد** |
| **کدبیس سمت سرور** | `65` فایل `.cs`: `10` کنترلر API (`59 Endpoint`) + `ApiControllerBase`، `PageController` (`17` صفحه)، `4` میانه‌افزار، `7` اعتبارسنج (`Validators.cs`)، `10` سرویس و `8` ریپازیتوری `JSON` |
| **رابط کاربری** | `17` نمای `Razor` (`PG-01..PG-17`)، `5` فایل `CSS3` سفارشی (`RTL` — مستقل از فریم‌ورک‌های آماده) و `14` ماژول `Vanilla JS` |
| **نشست و امنیت** | کوکی `HttpOnly` با نام `hamkhan_session_uid` + سرآیند تست `X-Demo-User-Id` و فیلترهای `[RequireAuth]` و `[RequireRole(UserRole.Administrator)]` |
| **لایه داده موقت** | `JsonDataStore` (`SemaphoreSlim` + نوشتن اتمیک `.tmp`)، `DemoPasswordStore`، `AuditLogStore` و ۸ ریپازیتوری (`JsonUserRepository`، `JsonCategoryRepository`، `JsonArticleRepository`، `JsonReadingListRepository`، `JsonShareRepository`، `JsonFeedbackRepository`، `JsonAttachmentRepository`، `JsonNotificationRepository`) |

### زنجیره اجرای Middleware در `Program.cs`

<div dir="ltr">

```text
Request -> ExceptionHandlingMiddleware -> RequestLoggingMiddleware -> SecurityHeadersMiddleware
        -> UseStaticFiles -> UseRouting -> UserContextMiddleware (hamkhan_session_uid / X-Demo-User-Id)
        -> [RequireAuth] / [RequireRole] -> API / MVC Controllers -> Services -> Repositories -> Stores
```

</div>

### لایه داده موقت و همگام‌سازی `JSON`
در اولین اجرا، `JsonDataStore` فایل اولیه `wwwroot/data/hamkhan.seed.json` (قرارداد قفل‌شده `schemaVersion: "1.0.0"` شامل `11` مجموعه داده) را به `App_Data/hamkhan.runtime.json` منتقل کرده و ۵ فایل `PDF` نمونه معتبر را در `App_Data/Uploads/` می‌سازد. تمامی نوشتن‌ها با قفل `SemaphoreSlim(1,1)` و جایگزینی اتمیک فایل موقت `.tmp` انجام می‌شوند. فایل‌های مکمل زمان اجرا شامل `App_Data/notifications.runtime.json`، `App_Data/audit.runtime.json` و `App_Data/demo-passwords.json` هستند.

<details>
<summary><b>مشاهده ساختار پوشه‌های پروژه (<code>Hamkhan/</code>)</b></summary>

<div dir="ltr">

```text
Hamkhan/
├── Hamkhan.csproj
├── Program.cs
├── App_Data/                       # فایل‌های runtime JSON و پوشه Uploads/ (ایجاد خودکار هنگام اجرا)
├── Contracts/                      # ApiResponse<T> و قراردادهای Request/Response (Auth, Articles, ...)
├── Controllers/
│   ├── PageController.cs           # نگاشت ۱۷ صفحه Razor (PG-01..PG-17)
│   └── Api/                        # ۱۰ کنترلر REST API (59 Endpoint) + ApiControllerBase.cs
├── Data/
│   ├── JsonDataStore.cs            # ذخیره نخ‌امن JSON با SemaphoreSlim و انتقال اتمیک .tmp
│   ├── DemoPasswordStore.cs        # مدیریت رمزهای عبور آزمایشی در فاز ۳
│   ├── AuditLogStore.cs            # ثبت ۲۰۰ رویداد آخر ممیزی عملیاتی
│   ├── Interfaces/                 # IHamkhanDataStore, IAuditLogStore, IRepositories
│   └── Repositories/               # JsonRepositories.cs (۸ ریپازیتوری آماده جایگزینی در فاز ۴)
├── Domain/
│   ├── Entities/                   # ۱۴ موجودیت دامنه (Article, UserArticle, ArticleShare, ...)
│   └── Enums/                      # UserRole, ReadingStatus, PersonalPriority
├── Middleware/                     # ExceptionHandling, RequestLogging, SecurityHeaders, UserContext
├── Security/                       # CurrentUserContext, RequireAuthAttribute, RequireRoleAttribute
├── Services/
│   ├── Interfaces/                 # IServiceInterfaces.cs
│   └── Implementations/            # ۱۰ سرویس مستقل از HTTP (AuthService, ArticleService, ...)
├── Validators/
│   └── Validators.cs               # ۷ کلاس اعتبارسنج Singleton (شامل بررسی %PDF Magic Bytes)
├── Views/                          # ۱۷ صفحه Razor + لایه‌های مشترک (_Layout.cshtml)
├── wwwroot/
│   ├── assets/                     # لوگوی برند (dark/light)، جلد مقالات و تصویرسازی
│   ├── css/                        # variables.css, app.css, components.css, pages.css, responsive.css
│   ├── data/hamkhan.seed.json      # داده اولیه قفل‌شده (schemaVersion: 1.0.0)
│   └── js/                         # api-service.js, messages.js (102 کلید), validation.js و اسکریپت صفحات
├── Screenshots/                    # اسکرین‌شات‌های باکیفیت صفحات سامانه
└── tests/
    ├── verify_phase3.ps1           # مجموعه ۳۵ آزمون خودکار سرتاسری (TC-01..TC-35)
    ├── phase3-api-tests.http       # درخواست‌های آماده REST Client
    └── capture_screenshots.mjs     # اسکریپت اختیاری عکس‌برداری خودکار مرورگر
```

</div>

</details>

---

## پیش‌نیازها و راهنمای اجرای محلی

### پیش‌نیازها
- **الزامی:** `.NET 10 SDK` (نسخه `10.0` یا بالاتر)
- **اختیاری (صرفاً برای اجرای اسکریپت عکس‌برداری مرورگر):** `Node.js 22+` و مرورگر `Google Chrome` یا `Microsoft Edge`

### گام‌های بیلد و اجرا

<div dir="ltr">

```bash
# 1. Clone repository and enter project root
git clone https://github.com/SAli-Pourbakhsh/Hamkhan.git
cd Hamkhan

# 2. Restore dependencies and build (0 Warning / 0 Error)
dotnet restore Hamkhan.csproj
dotnet build Hamkhan.csproj

# 3. Run local server on default port 5000
dotnet run --project Hamkhan.csproj
```

</div>

پس از اجرا، سامانه در نشانی `http://localhost:5000` در دسترس است. در هر زمان می‌توانید از دکمه **«بازنشانی دمو»** در رابط کاربری (یا مسیر `POST /api/system/reset` در حالت ورود) برای بازگردانی داده‌های زمان اجرا به وضعیت اولیه `seed` استفاده کنید.

---

## حساب‌های آزمایشی

۶ حساب آزمایشی پیش‌فرض در `wwwroot/data/hamkhan.seed.json` تعریف شده‌اند. رمز عبور اولیه همه حساب‌ها **`Hamkhan@1234`** است و در صفحه ورود (`PG-03`) کارت‌های ورود سریع نیز برای آزمایش سریع نقش‌های پژوهشگر، مدیر و حساب غیرفعال تعبیه شده است:

| شناسه | نام و نام خانوادگی | ایمیل آزمایشی | نقش | وضعیت | رمز عبور پیش‌فرض |
| :---: | :--- | :--- | :---: | :---: | :---: |
| `1` | امیررضا کاظمی | `amirreza.kazemi@example.com` | `Researcher` | فعال | `Hamkhan@1234` |
| `2` | مهدی نادری | `mehdi.naderi@example.com` | `Administrator` | فعال | `Hamkhan@1234` |
| `3` | رضا حسینی | `reza.hosseini@example.com` | `Researcher` | فعال | `Hamkhan@1234` |
| `4` | سارا رضایی‌نژاد | `sara.rezaei@example.com` | `Researcher` | فعال | `Hamkhan@1234` |
| `5` | امیرحسین مرادی | `amir.moradi@example.com` | `Researcher` | فعال | `Hamkhan@1234` |
| `6` | نیلوفر حیدری | `niloofar.heidari@example.com` | `Researcher` | غیرفعال (`BR-02`) | `Hamkhan@1234` |

---

## اجرای آزمون‌های خودکار (`TC-01..TC-35`)

در حالی که سرور روی `http://localhost:5000` در حال اجراست، در یک ترمینال دوم اسکریپت `tests/verify_phase3.ps1` را اجرا کنید:

<div dir="ltr">

```powershell
# Windows PowerShell 5.1
powershell -ExecutionPolicy Bypass -File .\tests\verify_phase3.ps1 -BaseUrl "http://localhost:5000"

# PowerShell 7+ (Cross-Platform)
pwsh ./tests/verify_phase3.ps1 -BaseUrl "http://localhost:5000"
```

</div>

نتیجه تأییدشده نسخه نهایی: **`35 Passed / 0 Failed`** — شامل پوشش کامل احراز هویت، حساب غیرفعال (`BR-02`)، قوانین `BR-01..BR-20`، بررسی `Magic Bytes` فایل `PDF`، سرآیندهای امنیتی (`TC-28`)، خروجی `CSV` گزارش‌ها (`TC-29`)، گزارش ممیزی (`TC-30`)، فیلترهای جست‌وجو (`TC-31/32`)، تغییر رمز عبور با `currentPassword` (`TC-33`)، منع اشتراک با مدیر (`TC-34`) و بازنشانی امن سامانه (`TC-35`).

> برای بازتولید خودکار اسکرین‌شات‌های صفحات در `Screenshots/` نیز می‌توانید به‌صورت اختیاری دستور `node ./tests/capture_screenshots.mjs --base-url http://localhost:5000` را اجرا کنید.

---

## مرجع فشرده REST API (59 Endpoint) و قوانین کسب‌وکار

تمامی ۵۹ نقطه پایانی در ۱۰ کنترلر سازمان‌دهی شده‌اند (`5 Public`، `42 Auth` و `12 Admin`):

| کنترلر | پیشوند مسیر | تعداد Endpoint | شرح مسئولیت اصلی |
| :--- | :--- | :---: | :--- |
| `AuthApiController` | `/api/auth` | `8` | ورود، ثبت‌نام، خروج، نشست جاری، پروفایل، تغییر رمز و فهرست گیرندگان مجاز |
| `CategoriesApiController` | `/api/categories` | `1` | دریافت دسته‌بندی‌های فعال برای پژوهشگران |
| `ArticlesApiController` | `/api/articles` | `6` | جست‌وجو و صفحه‌بندی، سال‌های انتشار، جزئیات، بررسی تکراری `DOI`، ثبت و ویرایش |
| `ReadingListApiController` | `/api/reading-list` | `11` | فهرست مطالعه، گذار وضعیت (`BR-07`)، حذف شخصی (`BR-18`)، فضای کار، خلاصه (`BR-08`) و یادداشت خصوصی (`BR-09`) |
| `AttachmentsApiController` | `/api/attachments` | `5` | فهرست، بارگذاری امن `PDF` با `%PDF Magic Bytes` (`BR-20`) و دانلود مجوزدار |
| `SharesApiController` | `/api/shares` | `5` | اشتراک‌های ارسالی/دریافتی، جزئیات فیلترشده با ۵ مجوز (`BR-10..12`) و لغو دسترسی (`BR-13/14`) |
| `FeedbackApiController` | `/api/feedback` | `6` | دیدگاه‌های عمومی/بخشی (`BR-15/16`) و ارزیابی ۳ معیاره با میانگین سرور (`BR-17`) |
| `NotificationsApiController` | `/api/notifications` | `3` | دریافت اعلان‌های درون‌سامانه‌ای و علامت‌گذاری خوانده‌شده |
| `AdminApiController` | `/api/admin` | `11` | داشبورد مدیریت، کاربران، دسته‌بندی‌ها و حذف ایمن، گزارش‌های `RPT-01..05`، خروجی `CSV` و `Audit Log` |
| `SystemApiController` | `/api/system` | `3` | سلامت سرویس، بازنشانی امن داده‌های آزمایشی و خروجی `JSON` حافظ حریم خصوصی |

<details>
<summary><b>مشاهده فهرست کامل ۵۹ نقطه پایانی REST API با سطوح دسترسی واقعی (<code>Public</code> / <code>Auth</code> / <code>Admin</code>)</b></summary>

| متد | مسیر Endpoint | سطح دسترسی | توضیح کوتاه |
| :---: | :--- | :---: | :--- |
| `GET` | `/api/auth/me` | `Auth` | دریافت وضعیت نشست و کاربر جاری |
| `POST` | `/api/auth/login` | `Public` | ورود با ایمیل/رمز عبور و تنظیم کوکی `hamkhan_session_uid` |
| `POST` | `/api/auth/demo-login` | `Public` | ورود سریع با حساب‌های آزمایشی |
| `POST` | `/api/auth/register` | `Public` | ثبت‌نام پژوهشگر جدید (`BR-02`) |
| `POST` | `/api/auth/logout` | `Public` | خروج و حذف کوکی نشست |
| `PUT` | `/api/auth/profile` | `Auth` | ویرایش مشخصات پروفایل کاربر |
| `POST` | `/api/auth/change-password` | `Auth` | تغییر رمز عبور با اعتبارسنجی `currentPassword` |
| `GET` | `/api/auth/recipients` | `Auth` | فهرست پژوهشگران فعال مجاز برای اشتراک‌گذاری (بدون مدیر) |
| `GET` | `/api/categories` | `Auth` | دریافت فهرست دسته‌بندی‌های فعال سامانه |
| `GET` | `/api/articles` | `Auth` | جست‌وجو (`query`)، فیلتر و صفحه‌بندی سمت سرور مقالات |
| `GET` | `/api/articles/years` | `Auth` | فهرست سال‌های انتشار برای فیلتر کاوشگر |
| `GET` | `/api/articles/{articleId}` | `Auth` | دریافت جزئیات مقاله مرجع و پیوست‌ها |
| `POST` | `/api/articles/check-duplicate` | `Auth` | بررسی یکتایی `DOI` و تشابه عنوان/نویسنده (`BR-03/04`) |
| `POST` | `/api/articles` | `Auth` | ثبت مقاله جدید و افزودن خودکار به فهرست مطالعه (`BR-05/06`) |
| `PUT` | `/api/articles/{articleId}` | `Auth` | ویرایش فراداده و دسته‌بندی‌های مقاله |
| `GET` | `/api/reading-list` | `Auth` | فهرست مطالعه شخصی پژوهشگر |
| `POST` | `/api/reading-list` | `Auth` | افزودن مقاله موجود به فهرست مطالعه شخصی |
| `PUT` | `/api/reading-list/{userArticleId}/status` | `Auth` | گذار کنترل‌شده وضعیت مطالعه (`BR-07`) |
| `DELETE` | `/api/reading-list/{userArticleId}` | `Auth` | حذف رکورد مطالعه شخصی با حفظ مقاله مرجع (`BR-18`) |
| `GET` | `/api/reading-list/{userArticleId}/workspace` | `Auth` | بارگذاری فضای کار (خلاصه، یادداشت و پیوست‌ها) |
| `PUT` | `/api/reading-list/{userArticleId}/summary` | `Auth` | ایجاد یا ویرایش خلاصه ساختاری (`BR-08`) |
| `DELETE` | `/api/reading-list/{userArticleId}/summary` | `Auth` | حذف خلاصه ساختاری کاربر |
| `GET` | `/api/reading-list/{userArticleId}/notes` | `Auth` | دریافت یادداشت‌های خصوصی صرفاً برای مالک (`BR-09`) |
| `POST` | `/api/reading-list/{userArticleId}/notes` | `Auth` | ایجاد یادداشت خصوصی جدید |
| `PUT` | `/api/reading-list/notes/{noteId}` | `Auth` | ویرایش یادداشت خصوصی توسط مالک |
| `DELETE` | `/api/reading-list/notes/{noteId}` | `Auth` | حذف یادداشت خصوصی توسط مالک |
| `GET` | `/api/attachments/articles/{articleId}` | `Auth` | فهرست فایل‌های `PDF` پیوست‌شده به مقاله |
| `GET` | `/api/attachments/summaries/{summaryId}` | `Auth` | فهرست فایل‌های `PDF` پیوست‌شده به خلاصه |
| `POST` | `/api/attachments/articles/{articleId}` | `Auth` | بارگذاری امن `PDF` مقاله با بررسی `%PDF` (`BR-20`) |
| `POST` | `/api/attachments/summaries/{summaryId}` | `Auth` | بارگذاری امن `PDF` خلاصه با بررسی `%PDF` (`BR-20`) |
| `GET` | `/api/attachments/{attachmentId}/download` | `Auth` | دانلود مجوزدار `PDF` (مالک یا `canViewArticleFile`) |
| `GET` | `/api/shares/owned` | `Auth` | فهرست اشتراک‌گذاری‌های ارسالی مالک |
| `GET` | `/api/shares/received` | `Auth` | فهرست اشتراک‌گذاری‌های دریافتی پژوهشگر |
| `GET` | `/api/shares/{shareId}` | `Auth` | جزئیات اشتراک با فیلتر DTO بر اساس ۵ پرچم مجوز (`BR-11`) |
| `POST` | `/api/shares` | `Auth` | ایجاد اشتراک ۵ مجوزه با گاردهای مالکیت و نقش (`BR-10..12`) |
| `PUT` | `/api/shares/{shareId}/revoke` | `Auth` | لغو دسترسی اشتراک و حفظ خواندنی تاریخچه (`BR-13/14`) |
| `GET` | `/api/feedback/shares/{shareId}/comments` | `Auth` | دریافت دیدگاه‌های عمومی و بخشی اشتراک |
| `POST` | `/api/feedback/shares/{shareId}/comments` | `Auth` | ثبت دیدگاه جدید در صورت فعال بودن اشتراک و `canComment` |
| `PUT` | `/api/feedback/comments/{commentId}` | `Auth` | ویرایش دیدگاه توسط نویسنده |
| `DELETE` | `/api/feedback/comments/{commentId}` | `Auth` | حذف دیدگاه توسط نویسنده |
| `GET` | `/api/feedback/shares/{shareId}/review` | `Auth` | دریافت ارزیابی ۳ معیاره ثبت‌شده |
| `POST` | `/api/feedback/shares/{shareId}/review` | `Auth` | ثبت ارزیابی ۳ معیاره (حداکثر ۱ مورد — `BR-17`) |
| `GET` | `/api/notifications` | `Auth` | دریافت اعلان‌های کاربر و شمارش خوانده‌نشده |
| `PUT` | `/api/notifications/{notificationId}/read` | `Auth` | علامت‌گذاری یک اعلان به‌عنوان خوانده‌شده |
| `PUT` | `/api/notifications/read-all` | `Auth` | علامت‌گذاری تمام اعلان‌ها به‌عنوان خوانده‌شده |
| `GET` | `/api/admin/overview` | `Admin` | آمار کلان داشبورد مدیریت (`BR-19`) |
| `GET` | `/api/admin/users` | `Admin` | فهرست و جست‌وجوی کاربران با `query` و فیلترها |
| `PUT` | `/api/admin/users/{userId}/toggle-active` | `Admin` | تغییر وضعیت فعال/غیرفعال کاربر (منع غیرفعال‌سازی خود) |
| `GET` | `/api/admin/categories` | `Admin` | فهرست کامل دسته‌بندی‌ها با شمارش مقالات |
| `POST` | `/api/admin/categories` | `Admin` | ایجاد دسته‌بندی جدید |
| `PUT` | `/api/admin/categories/{categoryId}` | `Admin` | ویرایش نام و توضیحات دسته‌بندی |
| `PUT` | `/api/admin/categories/{categoryId}/toggle-active` | `Admin` | فعال/غیرفعال‌سازی دسته‌بندی |
| `DELETE` | `/api/admin/categories/{categoryId}` | `Admin` | حذف ایمن دسته‌بندی با انتقال به دسته جایگزین |
| `GET` | `/api/admin/reports/{reportCode}` | `Admin` | تولید ۵ گزارش مدیریتی `RPT-01..RPT-05` |
| `GET` | `/api/admin/reports/{reportCode}/export` | `Admin` | خروجی `CSV` با `UTF-8 BOM` برای `RPT-01..RPT-05` |
| `GET` | `/api/admin/audit-logs` | `Admin` | دریافت ۲۰۰ رویداد آخر ممیزی عملیاتی |
| `GET` | `/api/system/health` | `Public` | بررسی سلامت سرویس و مخزن داده |
| `POST` | `/api/system/reset` | `Auth` | بازنشانی امن داده‌های زمان اجرا به وضعیت `seed` |
| `GET` | `/api/system/export` | `Admin` | خروجی `JSON` سامانه بدون `personalNotes` و `summaries` |

</details>

</div>

---

<div align="center" dir="rtl">

**دانشگاه صنعتی قم — دانشکده مهندسی کامپیوتر** | درس طراحی وب
<br />
<a href="https://github.com/SAli-Pourbakhsh/Hamkhan">مخزن رسمی پروژه در GitHub</a>

</div>
