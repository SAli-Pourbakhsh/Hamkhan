# قرارداد نهایی داده‌های JSON سامانه هم‌خوان (HAMKHAN — Phase 2 Frozen Data Contract)

- **نسخه قرارداد (`schemaVersion`):** `1.0.0`
- **فایل داده نمونه:** `wwwroot/data/hamkhan.seed.json`
- **فایل اسکیما (JSON Schema Draft 2020-12):** `wwwroot/schemas/hamkhan.schema.json`
- **وضعیت اعتبارسنجی:** تأییدشده با `Draft202012Validator` — **۰ خطا**
- **اصل کلیدی فاز دوم:** ساختار این قرارداد در فاز دوم نهایی شده و پایه مدل‌های `Entity Framework Core` و جداول `SQL Server` در فازهای سوم تا پنجم خواهد بود.

---

## ۱. نمای کلی ۱۱ موجودیت اصلی

| # | کلید در JSON | تعداد نمونه فعلی | کلید اصلی (`PK`) | کلیدهای خارجی (`FK`) | نقش در دامنه سامانه |
|---|---|---|---|---|---|
| ۱ | `users` | ۶ | `userId` | — | کاربران سامانه (`Researcher` / `Administrator`) |
| ۲ | `categories` | ۶ | `categoryId` | — | دسته‌بندی‌های موضوعی مقالات علمی |
| ۳ | `articles` | ۱۶ | `articleId` | `createdByUserId → users` | رکورد مرجع و یکتای هر مقاله علمی (جدا از کتابخانه شخصی) |
| ۴ | `articleCategories` | ۲۴ | `(articleId, categoryId)` | `articleId`, `categoryId` | جدول میانی چندبه‌چند مقالات و دسته‌بندی‌ها |
| ۵ | `userArticles` | ۱۵ | `userArticleId` | `userId`, `articleId` | مدخل کتابخانه شخصی هر پژوهشگر و وضعیت مطالعه مستقل او |
| ۶ | `summaries` | ۶ | `summaryId` | `userArticleId → userArticles` | خلاصه ساختاریافته و یافته‌های کلیدی هر مدخل مطالعه |
| ۷ | `personalNotes` | ۶ | `personalNoteId` | `userArticleId → userArticles` | یادداشت‌های **کاملاً محرمانه** پژوهشگر (هرگز به اشتراک گذاشته نمی‌شوند) |
| ۸ | `articleShares` | ۶ | `articleShareId` | `userArticleId`, `recipientUserId` | اشتراک‌گذاری کنترل‌شده با ۵ مجوز مستقل Opt-In |
| ۹ | `comments` | ۶ | `commentId` | `articleShareId`, `authorUserId` | نظرات علمی کلی و بخش‌محور روی اشتراک‌ها |
| ۱۰ | `reviews` | ۳ | `reviewId` | `articleShareId`, `reviewerUserId` | ارزیابی ساختاریافته سه‌معیاره (حداکثر ۱ ارزیابی به ازای هر اشتراک) |
| ۱۱ | `attachments` | ۵ | `attachmentId` | `articleId`, `summaryId`, `uploadedByUserId` | فراداده فایل‌های پیوست PDF (حداکثر ۲۰ مگابایت) |

---

## ۲. مشخصات فیلدها و انواع داده هر موجودیت

### ۲.۱. `users`
- `userId` (`integer`, PK)
- `fullName` (`string`, نام کامل)
- `email` (`string`, ایمیل یکتا — حساب اصلی پژوهشگر: `amirreza.kazemi@example.com`؛ حساب‌های نمونه آزمایشی با دامنه رزروشده `@example.com` مانند `reza.hosseini@example.com` و `mehdi.naderi@example.com`)
- `role` (`enum`: `"Researcher" | "Administrator"`)
- `academicAffiliation` (`string`, وابستگی دانشگاهی/علمی)
- `isActive` (`boolean`)
- `createdAt` (`string`, ISO-8601 UTC)
- *نکته امنیتی:* هیچ رمز عبوری در `hamkhan.seed.json` ذخیره نمی‌شود. رمز عبور دمو صرفاً در `localStorage` (`hamkhan_demo_passwords`) شبیه‌سازی شده و در فاز ۳ با `ASP.NET Core Identity` (`PasswordHash`) جایگزین می‌شود.

### ۲.۲. `categories`
- `categoryId` (`integer`, PK)
- `name` (`string`, نام فارسی یکتا)
- `slug` (`string`, شناسه نشانی لاتین)
- `description` (`string | null`)
- `isActive` (`boolean`)
- *قانون حذف ایمن:* در صورت وجود رکورد وابسته در `articleCategories`، پیش از حذف دائمی باید مقالات به دسته‌بندی جایگزین منتقل شوند تا هیچ ارجاع یتیمی باقی نماند.

### ۲.۳. `articles` (مقاله مرجع)
- `articleId` (`integer`, PK)
- `title` (`string`), `authors` (`string[]`), `publicationYear` (`integer`)
- `doi` (`string | null`, در صورت وجود یکتا در کل سامانه)
- `venueOrJournal` (`string | null`), `abstractText` (`string | null`), `keywords` (`string[]`)
- `externalAccessUrl` (`string | null`), `createdByUserId` (`integer`, FK → `users`)

