using Hamkhan.Contracts.Articles;
using Hamkhan.Data.Interfaces;
using Hamkhan.Data.Repositories;
using Hamkhan.Domain.Entities;
using Hamkhan.Domain.Enums;
using Hamkhan.Services.Interfaces;
using Hamkhan.Validators;

namespace Hamkhan.Services.Implementations;

public sealed class ArticleService : IArticleService
{
    private readonly IArticleRepository _articles;
    private readonly ICategoryRepository _categories;
    private readonly IReadingListRepository _readingList;
    private readonly ArticleValidator _validator;

    public ArticleService(
        IArticleRepository articles,
        ICategoryRepository categories,
        IReadingListRepository readingList,
        ArticleValidator validator)
    {
        _articles = articles;
        _categories = categories;
        _readingList = readingList;
        _validator = validator;
    }

    // SC-05 | FR-04, NFR-05: Server-side search, filter, sort, and pagination
    public async Task<ServiceResult<PagedResult<ArticleDto>>> SearchAsync(ArticleFilterQuery query, int currentUserId, CancellationToken ct = default)
    {
        var allArticles = await _articles.GetAllAsync(ct);
        var catMap = await _articles.GetCategoriesMapAsync(ct);
        var myEntries = await _readingList.GetByUserIdAsync(currentUserId, ct);
        var myMap = myEntries.ToDictionary(x => x.ArticleId);

        var items = allArticles.Select(a =>
        {
            myMap.TryGetValue(a.ArticleId, out var myUa);
            catMap.TryGetValue(a.ArticleId, out var cats);
            return ToDto(a, cats ?? new List<Category>(), myUa);
        }).ToList();

        if (!string.IsNullOrWhiteSpace(query.Query))
        {
            var q = query.Query.Trim().ToLowerInvariant();
            items = items.Where(a =>
                a.Title.ToLowerInvariant().Contains(q) ||
                string.Join(" ", a.Authors).ToLowerInvariant().Contains(q) ||
                (a.Doi ?? string.Empty).ToLowerInvariant().Contains(q) ||
                (a.AbstractText ?? string.Empty).ToLowerInvariant().Contains(q) ||
                string.Join(" ", a.Keywords).ToLowerInvariant().Contains(q)).ToList();
        }

        if (query.CategoryId.HasValue && query.CategoryId.Value > 0)
        {
            items = items.Where(a => a.Categories.Any(c => c.CategoryId == query.CategoryId.Value)).ToList();
        }

        if (query.Year.HasValue && query.Year.Value > 0)
        {
            items = items.Where(a => a.PublicationYear == query.Year.Value).ToList();
        }

        if (!string.IsNullOrWhiteSpace(query.Status) && !string.Equals(query.Status, "ALL", StringComparison.OrdinalIgnoreCase))
        {
            if (string.Equals(query.Status, "NOT_ADDED", StringComparison.OrdinalIgnoreCase))
            {
                items = items.Where(a => a.MyEntry == null).ToList();
            }
            else if (Enum.TryParse<ReadingStatus>(query.Status, true, out var statusEnum))
            {
                items = items.Where(a => a.MyEntry != null && a.MyEntry.ReadingStatus == statusEnum).ToList();
            }
        }

        items = (query.Sort ?? "year_desc").ToLowerInvariant() switch
        {
            "year_asc" => items.OrderBy(a => a.PublicationYear).ThenBy(a => a.ArticleId).ToList(),
            "title_asc" => items.OrderBy(a => a.Title, StringComparer.OrdinalIgnoreCase).ToList(),
            _ => items.OrderByDescending(a => a.PublicationYear).ThenByDescending(a => a.ArticleId).ToList()
        };

        var pageSize = query.PageSize is 8 or 10 or 20 ? query.PageSize : Math.Clamp(query.PageSize, 1, 50);
        var totalCount = items.Count;
        var totalPages = Math.Max(1, (int)Math.Ceiling(totalCount / (double)pageSize));
        var page = Math.Clamp(query.Page, 1, totalPages);
        var paged = items.Skip((page - 1) * pageSize).Take(pageSize).ToList();

        return ServiceResult<PagedResult<ArticleDto>>.Ok(new PagedResult<ArticleDto>
        {
            Items = paged,
            TotalCount = totalCount,
            Page = page,
            PageSize = pageSize,
            TotalPages = totalPages
        });
    }

