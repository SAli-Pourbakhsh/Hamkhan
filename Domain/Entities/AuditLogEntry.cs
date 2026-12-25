namespace Hamkhan.Domain.Entities;

public sealed class AuditLogEntry
{
    public int AuditId { get; set; }
    public string TimestampUtc { get; set; } = string.Empty;
    public int? ActorUserId { get; set; }
    public string ActorName { get; set; } = string.Empty;
    public string ActionCode { get; set; } = string.Empty;
    public string TargetType { get; set; } = string.Empty;
    public string TargetId { get; set; } = string.Empty;
    public string Outcome { get; set; } = "SUCCESS";
    public string Details { get; set; } = string.Empty;
}
