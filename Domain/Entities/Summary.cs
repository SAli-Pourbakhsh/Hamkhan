namespace Hamkhan.Domain.Entities;

public sealed class Summary
{
    public int SummaryId { get; set; }
    public int UserArticleId { get; set; }
    public string SummaryTitle { get; set; } = string.Empty;
    public string ContentText { get; set; } = string.Empty;
    public List<string> KeyFindings { get; set; } = new();
    public string CreatedAt { get; set; } = string.Empty;
    public string UpdatedAt { get; set; } = string.Empty;
}
