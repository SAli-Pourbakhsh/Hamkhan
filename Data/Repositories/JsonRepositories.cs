using Hamkhan.Data.Interfaces;
using Hamkhan.Domain.Entities;

namespace Hamkhan.Data.Repositories;

public sealed class JsonUserRepository : IUserRepository
{
    private readonly IHamkhanDataStore _store;
    public JsonUserRepository(IHamkhanDataStore store) => _store = store;

    public Task<List<User>> GetAllAsync(CancellationToken ct = default) =>
        _store.ReadAsync(db => db.Users.Select(CloneUser).ToList(), ct);

    public Task<User?> GetByIdAsync(int userId, CancellationToken ct = default) =>
        _store.ReadAsync(db =>
        {
            var u = db.Users.FirstOrDefault(x => x.UserId == userId);
            return u == null ? null : CloneUser(u);
        }, ct);

    public Task<User?> GetByEmailAsync(string email, CancellationToken ct = default)
    {
        var norm = (email ?? string.Empty).Trim().ToLowerInvariant();
        return _store.ReadAsync(db =>
        {
            var u = db.Users.FirstOrDefault(x => x.Email.Trim().ToLowerInvariant() == norm);
            return u == null ? null : CloneUser(u);
        }, ct);
    }

    public Task<User> AddAsync(User user, CancellationToken ct = default) =>
        _store.WriteAsync(db =>
        {
            user.UserId = db.Users.Count > 0 ? db.Users.Max(x => x.UserId) + 1 : 1;
            var stored = CloneUser(user);
            db.Users.Add(stored);
            return CloneUser(stored);
        }, ct);

    public Task<User?> UpdateAsync(User user, CancellationToken ct = default) =>
        _store.WriteAsync(db =>
        {
            var existing = db.Users.FirstOrDefault(x => x.UserId == user.UserId);
            if (existing == null) return null;
            existing.FullName = user.FullName;
            existing.AcademicAffiliation = user.AcademicAffiliation;
            existing.IsActive = user.IsActive;
            return CloneUser(existing);
        }, ct);

    private static User CloneUser(User u) => new()
    {
        UserId = u.UserId,
        FullName = u.FullName,
        Email = u.Email,
        Role = u.Role,
        AcademicAffiliation = u.AcademicAffiliation,
        IsActive = u.IsActive,
        CreatedAt = u.CreatedAt
    };
}

public sealed class JsonCategoryRepository : ICategoryRepository
{
    private readonly IHamkhanDataStore _store;
    public JsonCategoryRepository(IHamkhanDataStore store) => _store = store;

    public Task<List<Category>> GetAllAsync(CancellationToken ct = default) =>
        _store.ReadAsync(db => db.Categories.Select(CloneCategory).ToList(), ct);

    public Task<Category?> GetByIdAsync(int categoryId, CancellationToken ct = default) =>
        _store.ReadAsync(db =>
        {
            var c = db.Categories.FirstOrDefault(x => x.CategoryId == categoryId);
            return c == null ? null : CloneCategory(c);
        }, ct);

    public Task<Category?> GetBySlugAsync(string slug, CancellationToken ct = default)
    {
        var norm = (slug ?? string.Empty).Trim().ToLowerInvariant();
        return _store.ReadAsync(db =>
        {
            var c = db.Categories.FirstOrDefault(x => x.Slug.Trim().ToLowerInvariant() == norm);
            return c == null ? null : CloneCategory(c);
        }, ct);
    }

    public Task<List<ArticleCategory>> GetArticleCategoriesAsync(CancellationToken ct = default) =>
        _store.ReadAsync(db => db.ArticleCategories.Select(ac => new ArticleCategory
        {
            ArticleId = ac.ArticleId,
            CategoryId = ac.CategoryId,
            AssignedAt = ac.AssignedAt
        }).ToList(), ct);

    public Task<Category> AddAsync(Category category, CancellationToken ct = default) =>
        _store.WriteAsync(db =>
        {
            category.CategoryId = db.Categories.Count > 0 ? db.Categories.Max(x => x.CategoryId) + 1 : 1;
            var stored = CloneCategory(category);
            db.Categories.Add(stored);
            return CloneCategory(stored);
        }, ct);

