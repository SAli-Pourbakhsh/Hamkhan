using Hamkhan.Data.Interfaces;
using Hamkhan.Domain.Entities;
using Hamkhan.Domain.Enums;
using Hamkhan.Services.Interfaces;
using Hamkhan.Validators;

namespace Hamkhan.Services.Implementations;

public sealed class AttachmentService : IAttachmentService
{
    private readonly IAttachmentRepository _attachments;
    private readonly IArticleRepository _articles;
    private readonly IReadingListRepository _readingList;
    private readonly IShareRepository _shares;
    private readonly IUserRepository _users;
    private readonly IFileStorageService _storage;
    private readonly AttachmentValidator _validator;
    private readonly IAuditLogStore _auditLogs;

    public AttachmentService(
        IAttachmentRepository attachments,
        IArticleRepository articles,
        IReadingListRepository readingList,
        IShareRepository shares,
        IUserRepository users,
        IFileStorageService storage,
        AttachmentValidator validator,
        IAuditLogStore auditLogs)
    {
        _attachments = attachments;
        _articles = articles;
        _readingList = readingList;
        _shares = shares;
        _users = users;
        _storage = storage;
        _validator = validator;
        _auditLogs = auditLogs;
    }

    public async Task<ServiceResult<List<Attachment>>> GetForArticleAsync(int articleId, int currentUserId, UserRole currentRole, int? shareId = null, CancellationToken ct = default)
    {
        var article = await _articles.GetByIdAsync(articleId, ct);
        if (article == null) return ServiceResult<List<Attachment>>.Fail(404, "ARTICLE_NOT_FOUND", "Article was not found.");

        if (shareId.HasValue)
        {
            var sh = await _shares.GetByIdAsync(shareId.Value, ct);
            if (sh == null || !sh.IsActive || !sh.CanViewArticleFile)
                return ServiceResult<List<Attachment>>.Fail(403, "FORBIDDEN_FILE_ACCESS", "File access permission is not enabled for this share.");
        }

        var list = await _attachments.GetByArticleIdAsync(articleId, ct);
        return ServiceResult<List<Attachment>>.Ok(list);
    }

    public async Task<ServiceResult<List<Attachment>>> GetForSummaryAsync(int summaryId, int currentUserId, CancellationToken ct = default)
    {
        var sum = await _readingList.GetSummaryByIdAsync(summaryId, ct);
        if (sum == null) return ServiceResult<List<Attachment>>.Fail(404, "SUMMARY_NOT_FOUND", "Summary was not found.");

        var ua = await _readingList.GetByIdAsync(sum.UserArticleId, ct);
        var isOwner = ua != null && ua.UserId == currentUserId;
        var hasShareAccess = false;
        if (!isOwner)
        {
            var received = await _shares.GetByRecipientUserIdAsync(currentUserId, ct);
            hasShareAccess = received.Any(s => s.UserArticleId == sum.UserArticleId && s.IsActive && s.CanViewSummary);
        }

        if (!isOwner && !hasShareAccess)
            return ServiceResult<List<Attachment>>.Fail(403, "FORBIDDEN_FILE_ACCESS", "You do not have permission to view attachments for this summary.");

        var list = await _attachments.GetBySummaryIdAsync(summaryId, ct);
        return ServiceResult<List<Attachment>>.Ok(list);
    }