    public async Task<ServiceResult<List<int>>> GetPublicationYearsAsync(CancellationToken ct = default)
    {
        var all = await _articles.GetAllAsync(ct);
        var years = all.Select(a => a.PublicationYear).Distinct().OrderByDescending(y => y).ToList();
        return ServiceResult<List<int>>.Ok(years);
    }

    public async Task<ServiceResult<ArticleDto>> GetByIdAsync(int articleId, int currentUserId, CancellationToken ct = default)
    {
        var article = await _articles.GetByIdAsync(articleId, ct);
        if (article == null)
        {
            return ServiceResult<ArticleDto>.Fail(404, "ARTICLE_NOT_FOUND", "Article was not found.");
        }

        var cats = await _articles.GetCategoriesForArticleAsync(articleId, ct);
        var myUa = await _readingList.GetByUserAndArticleAsync(currentUserId, articleId, ct);
        int notesCount = 0;
        bool hasSummary = false;
        if (myUa != null)
        {
            var notes = await _readingList.GetNotesByUserArticleIdAsync(myUa.UserArticleId, ct);
            notesCount = notes.Count;
            hasSummary = (await _readingList.GetSummaryByUserArticleIdAsync(myUa.UserArticleId, ct)) != null;
        }

        return ServiceResult<ArticleDto>.Ok(ToDto(article, cats, myUa, notesCount, hasSummary));
    }

    // SC-06 | BR-03, BR-04: Pre-submit duplicate DOI & DOI-less similarity check
    public async Task<ServiceResult<SimilarityCheckResult>> CheckDuplicateAsync(CheckDuplicateRequest req, CancellationToken ct = default)
    {
        var result = new SimilarityCheckResult();
        if (!string.IsNullOrWhiteSpace(req.Doi))
        {
            var norm = JsonArticleRepository.NormalizeDoi(req.Doi);
            var existing = await _articles.FindByNormalizedDoiAsync(norm, req.ExcludeArticleId, ct);
            if (existing != null)
            {
                result.HasDuplicateDoi = true;
                var cats = await _articles.GetCategoriesForArticleAsync(existing.ArticleId, ct);
                result.ExistingDoiArticle = ToDto(existing, cats, null);
                return ServiceResult<SimilarityCheckResult>.Ok(result);
            }
        }

        var all = await _articles.GetAllAsync(ct);
        var similar = FindSimilarWithoutDoi(all, req.Title, req.FirstAuthor, req.PublicationYear, req.ExcludeArticleId);
        var catMap = await _articles.GetCategoriesMapAsync(ct);
        result.SimilarArticles = similar
            .Select(a => ToDto(a, catMap.TryGetValue(a.ArticleId, out var c) ? c : new List<Category>(), null))
            .ToList();
        return ServiceResult<SimilarityCheckResult>.Ok(result);
    }