    public Task<Category?> UpdateAsync(Category category, CancellationToken ct = default) =>
        _store.WriteAsync(db =>
        {
            var existing = db.Categories.FirstOrDefault(x => x.CategoryId == category.CategoryId);
            if (existing == null) return null;
            existing.Name = category.Name;
            existing.Slug = category.Slug;
            existing.Description = category.Description;
            existing.IsActive = category.IsActive;
            return CloneCategory(existing);
        }, ct);

    public Task<(string DeletedName, string? ReplacementName, int MovedCount)> DeleteWithReassignmentAsync(
        int categoryId,
        int? replacementCategoryId,
        CancellationToken ct = default) =>
        _store.WriteAsync(db =>
        {
            var cat = db.Categories.First(x => x.CategoryId == categoryId);
            var deletedName = cat.Name;
            string? replacementName = null;
            var movedCount = 0;

            var links = db.ArticleCategories.Where(ac => ac.CategoryId == categoryId).ToList();
            if (links.Count > 0 && replacementCategoryId.HasValue)
            {
                var rep = db.Categories.First(x => x.CategoryId == replacementCategoryId.Value);
                replacementName = rep.Name;

                var existingTargetArticles = db.ArticleCategories
                    .Where(ac => ac.CategoryId == rep.CategoryId)
                    .Select(ac => ac.ArticleId)
                    .ToHashSet();

                foreach (var link in links)
                {
                    if (existingTargetArticles.Contains(link.ArticleId))
                    {
                        db.ArticleCategories.Remove(link);
                    }
                    else
                    {
                        // Preserve original assignedAt per BR-19
                        link.CategoryId = rep.CategoryId;
                        existingTargetArticles.Add(link.ArticleId);
                    }
                    movedCount++;
                }
            }

            db.Categories.Remove(cat);
            return (deletedName, replacementName, movedCount);
        }, ct);

    private static Category CloneCategory(Category c) => new()
    {
        CategoryId = c.CategoryId,
        Name = c.Name,
        Slug = c.Slug,
        Description = c.Description,
        IsActive = c.IsActive
    };
}

public sealed class JsonArticleRepository : IArticleRepository
{
    private readonly IHamkhanDataStore _store;
    public JsonArticleRepository(IHamkhanDataStore store) => _store = store;

    public Task<List<Article>> GetAllAsync(CancellationToken ct = default) =>
        _store.ReadAsync(db => db.Articles.Select(CloneArticle).ToList(), ct);

    public Task<Article?> GetByIdAsync(int articleId, CancellationToken ct = default) =>
        _store.ReadAsync(db =>
        {
            var a = db.Articles.FirstOrDefault(x => x.ArticleId == articleId);
            return a == null ? null : CloneArticle(a);
        }, ct);

    public Task<Article?> FindByNormalizedDoiAsync(string normalizedDoi, int? excludeArticleId = null, CancellationToken ct = default) =>
        _store.ReadAsync(db =>
        {
            var a = db.Articles.FirstOrDefault(x =>
                (!excludeArticleId.HasValue || x.ArticleId != excludeArticleId.Value) &&
                !string.IsNullOrWhiteSpace(x.Doi) &&
                NormalizeDoi(x.Doi) == normalizedDoi);
            return a == null ? null : CloneArticle(a);
        }, ct);

    public Task<List<Category>> GetCategoriesForArticleAsync(int articleId, CancellationToken ct = default) =>
        _store.ReadAsync(db =>
        {
            var catIds = db.ArticleCategories
                .Where(ac => ac.ArticleId == articleId)
                .Select(ac => ac.CategoryId)
                .ToHashSet();
            return db.Categories
                .Where(c => catIds.Contains(c.CategoryId))
                .Select(c => new Category
                {
                    CategoryId = c.CategoryId,
                    Name = c.Name,
                    Slug = c.Slug,
                    Description = c.Description,
                    IsActive = c.IsActive
                }).ToList();
        }, ct);

