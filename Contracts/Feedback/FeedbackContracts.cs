using Hamkhan.Contracts.Auth;

namespace Hamkhan.Contracts.Feedback;

public sealed class AddCommentRequest
{
    public string CommentText { get; set; } = string.Empty;
    public bool IsSectionSpecific { get; set; }
    public string? TargetSectionTitle { get; set; }
    public int? TargetPageNumber { get; set; }
}

public sealed class UpdateCommentRequest
{
    public string CommentText { get; set; } = string.Empty;
}

public sealed class SubmitReviewRequest
{
    public int RelevanceScore { get; set; }
    public int ClarityScore { get; set; }
    public int MethodologyScore { get; set; }
    public string? QualitativeNote { get; set; }
}

public sealed class CommentDto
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
    public UserDto? Author { get; set; }
}

public sealed class ReviewDto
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
    public UserDto? Reviewer { get; set; }
}