    // SC-06 | BR-03, BR-04, BR-05: Create new article + auto-create UserArticle (TO_READ)
    public async Task<ServiceResult<object>> CreateAsync(SaveArticleRequest req, int currentUserId, CancellationToken ct = default)
    {
        var errors = _validator.ValidateSave(req);
        if (errors.Count > 0) return ServiceResult<object>.ValidationError(errors);

        var activeCats = (await _categories.GetAllAsync(ct)).Where(c => c.IsActive).Select(c => c.CategoryId).ToHashSet();
        var cleanCatIds = req.CategoryIds.Distinct().ToList();
        if (cleanCatIds.Any(id => !activeCats.Contains(id)))
        {
            return ServiceResult<object>.Fail(400, "INVALID_CATEGORY_SELECTION", "All selected categories must exist and be active.");
        }

        string? normalizedDoi = null;
        if (!string.IsNullOrWhiteSpace(req.Doi))
        {
            normalizedDoi = JsonArticleRepository.NormalizeDoi(req.Doi);
            var existing = await _articles.FindByNormalizedDoiAsync(normalizedDoi, null, ct);
            if (existing != null)
            {
                var exCats = await _articles.GetCategoriesForArticleAsync(existing.ArticleId, ct);
                return ServiceResult<object>.Fail(
                    409,
                    "DUPLICATE_DOI",
                    "An article with this DOI already exists in the repository.",
                    data: new { existingArticle = ToDto(existing, exCats, null) });
            }
        }

        var created = await _articles.AddAsync(new Article
        {
            Title = req.Title.Trim(),
            Authors = req.Authors.Select(a => a.Trim()).Where(a => a.Length >= 2).ToList(),
            PublicationYear = req.PublicationYear,
            Doi = normalizedDoi,
            VenueOrJournal = string.IsNullOrWhiteSpace(req.VenueOrJournal) ? null : req.VenueOrJournal.Trim(),
            AbstractText = string.IsNullOrWhiteSpace(req.AbstractText) ? null : req.AbstractText.Trim(),
            Keywords = (req.Keywords ?? new List<string>()).Select(k => k.Trim()).Where(k => k.Length > 0).ToList(),
            ExternalAccessUrl = string.IsNullOrWhiteSpace(req.ExternalAccessUrl) ? null : req.ExternalAccessUrl.Trim(),
            CreatedByUserId = currentUserId
        }, cleanCatIds, ct);

        // BR-05: Automatically add to creator's personal reading list with TO_READ
        var ua = await _readingList.AddAsync(new UserArticle
        {
            UserId = currentUserId,
            ArticleId = created.ArticleId,
            ReadingStatus = ReadingStatus.TO_READ,
            AddedAt = DateTime.UtcNow.ToString("O"),
            StartedReadingAt = null,
            CompletedReadingAt = null,
            PersonalPriority = req.PersonalPriority
        }, ct);

        var cats = await _articles.GetCategoriesForArticleAsync(created.ArticleId, ct);
        return ServiceResult<object>.Created(ToDto(created, cats, ua), "ARTICLE_CREATED", "Article created and added to your reading list.");
    }

    // SC-07 | BR-03, BR-06: Update article metadata (creator or Administrator only)
    public async Task<ServiceResult<object>> UpdateAsync(int articleId, SaveArticleRequest req, int currentUserId, UserRole currentRole, CancellationToken ct = default)
    {
        var existing = await _articles.GetByIdAsync(articleId, ct);
        if (existing == null)
        {
            return ServiceResult<object>.Fail(404, "ARTICLE_NOT_FOUND", "Article was not found.");
        }

        // BR-06: Ownership / Admin check
        if (existing.CreatedByUserId != currentUserId && currentRole != UserRole.Administrator)
        {
            return ServiceResult<object>.Fail(403, "FORBIDDEN", "Only the article creator or an administrator can edit this article.");
        }

        var errors = _validator.ValidateSave(req);
        if (errors.Count > 0) return ServiceResult<object>.ValidationError(errors);

        var activeCats = (await _categories.GetAllAsync(ct)).Where(c => c.IsActive).Select(c => c.CategoryId).ToHashSet();
        var cleanCatIds = req.CategoryIds.Distinct().ToList();
        if (cleanCatIds.Any(id => !activeCats.Contains(id)))
        {
            return ServiceResult<object>.Fail(400, "INVALID_CATEGORY_SELECTION", "All selected categories must exist and be active.");
        }

        string? normalizedDoi = null;
        if (!string.IsNullOrWhiteSpace(req.Doi))
        {
            normalizedDoi = JsonArticleRepository.NormalizeDoi(req.Doi);
            var dup = await _articles.FindByNormalizedDoiAsync(normalizedDoi, articleId, ct);
            if (dup != null)
            {
                var exCats = await _articles.GetCategoriesForArticleAsync(dup.ArticleId, ct);
                return ServiceResult<object>.Fail(
                    409,
                    "DUPLICATE_DOI",
                    "Another article already uses this DOI.",
                    data: new { existingArticle = ToDto(dup, exCats, null) });
            }
        }

        existing.Title = req.Title.Trim();
        existing.Authors = req.Authors.Select(a => a.Trim()).Where(a => a.Length >= 2).ToList();
        existing.PublicationYear = req.PublicationYear;
        existing.Doi = normalizedDoi;
        existing.VenueOrJournal = string.IsNullOrWhiteSpace(req.VenueOrJournal) ? null : req.VenueOrJournal.Trim();
        existing.AbstractText = string.IsNullOrWhiteSpace(req.AbstractText) ? null : req.AbstractText.Trim();
        existing.Keywords = (req.Keywords ?? new List<string>()).Select(k => k.Trim()).Where(k => k.Length > 0).ToList();
        existing.ExternalAccessUrl = string.IsNullOrWhiteSpace(req.ExternalAccessUrl) ? null : req.ExternalAccessUrl.Trim();

        var updated = await _articles.UpdateAsync(existing, cleanCatIds, ct);
        var cats = await _articles.GetCategoriesForArticleAsync(articleId, ct);
        var myUa = await _readingList.GetByUserAndArticleAsync(currentUserId, articleId, ct);
        return ServiceResult<object>.Ok(ToDto(updated!, cats, myUa), "ARTICLE_UPDATED", "Article metadata updated successfully.");
    }