    public Task<Dictionary<int, List<Category>>> GetCategoriesMapAsync(CancellationToken ct = default) =>
        _store.ReadAsync(db =>
        {
            var catById = db.Categories.ToDictionary(c => c.CategoryId);
            var map = new Dictionary<int, List<Category>>();
            foreach (var ac in db.ArticleCategories)
            {
                if (!catById.TryGetValue(ac.CategoryId, out var c)) continue;
                if (!map.TryGetValue(ac.ArticleId, out var list))
                {
                    list = new List<Category>();
                    map[ac.ArticleId] = list;
                }
                list.Add(new Category
                {
                    CategoryId = c.CategoryId,
                    Name = c.Name,
                    Slug = c.Slug,
                    Description = c.Description,
                    IsActive = c.IsActive
                });
            }
            return map;
        }, ct);

    public Task<Article> AddAsync(Article article, List<int> categoryIds, CancellationToken ct = default) =>
        _store.WriteAsync(db =>
        {
            article.ArticleId = db.Articles.Count > 0 ? db.Articles.Max(x => x.ArticleId) + 1 : 101;
            var stored = CloneArticle(article);
            db.Articles.Add(stored);
            var now = DateTime.UtcNow.ToString("O");
            foreach (var cid in categoryIds.Distinct())
            {
                db.ArticleCategories.Add(new ArticleCategory
                {
                    ArticleId = stored.ArticleId,
                    CategoryId = cid,
                    AssignedAt = now
                });
            }
            return CloneArticle(stored);
        }, ct);

    public Task<Article?> UpdateAsync(Article article, List<int> categoryIds, CancellationToken ct = default) =>
        _store.WriteAsync(db =>
        {
            var existing = db.Articles.FirstOrDefault(x => x.ArticleId == article.ArticleId);
            if (existing == null) return null;

            existing.Title = article.Title;
            existing.Authors = new List<string>(article.Authors);
            existing.PublicationYear = article.PublicationYear;
            existing.Doi = article.Doi;
            existing.VenueOrJournal = article.VenueOrJournal;
            existing.AbstractText = article.AbstractText;
            existing.Keywords = new List<string>(article.Keywords);
            existing.ExternalAccessUrl = article.ExternalAccessUrl;

            var targetSet = categoryIds.Distinct().ToHashSet();
            db.ArticleCategories.RemoveAll(ac => ac.ArticleId == existing.ArticleId && !targetSet.Contains(ac.CategoryId));
            var currentSet = db.ArticleCategories
                .Where(ac => ac.ArticleId == existing.ArticleId)
                .Select(ac => ac.CategoryId)
                .ToHashSet();
            var now = DateTime.UtcNow.ToString("O");
            foreach (var cid in targetSet.Where(c => !currentSet.Contains(c)))
            {
                db.ArticleCategories.Add(new ArticleCategory
                {
                    ArticleId = existing.ArticleId,
                    CategoryId = cid,
                    AssignedAt = now
                });
            }
            return CloneArticle(existing);
        }, ct);

    public static string NormalizeDoi(string doi) =>
        string.Join("", (doi ?? string.Empty).Trim().ToLowerInvariant().Split(default(string[]), StringSplitOptions.RemoveEmptyEntries));

    private static Article CloneArticle(Article a) => new()
    {
        ArticleId = a.ArticleId,
        Title = a.Title,
        Authors = new List<string>(a.Authors),
        PublicationYear = a.PublicationYear,
        Doi = a.Doi,
        VenueOrJournal = a.VenueOrJournal,
        AbstractText = a.AbstractText,
        Keywords = new List<string>(a.Keywords),
        ExternalAccessUrl = a.ExternalAccessUrl,
        CreatedByUserId = a.CreatedByUserId
    };
}

public sealed class JsonReadingListRepository : IReadingListRepository
{
    private readonly IHamkhanDataStore _store;
    public JsonReadingListRepository(IHamkhanDataStore store) => _store = store;

    public Task<List<UserArticle>> GetAllAsync(CancellationToken ct = default) =>
        _store.ReadAsync(db => db.UserArticles.Select(CloneUa).ToList(), ct);

    public Task<List<UserArticle>> GetByUserIdAsync(int userId, CancellationToken ct = default) =>
        _store.ReadAsync(db => db.UserArticles.Where(x => x.UserId == userId).Select(CloneUa).ToList(), ct);

