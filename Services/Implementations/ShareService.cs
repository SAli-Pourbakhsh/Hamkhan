using Hamkhan.Contracts.Shares;
using Hamkhan.Data.Interfaces;
using Hamkhan.Domain.Entities;
using Hamkhan.Domain.Enums;
using Hamkhan.Services.Interfaces;
using Hamkhan.Validators;

namespace Hamkhan.Services.Implementations;

public sealed class ShareService : IShareService
{
    private readonly IShareRepository _shares;
    private readonly IReadingListRepository _readingList;
    private readonly IArticleRepository _articles;
    private readonly IUserRepository _users;
    private readonly IAttachmentRepository _attachments;
    private readonly INotificationService _notifications;
    private readonly ShareValidator _validator;
    private readonly IAuditLogStore _auditLogs;

    public ShareService(
        IShareRepository shares,
        IReadingListRepository readingList,
        IArticleRepository articles,
        IUserRepository users,
        IAttachmentRepository attachments,
        INotificationService notifications,
        ShareValidator validator,
        IAuditLogStore auditLogs)
    {
        _shares = shares;
        _readingList = readingList;
        _articles = articles;
        _users = users;
        _attachments = attachments;
        _notifications = notifications;
        _validator = validator;
        _auditLogs = auditLogs;
    }

    public async Task<ServiceResult<List<ShareDto>>> GetOwnedAsync(int ownerUserId, CancellationToken ct = default)
    {
        var shares = await _shares.GetByOwnerUserIdAsync(ownerUserId, ct);
        var list = new List<ShareDto>();
        foreach (var sh in shares)
        {
            list.Add(await EnrichShareAsync(sh, ct));
        }
        return ServiceResult<List<ShareDto>>.Ok(list);
    }

    public async Task<ServiceResult<List<ShareDto>>> GetReceivedAsync(int recipientUserId, bool onlyActive = false, CancellationToken ct = default)
    {
        var shares = await _shares.GetByRecipientUserIdAsync(recipientUserId, ct);
        if (onlyActive) shares = shares.Where(s => s.IsActive).ToList();
        var list = new List<ShareDto>();
        foreach (var sh in shares)
        {
            list.Add(await EnrichShareAsync(sh, ct));
        }
        return ServiceResult<List<ShareDto>>.Ok(list);
    }

    // SC-13 | BR-10..14: Get enriched share (owner or recipient only)
    public async Task<ServiceResult<ShareDto>> GetByIdAsync(int shareId, int currentUserId, CancellationToken ct = default)
    {
        var sh = await _shares.GetByIdAsync(shareId, ct);
        if (sh == null)
            return ServiceResult<ShareDto>.Fail(404, "SHARE_NOT_FOUND", "Share record was not found.");

        var ua = await _readingList.GetByIdAsync(sh.UserArticleId, ct);
        var isOwner = ua != null && ua.UserId == currentUserId;
        var isRecipient = sh.RecipientUserId == currentUserId;
        if (!isOwner && !isRecipient)
            return ServiceResult<ShareDto>.Fail(403, "FORBIDDEN", "You do not have access to this share record.");

        return ServiceResult<ShareDto>.Ok(await EnrichShareAsync(sh, ct));
    }

    // SC-13 | BR-10, BR-11, BR-12: Create granular opt-in share
    public async Task<ServiceResult<ShareDto>> CreateAsync(CreateShareRequest req, int ownerUserId, CancellationToken ct = default)
    {
        var errors = _validator.ValidateCreate(req);
        if (errors.Count > 0) return ServiceResult<ShareDto>.ValidationError(errors);

        var ua = await _readingList.GetByIdAsync(req.UserArticleId, ct);
        if (ua == null)
            return ServiceResult<ShareDto>.Fail(404, "USER_ARTICLE_NOT_FOUND", "Reading list entry was not found.");

        if (ua.UserId != ownerUserId)
            return ServiceResult<ShareDto>.Fail(403, "FORBIDDEN", "Only the entry owner can share this article.");

        if (req.RecipientUserId == ownerUserId)
            return ServiceResult<ShareDto>.Fail(400, "SELF_SHARE_NOT_ALLOWED", "You cannot share an article with yourself.");

        var recipient = await _users.GetByIdAsync(req.RecipientUserId, ct);
        if (recipient == null)
            return ServiceResult<ShareDto>.Fail(404, "RECIPIENT_NOT_FOUND", "Recipient user was not found.");

        if (!recipient.IsActive)
            return ServiceResult<ShareDto>.Fail(400, "RECIPIENT_INACTIVE", "Cannot share an article with an inactive user.");

        if (recipient.Role == UserRole.Administrator)
            return ServiceResult<ShareDto>.Fail(400, "RECIPIENT_INVALID_ROLE", "Articles can only be shared with researchers.");

        var existingActive = await _shares.FindActiveShareAsync(req.UserArticleId, req.RecipientUserId, ct);
        if (existingActive != null)
            return ServiceResult<ShareDto>.Fail(409, "DUPLICATE_ACTIVE_SHARE", "An active share with this recipient already exists for this entry.");

        var created = await _shares.AddAsync(new ArticleShare
        {
            UserArticleId = req.UserArticleId,
            RecipientUserId = req.RecipientUserId,
            CanViewMetadata = req.CanViewMetadata,
            CanViewArticleFile = req.CanViewArticleFile,
            CanViewSummary = req.CanViewSummary,
            CanComment = req.CanComment,
            CanViewReadingProgress = req.CanViewReadingProgress,
            IsActive = true,
            SharedAt = DateTime.UtcNow.ToString("O"),
            RevokedAt = null
        }, ct);

        var owner = await _users.GetByIdAsync(ownerUserId, ct);
        var article = await _articles.GetByIdAsync(ua.ArticleId, ct);
        await _notifications.NotifyAsync(
            recipient.UserId,
            "share",
            "NOTIF_NEW_SHARE",
            owner?.FullName ?? "Researcher",
            article?.Title ?? "Article",
            "/Sharing/SharedWithMe",
            ct);

        await _auditLogs.RecordAsync(
            ownerUserId,
            owner?.FullName ?? $"User #{ownerUserId}",
            "SHARE_CREATED",
            "ArticleShare",
            created.ArticleShareId.ToString(),
            "SUCCESS",
            $"shareId={created.ArticleShareId}, userArticleId={created.UserArticleId}, recipientId={created.RecipientUserId}",
            ct);

        return ServiceResult<ShareDto>.Created(await EnrichShareAsync(created, ct), "SHARE_CREATED", "Article shared successfully.");
    }

