using Hamkhan.Domain.Enums;

namespace Hamkhan.Domain.Entities;

public sealed class UserArticle
{
    public int UserArticleId { get; set; }
    public int UserId { get; set; }
    public int ArticleId { get; set; }
    public ReadingStatus ReadingStatus { get; set; } = ReadingStatus.TO_READ;
    public string AddedAt { get; set; } = string.Empty;
    public string? StartedReadingAt { get; set; }
    public string? CompletedReadingAt { get; set; }
    public PersonalPriority PersonalPriority { get; set; } = PersonalPriority.NORMAL;
}