    public Task<UserArticle?> GetByIdAsync(int userArticleId, CancellationToken ct = default) =>
        _store.ReadAsync(db =>
        {
            var ua = db.UserArticles.FirstOrDefault(x => x.UserArticleId == userArticleId);
            return ua == null ? null : CloneUa(ua);
        }, ct);

    public Task<UserArticle?> GetByUserAndArticleAsync(int userId, int articleId, CancellationToken ct = default) =>
        _store.ReadAsync(db =>
        {
            var ua = db.UserArticles.FirstOrDefault(x => x.UserId == userId && x.ArticleId == articleId);
            return ua == null ? null : CloneUa(ua);
        }, ct);

    public Task<UserArticle> AddAsync(UserArticle userArticle, CancellationToken ct = default) =>
        _store.WriteAsync(db =>
        {
            userArticle.UserArticleId = db.UserArticles.Count > 0 ? db.UserArticles.Max(x => x.UserArticleId) + 1 : 1001;
            var stored = CloneUa(userArticle);
            db.UserArticles.Add(stored);
            return CloneUa(stored);
        }, ct);

    public Task<UserArticle?> UpdateAsync(UserArticle userArticle, CancellationToken ct = default) =>
        _store.WriteAsync(db =>
        {
            var existing = db.UserArticles.FirstOrDefault(x => x.UserArticleId == userArticle.UserArticleId);
            if (existing == null) return null;
            existing.ReadingStatus = userArticle.ReadingStatus;
            existing.StartedReadingAt = userArticle.StartedReadingAt;
            existing.CompletedReadingAt = userArticle.CompletedReadingAt;
            existing.PersonalPriority = userArticle.PersonalPriority;
            return CloneUa(existing);
        }, ct);

    public Task<(bool Removed, List<string> DeletedStoredFiles)> RemoveCascadeAsync(int userArticleId, CancellationToken ct = default) =>
        _store.WriteAsync(db =>
        {
            var ua = db.UserArticles.FirstOrDefault(x => x.UserArticleId == userArticleId);
            if (ua == null) return (false, new List<string>());

            var deletedFiles = new List<string>();
            var summaryIds = db.Summaries
                .Where(s => s.UserArticleId == userArticleId)
                .Select(s => s.SummaryId)
                .ToHashSet();

            if (summaryIds.Count > 0)
            {
                var sumAtts = db.Attachments.Where(a => a.SummaryId.HasValue && summaryIds.Contains(a.SummaryId.Value)).ToList();
                deletedFiles.AddRange(sumAtts.Select(a => a.StoredFileName));
                db.Attachments.RemoveAll(a => a.SummaryId.HasValue && summaryIds.Contains(a.SummaryId.Value));
            }

            db.Summaries.RemoveAll(s => s.UserArticleId == userArticleId);
            db.PersonalNotes.RemoveAll(n => n.UserArticleId == userArticleId);

            var now = DateTime.UtcNow.ToString("O");
            foreach (var sh in db.ArticleShares.Where(s => s.UserArticleId == userArticleId && s.IsActive))
            {
                sh.IsActive = false;
                sh.RevokedAt = now;
            }

            db.UserArticles.Remove(ua);
            return (true, deletedFiles);
        }, ct);

    public Task<Summary?> GetSummaryByUserArticleIdAsync(int userArticleId, CancellationToken ct = default) =>
        _store.ReadAsync(db =>
        {
            var s = db.Summaries.FirstOrDefault(x => x.UserArticleId == userArticleId);
            return s == null ? null : CloneSummary(s);
        }, ct);

    public Task<Summary?> GetSummaryByIdAsync(int summaryId, CancellationToken ct = default) =>
        _store.ReadAsync(db =>
        {
            var s = db.Summaries.FirstOrDefault(x => x.SummaryId == summaryId);
            return s == null ? null : CloneSummary(s);
        }, ct);

