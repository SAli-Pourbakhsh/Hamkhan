using Hamkhan.Security;
using Hamkhan.Services.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace Hamkhan.Controllers.Api;

[Route("api/notifications")]
[RequireAuth]
public sealed class NotificationsApiController : ApiControllerBase
{
    private readonly INotificationService _notificationService;

    public NotificationsApiController(INotificationService notificationService)
    {
        _notificationService = notificationService;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll(CancellationToken ct)
    {
        var result = await _notificationService.GetForUserAsync(CurrentUserId, ct);
        return FromResult(result);
    }

    [HttpPut("{notificationId}/read")]
    public async Task<IActionResult> MarkRead(string notificationId, CancellationToken ct)
    {
        var result = await _notificationService.MarkReadAsync(notificationId, CurrentUserId, ct);
        return FromResult(result);
    }

    [HttpPut("read-all")]
    public async Task<IActionResult> MarkAllRead(CancellationToken ct)
    {
        var result = await _notificationService.MarkAllReadAsync(CurrentUserId, ct);
        return FromResult(result);
    }
}
