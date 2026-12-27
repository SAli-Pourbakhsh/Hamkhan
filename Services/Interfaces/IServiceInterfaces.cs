using Hamkhan.Contracts.Admin;
using Hamkhan.Contracts.Articles;
using Hamkhan.Contracts.Auth;
using Hamkhan.Contracts.Feedback;
using Hamkhan.Contracts.ReadingList;
using Hamkhan.Contracts.Shares;
using Hamkhan.Domain.Entities;
using Hamkhan.Domain.Enums;

namespace Hamkhan.Services.Interfaces;

public interface IFileStorageService
{
    Task<string> SavePdfAsync(Stream content, CancellationToken ct = default);
    Task<Stream?> OpenReadAsync(string storedFileName, CancellationToken ct = default);
    void DeleteIfExists(string storedFileName);
}

public interface INotificationService
{
    Task<ServiceResult<List<NotificationEntity>>> GetForUserAsync(int userId, CancellationToken ct = default);
    Task<ServiceResult<bool>> MarkReadAsync(string notificationId, int userId, CancellationToken ct = default);
    Task<ServiceResult<bool>> MarkAllReadAsync(int userId, CancellationToken ct = default);
    Task NotifyAsync(int userId, string type, string code, string actorName, string subjectTitle, string href, CancellationToken ct = default);
}

public interface IAuthService
{
    Task<ServiceResult<UserDto>> GetMeAsync(int userId, CancellationToken ct = default);
    Task<ServiceResult<UserDto>> LoginAsync(LoginRequest req, CancellationToken ct = default);
    Task<ServiceResult<UserDto>> DemoLoginAsync(DemoLoginRequest req, CancellationToken ct = default);
    Task<ServiceResult<UserDto>> RegisterAsync(RegisterRequest req, CancellationToken ct = default);
    Task<ServiceResult<UserDto>> UpdateProfileAsync(int userId, UpdateProfileRequest req, CancellationToken ct = default);
    Task<ServiceResult<bool>> ChangePasswordAsync(int userId, ChangePasswordRequest req, CancellationToken ct = default);
    Task<ServiceResult<List<UserDto>>> GetActiveRecipientsAsync(int currentUserId, CancellationToken ct = default);
}

public interface IArticleService
{
    Task<ServiceResult<PagedResult<ArticleDto>>> SearchAsync(ArticleFilterQuery query, int currentUserId, CancellationToken ct = default);
    Task<ServiceResult<List<int>>> GetPublicationYearsAsync(CancellationToken ct = default);
    Task<ServiceResult<ArticleDto>> GetByIdAsync(int articleId, int currentUserId, CancellationToken ct = default);
    Task<ServiceResult<SimilarityCheckResult>> CheckDuplicateAsync(CheckDuplicateRequest req, CancellationToken ct = default);
    Task<ServiceResult<object>> CreateAsync(SaveArticleRequest req, int currentUserId, CancellationToken ct = default);
    Task<ServiceResult<object>> UpdateAsync(int articleId, SaveArticleRequest req, int currentUserId, UserRole currentRole, CancellationToken ct = default);
}

public interface IReadingListService
{
    Task<ServiceResult<List<UserArticleDto>>> GetForUserAsync(int userId, string? status = null, string? query = null, CancellationToken ct = default);
    Task<ServiceResult<UserArticleDto>> AddAsync(AddReadingListRequest req, int userId, CancellationToken ct = default);
    Task<ServiceResult<UserArticleDto>> UpdateStatusAsync(int userArticleId, UpdateStatusRequest req, int userId, CancellationToken ct = default);
    Task<ServiceResult<bool>> RemoveAsync(int userArticleId, int userId, CancellationToken ct = default);
}

public interface ISummaryNoteService
{
    Task<ServiceResult<WorkspaceDto>> GetWorkspaceAsync(int userArticleId, int currentUserId, CancellationToken ct = default);
    Task<ServiceResult<Summary>> SaveSummaryAsync(int userArticleId, SaveSummaryRequest req, int currentUserId, CancellationToken ct = default);
    Task<ServiceResult<bool>> DeleteSummaryAsync(int userArticleId, int currentUserId, CancellationToken ct = default);
    Task<ServiceResult<List<PersonalNote>>> GetNotesAsync(int userArticleId, int currentUserId, CancellationToken ct = default);
    Task<ServiceResult<PersonalNote>> AddNoteAsync(int userArticleId, SaveNoteRequest req, int currentUserId, CancellationToken ct = default);
    Task<ServiceResult<PersonalNote>> UpdateNoteAsync(int noteId, SaveNoteRequest req, int currentUserId, CancellationToken ct = default);
    Task<ServiceResult<bool>> DeleteNoteAsync(int noteId, int currentUserId, CancellationToken ct = default);
}

