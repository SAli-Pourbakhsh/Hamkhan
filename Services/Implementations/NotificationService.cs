using Hamkhan.Data.Interfaces;
using Hamkhan.Domain.Entities;
using Hamkhan.Services.Interfaces;

namespace Hamkhan.Services.Implementations;

public sealed class NotificationService : INotificationService
{
    private readonly INotificationRepository _repo;
    public NotificationService(INotificationRepository repo) => _repo = repo;

    public async Task<ServiceResult<List<NotificationEntity>>> GetForUserAsync(int userId, CancellationToken ct = default)
    {
        var items = await _repo.GetByUserIdAsync(userId, ct);
        return ServiceResult<List<NotificationEntity>>.Ok(items);
    }

    public async Task<ServiceResult<bool>> MarkReadAsync(string notificationId, int userId, CancellationToken ct = default)
    {
        var ok = await _repo.MarkReadAsync(notificationId, userId, ct);
        return ok
            ? ServiceResult<bool>.Ok(true)
            : ServiceResult<bool>.Fail(404, "NOTIFICATION_NOT_FOUND", "Notification was not found.");
    }

    public async Task<ServiceResult<bool>> MarkAllReadAsync(int userId, CancellationToken ct = default)
    {
        await _repo.MarkAllReadAsync(userId, ct);
        return ServiceResult<bool>.Ok(true);
    }

    public async Task NotifyAsync(int userId, string type, string code, string actorName, string subjectTitle, string href, CancellationToken ct = default)
    {
        await _repo.AddAsync(new NotificationEntity
        {
            UserId = userId,
            Type = type,
            Code = code,
            ActorName = actorName,
            SubjectTitle = subjectTitle,
            Href = href
        }, ct);
    }
}
