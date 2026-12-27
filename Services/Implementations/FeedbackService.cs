using Hamkhan.Contracts.Feedback;
using Hamkhan.Data.Interfaces;
using Hamkhan.Domain.Entities;
using Hamkhan.Services.Interfaces;
using Hamkhan.Validators;

namespace Hamkhan.Services.Implementations;

public sealed class FeedbackService : IFeedbackService
{
    private readonly IFeedbackRepository _feedback;
    private readonly IShareRepository _shares;
    private readonly IReadingListRepository _readingList;
    private readonly IArticleRepository _articles;
    private readonly IUserRepository _users;
    private readonly INotificationService _notifications;
    private readonly FeedbackValidator _validator;

    public FeedbackService(
        IFeedbackRepository feedback,
        IShareRepository shares,
        IReadingListRepository readingList,
        IArticleRepository articles,
        IUserRepository users,
        INotificationService notifications,
        FeedbackValidator validator)
    {
        _feedback = feedback;
        _shares = shares;
        _readingList = readingList;
        _articles = articles;
        _users = users;
        _notifications = notifications;
        _validator = validator;
    }

    // SC-15 | BR-14, BR-15: Read comments (owner or recipient; read-only history preserved after revoke)
    public async Task<ServiceResult<List<CommentDto>>> GetCommentsAsync(int shareId, int currentUserId, CancellationToken ct = default)
    {
        var sh = await _shares.GetByIdAsync(shareId, ct);
        if (sh == null) return ServiceResult<List<CommentDto>>.Fail(404, "SHARE_NOT_FOUND", "Share record was not found.");

        var ua = await _readingList.GetByIdAsync(sh.UserArticleId, ct);
        var isOwner = ua != null && ua.UserId == currentUserId;
        var isRecipient = sh.RecipientUserId == currentUserId;
        if (!isOwner && !isRecipient)
            return ServiceResult<List<CommentDto>>.Fail(403, "FORBIDDEN", "You do not have access to comments on this share.");

        var comments = await _feedback.GetCommentsByShareIdAsync(shareId, ct);
        var usersById = (await _users.GetAllAsync(ct)).ToDictionary(u => u.UserId);

        var dtos = comments.Select(c => new CommentDto
        {
            CommentId = c.CommentId,
            ArticleShareId = c.ArticleShareId,
            AuthorUserId = c.AuthorUserId,
            CommentText = c.CommentText,
            IsSectionSpecific = c.IsSectionSpecific,
            TargetSectionTitle = c.TargetSectionTitle,
            TargetPageNumber = c.TargetPageNumber,
            CreatedAt = c.CreatedAt,
            EditedAt = c.EditedAt,
            Author = usersById.TryGetValue(c.AuthorUserId, out var au) ? AuthService.ToDto(au) : null
        }).ToList();

        return ServiceResult<List<CommentDto>>.Ok(dtos);
    }

    // SC-15 | BR-15, BR-16: Add general or section-specific comment
    public async Task<ServiceResult<CommentDto>> AddCommentAsync(int shareId, AddCommentRequest req, int currentUserId, CancellationToken ct = default)
    {
        var sh = await _shares.GetByIdAsync(shareId, ct);
        if (sh == null) return ServiceResult<CommentDto>.Fail(404, "SHARE_NOT_FOUND", "Share record was not found.");

        if (!sh.IsActive)
            return ServiceResult<CommentDto>.Fail(403, "SHARE_REVOKED", "This share has been revoked; new comments are not allowed.");

        var ua = await _readingList.GetByIdAsync(sh.UserArticleId, ct);
        var isOwner = ua != null && ua.UserId == currentUserId;
        var isRecipientWithPerm = sh.RecipientUserId == currentUserId && sh.CanComment;
        if (!isOwner && !isRecipientWithPerm)
            return ServiceResult<CommentDto>.Fail(403, "FORBIDDEN_COMMENT", "You do not have permission to post comments on this share.");

        var errors = _validator.ValidateAddComment(req);
        if (errors.Count > 0) return ServiceResult<CommentDto>.ValidationError(errors);

        var created = await _feedback.AddCommentAsync(new Comment
        {
            ArticleShareId = shareId,
            AuthorUserId = currentUserId,
            CommentText = req.CommentText.Trim(),
            IsSectionSpecific = req.IsSectionSpecific,
            TargetSectionTitle = req.IsSectionSpecific ? req.TargetSectionTitle!.Trim() : null,
            TargetPageNumber = req.IsSectionSpecific ? req.TargetPageNumber : null
        }, ct);

        var author = await _users.GetByIdAsync(currentUserId, ct);
        var article = ua != null ? await _articles.GetByIdAsync(ua.ArticleId, ct) : null;
        var targetUserId = isOwner ? sh.RecipientUserId : (ua?.UserId ?? 0);
        if (targetUserId > 0 && targetUserId != currentUserId)
        {
            await _notifications.NotifyAsync(
                targetUserId,
                "comment",
                "NOTIF_NEW_COMMENT",
                author?.FullName ?? "Researcher",
                article?.Title ?? "Article",
                $"/Sharing/Feedback?shareId={shareId}",
                ct);
        }

        return ServiceResult<CommentDto>.Created(new CommentDto
        {
            CommentId = created.CommentId,
            ArticleShareId = created.ArticleShareId,
            AuthorUserId = created.AuthorUserId,
            CommentText = created.CommentText,
            IsSectionSpecific = created.IsSectionSpecific,
            TargetSectionTitle = created.TargetSectionTitle,
            TargetPageNumber = created.TargetPageNumber,
            CreatedAt = created.CreatedAt,
            EditedAt = created.EditedAt,
            Author = author == null ? null : AuthService.ToDto(author)
        }, "COMMENT_CREATED", "Comment posted successfully.");
    }

