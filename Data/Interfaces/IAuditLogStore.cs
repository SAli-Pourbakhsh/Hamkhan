using Hamkhan.Domain.Entities;

namespace Hamkhan.Data.Interfaces;

public interface IAuditLogStore
{
    Task RecordAsync(
        int? actorUserId,
        string actorName,
        string actionCode,
        string targetType,
        string targetId,
        string outcome,
        string details,
        CancellationToken ct = default);

    Task<List<AuditLogEntry>> GetLatestAsync(int limit = 10, CancellationToken ct = default);

    Task ResetAsync(CancellationToken ct = default);
}
