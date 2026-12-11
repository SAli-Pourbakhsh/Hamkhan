# نقشه اتصال فرانت‌اند به بک‌اند (Backend Integration Map — Phase 3+)

این سند مسیر اتصال مستقیم نسخه Frontend فاز دوم (`Hamkhan.Frontend`) به لایه‌های **Application Services**، **Entity Framework Core**، **SQL Server** و **ASP.NET Core Identity** را در فازهای سوم تا پنجم بدون نیاز به بازنویسی رابط کاربری مشخص می‌کند.

---

## ۱. اصل معماری بدون بازنویسی

در فاز دوم، کل تعامل با داده‌ها در یک لایه واحد (`wwwroot/js/services/mock-data-service.js`) و احراز هویت شبیه‌سازی‌شده در `wwwroot/js/mock-auth.js` متمرکز شده است. در نتیجه، برای اتصال به Backend واقعی در فازهای بعدی:
- ساختار ۱۷ ویوی Razor (`Views/**/*.cshtml`) و CSS طراحی‌شده حفظ می‌شوند.
- `PageController.cs` به کنترلرهای دامنه (`AccountController`, `ResearcherController`, `SharingController`, `ProfileController`, `AdminController`) تفکیک می‌شود.
- متدهای `MockDataService` جای خود را به `fetch('/api/...')` یا ارسال مستقیم فرم‌های MVC با `[ValidateAntiForgeryToken]` می‌دهند.

---

## ۲. جدول نگاشت سرویس‌های فعلی به لایه Backend آینده

| ماژول فعلی (فاز ۲) | جایگزین در فاز ۳+ (Backend) | مسیر پیشنهادی Endpoint | الزام امنیتی و کسب‌وکار |
|---|---|---|---|
| `MockAuth.loginWithPassword` / `registerUser` | `ASP.NET Core Identity` (`SignInManager`, `UserManager`) | `POST /Account/Login`, `POST /Account/Register` | هش PBKDF2/Argon2، کوکی HttpOnly، حذف `localStorage` رمزها |
| `MockAuth.changePassword` | `UserManager.ChangePasswordAsync` | `POST /Profile/ChangePassword` | بررسی رمز فعلی سمت سرور و ابطال سشن‌های قبلی |
| `MockDataService.getArticles` / `saveArticle` | `ArticleService` + `ApplicationDbContext.Articles` | `GET /api/articles`, `POST/PUT /api/articles` | قید `UNIQUE` روی `DOI` در SQL Server، بررسی تشابه بدون DOI |
| `MockDataService.getUserArticles` / `updateReadingStatus` | `ReadingListService` + `UserArticles` | `GET/POST/PATCH/DELETE /api/reading-list` | ماشین حالت وضعیت مطالعه و منع حذف `Article` هنگام حذف `UserArticle` |
| `MockDataService.getPersonalNotes` / `addPersonalNote` | `PersonalNoteService` | `GET/POST/DELETE /api/notes/{userArticleId}` | فیلتر اجباری `UserId == CurrentUserId` (ممنوعیت دسترسی گیرنده و ادمین) |
| `MockDataService.createShare` / `revokeShare` | `SharingService` + `IAuthorizationService` | `POST /api/shares`, `POST /api/shares/{id}/revoke` | ۵ مجوز Opt-In، منع خوداشتراکی و اشتراک تکراری فعال، حفظ نظرات |
| `MockDataService.addComment` / `upsertReview` | `FeedbackService` | `POST /api/shares/{id}/comments`, `POST /api/shares/{id}/review` | محدودیت ویرایش/حذف به نویسنده نظر، قید `UNIQUE(ArticleShareId)` روی `Reviews` |
| `MockDataService.deleteCategory` | `AdminCategoryService` (`[Authorize(Roles="Administrator")]`) | `DELETE /api/admin/categories/{id}?replacementId=...` | اجرای تراکنش `BeginTransactionAsync` جهت انتقال `ArticleCategories` و حذف امن |
| `HamkhanNotifications` | `NotificationService` + جدول `Notifications` | `GET /api/notifications`, `POST /api/notifications/read-all` | ذخیره اعلان‌ها در دیتابیس و ارسال آنی (در صورت نیاز با SignalR) |
| اعتبارسنجی PDF در `validation.js` | `FileStorageService` | `POST /api/attachments` | محدودیت ۲۰MB، بررسی Magic Bytes (`%PDF-`)، نام‌گذاری GUID |

---

## ۳. نقشه لایه‌های معماری Layered Monolith در فازهای بعدی

```text
Hamkhan.Web (ASP.NET Core MVC — .NET 10)
 ├── Controllers/          → دریافت درخواست‌ها، کنترل [Authorize] و CSRF
 ├── Views/                → ۱۷ ویوی Razor موجود از فاز دوم
 ├── wwwroot/              → CSS، لوگوهای SVG و JS متصل به Endpointها
 ├── Services/             → منطق کسب‌وکار (ReadingList, Sharing, Feedback, Admin)
 ├── Data/                 → ApplicationDbContext (EF Core) و Migrations
 └── Domain/Entities/      → ۱۱ موجودیت هم‌نام با قرارداد JSON فاز دوم
```

## ۴. چک‌لیست مهاجرت گام‌به‌گام به فاز ۳

1. ایجاد `ApplicationDbContext` و نگاشت ۱۱ موجودیت با Fluent API مطابق کلیدهای `hamkhan.schema.json`.
2. پیکربندی `ASP.NET Core Identity` با دو نقش `Researcher` و `Administrator` و بذرپاشی (`DbSeeder`) از روی `hamkhan.seed.json`.
3. جایگزینی فراخوانی‌های `MockDataService` در اسکریپت‌های `wwwroot/js/pages/*.js` با فراخوانی‌های `async fetch` به کنترلرهای سرور.
4. حذف کامل کلیدهای آزمایشی `localStorage` پس از فعال‌شدن پایگاه داده SQL Server.