    // SC-15 | BR-15: Edit own comment only while share is active
    public async Task<ServiceResult<CommentDto>> UpdateCommentAsync(int commentId, UpdateCommentRequest req, int currentUserId, CancellationToken ct = default)
    {
        var comment = await _feedback.GetCommentByIdAsync(commentId, ct);
        if (comment == null) return ServiceResult<CommentDto>.Fail(404, "COMMENT_NOT_FOUND", "Comment was not found.");

        if (comment.AuthorUserId != currentUserId)
            return ServiceResult<CommentDto>.Fail(403, "FORBIDDEN", "Only the comment author can edit this comment.");

        var sh = await _shares.GetByIdAsync(comment.ArticleShareId, ct);
        if (sh == null || !sh.IsActive)
            return ServiceResult<CommentDto>.Fail(403, "SHARE_REVOKED", "Comments cannot be edited after the share is revoked.");

        var errors = _validator.ValidateUpdateComment(req);
        if (errors.Count > 0) return ServiceResult<CommentDto>.ValidationError(errors);

        var updated = await _feedback.UpdateCommentAsync(commentId, req.CommentText.Trim(), ct);
        var author = await _users.GetByIdAsync(currentUserId, ct);
        return ServiceResult<CommentDto>.Ok(new CommentDto
        {
            CommentId = updated!.CommentId,
            ArticleShareId = updated.ArticleShareId,
            AuthorUserId = updated.AuthorUserId,
            CommentText = updated.CommentText,
            IsSectionSpecific = updated.IsSectionSpecific,
            TargetSectionTitle = updated.TargetSectionTitle,
            TargetPageNumber = updated.TargetPageNumber,
            CreatedAt = updated.CreatedAt,
            EditedAt = updated.EditedAt,
            Author = author == null ? null : AuthService.ToDto(author)
        }, "COMMENT_UPDATED", "Comment updated successfully.");
    }

    // SC-15 | BR-15: Delete own comment only while share is active
    public async Task<ServiceResult<bool>> DeleteCommentAsync(int commentId, int currentUserId, CancellationToken ct = default)
    {
        var comment = await _feedback.GetCommentByIdAsync(commentId, ct);
        if (comment == null) return ServiceResult<bool>.Fail(404, "COMMENT_NOT_FOUND", "Comment was not found.");

        if (comment.AuthorUserId != currentUserId)
            return ServiceResult<bool>.Fail(403, "FORBIDDEN", "Only the comment author can delete this comment.");

        var sh = await _shares.GetByIdAsync(comment.ArticleShareId, ct);
        if (sh == null || !sh.IsActive)
            return ServiceResult<bool>.Fail(403, "SHARE_REVOKED", "Comments cannot be deleted after the share is revoked.");

        await _feedback.DeleteCommentAsync(commentId, ct);
        return ServiceResult<bool>.Ok(true, "COMMENT_DELETED", "Comment deleted successfully.");
    }

