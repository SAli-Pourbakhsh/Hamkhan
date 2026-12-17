# سامانه هم‌خوان (HAMKHAN) — فاز دوم (Frontend)

سامانه تحت وب دانشگاهی مدیریت شخصی مطالعه، خلاصه‌نویسی ساختاریافته، یادداشت‌برداری محرمانه و هم‌اندیشی کنترل‌شده پیرامون مقالات علمی بر پایه معماری **ASP.NET Core MVC (.NET 10 LTS)**.

- **مخزن رسمی پروژه:** [https://github.com/SAli-Pourbakhsh/Hamkhan](https://github.com/SAli-Pourbakhsh/Hamkhan)
- **دانشگاه:** دانشگاه صنعتی قم — دانشکده مهندسی کامپیوتر
- **درس:** برنامه‌نویسی وب
- **معماری و فناوری‌ها:** Layered Monolith — ASP.NET Core MVC (.NET 10)، Razor Views، HTML5، CSS3، Vanilla JavaScript و قرارداد داده ۱۱ موجودیتی JSON (`schemaVersion: "1.0.0"`)

## ساختار پوشه‌ها

- `Controllers/PageController.cs` — مسیریاب ۱۷ صفحه فاز دوم (`PG-01` تا `PG-17`)
- `Views/` — ۱۷ ویوی Razor به همراه لایه‌های مشترک `_Layout.cshtml`، `_AuthLayout.cshtml`، هدر، سایدبار نقش‌محور، فوتر و اعلان‌ها
- `wwwroot/css/` — سیستم طراحی فارسی (RTL)، متغیرهای تم (روشن/تیره/سیستم) و سبک‌های واکنش‌گرا
- `wwwroot/js/` — سرویس مرکزی داده‌های آزمایشی (`mock-data-service.js`)، شبیه‌ساز نشست (`mock-auth.js`)، ناوبری، اعتبارسنجی، نمودارها و مرکز اعلان‌ها
- `wwwroot/data/hamkhan.seed.json` — داده‌های نمونه ۱۱ موجودیتی (تأییدشده با JSON Schema Draft 2020-12)
- `wwwroot/schemas/hamkhan.schema.json` — اسکیمای رسمی قرارداد داده
- `docs/` — مستند جامع فاز دوم، ماتریس نگاشت صفحات به نیازمندی‌ها، قرارداد داده JSON و نقشه اتصال به بک‌اند

## راهنمای اجرای محلی (VS Code و .NET 10)

1. پیش‌نیاز: نصب **.NET 10 SDK** و **Visual Studio Code**.
2. پوشه `Hamkhan.Frontend` را در VS Code باز کنید و در ترمینال اجرا نمایید:
   ```bash
   dotnet restore
   dotnet build
   dotnet run
   ```
3. نشانی محلی چاپ‌شده در ترمینال (معمولاً `http://localhost:5000` یا `https://localhost:5001`) را در مرورگر باز کنید.

## حساب‌های آزمایشی آماده (Demo Accounts)

رمز عبور پیش‌فرض تمامی حساب‌های آزمایشی `Hamkhan@1234` است و سه حساب اصلی از طریق کارت‌های ورود سریع در `/Account/Login` نیز با یک کلیک در دسترس هستند:

| شناسه | نام نمایشی | ایمیل ورود | نقش | وضعیت |
| :--- | :--- | :--- | :--- | :--- |
| `1` | امیررضا کاظمی | `amirreza.kazemi@example.com` | پژوهشگر (`Researcher`) | فعال |
| `2` | مهدی نادری | `mehdi.naderi@example.com` | مدیر سامانه (`Administrator`) | فعال |
| `3` | رضا حسینی | `reza.hosseini@example.com` | پژوهشگر (`Researcher`) | فعال |
| `4` | سارا رضایی‌نژاد | `sara.rezaei@example.com` | پژوهشگر (`Researcher`) | فعال |
| `5` | امیرحسین مرادی | `amir.moradi@example.com` | پژوهشگر (`Researcher`) | فعال |
| `6` | نیلوفر حیدری | `niloofar.heidari@example.com` | پژوهشگر (`Researcher`) | غیرفعال |

## سناریوهای پیشنهادی آزمایش

- **ورود و تغییر رمز دمو:** ورود با `amirreza.kazemi@example.com`، تغییر رمز در `/Profile`، خروج و ورود مجدد با رمز جدید.
- **کاوش و افزودن مقاله:** جست‌وجو، فیلتر و صفحه‌بندی ۸تایی در `/Researcher/ArticleExplorer` و بررسی هشدار DOI تکراری در `/Researcher/AddEditArticle`.
- **فضای خلاصه‌نویسی و یادداشت محرمانه:** ثبت خلاصه و یادداشت شخصی در `/Researcher/Workspace` و اطمینان از عدم نمایش یادداشت شخصی در اشتراک‌گذاری‌ها.
- **اشتراک‌گذاری ۵مجوزه و بازخورد:** اشتراک مقاله از حساب امیررضا کاظمی با رضا حسینی در `/Sharing/ManageShares`، مشاهده در `/Sharing/SharedWithMe` و ثبت نظر/ارزیابی در `/Sharing/Feedback`.
- **مدیریت سامانه و حذف ایمن دسته‌بندی:** ورود با `mehdi.naderi@example.com`، بررسی آمار در `/Admin/Overview` و `/Admin/Reports` و آزمایش حذف ایمن دسته‌بندی با انتقال مقالات وابسته در `/Admin/Categories`.