    public Task<Summary> SaveSummaryAsync(Summary summary, CancellationToken ct = default) =>
        _store.WriteAsync(db =>
        {
            var existing = db.Summaries.FirstOrDefault(x => x.UserArticleId == summary.UserArticleId);
            var now = DateTime.UtcNow.ToString("O");
            if (existing != null)
            {
                existing.SummaryTitle = summary.SummaryTitle;
                existing.ContentText = summary.ContentText;
                existing.KeyFindings = new List<string>(summary.KeyFindings);
                existing.UpdatedAt = now;
                return CloneSummary(existing);
            }

            summary.SummaryId = db.Summaries.Count > 0 ? db.Summaries.Max(x => x.SummaryId) + 1 : 2001;
            summary.CreatedAt = now;
            summary.UpdatedAt = now;
            var stored = CloneSummary(summary);
            db.Summaries.Add(stored);
            return CloneSummary(stored);
        }, ct);

    public Task<(bool Deleted, List<string> DeletedStoredFiles)> DeleteSummaryAsync(int userArticleId, CancellationToken ct = default) =>
        _store.WriteAsync(db =>
        {
            var existing = db.Summaries.FirstOrDefault(x => x.UserArticleId == userArticleId);
            if (existing == null) return (false, new List<string>());
            var files = db.Attachments
                .Where(a => a.SummaryId == existing.SummaryId)
                .Select(a => a.StoredFileName)
                .ToList();
            db.Attachments.RemoveAll(a => a.SummaryId == existing.SummaryId);
            db.Summaries.Remove(existing);
            return (true, files);
        }, ct);

    public Task<List<PersonalNote>> GetNotesByUserArticleIdAsync(int userArticleId, CancellationToken ct = default) =>
        _store.ReadAsync(db => db.PersonalNotes
            .Where(n => n.UserArticleId == userArticleId)
            .OrderByDescending(n => n.UpdatedAt)
            .Select(CloneNote)
            .ToList(), ct);

    public Task<PersonalNote?> GetNoteByIdAsync(int personalNoteId, CancellationToken ct = default) =>
        _store.ReadAsync(db =>
        {
            var n = db.PersonalNotes.FirstOrDefault(x => x.PersonalNoteId == personalNoteId);
            return n == null ? null : CloneNote(n);
        }, ct);

    public Task<PersonalNote> AddNoteAsync(PersonalNote note, CancellationToken ct = default) =>
        _store.WriteAsync(db =>
        {
            var now = DateTime.UtcNow.ToString("O");
            note.PersonalNoteId = db.PersonalNotes.Count > 0 ? db.PersonalNotes.Max(x => x.PersonalNoteId) + 1 : 3001;
            note.CreatedAt = now;
            note.UpdatedAt = now;
            var stored = CloneNote(note);
            db.PersonalNotes.Add(stored);
            return CloneNote(stored);
        }, ct);

    public Task<PersonalNote?> UpdateNoteAsync(PersonalNote note, CancellationToken ct = default) =>
        _store.WriteAsync(db =>
        {
            var existing = db.PersonalNotes.FirstOrDefault(x => x.PersonalNoteId == note.PersonalNoteId);
            if (existing == null) return null;
            existing.NoteText = note.NoteText;
            existing.PageReference = note.PageReference;
            existing.UpdatedAt = DateTime.UtcNow.ToString("O");
            return CloneNote(existing);
        }, ct);

    public Task<bool> DeleteNoteAsync(int personalNoteId, CancellationToken ct = default) =>
        _store.WriteAsync(db => db.PersonalNotes.RemoveAll(n => n.PersonalNoteId == personalNoteId) > 0, ct);

    private static UserArticle CloneUa(UserArticle u) => new()
    {
        UserArticleId = u.UserArticleId,
        UserId = u.UserId,
        ArticleId = u.ArticleId,
        ReadingStatus = u.ReadingStatus,
        AddedAt = u.AddedAt,
        StartedReadingAt = u.StartedReadingAt,
        CompletedReadingAt = u.CompletedReadingAt,
        PersonalPriority = u.PersonalPriority
    };

    private static Summary CloneSummary(Summary s) => new()
    {
        SummaryId = s.SummaryId,
        UserArticleId = s.UserArticleId,
        SummaryTitle = s.SummaryTitle,
        ContentText = s.ContentText,
        KeyFindings = new List<string>(s.KeyFindings),
        CreatedAt = s.CreatedAt,
        UpdatedAt = s.UpdatedAt
    };