    // SC-17 | BR-20: Upload PDF for an article (strict extension, MIME, size, and %PDF magic bytes)
    public async Task<ServiceResult<Attachment>> UploadForArticleAsync(int articleId, IFormFile? file, int currentUserId, UserRole currentRole, CancellationToken ct = default)
    {
        var article = await _articles.GetByIdAsync(articleId, ct);
        if (article == null) return ServiceResult<Attachment>.Fail(404, "ARTICLE_NOT_FOUND", "Article was not found.");

        var hasEntry = (await _readingList.GetByUserAndArticleAsync(currentUserId, articleId, ct)) != null;
        if (article.CreatedByUserId != currentUserId && !hasEntry && currentRole != UserRole.Administrator)
        {
            var actorName = (await _users.GetByIdAsync(currentUserId, ct))?.FullName ?? $"User #{currentUserId}";
            await _auditLogs.RecordAsync(currentUserId, actorName, "PDF_UPLOAD_REJECTED", "Article", articleId.ToString(), "DENIED", $"articleId={articleId}, reason=forbidden", ct);
            return ServiceResult<Attachment>.Fail(403, "FORBIDDEN", "You do not have permission to upload files for this article.");
        }

        var errors = await _validator.ValidatePdfAsync(file, ct);
        if (errors.Count > 0)
        {
            var reason = errors.Values.SelectMany(v => v).FirstOrDefault() ?? "validation_failed";
            var actorName = (await _users.GetByIdAsync(currentUserId, ct))?.FullName ?? $"User #{currentUserId}";
            await _auditLogs.RecordAsync(currentUserId, actorName, "PDF_UPLOAD_REJECTED", "Article", articleId.ToString(), "DENIED", $"articleId={articleId}, reason={reason}, bytes={file?.Length ?? 0}", ct);
            return ServiceResult<Attachment>.ValidationError(errors);
        }

        string storedName;
        await using (var stream = file!.OpenReadStream())
        {
            storedName = await _storage.SavePdfAsync(stream, ct);
        }

        var created = await _attachments.AddAsync(new Attachment
        {
            ArticleId = articleId,
            SummaryId = null,
            OriginalFileName = Path.GetFileName(file.FileName),
            StoredFileName = storedName,
            ContentType = "application/pdf",
            FileSizeBytes = file.Length,
            UploadedByUserId = currentUserId
        }, ct);

        var uploaderName = (await _users.GetByIdAsync(currentUserId, ct))?.FullName ?? $"User #{currentUserId}";
        await _auditLogs.RecordAsync(currentUserId, uploaderName, "PDF_UPLOADED", "Attachment", created.AttachmentId.ToString(), "SUCCESS", $"attachmentId={created.AttachmentId}, articleId={articleId}, bytes={created.FileSizeBytes}", ct);
        return ServiceResult<Attachment>.Created(created, "ATTACHMENT_UPLOADED", "PDF file uploaded successfully.");
    }

    // SC-17 | BR-20: Upload PDF for a summary (owner-only + %PDF magic bytes)
    public async Task<ServiceResult<Attachment>> UploadForSummaryAsync(int summaryId, IFormFile? file, int currentUserId, CancellationToken ct = default)
    {
        var sum = await _readingList.GetSummaryByIdAsync(summaryId, ct);
        if (sum == null) return ServiceResult<Attachment>.Fail(404, "SUMMARY_NOT_FOUND", "Summary was not found.");

        var ua = await _readingList.GetByIdAsync(sum.UserArticleId, ct);
        if (ua == null || ua.UserId != currentUserId)
        {
            var actorName = (await _users.GetByIdAsync(currentUserId, ct))?.FullName ?? $"User #{currentUserId}";
            await _auditLogs.RecordAsync(currentUserId, actorName, "PDF_UPLOAD_REJECTED", "Summary", summaryId.ToString(), "DENIED", $"summaryId={summaryId}, reason=forbidden", ct);
            return ServiceResult<Attachment>.Fail(403, "FORBIDDEN", "Only the summary owner can upload attachments.");
        }

        var errors = await _validator.ValidatePdfAsync(file, ct);
        if (errors.Count > 0)
        {
            var reason = errors.Values.SelectMany(v => v).FirstOrDefault() ?? "validation_failed";
            var actorName = (await _users.GetByIdAsync(currentUserId, ct))?.FullName ?? $"User #{currentUserId}";
            await _auditLogs.RecordAsync(currentUserId, actorName, "PDF_UPLOAD_REJECTED", "Summary", summaryId.ToString(), "DENIED", $"summaryId={summaryId}, reason={reason}, bytes={file?.Length ?? 0}", ct);
            return ServiceResult<Attachment>.ValidationError(errors);
        }

        string storedName;
        await using (var stream = file!.OpenReadStream())
        {
            storedName = await _storage.SavePdfAsync(stream, ct);
        }

        var created = await _attachments.AddAsync(new Attachment
        {
            ArticleId = null,
            SummaryId = summaryId,
            OriginalFileName = Path.GetFileName(file.FileName),
            StoredFileName = storedName,
            ContentType = "application/pdf",
            FileSizeBytes = file.Length,
            UploadedByUserId = currentUserId
        }, ct);

        var uploaderName = (await _users.GetByIdAsync(currentUserId, ct))?.FullName ?? $"User #{currentUserId}";
        await _auditLogs.RecordAsync(currentUserId, uploaderName, "PDF_UPLOADED", "Attachment", created.AttachmentId.ToString(), "SUCCESS", $"attachmentId={created.AttachmentId}, summaryId={summaryId}, bytes={created.FileSizeBytes}", ct);
        return ServiceResult<Attachment>.Created(created, "ATTACHMENT_UPLOADED", "Summary PDF attachment uploaded successfully.");
    }

