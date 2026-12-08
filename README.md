# سامانه «هم‌خوان» (HAMKHAN) — فاز دوم پروژه پایانی برنامه‌نویسی وب (Frontend)

**عنوان انگلیسی:** HAMKHAN — Collaborative Research Reading Platform  
**دانشجو:** امیررضا کاظمی (شماره دانشجویی: `400100001`)  
**دانشگاه:** دانشگاه صنعتی قم — دانشکده مهندسی کامپیوتر  
**درس:** برنامه‌نویسی وب | **استاد محترم:** مهدی نادری  

---

## ۱. معرفی پروژه و محدوده فاز دوم
پروژه **هم‌خوان** یک بستر تحت وب برای مدیریت مقالات علمی، فهرست مطالعه شخصی، خلاصه‌نویسی ساختاری، یادداشت‌برداری کاملاً خصوصی، اشتراک‌گذاری کنترل‌شده با پنج مجوز مستقل و ثبت بازخورد/ارزیابی سه‌معیاره است.

مطابق دستورالعمل رسمی فاز دوم، این پروژه **صرفاً بخش رابط کاربری (Frontend)** و تعاملات سمت کاربر را پیاده‌سازی می‌کند و شامل هیچ‌گونه اتصال به SQL Server، Entity Framework Core، ASP.NET Core Identity واقعی یا REST API نیست. تمامی ۱۷ صفحه تعریف‌شده در فاز اول (`PG-01` تا `PG-17`) به صورت Razor Views (`.cshtml`) آماده اتصال به بک‌اند در فازهای بعدی هستند.

## ۲. فناوری‌های مورد استفاده (مطابق فاز اول)
- **بستر میزبانی:** C# / ASP.NET Core MVC روی `.NET 10 LTS` (صرفاً جهت مسیریابی و نمایش Views)
- **رابط کاربری:** HTML5، CSS3 (با سیستم متغیرهای سه تم Light / Dark / System)، Bootstrap 5.3 RTL، Vanilla JavaScript (ES6+)، Razor Views (`.cshtml`)، فونت فارسی `Vazirmatn`
- **داده‌های نمونه و قرارداد:** JSON (`wwwroot/data/hamkhan.seed.json`) و JSON Schema Draft 2020-12 (`wwwroot/schemas/hamkhan.schema.json`)

## ۳. ساختار پوشه‌های پروژه
```text
Hamkhan.Frontend/
├── Controllers/PageController.cs      # مسیریابی نمایشی هر ۱۷ صفحه (بدون منطق سرور)
├── Views/
│   ├── Shared/                        # _Layout, _AuthLayout, _Header, _Sidebar, _Footer, _ToastContainer
│   ├── Home/Index.cshtml              # PG-01
│   ├── Account/                       # PG-02 (Register), PG-03 (Login)
│   ├── Researcher/                    # PG-04..PG-09 (Dashboard, ReadingList, Explorer, Details, AddEdit, Workspace)
│   ├── Sharing/                       # PG-10..PG-12 (ManageShares, SharedWithMe, Feedback)
│   ├── Profile/Index.cshtml           # PG-13
│   └── Admin/                         # PG-14..PG-17 (Overview, Users, Categories, Reports)
├── wwwroot/
│   ├── css/                           # variables.css, app.css, components.css, pages.css, responsive.css
│   ├── js/                            # theme.js, mock-auth.js, validation.js, navigation.js, app.js, services/, components/, pages/
│   ├── data/hamkhan.seed.json         # داده نمونه معتبر (۱۱ موجودیت)
│   ├── schemas/hamkhan.schema.json    # JSON Schema Draft 2020-12
│   └── assets/                        # لوگوهای SVG، تصویرسازی فرود و کاور مقالات
├── docs/                              # قرارداد JSON، نقشه اتصال Backend، مستند ارتباط صفحات و نیازمندی‌ها
└── screenshots/                       # اسکرین‌شات‌های واقعی گرفته‌شده در Chromium
```

## ۴. پیش‌نیازها و دستور اجرای پروژه
- **.NET SDK 10.0 LTS** (قابل دریافت از وب‌سایت رسمی Microsoft .NET)
- اجرای پروژه در ترمینال از داخل پوشه `Hamkhan.Frontend`:
```bash
dotnet restore
dotnet run
```
پس از اجرا، آدرس محلی نمایش‌داده‌شده در ترمینال (معمولاً `https://localhost:5001` یا `http://localhost:5000`) را در مرورگر باز کنید.

## ۵. راهنمای ورود آزمایشی (Demo Accounts)
در صفحه ورود (`/Account/Login`) دو دکمه ورود سریع قرار داده شده است یا می‌توانید با ایمیل‌های زیر وارد شوید (ورود در فاز دوم صرفاً شبیه‌سازی سمت مرورگر است):
- **پژوهشگر (Researcher):** `amirreza.kazemi@example.com` (یا هر رمز آزمایشی حداقل ۴ کاراکتری)
- **مدیر سامانه (Administrator):** `mehdi.naderi@example.com`

## ۶. مدیریت داده‌های Mock و روش Reset
- داده‌های اولیه از `/data/hamkhan.seed.json` خوانده شده و تغییرات آزمایشی کاربر در `localStorage` با کلید `hamkhan_phase2_db_v1` ذخیره می‌شوند تا پس از Refresh حفظ شوند.
- برای بازگرداندن داده‌ها به حالت اولیه، دکمه **«بازنشانی دمو»** در نوار بالای سامانه یا دکمه **«بازنشانی داده‌های نمونه (Reset)»** در صفحه پروفایل (`/Profile`) را کلیک کنید. همچنین امکان خروجی گرفتن از داده‌های فعلی در قالب JSON در صفحه پروفایل فراهم است.

## ۷. راهنمای مخزن Git و ارسال به GitHub
این پروژه دارای یک مخزن Git محلی واقعی با تاریخچه Commitهای مرحله‌ای است. برای مشاهده تاریخچه Commitها:
```bash
git log --oneline --graph
```
برای اتصال مخزن محلی به مخزن جدید در GitHub (توسط دانشجو):
```bash
git remote add origin https://github.com/<YOUR-USERNAME>/Hamkhan-Web-Frontend.git
git branch -M main
git push -u origin main
```