### ۲.۴. `articleCategories`
- `articleId` (`integer`, FK → `articles`), `categoryId` (`integer`, FK → `categories`), `assignedAt` (`string`, ISO-8601)

### ۲.۵. `userArticles` (مدخل کتابخانه شخصی)
- `userArticleId` (`integer`, PK)
- `userId` (`integer`, FK → `users`), `articleId` (`integer`, FK → `articles`)
- `readingStatus` (`enum`: `"TO_READ" | "IN_PROGRESS" | "COMPLETED"`) — انتقال مستقیم `TO_READ → COMPLETED` مجاز نیست.
- `addedAt`, `startedReadingAt` (`string | null`), `completedReadingAt` (`string | null`)
- `personalPriority` (`enum`: `"LOW" | "NORMAL" | "HIGH"`)
- *تفکیک کلیدی:* حذف `UserArticle` هرگز موجودیت مرجع `Article` را حذف نمی‌کند.

### ۲.۶. `summaries` و `personalNotes`
- `summaries`: `summaryId`, `userArticleId`, `summaryTitle`, `contentText`, `keyFindings` (`string[]`), `createdAt`, `updatedAt`.
- `personalNotes`: `personalNoteId`, `userArticleId`, `noteText`, `pageReference` (`integer | null`), `createdAt`, `updatedAt`.
- *قاعده حریم خصوصی:* موجودیت `personalNotes` صرفاً برای مالک `userArticle` قابل خواندن است و در هیچ یک از صفحات اشتراک یا پنل مدیریت نمایش داده نمی‌شود.

### ۲.۷. `articleShares`
- `articleShareId` (`integer`, PK), `userArticleId` (FK), `recipientUserId` (FK)
- ۵ مجوز مستقل Opt-In:
  - `canViewMetadata` (`boolean`, پیش‌فرض `true`)
  - `canViewArticleFile` (`boolean`, پیش‌فرض `false`)
  - `canViewSummary` (`boolean`, پیش‌فرض `false`)
  - `canComment` (`boolean`, پیش‌فرض `false`)
  - `canViewReadingProgress` (`boolean`, پیش‌فرض `false`)
- `isActive` (`boolean`), `sharedAt` (`string`), `revokedAt` (`string | null`)

### ۲.۸. `comments`، `reviews` و `attachments`
- `comments`: `commentId`, `articleShareId`, `authorUserId`, `commentText`, `isSectionSpecific` (`boolean`), `targetSectionTitle` (`string | null`), `targetPageNumber` (`integer | null`), `createdAt`, `editedAt` (`string | null`). با لغو اشتراک، نظرات قبلی به صورت فقط‌خواندنی حفظ می‌شوند.
- `reviews`: `reviewId`, `articleShareId`, `reviewerUserId`, `relevanceScore` (`1..5`), `clarityScore` (`1..5`), `methodologyScore` (`1..5`), `overallAverage` (`number`, ۲ رقم اعشار), `qualitativeNote` (`string | null`), `submittedAt`.
- `attachments`: `attachmentId`, `articleId` (`integer | null`), `summaryId` (`integer | null`), `originalFileName`, `storedFileName`, `contentType` (`"application/pdf"`), `fileSizeBytes` (`<= 20971520`), `uploadedAt`, `uploadedByUserId`.

---

## ۳. نمونه کوتاه معتبر از ساختار JSON

```json
{
  "schemaVersion": "1.0.0",
  "users": [
    {
      "userId": 1,
      "fullName": "امیررضا کاظمی",
      "email": "amirreza.kazemi@example.com",
      "role": "Researcher",
      "academicAffiliation": "دانشگاه صنعتی قم — دانشکده مهندسی کامپیوتر",
      "isActive": true,
      "createdAt": "2026-09-10T08:00:00Z"
    }
  ],
  "userArticles": [
    {
      "userArticleId": 201,
      "userId": 1,
      "articleId": 101,
      "readingStatus": "COMPLETED",
      "addedAt": "2026-09-19T10:00:00Z",
      "startedReadingAt": "2026-09-20T09:00:00Z",
      "completedReadingAt": "2026-09-25T18:30:00Z",
      "personalPriority": "HIGH"
    }
  ]
}
```

## ۴. نحوه مصرف در Frontend و نگاشت به Backend در فازهای بعد

1. در فاز دوم، فایل `wwwroot/js/services/mock-data-service.js` در اولین اجرا `hamkhan.seed.json` را بارگذاری و در `localStorage` ذخیره می‌کند تا عملیات افزودن، ویرایش، حذف، اشتراک‌گذاری و تغییر وضعیت به‌صورت پایدار در مرورگر تست شوند.
2. در فاز سوم به بعد، هر ۱۱ کلید JSON مستقیماً به کلاس‌های `Entity` در `EF Core` و جداول هم‌نام در `SQL Server` نگاشت می‌شوند و توابع `MockDataService` بدون نیاز به بازنویسی Razor Views به فراخوانی اکشن‌های `ASP.NET Core MVC` / `REST API` تبدیل می‌گردند.
