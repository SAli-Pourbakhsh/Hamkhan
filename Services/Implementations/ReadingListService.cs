using Hamkhan.Contracts.ReadingList;
using Hamkhan.Data.Interfaces;
using Hamkhan.Domain.Entities;
using Hamkhan.Domain.Enums;
using Hamkhan.Services.Interfaces;

namespace Hamkhan.Services.Implementations;

public sealed class ReadingListService : IReadingListService
{
    private readonly IReadingListRepository _readingList;
    private readonly IArticleRepository _articles;
    private readonly IFileStorageService _storage;

    public ReadingListService(
        IReadingListRepository readingList,
        IArticleRepository articles,
        IFileStorageService storage)
    {
        _readingList = readingList;
        _articles = articles;
        _storage = storage;
    }

    // SC-08 | FR-05: List personal reading list entries with article, summary, and note count
    public async Task<ServiceResult<List<UserArticleDto>>> GetForUserAsync(int userId, string? status = null, string? query = null, CancellationToken ct = default)
    {
        var entries = await _readingList.GetByUserIdAsync(userId, ct);
        var allArticles = (await _articles.GetAllAsync(ct)).ToDictionary(a => a.ArticleId);
        var catMap = await _articles.GetCategoriesMapAsync(ct);

        var dtos = new List<UserArticleDto>();
        foreach (var ua in entries.OrderByDescending(x => x.AddedAt))
        {
            allArticles.TryGetValue(ua.ArticleId, out var art);
            var sum = await _readingList.GetSummaryByUserArticleIdAsync(ua.UserArticleId, ct);
            var notes = await _readingList.GetNotesByUserArticleIdAsync(ua.UserArticleId, ct);
            var cats = art != null && catMap.TryGetValue(art.ArticleId, out var c) ? c : new List<Category>();

            dtos.Add(new UserArticleDto
            {
                UserArticleId = ua.UserArticleId,
                UserId = ua.UserId,
                ArticleId = ua.ArticleId,
                ReadingStatus = ua.ReadingStatus,
                AddedAt = ua.AddedAt,
                StartedReadingAt = ua.StartedReadingAt,
                CompletedReadingAt = ua.CompletedReadingAt,
                PersonalPriority = ua.PersonalPriority,
                Article = art == null ? null : ArticleService.ToDto(art, cats, ua, notes.Count, sum != null),
                Summary = sum,
                NotesCount = notes.Count
            });
        }

        if (!string.IsNullOrWhiteSpace(status) && !string.Equals(status, "ALL", StringComparison.OrdinalIgnoreCase))
        {
            if (Enum.TryParse<ReadingStatus>(status, true, out var st))
            {
                dtos = dtos.Where(x => x.ReadingStatus == st).ToList();
            }
        }

        if (!string.IsNullOrWhiteSpace(query))
        {
            var q = query.Trim().ToLowerInvariant();
            dtos = dtos.Where(x =>
                (x.Article?.Title ?? string.Empty).ToLowerInvariant().Contains(q) ||
                string.Join(" ", x.Article?.Authors ?? new List<string>()).ToLowerInvariant().Contains(q) ||
                (x.Article?.Doi ?? string.Empty).ToLowerInvariant().Contains(q)).ToList();
        }

        return ServiceResult<List<UserArticleDto>>.Ok(dtos);
    }

    // SC-08 | BR-05, BR-06: Add existing repository article to personal reading list
    public async Task<ServiceResult<UserArticleDto>> AddAsync(AddReadingListRequest req, int userId, CancellationToken ct = default)
    {
        var article = await _articles.GetByIdAsync(req.ArticleId, ct);
        if (article == null)
        {
            return ServiceResult<UserArticleDto>.Fail(404, "ARTICLE_NOT_FOUND", "Article was not found.");
        }

        var existing = await _readingList.GetByUserAndArticleAsync(userId, req.ArticleId, ct);
        if (existing != null)
        {
            return ServiceResult<UserArticleDto>.Fail(409, "ALREADY_IN_READING_LIST", "This article is already in your personal reading list.");
        }

        var created = await _readingList.AddAsync(new UserArticle
        {
            UserId = userId,
            ArticleId = req.ArticleId,
            ReadingStatus = ReadingStatus.TO_READ,
            AddedAt = DateTime.UtcNow.ToString("O"),
            StartedReadingAt = null,
            CompletedReadingAt = null,
            PersonalPriority = req.PersonalPriority
        }, ct);

        var cats = await _articles.GetCategoriesForArticleAsync(article.ArticleId, ct);
        return ServiceResult<UserArticleDto>.Created(new UserArticleDto
        {
            UserArticleId = created.UserArticleId,
            UserId = created.UserId,
            ArticleId = created.ArticleId,
            ReadingStatus = created.ReadingStatus,
            AddedAt = created.AddedAt,
            StartedReadingAt = created.StartedReadingAt,
            CompletedReadingAt = created.CompletedReadingAt,
            PersonalPriority = created.PersonalPriority,
            Article = ArticleService.ToDto(article, cats, created)
        }, "READING_LIST_ADDED", "Article added to your reading list.");
    }

