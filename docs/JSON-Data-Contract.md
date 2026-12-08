# قرارداد نهایی داده‌های JSON سامانه هم‌خوان (HAMKHAN JSON Data Contract — v1.0.0)

این سند قرارداد قطعی و نهایی ساختار داده‌های JSON پروژه **هم‌خوان (HAMKHAN)** در فاز دوم است. مطابق دستورالعمل رسمی فاز دوم استاد، ساختار فیلدها، نام‌گذاری (`camelCase`)، نوع داده‌ها، شناسه‌های عددی (`integer`)، تاریخ‌های استاندارد (`ISO 8601`) و مقادیر `Enum` در این فاز تثبیت شده و تا پایان فاز پنجم بدون تغییر ساختاری حفظ خواهند شد.

- **فایل داده نمونه:** `wwwroot/data/hamkhan.seed.json`
- **فایل اعتبارسنجی (JSON Schema Draft 2020-12):** `wwwroot/schemas/hamkhan.schema.json`
- **نسخه قرارداد:** `1.0.0`

---

## ۱. مقادیر ثابت (Enums)

| نام Enum | مقادیر مجاز | توضیح |
|---|---|---|
| `Role` | `Researcher`, `Administrator` | نقش پایه حساب کاربری (نقش‌های Article Owner و Share Recipient موقعیتی هستند) |
| `ReadingStatus` | `TO_READ`, `IN_PROGRESS`, `COMPLETED` | وضعیت مستقل مطالعه هر کاربر روی یک مقاله |
| `PersonalPriority` | `LOW`, `NORMAL`, `HIGH` | اولویت مطالعه شخصی کاربر |

---

## ۲. ساختار ۱۱ موجودیت اصلی (Canonical Entities)

### ۱) `users` (موجودیت User)
- `userId` (`integer`, اجباری، PK)
- `fullName` (`string`, اجباری)
- `email` (`string`, اجباری، یکتا — BR-02)
- `role` (`Role`, اجباری — پیش‌فرض `Researcher` طبق BR-01)
- `academicAffiliation` (`string`, اجباری)
- `isActive` (`boolean`, اجباری)
- `createdAt` (`string / ISO 8601`, اجباری)
- **نکته امنیتی:** فیلدهای `password` و `passwordHash` به هیچ عنوان در JSON سمت کاربر قرار نمی‌گیرند و در فاز Backend توسط ASP.NET Core Identity مدیریت می‌شوند.

### ۲) `articles` (موجودیت Article)
- `articleId` (`integer`, اجباری، PK)
- `title` (`string`, اجباری)
- `authors` (`string[]`, اجباری، حداقل ۱ نویسنده)
- `publicationYear` (`integer`, اجباری، 1900..2100)
- `doi` (`string | null`, اختیاری — در صورت مقداردهی یکتا در کل سامانه طبق BR-03)
- `venueOrJournal` (`string | null`, اختیاری)
- `abstractText` (`string | null`, اختیاری)
- `keywords` (`string[]`, اجباری)
- `externalAccessUrl` (`string | null`, اختیاری)
- `createdByUserId` (`integer`, اجباری، FK → `User.userId`)

### ۳) `categories` (موجودیت Category)
- `categoryId` (`integer`, اجباری، PK)
- `name` (`string`, اجباری، یکتا)
- `slug` (`string`, اجباری، یکتا، الگوی `^[a-z0-9-]+$`)
- `description` (`string | null`, اختیاری)
- `isActive` (`boolean`, اجباری)

### ۴) `articleCategories` (موجودیت واسط ArticleCategory — M:N)
- `articleId` (`integer`, اجباری، FK → `Article.articleId`)
- `categoryId` (`integer`, اجباری، FK → `Category.categoryId`)
- `assignedAt` (`string / ISO 8601`, اجباری)
- **قید یکتایی:** ترکیب `(articleId, categoryId)` یکتا است.

### ۵) `userArticles` (موجودیت UserArticle — کتابخانه شخصی)
- `userArticleId` (`integer`, اجباری، PK)
- `userId` (`integer`, اجباری، FK → `User.userId`)
- `articleId` (`integer`, اجباری، FK → `Article.articleId`)
- `readingStatus` (`ReadingStatus`, اجباری)
- `addedAt` (`string / ISO 8601`, اجباری)
- `startedReadingAt` (`string | null`, اختیاری)
- `completedReadingAt` (`string | null`, اختیاری)
- `personalPriority` (`PersonalPriority`, اجباری)
- **قید یکتایی:** ترکیب `(userId, articleId)` یکتا است. حذف `UserArticle` باعث حذف `Article` نمی‌شود (BR-18).