    // SC-14 | BR-13, BR-14: Revoke share (owner-only; preserves comment/review history read-only)
    public async Task<ServiceResult<ShareDto>> RevokeAsync(int shareId, int ownerUserId, CancellationToken ct = default)
    {
        var sh = await _shares.GetByIdAsync(shareId, ct);
        if (sh == null)
            return ServiceResult<ShareDto>.Fail(404, "SHARE_NOT_FOUND", "Share record was not found.");

        var ua = await _readingList.GetByIdAsync(sh.UserArticleId, ct);
        if (ua == null || ua.UserId != ownerUserId)
            return ServiceResult<ShareDto>.Fail(403, "FORBIDDEN", "Only the share owner can revoke this share.");

        var revoked = await _shares.RevokeAsync(shareId, ct);
        var owner = await _users.GetByIdAsync(ownerUserId, ct);
        await _auditLogs.RecordAsync(
            ownerUserId,
            owner?.FullName ?? $"User #{ownerUserId}",
            "SHARE_REVOKED",
            "ArticleShare",
            shareId.ToString(),
            "SUCCESS",
            $"shareId={shareId}, recipientId={sh.RecipientUserId}",
            ct);

        return ServiceResult<ShareDto>.Ok(await EnrichShareAsync(revoked!, ct), "SHARE_REVOKED", "Share revoked successfully.");
    }

    // Null-safe & permission-enforced enrichment (BR-10..14)
    private async Task<ShareDto> EnrichShareAsync(ArticleShare sh, CancellationToken ct)
    {
        var ua = await _readingList.GetByIdAsync(sh.UserArticleId, ct);
        var article = ua != null ? await _articles.GetByIdAsync(ua.ArticleId, ct) : null;
        var cats = article != null ? await _articles.GetCategoriesForArticleAsync(article.ArticleId, ct) : new List<Category>();
        var owner = ua != null ? await _users.GetByIdAsync(ua.UserId, ct) : null;
        var recipient = await _users.GetByIdAsync(sh.RecipientUserId, ct);

        Summary? summary = null;
        var summaryAtts = new List<Attachment>();
        if (sh.IsActive && sh.CanViewSummary && ua != null)
        {
            summary = await _readingList.GetSummaryByUserArticleIdAsync(ua.UserArticleId, ct);
            if (summary != null)
            {
                summaryAtts = await _attachments.GetBySummaryIdAsync(summary.SummaryId, ct);
            }
        }

        var articleAtts = (sh.IsActive && sh.CanViewArticleFile && article != null)
            ? await _attachments.GetByArticleIdAsync(article.ArticleId, ct)
            : new List<Attachment>();

        return new ShareDto
        {
            ArticleShareId = sh.ArticleShareId,
            UserArticleId = sh.UserArticleId,
            RecipientUserId = sh.RecipientUserId,
            CanViewMetadata = sh.CanViewMetadata,
            CanViewArticleFile = sh.CanViewArticleFile,
            CanViewSummary = sh.CanViewSummary,
            CanComment = sh.CanComment,
            CanViewReadingProgress = sh.CanViewReadingProgress,
            IsActive = sh.IsActive,
            SharedAt = sh.SharedAt,
            RevokedAt = sh.RevokedAt,
            Article = article == null ? null : ArticleService.ToDto(article, cats, null),
            Owner = owner == null ? null : AuthService.ToDto(owner),
            Recipient = recipient == null ? null : AuthService.ToDto(recipient),
            Summary = summary,
            ArticleAttachments = articleAtts,
            SummaryAttachments = summaryAtts,
            OwnerReadingStatus = (sh.IsActive && sh.CanViewReadingProgress && ua != null) ? ua.ReadingStatus : null
        };
    }
}