    // SC-18 | BR-20: Authorized PDF download
    public async Task<ServiceResult<(Stream Stream, string OriginalFileName, string ContentType)>> DownloadAsync(int attachmentId, int currentUserId, UserRole currentRole, CancellationToken ct = default)
    {
        var att = await _attachments.GetByIdAsync(attachmentId, ct);
        if (att == null)
            return ServiceResult<(Stream, string, string)>.Fail(404, "ATTACHMENT_NOT_FOUND", "Attachment was not found.");

        var allowed = false;
        if (att.ArticleId.HasValue)
        {
            var article = await _articles.GetByIdAsync(att.ArticleId.Value, ct);
            if (currentRole == UserRole.Administrator ||
                (article != null && article.CreatedByUserId == currentUserId) ||
                att.UploadedByUserId == currentUserId)
            {
                allowed = true;
            }
            else if ((await _readingList.GetByUserAndArticleAsync(currentUserId, att.ArticleId.Value, ct)) != null)
            {
                allowed = true;
            }
            else
            {
                var received = await _shares.GetByRecipientUserIdAsync(currentUserId, ct);
                foreach (var sh in received.Where(s => s.IsActive && s.CanViewArticleFile))
                {
                    var ua = await _readingList.GetByIdAsync(sh.UserArticleId, ct);
                    if (ua != null && ua.ArticleId == att.ArticleId.Value)
                    {
                        allowed = true;
                        break;
                    }
                }
            }
        }
        else if (att.SummaryId.HasValue)
        {
            var sum = await _readingList.GetSummaryByIdAsync(att.SummaryId.Value, ct);
            if (sum != null)
            {
                var ua = await _readingList.GetByIdAsync(sum.UserArticleId, ct);
                if (ua != null && ua.UserId == currentUserId)
                {
                    allowed = true;
                }
                else
                {
                    var received = await _shares.GetByRecipientUserIdAsync(currentUserId, ct);
                    allowed = received.Any(s => s.UserArticleId == sum.UserArticleId && s.IsActive && s.CanViewSummary);
                }
            }
        }

        if (!allowed)
            return ServiceResult<(Stream, string, string)>.Fail(403, "FORBIDDEN_FILE_ACCESS", "You do not have permission to download this file.");

        var stream = await _storage.OpenReadAsync(att.StoredFileName, ct);
        if (stream == null)
            return ServiceResult<(Stream, string, string)>.Fail(404, "FILE_MISSING_ON_DISK", "Stored PDF file was not found on server.");

        return ServiceResult<(Stream, string, string)>.Ok((stream, att.OriginalFileName, att.ContentType));
    }
}
