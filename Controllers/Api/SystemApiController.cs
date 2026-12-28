using System.Text;
using Hamkhan.Contracts;
using Hamkhan.Data;
using Hamkhan.Data.Interfaces;
using Hamkhan.Domain.Enums;
using Hamkhan.Security;
using Microsoft.AspNetCore.Mvc;

namespace Hamkhan.Controllers.Api;

[Route("api/system")]
public sealed class SystemApiController : ApiControllerBase
{
    private readonly IHamkhanDataStore _store;
    private readonly DemoPasswordStore _passwordStore;
    private readonly IAuditLogStore _auditLogs;

    public SystemApiController(
        IHamkhanDataStore store,
        DemoPasswordStore passwordStore,
        IAuditLogStore auditLogs)
    {
        _store = store;
        _passwordStore = passwordStore;
        _auditLogs = auditLogs;
    }

    [HttpGet("health")]
    public IActionResult Health()
    {
        return Ok(ApiResponse<object>.Ok(
            new
            {
                status = "Healthy",
                phase = 3,
                schemaVersion = "1.0.0",
                timestampUtc = DateTime.UtcNow.ToString("O")
            },
            HttpContext.TraceIdentifier,
            "HEALTHY",
            "Service is running."));
    }

    [HttpPost("reset")]
    [RequireAuth]
    public async Task<IActionResult> Reset(CancellationToken ct)
    {
        await _store.ResetAsync(ct);
        await _passwordStore.ResetAsync(ct);
        await _auditLogs.ResetAsync(ct);

        var actorName = CurrentUser.User?.FullName ?? "Authenticated User";
        await _auditLogs.RecordAsync(
            CurrentUser.UserId,
            actorName,
            "SYSTEM_RESET",
            "System",
            "dataset",
            "SUCCESS",
            "Demo dataset, passwords, and audit logs were reset to the canonical seed.",
            ct);

        return Ok(ApiResponse<object>.Ok(
            new { reset = true },
            HttpContext.TraceIdentifier,
            "RESET_COMPLETE",
            "Demo dataset and passwords were reset to the canonical seed."));
    }

    // BR-19: Admin export excludes private personalNotes and summaries
    [HttpGet("export")]
    [RequireRole(UserRole.Administrator)]
    public async Task<IActionResult> Export(CancellationToken ct)
    {
        var json = await _store.ExportSanitizedJsonAsync(ct);
        var bytes = Encoding.UTF8.GetBytes(json);
        return File(bytes, "application/json", "hamkhan-export.json");
    }
}