    // SC-09 | BR-07: Strict 4-transition reading status state machine
    public async Task<ServiceResult<UserArticleDto>> UpdateStatusAsync(int userArticleId, UpdateStatusRequest req, int userId, CancellationToken ct = default)
    {
        var ua = await _readingList.GetByIdAsync(userArticleId, ct);
        if (ua == null)
        {
            return ServiceResult<UserArticleDto>.Fail(404, "USER_ARTICLE_NOT_FOUND", "Reading list entry was not found.");
        }

        if (ua.UserId != userId)
        {
            return ServiceResult<UserArticleDto>.Fail(403, "FORBIDDEN", "You can only update your own reading list entries.");
        }

        var from = ua.ReadingStatus;
        var to = req.ReadingStatus;

        if (from != to)
        {
            var isValidTransition = (from, to) switch
            {
                (ReadingStatus.TO_READ, ReadingStatus.IN_PROGRESS) => true,
                (ReadingStatus.IN_PROGRESS, ReadingStatus.COMPLETED) => true,
                (ReadingStatus.COMPLETED, ReadingStatus.IN_PROGRESS) => true,
                (ReadingStatus.IN_PROGRESS, ReadingStatus.TO_READ) => true,
                _ => false
            };

            if (!isValidTransition)
            {
                return ServiceResult<UserArticleDto>.Fail(
                    400,
                    "INVALID_STATUS_TRANSITION",
                    $"Transition from {from} to {to} is not allowed. Articles must move through IN_PROGRESS first.");
            }

            var now = DateTime.UtcNow.ToString("O");
            ua.ReadingStatus = to;
            if (to == ReadingStatus.IN_PROGRESS)
            {
                ua.StartedReadingAt ??= now;
                ua.CompletedReadingAt = null;
            }
            else if (to == ReadingStatus.COMPLETED)
            {
                ua.StartedReadingAt ??= now;
                ua.CompletedReadingAt = now;
            }
            else if (to == ReadingStatus.TO_READ)
            {
                ua.CompletedReadingAt = null;
            }

            ua = (await _readingList.UpdateAsync(ua, ct))!;
        }

        return ServiceResult<UserArticleDto>.Ok(new UserArticleDto
        {
            UserArticleId = ua.UserArticleId,
            UserId = ua.UserId,
            ArticleId = ua.ArticleId,
            ReadingStatus = ua.ReadingStatus,
            AddedAt = ua.AddedAt,
            StartedReadingAt = ua.StartedReadingAt,
            CompletedReadingAt = ua.CompletedReadingAt,
            PersonalPriority = ua.PersonalPriority
        }, "STATUS_UPDATED", "Reading status updated.");
    }

    // SC-10 | BR-18: Remove UserArticle without deleting repository Article; clean summary/attachments/notes & revoke shares
    public async Task<ServiceResult<bool>> RemoveAsync(int userArticleId, int userId, CancellationToken ct = default)
    {
        var ua = await _readingList.GetByIdAsync(userArticleId, ct);
        if (ua == null)
        {
            return ServiceResult<bool>.Fail(404, "USER_ARTICLE_NOT_FOUND", "Reading list entry was not found.");
        }

        if (ua.UserId != userId)
        {
            return ServiceResult<bool>.Fail(403, "FORBIDDEN", "You can only remove your own reading list entries.");
        }

        var (removed, deletedFiles) = await _readingList.RemoveCascadeAsync(userArticleId, ct);
        foreach (var file in deletedFiles)
        {
            _storage.DeleteIfExists(file);
        }

        return removed
            ? ServiceResult<bool>.Ok(true, "USER_ARTICLE_REMOVED", "Entry removed from your personal reading list.")
            : ServiceResult<bool>.Fail(404, "USER_ARTICLE_NOT_FOUND", "Reading list entry was not found.");
    }
}
