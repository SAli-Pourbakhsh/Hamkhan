namespace Hamkhan.Domain.Entities;

public sealed class Review
{
    public int ReviewId { get; set; }
    public int ArticleShareId { get; set; }
    public int ReviewerUserId { get; set; }
    public int RelevanceScore { get; set; }
    public int ClarityScore { get; set; }
    public int MethodologyScore { get; set; }
    public decimal OverallAverage { get; set; }
    public string? QualitativeNote { get; set; }
    public string SubmittedAt { get; set; } = string.Empty;
}
