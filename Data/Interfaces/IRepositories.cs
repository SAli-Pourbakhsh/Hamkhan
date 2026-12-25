using Hamkhan.Domain.Entities;

namespace Hamkhan.Data.Interfaces;

public interface IUserRepository
{
    Task<List<User>> GetAllAsync(CancellationToken ct = default);
    Task<User?> GetByIdAsync(int userId, CancellationToken ct = default);
    Task<User?> GetByEmailAsync(string email, CancellationToken ct = default);
    Task<User> AddAsync(User user, CancellationToken ct = default);
    Task<User?> UpdateAsync(User user, CancellationToken ct = default);
}

public interface ICategoryRepository
{
    Task<List<Category>> GetAllAsync(CancellationToken ct = default);
    Task<Category?> GetByIdAsync(int categoryId, CancellationToken ct = default);
    Task<Category?> GetBySlugAsync(string slug, CancellationToken ct = default);
    Task<List<ArticleCategory>> GetArticleCategoriesAsync(CancellationToken ct = default);
    Task<Category> AddAsync(Category category, CancellationToken ct = default);
    Task<Category?> UpdateAsync(Category category, CancellationToken ct = default);
    Task<(string DeletedName, string? ReplacementName, int MovedCount)> DeleteWithReassignmentAsync(
        int categoryId,
        int? replacementCategoryId,
        CancellationToken ct = default);
}

public interface IArticleRepository
{
    Task<List<Article>> GetAllAsync(CancellationToken ct = default);
    Task<Article?> GetByIdAsync(int articleId, CancellationToken ct = default);
    Task<Article?> FindByNormalizedDoiAsync(string normalizedDoi, int? excludeArticleId = null, CancellationToken ct = default);
    Task<List<Category>> GetCategoriesForArticleAsync(int articleId, CancellationToken ct = default);
    Task<Dictionary<int, List<Category>>> GetCategoriesMapAsync(CancellationToken ct = default);
    Task<Article> AddAsync(Article article, List<int> categoryIds, CancellationToken ct = default);
    Task<Article?> UpdateAsync(Article article, List<int> categoryIds, CancellationToken ct = default);
}

public interface IReadingListRepository
{
    Task<List<UserArticle>> GetAllAsync(CancellationToken ct = default);
    Task<List<UserArticle>> GetByUserIdAsync(int userId, CancellationToken ct = default);
    Task<UserArticle?> GetByIdAsync(int userArticleId, CancellationToken ct = default);
    Task<UserArticle?> GetByUserAndArticleAsync(int userId, int articleId, CancellationToken ct = default);
    Task<UserArticle> AddAsync(UserArticle userArticle, CancellationToken ct = default);
    Task<UserArticle?> UpdateAsync(UserArticle userArticle, CancellationToken ct = default);
    Task<(bool Removed, List<string> DeletedStoredFiles)> RemoveCascadeAsync(int userArticleId, CancellationToken ct = default);

    Task<Summary?> GetSummaryByUserArticleIdAsync(int userArticleId, CancellationToken ct = default);
    Task<Summary?> GetSummaryByIdAsync(int summaryId, CancellationToken ct = default);
    Task<Summary> SaveSummaryAsync(Summary summary, CancellationToken ct = default);
    Task<(bool Deleted, List<string> DeletedStoredFiles)> DeleteSummaryAsync(int userArticleId, CancellationToken ct = default);

    Task<List<PersonalNote>> GetNotesByUserArticleIdAsync(int userArticleId, CancellationToken ct = default);
    Task<PersonalNote?> GetNoteByIdAsync(int personalNoteId, CancellationToken ct = default);
    Task<PersonalNote> AddNoteAsync(PersonalNote note, CancellationToken ct = default);
    Task<PersonalNote?> UpdateNoteAsync(PersonalNote note, CancellationToken ct = default);
    Task<bool> DeleteNoteAsync(int personalNoteId, CancellationToken ct = default);
}

public interface IShareRepository
{
    Task<List<ArticleShare>> GetAllAsync(CancellationToken ct = default);
    Task<ArticleShare?> GetByIdAsync(int shareId, CancellationToken ct = default);
    Task<List<ArticleShare>> GetByOwnerUserIdAsync(int ownerUserId, CancellationToken ct = default);
    Task<List<ArticleShare>> GetByRecipientUserIdAsync(int recipientUserId, CancellationToken ct = default);
    Task<ArticleShare?> FindActiveShareAsync(int userArticleId, int recipientUserId, CancellationToken ct = default);
    Task<ArticleShare> AddAsync(ArticleShare share, CancellationToken ct = default);
    Task<ArticleShare?> RevokeAsync(int shareId, CancellationToken ct = default);
}

public interface IFeedbackRepository
{
    Task<List<Comment>> GetAllCommentsAsync(CancellationToken ct = default);
    Task<List<Comment>> GetCommentsByShareIdAsync(int shareId, CancellationToken ct = default);
    Task<Comment?> GetCommentByIdAsync(int commentId, CancellationToken ct = default);
    Task<Comment> AddCommentAsync(Comment comment, CancellationToken ct = default);
    Task<Comment?> UpdateCommentAsync(int commentId, string newText, CancellationToken ct = default);
    Task<bool> DeleteCommentAsync(int commentId, CancellationToken ct = default);

    Task<List<Review>> GetAllReviewsAsync(CancellationToken ct = default);
    Task<Review?> GetReviewByShareIdAsync(int shareId, CancellationToken ct = default);
    Task<Review> AddReviewAsync(Review review, CancellationToken ct = default);
}

public interface IAttachmentRepository
{
    Task<List<Attachment>> GetAllAsync(CancellationToken ct = default);
    Task<Attachment?> GetByIdAsync(int attachmentId, CancellationToken ct = default);
    Task<List<Attachment>> GetByArticleIdAsync(int articleId, CancellationToken ct = default);
    Task<List<Attachment>> GetBySummaryIdAsync(int summaryId, CancellationToken ct = default);
    Task<Attachment> AddAsync(Attachment attachment, CancellationToken ct = default);
}

public interface INotificationRepository
{
    Task<List<NotificationEntity>> GetByUserIdAsync(int userId, CancellationToken ct = default);
    Task<NotificationEntity> AddAsync(NotificationEntity notification, CancellationToken ct = default);
    Task<bool> MarkReadAsync(string notificationId, int userId, CancellationToken ct = default);
    Task MarkAllReadAsync(int userId, CancellationToken ct = default);
}