    private static PersonalNote CloneNote(PersonalNote n) => new()
    {
        PersonalNoteId = n.PersonalNoteId,
        UserArticleId = n.UserArticleId,
        NoteText = n.NoteText,
        PageReference = n.PageReference,
        CreatedAt = n.CreatedAt,
        UpdatedAt = n.UpdatedAt
    };
}

public sealed class JsonShareRepository : IShareRepository
{
    private readonly IHamkhanDataStore _store;
    public JsonShareRepository(IHamkhanDataStore store) => _store = store;

    public Task<List<ArticleShare>> GetAllAsync(CancellationToken ct = default) =>
        _store.ReadAsync(db => db.ArticleShares.Select(CloneShare).ToList(), ct);

    public Task<ArticleShare?> GetByIdAsync(int shareId, CancellationToken ct = default) =>
        _store.ReadAsync(db =>
        {
            var s = db.ArticleShares.FirstOrDefault(x => x.ArticleShareId == shareId);
            return s == null ? null : CloneShare(s);
        }, ct);

    public Task<List<ArticleShare>> GetByOwnerUserIdAsync(int ownerUserId, CancellationToken ct = default) =>
        _store.ReadAsync(db =>
        {
            var myUaIds = db.UserArticles.Where(ua => ua.UserId == ownerUserId).Select(ua => ua.UserArticleId).ToHashSet();
            return db.ArticleShares
                .Where(s => myUaIds.Contains(s.UserArticleId))
                .OrderByDescending(s => s.SharedAt)
                .Select(CloneShare)
                .ToList();
        }, ct);

    public Task<List<ArticleShare>> GetByRecipientUserIdAsync(int recipientUserId, CancellationToken ct = default) =>
        _store.ReadAsync(db => db.ArticleShares
            .Where(s => s.RecipientUserId == recipientUserId)
            .OrderByDescending(s => s.SharedAt)
            .Select(CloneShare)
            .ToList(), ct);

    public Task<ArticleShare?> FindActiveShareAsync(int userArticleId, int recipientUserId, CancellationToken ct = default) =>
        _store.ReadAsync(db =>
        {
            var s = db.ArticleShares.FirstOrDefault(x =>
                x.UserArticleId == userArticleId && x.RecipientUserId == recipientUserId && x.IsActive);
            return s == null ? null : CloneShare(s);
        }, ct);

    public Task<ArticleShare> AddAsync(ArticleShare share, CancellationToken ct = default) =>
        _store.WriteAsync(db =>
        {
            share.ArticleShareId = db.ArticleShares.Count > 0 ? db.ArticleShares.Max(x => x.ArticleShareId) + 1 : 4001;
            var stored = CloneShare(share);
            db.ArticleShares.Add(stored);
            return CloneShare(stored);
        }, ct);

    public Task<ArticleShare?> RevokeAsync(int shareId, CancellationToken ct = default) =>
        _store.WriteAsync(db =>
        {
            var existing = db.ArticleShares.FirstOrDefault(x => x.ArticleShareId == shareId);
            if (existing == null) return null;
            existing.IsActive = false;
            existing.RevokedAt = DateTime.UtcNow.ToString("O");
            return CloneShare(existing);
        }, ct);

    private static ArticleShare CloneShare(ArticleShare s) => new()
    {
        ArticleShareId = s.ArticleShareId,
        UserArticleId = s.UserArticleId,
        RecipientUserId = s.RecipientUserId,
        CanViewMetadata = s.CanViewMetadata,
        CanViewArticleFile = s.CanViewArticleFile,
        CanViewSummary = s.CanViewSummary,
        CanComment = s.CanComment,
        CanViewReadingProgress = s.CanViewReadingProgress,
        IsActive = s.IsActive,
        SharedAt = s.SharedAt,
        RevokedAt = s.RevokedAt
    };
}

public sealed class JsonFeedbackRepository : IFeedbackRepository
{
    private readonly IHamkhanDataStore _store;
    public JsonFeedbackRepository(IHamkhanDataStore store) => _store = store;

