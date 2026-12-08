# نقشه اتصال Frontend فاز دوم به Backend آینده (ASP.NET Core MVC + EF Core + SQL Server)

این مستند نشان می‌دهد که چگونه ساختار Razor Views و لایه `MockDataService` پیاده‌سازی‌شده در فاز دوم، در فازهای سوم تا پنجم بدون بازنویسی رابط کاربری به کنترلرها، مدل‌های C#، سرویس‌های منطق کسب‌وکار و `HamkhanDbContext` متصل می‌شوند.

| صفحات Frontend (Razor Views) | کنترلر آینده (ASP.NET Core MVC) | ViewModel / DTO | سرویس کسب‌وکار (BLL) | موجودیت‌های EF Core |
|---|---|---|---|---|
| `PG-01` (`Home/Index.cshtml`) | `HomeController` | — | — | — |
| `PG-02`, `PG-03` (`Account/*.cshtml`) | `AccountController` | `RegisterViewModel`, `LoginViewModel` | `ASP.NET Core Identity` (`UserManager`, `SignInManager`) | `ApplicationUser` (`User`) |
| `PG-04`, `PG-05` (`Dashboard`, `ReadingList`) | `ReadingListController` | `DashboardViewModel`, `UserArticleCardVm` | `IReadingListService` (اعمال BR-06, BR-07, BR-18) | `UserArticle`, `Article`, `Summary` |
| `PG-06`, `PG-07`, `PG-08` (`Explorer`, `Details`, `AddEdit`) | `ArticlesController` | `ArticleExplorerVm`, `ArticleDetailsVm`, `ArticleFormVm` | `IArticleService`, `IFileStorageService` (اعمال BR-03, BR-04, BR-20) | `Article`, `Category`, `ArticleCategory`, `Attachment` |
| `PG-09` (`Researcher/Workspace.cshtml`) | `WorkspaceController` | `WorkspaceVm`, `SummaryFormVm`, `PersonalNoteVm` | `ISummaryService`, `IPersonalNoteService` (اعمال BR-08, BR-09) | `UserArticle`, `Summary`, `PersonalNote`, `Attachment` |
| `PG-10`, `PG-11` (`ManageShares`, `SharedWithMe`) | `SharingController` | `CreateShareVm`, `ShareItemVm` | `ISharingService` + `IAuthorizationService` (اعمال BR-10..BR-14) | `ArticleShare`, `UserArticle`, `User` |
| `PG-12` (`Sharing/Feedback.cshtml`) | `FeedbackController` | `FeedbackThreadVm`, `CommentFormVm`, `ReviewFormVm` | `IFeedbackService` (اعمال BR-14..BR-17) | `Comment`, `Review`, `ArticleShare` |
| `PG-13` (`Profile/Index.cshtml`) | `ProfileController` | `ProfileSettingsVm` | `IProfileService` + `UserManager` | `User` |
| `PG-14`..`PG-17` (`Admin/*.cshtml`) | `AdminController` (`[Authorize(Roles="Administrator")]`) | `AdminOverviewVm`, `UserMgmtVm`, `CategoryVm`, `AdminReportVm` | `IAdminService`, `IReportingService` (اعمال BR-19 — فقط داده‌های تجمیعی) | تمامی جداول (بدون دسترسی به `PersonalNote`) |

### الگوی مهاجرت از فاز ۲ به فاز ۳
در فاز دوم، تمام صفحات صرفاً از طریق `window.MockDataService` به داده‌ها متصل هستند و هیچ وابستگی مستقیمی به `localStorage` درون Views وجود ندارد. در فاز سوم، کافی است:
1. اکشن‌های `PageController.cs` به کنترلرهای تخصصی بالا منتقل شده و `View(viewModel)` بازگردانند.
2. فرم‌ها از طریق `asp-action` و `AntiForgeryToken` به کنترلرهای ASP.NET Core MVC ارسال شوند.
3. سیاست‌های `Resource-Based Authorization` و بررسی امنیتی `Magic Bytes` فایل‌های PDF در سرور اعمال گردند.
