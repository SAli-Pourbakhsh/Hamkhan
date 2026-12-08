using Microsoft.AspNetCore.Mvc;

namespace Hamkhan.Frontend.Controllers;

/// <summary>
/// Phase 2 Frontend-Only Page Router.
/// Serves all 17 Razor Views (PG-01 to PG-17) with zero backend business logic, database access, or API endpoints.
/// </summary>
public class PageController : Controller
{
    // PG-01: Landing Page
    [HttpGet("/")]
    [HttpGet("/Home/Index")]
    public IActionResult Landing() => View("~/Views/Home/Index.cshtml");

    // PG-02: Register View
    [HttpGet("/Account/Register")]
    public IActionResult Register() => View("~/Views/Account/Register.cshtml");

    // PG-03: Login View
    [HttpGet("/Account/Login")]
    public IActionResult Login() => View("~/Views/Account/Login.cshtml");

    // PG-04: Researcher Dashboard
    [HttpGet("/Researcher/Dashboard")]
    public IActionResult Dashboard() => View("~/Views/Researcher/Dashboard.cshtml");

    // PG-05: My Reading List
    [HttpGet("/Researcher/ReadingList")]
    public IActionResult ReadingList() => View("~/Views/Researcher/ReadingList.cshtml");

    // PG-06: Article Explorer
    [HttpGet("/Researcher/ArticleExplorer")]
    public IActionResult ArticleExplorer() => View("~/Views/Researcher/ArticleExplorer.cshtml");

    // PG-07: Article Details View
    [HttpGet("/Researcher/ArticleDetails")]
    [HttpGet("/Researcher/ArticleDetails/{id:int}")]
    public IActionResult ArticleDetails(int? id) => View("~/Views/Researcher/ArticleDetails.cshtml");

    // PG-08: Add / Edit Article
    [HttpGet("/Researcher/AddEditArticle")]
    [HttpGet("/Researcher/AddEditArticle/{id:int}")]
    public IActionResult AddEditArticle(int? id) => View("~/Views/Researcher/AddEditArticle.cshtml");

    // PG-09: Personal Reading Workspace (Summary & Private Notes)
    [HttpGet("/Researcher/Workspace")]
    [HttpGet("/Researcher/Workspace/{userArticleId:int}")]
    public IActionResult Workspace(int? userArticleId) => View("~/Views/Researcher/Workspace.cshtml");

    // PG-10: Manage Shares (Article Owner)
    [HttpGet("/Sharing/ManageShares")]
    public IActionResult ManageShares() => View("~/Views/Sharing/ManageShares.cshtml");

    // PG-11: Shared With Me (Share Recipient Inbox)
    [HttpGet("/Sharing/SharedWithMe")]
    public IActionResult SharedWithMe() => View("~/Views/Sharing/SharedWithMe.cshtml");

    // PG-12: Feedback, Comments & Structured 3-Criteria Review
    [HttpGet("/Sharing/Feedback")]
    [HttpGet("/Sharing/Feedback/{articleShareId:int}")]
    public IActionResult Feedback(int? articleShareId) => View("~/Views/Sharing/Feedback.cshtml");

    // PG-13: Profile & Account Settings
    [HttpGet("/Profile")]
    [HttpGet("/Profile/Index")]
    public IActionResult Profile() => View("~/Views/Profile/Index.cshtml");

    // PG-14: Admin Overview
    [HttpGet("/Admin/Overview")]
    public IActionResult AdminOverview() => View("~/Views/Admin/Overview.cshtml");

    // PG-15: Admin User Management
    [HttpGet("/Admin/Users")]
    public IActionResult AdminUsers() => View("~/Views/Admin/Users.cshtml");

    // PG-16: Admin Categories Management
    [HttpGet("/Admin/Categories")]
    public IActionResult AdminCategories() => View("~/Views/Admin/Categories.cshtml");

    // PG-17: Admin Analytical Reports (RPT-01 to RPT-05)
    [HttpGet("/Admin/Reports")]
    public IActionResult AdminReports() => View("~/Views/Admin/Reports.cshtml");
}