    public Task<List<Comment>> GetAllCommentsAsync(CancellationToken ct = default) =>
        _store.ReadAsync(db => db.Comments.Select(CloneComment).ToList(), ct);

    public Task<List<Comment>> GetCommentsByShareIdAsync(int shareId, CancellationToken ct = default) =>
        _store.ReadAsync(db => db.Comments
            .Where(c => c.ArticleShareId == shareId)
            .OrderBy(c => c.CreatedAt)
            .Select(CloneComment)
            .ToList(), ct);

    public Task<Comment?> GetCommentByIdAsync(int commentId, CancellationToken ct = default) =>
        _store.ReadAsync(db =>
        {
            var c = db.Comments.FirstOrDefault(x => x.CommentId == commentId);
            return c == null ? null : CloneComment(c);
        }, ct);

    public Task<Comment> AddCommentAsync(Comment comment, CancellationToken ct = default) =>
        _store.WriteAsync(db =>
        {
            comment.CommentId = db.Comments.Count > 0 ? db.Comments.Max(x => x.CommentId) + 1 : 5001;
            comment.CreatedAt = DateTime.UtcNow.ToString("O");
            comment.EditedAt = null;
            var stored = CloneComment(comment);
            db.Comments.Add(stored);
            return CloneComment(stored);
        }, ct);

    public Task<Comment?> UpdateCommentAsync(int commentId, string newText, CancellationToken ct = default) =>
        _store.WriteAsync(db =>
        {
            var existing = db.Comments.FirstOrDefault(x => x.CommentId == commentId);
            if (existing == null) return null;
            existing.CommentText = newText;
            existing.EditedAt = DateTime.UtcNow.ToString("O");
            return CloneComment(existing);
        }, ct);

    public Task<bool> DeleteCommentAsync(int commentId, CancellationToken ct = default) =>
        _store.WriteAsync(db => db.Comments.RemoveAll(c => c.CommentId == commentId) > 0, ct);

    public Task<List<Review>> GetAllReviewsAsync(CancellationToken ct = default) =>
        _store.ReadAsync(db => db.Reviews.Select(CloneReview).ToList(), ct);

    public Task<Review?> GetReviewByShareIdAsync(int shareId, CancellationToken ct = default) =>
        _store.ReadAsync(db =>
        {
            var r = db.Reviews.FirstOrDefault(x => x.ArticleShareId == shareId);
            return r == null ? null : CloneReview(r);
        }, ct);

    public Task<Review> AddReviewAsync(Review review, CancellationToken ct = default) =>
        _store.WriteAsync(db =>
        {
            review.ReviewId = db.Reviews.Count > 0 ? db.Reviews.Max(x => x.ReviewId) + 1 : 6001;
            review.SubmittedAt = DateTime.UtcNow.ToString("O");
            var stored = CloneReview(review);
            db.Reviews.Add(stored);
            return CloneReview(stored);
        }, ct);

    private static Comment CloneComment(Comment c) => new()
    {
        CommentId = c.CommentId,
        ArticleShareId = c.ArticleShareId,
        AuthorUserId = c.AuthorUserId,
        CommentText = c.CommentText,
        IsSectionSpecific = c.IsSectionSpecific,
        TargetSectionTitle = c.TargetSectionTitle,
        TargetPageNumber = c.TargetPageNumber,
        CreatedAt = c.CreatedAt,
        EditedAt = c.EditedAt
    };

    private static Review CloneReview(Review r) => new()
    {
        ReviewId = r.ReviewId,
        ArticleShareId = r.ArticleShareId,
        ReviewerUserId = r.ReviewerUserId,
        RelevanceScore = r.RelevanceScore,
        ClarityScore = r.ClarityScore,
        MethodologyScore = r.MethodologyScore,
        OverallAverage = r.OverallAverage,
        QualitativeNote = r.QualitativeNote,
        SubmittedAt = r.SubmittedAt
    };
}

public sealed class JsonAttachmentRepository : IAttachmentRepository
{
    private readonly IHamkhanDataStore _store;
    public JsonAttachmentRepository(IHamkhanDataStore store) => _store = store;