### ۶) `summaries` (موجودیت Summary — حداکثر ۱ خلاصه برای هر UserArticle)
- `summaryId` (`integer`, اجباری، PK)
- `userArticleId` (`integer`, اجباری، یکتا، FK → `UserArticle.userArticleId`)
- `summaryTitle` (`string`, اجباری)
- `contentText` (`string`, اجباری)
- `keyFindings` (`string[]`, اجباری)
- `createdAt`, `updatedAt` (`string / ISO 8601`, اجباری)

### ۷) `personalNotes` (موجودیت PersonalNote — کاملاً محرمانه BR-09)
- `personalNoteId` (`integer`, اجباری، PK)
- `userArticleId` (`integer`, اجباری، FK → `UserArticle.userArticleId`)
- `noteText` (`string`, اجباری)
- `pageReference` (`integer | null`, اختیاری، حداقل ۱)
- `createdAt`, `updatedAt` (`string / ISO 8601`, اجباری)

### ۸) `articleShares` (موجودیت ArticleShare — ۵ مجوز Opt-In طبق BR-10)
- `articleShareId` (`integer`, اجباری، PK)
- `userArticleId` (`integer`, اجباری، FK → `UserArticle.userArticleId`)
- `recipientUserId` (`integer`, اجباری، FK → `User.userId`؛ مخالف صاحب مدخل طبق BR-11)
- `canViewMetadata` (`boolean`, اجباری — پیش‌فرض `true`)
- `canViewArticleFile` (`boolean`, اجباری — پیش‌فرض `false`)
- `canViewSummary` (`boolean`, اجباری — پیش‌فرض `false`)
- `canComment` (`boolean`, اجباری — پیش‌فرض `false`)
- `canViewReadingProgress` (`boolean`, اجباری — پیش‌فرض `false`)
- `isActive` (`boolean`, اجباری)
- `sharedAt` (`string / ISO 8601`, اجباری)
- `revokedAt` (`string | null`, اختیاری)

### ۹) `comments` (موجودیت Comment — کلی و بخش‌محور)
- `commentId` (`integer`, اجباری، PK)
- `articleShareId` (`integer`, اجباری، FK → `ArticleShare.articleShareId`)
- `authorUserId` (`integer`, اجباری، FK → `User.userId`)
- `commentText` (`string`, اجباری)
- `isSectionSpecific` (`boolean`, اجباری)
- `targetSectionTitle` (`string | null`, الزامی در صورت `isSectionSpecific = true`)
- `targetPageNumber` (`integer | null`, الزامی در صورت `isSectionSpecific = true`)
- `createdAt` (`string / ISO 8601`, اجباری)
- `editedAt` (`string | null`, اختیاری)

### ۱۰) `reviews` (موجودیت Review — ارزیابی ۳معیاره، حداکثر ۱ مورد برای هر اشتراک)
- `reviewId` (`integer`, اجباری، PK)
- `articleShareId` (`integer`, اجباری، یکتا، FK → `ArticleShare.articleShareId`)
- `reviewerUserId` (`integer`, اجباری، FK → `User.userId`)
- `relevanceScore`, `clarityScore`, `methodologyScore` (`integer`, اجباری، ۱ تا ۵)
- `overallAverage` (`number`, اجباری، میانگین تا دو رقم اعشار)
- `qualitativeNote` (`string | null`, اختیاری)
- `submittedAt` (`string / ISO 8601`, اجباری)

### ۱۱) `attachments` (موجودیت Attachment — قید XOR بین Article و Summary)
- `attachmentId` (`integer`, اجباری، PK)
- `articleId` (`integer | null`, FK → `Article.articleId`)
- `summaryId` (`integer | null`, FK → `Summary.summaryId`)
- `originalFileName`, `storedFileName`, `contentType` (`string`, اجباری)
- `fileSizeBytes` (`integer`, اجباری، حداکثر ۲۰ مگابایت = `20971520`)
- `uploadedAt` (`string / ISO 8601`, اجباری)
- `uploadedByUserId` (`integer`, اجباری، FK → `User.userId`)
- **قید XOR:** دقیقاً یکی از `articleId` یا `summaryId` باید غیر `null` باشد.
