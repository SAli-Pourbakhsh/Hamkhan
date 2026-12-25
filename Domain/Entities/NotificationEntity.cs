namespace Hamkhan.Domain.Entities;

public sealed class NotificationEntity
{
    public string Id { get; set; } = string.Empty;
    public int UserId { get; set; }
    public string Type { get; set; } = "system";
    public string Code { get; set; } = "SYSTEM_INFO";
    public string ActorName { get; set; } = string.Empty;
    public string SubjectTitle { get; set; } = string.Empty;
    public string Href { get; set; } = "#";
    public string CreatedAt { get; set; } = string.Empty;
    public bool IsRead { get; set; }
}