    // SC-16 | BR-17: Get review (visible only to owner and reviewer)
    public async Task<ServiceResult<ReviewDto?>> GetReviewAsync(int shareId, int currentUserId, CancellationToken ct = default)
    {
        var sh = await _shares.GetByIdAsync(shareId, ct);
        if (sh == null) return ServiceResult<ReviewDto?>.Fail(404, "SHARE_NOT_FOUND", "Share record was not found.");

        var ua = await _readingList.GetByIdAsync(sh.UserArticleId, ct);
        var isOwner = ua != null && ua.UserId == currentUserId;
        var isRecipient = sh.RecipientUserId == currentUserId;
        if (!isOwner && !isRecipient)
            return ServiceResult<ReviewDto?>.Fail(403, "FORBIDDEN", "Only the owner and reviewer can view this review.");

        var rev = await _feedback.GetReviewByShareIdAsync(shareId, ct);
        if (rev == null) return ServiceResult<ReviewDto?>.Ok(null);

        var reviewer = await _users.GetByIdAsync(rev.ReviewerUserId, ct);
        return ServiceResult<ReviewDto?>.Ok(new ReviewDto
        {
            ReviewId = rev.ReviewId,
            ArticleShareId = rev.ArticleShareId,
            ReviewerUserId = rev.ReviewerUserId,
            RelevanceScore = rev.RelevanceScore,
            ClarityScore = rev.ClarityScore,
            MethodologyScore = rev.MethodologyScore,
            OverallAverage = rev.OverallAverage,
            QualitativeNote = rev.QualitativeNote,
            SubmittedAt = rev.SubmittedAt,
            Reviewer = reviewer == null ? null : AuthService.ToDto(reviewer)
        });
    }

    // SC-16 | BR-17: Submit 3-criteria structured review (active recipient with CanComment, max 1 per share)
    public async Task<ServiceResult<ReviewDto>> SubmitReviewAsync(int shareId, SubmitReviewRequest req, int currentUserId, CancellationToken ct = default)
    {
        var sh = await _shares.GetByIdAsync(shareId, ct);
        if (sh == null) return ServiceResult<ReviewDto>.Fail(404, "SHARE_NOT_FOUND", "Share record was not found.");

        if (!sh.IsActive)
            return ServiceResult<ReviewDto>.Fail(403, "SHARE_REVOKED", "Cannot submit a review for a revoked share.");

        if (sh.RecipientUserId != currentUserId || !sh.CanComment)
            return ServiceResult<ReviewDto>.Fail(403, "FORBIDDEN_REVIEW", "Only an active share recipient with comment permission can submit a review.");

        var existing = await _feedback.GetReviewByShareIdAsync(shareId, ct);
        if (existing != null)
            return ServiceResult<ReviewDto>.Fail(409, "REVIEW_ALREADY_EXISTS", "A structured review has already been submitted for this share.");

        var errors = _validator.ValidateReview(req);
        if (errors.Count > 0) return ServiceResult<ReviewDto>.ValidationError(errors);

        var avg = Math.Round((req.RelevanceScore + req.ClarityScore + req.MethodologyScore) / 3.0m, 2, MidpointRounding.AwayFromZero);
        var created = await _feedback.AddReviewAsync(new Review
        {
            ArticleShareId = shareId,
            ReviewerUserId = currentUserId,
            RelevanceScore = req.RelevanceScore,
            ClarityScore = req.ClarityScore,
            MethodologyScore = req.MethodologyScore,
            OverallAverage = avg,
            QualitativeNote = string.IsNullOrWhiteSpace(req.QualitativeNote) ? null : req.QualitativeNote.Trim()
        }, ct);

        var reviewer = await _users.GetByIdAsync(currentUserId, ct);
        var ua = await _readingList.GetByIdAsync(sh.UserArticleId, ct);
        var article = ua != null ? await _articles.GetByIdAsync(ua.ArticleId, ct) : null;
        if (ua != null)
        {
            await _notifications.NotifyAsync(
                ua.UserId,
                "review",
                "NOTIF_NEW_REVIEW",
                reviewer?.FullName ?? "Reviewer",
                article?.Title ?? "Article",
                $"/Sharing/Feedback?shareId={shareId}",
                ct);
        }

        return ServiceResult<ReviewDto>.Created(new ReviewDto
        {
            ReviewId = created.ReviewId,
            ArticleShareId = created.ArticleShareId,
            ReviewerUserId = created.ReviewerUserId,
            RelevanceScore = created.RelevanceScore,
            ClarityScore = created.ClarityScore,
            MethodologyScore = created.MethodologyScore,
            OverallAverage = created.OverallAverage,
            QualitativeNote = created.QualitativeNote,
            SubmittedAt = created.SubmittedAt,
            Reviewer = reviewer == null ? null : AuthService.ToDto(reviewer)
        }, "REVIEW_SUBMITTED", "Structured review submitted successfully.");
    }
}
