namespace Hamkhan.Domain.Entities;

public sealed class Comment
{
    public int CommentId { get; set; }
    public int ArticleShareId { get; set; }
    public int AuthorUserId { get; set; }
    public string CommentText { get; set; } = string.Empty;
    public bool IsSectionSpecific { get; set; }
    public string? TargetSectionTitle { get; set; }
    public int? TargetPageNumber { get; set; }
    public string CreatedAt { get; set; } = string.Empty;
    public string? EditedAt { get; set; }
}