public interface IShareService
{
    Task<ServiceResult<List<ShareDto>>> GetOwnedAsync(int ownerUserId, CancellationToken ct = default);
    Task<ServiceResult<List<ShareDto>>> GetReceivedAsync(int recipientUserId, bool onlyActive = false, CancellationToken ct = default);
    Task<ServiceResult<ShareDto>> GetByIdAsync(int shareId, int currentUserId, CancellationToken ct = default);
    Task<ServiceResult<ShareDto>> CreateAsync(CreateShareRequest req, int ownerUserId, CancellationToken ct = default);
    Task<ServiceResult<ShareDto>> RevokeAsync(int shareId, int ownerUserId, CancellationToken ct = default);
}

public interface IFeedbackService
{
    Task<ServiceResult<List<CommentDto>>> GetCommentsAsync(int shareId, int currentUserId, CancellationToken ct = default);
    Task<ServiceResult<CommentDto>> AddCommentAsync(int shareId, AddCommentRequest req, int currentUserId, CancellationToken ct = default);
    Task<ServiceResult<CommentDto>> UpdateCommentAsync(int commentId, UpdateCommentRequest req, int currentUserId, CancellationToken ct = default);
    Task<ServiceResult<bool>> DeleteCommentAsync(int commentId, int currentUserId, CancellationToken ct = default);
    Task<ServiceResult<ReviewDto?>> GetReviewAsync(int shareId, int currentUserId, CancellationToken ct = default);
    Task<ServiceResult<ReviewDto>> SubmitReviewAsync(int shareId, SubmitReviewRequest req, int currentUserId, CancellationToken ct = default);
}

public interface IAttachmentService
{
    Task<ServiceResult<List<Attachment>>> GetForArticleAsync(int articleId, int currentUserId, UserRole currentRole, int? shareId = null, CancellationToken ct = default);
    Task<ServiceResult<List<Attachment>>> GetForSummaryAsync(int summaryId, int currentUserId, CancellationToken ct = default);
    Task<ServiceResult<Attachment>> UploadForArticleAsync(int articleId, IFormFile? file, int currentUserId, UserRole currentRole, CancellationToken ct = default);
    Task<ServiceResult<Attachment>> UploadForSummaryAsync(int summaryId, IFormFile? file, int currentUserId, CancellationToken ct = default);
    Task<ServiceResult<(Stream Stream, string OriginalFileName, string ContentType)>> DownloadAsync(int attachmentId, int currentUserId, UserRole currentRole, CancellationToken ct = default);
}

public interface IAdminService
{
    Task<ServiceResult<AdminOverviewDto>> GetOverviewAsync(CancellationToken ct = default);
    Task<ServiceResult<PagedResult<UserDto>>> GetUsersAsync(AdminUserFilterQuery query, CancellationToken ct = default);
    Task<ServiceResult<UserDto>> ToggleUserActiveAsync(int targetUserId, int adminUserId, CancellationToken ct = default);
    Task<ServiceResult<List<AdminCategoryDto>>> GetCategoriesAsync(string? query = null, bool onlyActive = false, CancellationToken ct = default);
    Task<ServiceResult<Category>> CreateCategoryAsync(SaveCategoryRequest req, CancellationToken ct = default);
    Task<ServiceResult<Category>> UpdateCategoryAsync(int categoryId, SaveCategoryRequest req, CancellationToken ct = default);
    Task<ServiceResult<Category>> ToggleCategoryActiveAsync(int categoryId, CancellationToken ct = default);
    Task<ServiceResult<DeleteCategoryResult>> DeleteCategoryAsync(int categoryId, DeleteCategoryRequest? req, int? actingAdminId = null, CancellationToken ct = default);
    Task<ServiceResult<ReportResultDto>> GetReportAsync(string reportCode, ReportFilterQuery query, CancellationToken ct = default);
    Task<ServiceResult<(byte[] Bytes, string FileName)>> ExportReportCsvAsync(string reportCode, ReportFilterQuery query, CancellationToken ct = default);
}
