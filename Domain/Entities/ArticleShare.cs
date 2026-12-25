namespace Hamkhan.Domain.Entities;

public sealed class ArticleShare
{
    public int ArticleShareId { get; set; }
    public int UserArticleId { get; set; }
    public int RecipientUserId { get; set; }
    public bool CanViewMetadata { get; set; } = true;
    public bool CanViewArticleFile { get; set; }
    public bool CanViewSummary { get; set; }
    public bool CanComment { get; set; }
    public bool CanViewReadingProgress { get; set; }
    public bool IsActive { get; set; } = true;
    public string SharedAt { get; set; } = string.Empty;
    public string? RevokedAt { get; set; }
}