    public Task<List<Attachment>> GetAllAsync(CancellationToken ct = default) =>
        _store.ReadAsync(db => db.Attachments.Select(CloneAtt).ToList(), ct);

    public Task<Attachment?> GetByIdAsync(int attachmentId, CancellationToken ct = default) =>
        _store.ReadAsync(db =>
        {
            var a = db.Attachments.FirstOrDefault(x => x.AttachmentId == attachmentId);
            return a == null ? null : CloneAtt(a);
        }, ct);

    public Task<List<Attachment>> GetByArticleIdAsync(int articleId, CancellationToken ct = default) =>
        _store.ReadAsync(db => db.Attachments.Where(a => a.ArticleId == articleId).Select(CloneAtt).ToList(), ct);

    public Task<List<Attachment>> GetBySummaryIdAsync(int summaryId, CancellationToken ct = default) =>
        _store.ReadAsync(db => db.Attachments.Where(a => a.SummaryId == summaryId).Select(CloneAtt).ToList(), ct);

    public Task<Attachment> AddAsync(Attachment attachment, CancellationToken ct = default) =>
        _store.WriteAsync(db =>
        {
            attachment.AttachmentId = db.Attachments.Count > 0 ? db.Attachments.Max(x => x.AttachmentId) + 1 : 7001;
            attachment.UploadedAt = DateTime.UtcNow.ToString("O");
            var stored = CloneAtt(attachment);
            db.Attachments.Add(stored);
            return CloneAtt(stored);
        }, ct);

    private static Attachment CloneAtt(Attachment a) => new()
    {
        AttachmentId = a.AttachmentId,
        ArticleId = a.ArticleId,
        SummaryId = a.SummaryId,
        OriginalFileName = a.OriginalFileName,
        StoredFileName = a.StoredFileName,
        ContentType = a.ContentType,
        FileSizeBytes = a.FileSizeBytes,
        UploadedAt = a.UploadedAt,
        UploadedByUserId = a.UploadedByUserId
    };
}

public sealed class JsonNotificationRepository : INotificationRepository
{
    private readonly IHamkhanDataStore _store;
    public JsonNotificationRepository(IHamkhanDataStore store) => _store = store;

    public Task<List<NotificationEntity>> GetByUserIdAsync(int userId, CancellationToken ct = default) =>
        _store.ReadNotificationsAsync(list => list
            .Where(n => n.UserId == userId)
            .OrderByDescending(n => n.CreatedAt)
            .Select(CloneNotif)
            .ToList(), ct);

    public async Task<NotificationEntity> AddAsync(NotificationEntity notification, CancellationToken ct = default)
    {
        notification.Id = $"n-{DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()}-{Random.Shared.Next(100, 999)}";
        notification.CreatedAt = DateTime.UtcNow.ToString("O");
        notification.IsRead = false;
        await _store.WriteNotificationsAsync(list =>
        {
            list.Insert(0, CloneNotif(notification));
            if (list.Count > 120) list.RemoveRange(120, list.Count - 120);
        }, ct);
        return CloneNotif(notification);
    }

    public async Task<bool> MarkReadAsync(string notificationId, int userId, CancellationToken ct = default)
    {
        var updated = false;
        await _store.WriteNotificationsAsync(list =>
        {
            var item = list.FirstOrDefault(n => n.Id == notificationId && n.UserId == userId);
            if (item != null)
            {
                item.IsRead = true;
                updated = true;
            }
        }, ct);
        return updated;
    }

    public Task MarkAllReadAsync(int userId, CancellationToken ct = default) =>
        _store.WriteNotificationsAsync(list =>
        {
            foreach (var n in list.Where(x => x.UserId == userId))
            {
                n.IsRead = true;
            }
        }, ct);

    private static NotificationEntity CloneNotif(NotificationEntity n) => new()
    {
        Id = n.Id,
        UserId = n.UserId,
        Type = n.Type,
        Code = n.Code,
        ActorName = n.ActorName,
        SubjectTitle = n.SubjectTitle,
        Href = n.Href,
        CreatedAt = n.CreatedAt,
        IsRead = n.IsRead
    };
}
