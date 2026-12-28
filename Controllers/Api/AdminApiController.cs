using Hamkhan.Contracts;
using Hamkhan.Contracts.Admin;
using Hamkhan.Data.Interfaces;
using Hamkhan.Domain.Enums;
using Hamkhan.Security;
using Hamkhan.Services.Interfaces;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.ModelBinding;

namespace Hamkhan.Controllers.Api;

[Route("api/admin")]
[RequireRole(UserRole.Administrator)]
public sealed class AdminApiController : ApiControllerBase
{
    private readonly IAdminService _adminService;
    private readonly IAuditLogStore _auditLogs;

    public AdminApiController(IAdminService adminService, IAuditLogStore auditLogs)
    {
        _adminService = adminService;
        _auditLogs = auditLogs;
    }

    [HttpGet("overview")]
    public async Task<IActionResult> GetOverview(CancellationToken ct)
    {
        var result = await _adminService.GetOverviewAsync(ct);
        return FromResult(result);
    }

    [HttpGet("users")]
    public async Task<IActionResult> GetUsers([FromQuery] AdminUserFilterQuery? filter, CancellationToken ct)
    {
        var result = await _adminService.GetUsersAsync(filter ?? new AdminUserFilterQuery(), ct);
        return FromResult(result);
    }

    [HttpPut("users/{userId:int}/toggle-active")]
    public async Task<IActionResult> ToggleUserActive(int userId, CancellationToken ct)
    {
        var result = await _adminService.ToggleUserActiveAsync(userId, CurrentUserId, ct);
        return FromResult(result);
    }

    [HttpGet("categories")]
    public async Task<IActionResult> GetCategories([FromQuery] string? query = null, [FromQuery] bool onlyActive = false, CancellationToken ct = default)
    {
        var result = await _adminService.GetCategoriesAsync(query, onlyActive, ct);
        return FromResult(result);
    }

    [HttpPost("categories")]
    public async Task<IActionResult> CreateCategory([FromBody] SaveCategoryRequest req, CancellationToken ct)
    {
        var result = await _adminService.CreateCategoryAsync(req ?? new SaveCategoryRequest(), ct);
        return FromResult(result);
    }

    [HttpPut("categories/{categoryId:int}")]
    public async Task<IActionResult> UpdateCategory(int categoryId, [FromBody] SaveCategoryRequest req, CancellationToken ct)
    {
        var result = await _adminService.UpdateCategoryAsync(categoryId, req ?? new SaveCategoryRequest(), ct);
        return FromResult(result);
    }

    [HttpPut("categories/{categoryId:int}/toggle-active")]
    public async Task<IActionResult> ToggleCategoryActive(int categoryId, CancellationToken ct)
    {
        var result = await _adminService.ToggleCategoryActiveAsync(categoryId, ct);
        return FromResult(result);
    }

    [HttpDelete("categories/{categoryId:int}")]
    public async Task<IActionResult> DeleteCategory(
        int categoryId,
        [FromBody(EmptyBodyBehavior = EmptyBodyBehavior.Allow)] DeleteCategoryRequest? req,
        CancellationToken ct)
    {
        var result = await _adminService.DeleteCategoryAsync(categoryId, req, CurrentUserId, ct);
        return FromResult(result);
    }

    [HttpGet("reports/{reportCode}")]
    public async Task<IActionResult> GetReport(string reportCode, [FromQuery] ReportFilterQuery query, CancellationToken ct)
    {
        var result = await _adminService.GetReportAsync(reportCode, query ?? new ReportFilterQuery(), ct);
        return FromResult(result);
    }

    [HttpGet("reports/{reportCode}/export")]
    public async Task<IActionResult> ExportReportCsv(string reportCode, [FromQuery] ReportFilterQuery query, CancellationToken ct)
    {
        var result = await _adminService.ExportReportCsvAsync(reportCode, query ?? new ReportFilterQuery(), ct);
        if (!result.IsSuccess)
        {
            return FromResult(result);
        }

        return File(result.Data.Bytes, "text/csv; charset=utf-8", result.Data.FileName);
    }

    [HttpGet("audit-logs")]
    public async Task<IActionResult> GetAuditLogs([FromQuery] int limit = 10, CancellationToken ct = default)
    {
        var clamped = Math.Clamp(limit, 1, 50);
        var logs = await _auditLogs.GetLatestAsync(clamped, ct);
        return Ok(ApiResponse<object>.Ok(
            logs,
            HttpContext.TraceIdentifier,
            "OK",
            "Latest operational audit log entries retrieved."));
    }
}