    private static List<Article> FindSimilarWithoutDoi(List<Article> all, string? title, string? firstAuthor, int? year, int? excludeId)
    {
        var normTitle = (title ?? string.Empty).Trim().ToLowerInvariant();
        if (normTitle.Length < 6) return new List<Article>();
        var titleWords = normTitle.Split(' ', StringSplitOptions.RemoveEmptyEntries).Where(w => w.Length >= 3).ToHashSet();
        var normAuthor = (firstAuthor ?? string.Empty).Trim().ToLowerInvariant();

        var matches = new List<Article>();
        foreach (var a in all)
        {
            if (excludeId.HasValue && a.ArticleId == excludeId.Value) continue;
            var aTitle = a.Title.Trim().ToLowerInvariant();
            var aWords = aTitle.Split(' ', StringSplitOptions.RemoveEmptyEntries).Where(w => w.Length >= 3).ToHashSet();
            var overlap = titleWords.Count > 0 ? titleWords.Intersect(aWords).Count() / (double)titleWords.Count : 0;
            var titleSimilar = aTitle.Contains(normTitle) || normTitle.Contains(aTitle) || overlap >= 0.55;
            if (!titleSimilar) continue;

            var yearMatch = !year.HasValue || Math.Abs(a.PublicationYear - year.Value) <= 1;
            var authorMatch = string.IsNullOrEmpty(normAuthor) ||
                              a.Authors.Any(au => au.ToLowerInvariant().Contains(normAuthor));
            if (yearMatch || authorMatch)
            {
                matches.Add(a);
            }
        }
        return matches.Take(3).ToList();
    }

    public static ArticleDto ToDto(Article a, List<Category> cats, UserArticle? myUa, int notesCount = 0, bool hasSummary = false) => new()
    {
        ArticleId = a.ArticleId,
        Title = a.Title,
        Authors = a.Authors,
        PublicationYear = a.PublicationYear,
        Doi = a.Doi,
        VenueOrJournal = a.VenueOrJournal,
        AbstractText = a.AbstractText,
        Keywords = a.Keywords,
        ExternalAccessUrl = a.ExternalAccessUrl,
        CreatedByUserId = a.CreatedByUserId,
        Categories = cats,
        MyEntry = myUa == null ? null : new UserArticleBriefDto
        {
            UserArticleId = myUa.UserArticleId,
            ReadingStatus = myUa.ReadingStatus,
            PersonalPriority = myUa.PersonalPriority,
            NotesCount = notesCount,
            HasSummary = hasSummary
        }
    };
}
