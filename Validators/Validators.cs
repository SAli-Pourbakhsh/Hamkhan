using System.Text.RegularExpressions;
using Hamkhan.Contracts.Admin;
using Hamkhan.Contracts.Articles;
using Hamkhan.Contracts.Auth;
using Hamkhan.Contracts.Feedback;
using Hamkhan.Contracts.ReadingList;
using Hamkhan.Contracts.Shares;

namespace Hamkhan.Validators;

public static class ValidationHelper
{
    private static readonly Regex EmailRegex = new(@"^[^@\s]+@[^@\s]+\.[^@\s]+$", RegexOptions.Compiled | RegexOptions.IgnoreCase);
    private static readonly Regex SlugRegex = new(@"^[a-z0-9-]+$", RegexOptions.Compiled);
    private static readonly Regex DoiRegex = new(@"^10\.\d{4,9}/\S+$", RegexOptions.Compiled | RegexOptions.IgnoreCase);

    public static bool IsValidEmail(string? email) =>
        !string.IsNullOrWhiteSpace(email) && EmailRegex.IsMatch(email.Trim());

    public static bool IsValidSlug(string? slug) =>
        !string.IsNullOrWhiteSpace(slug) && SlugRegex.IsMatch(slug.Trim());

    public static bool IsValidDoi(string? doi) =>
        !string.IsNullOrWhiteSpace(doi) && DoiRegex.IsMatch(doi.Trim());

    public static bool IsValidHttpUrl(string? url)
    {
        if (string.IsNullOrWhiteSpace(url)) return true;
        return Uri.TryCreate(url.Trim(), UriKind.Absolute, out var uri) &&
               (uri.Scheme == Uri.UriSchemeHttp || uri.Scheme == Uri.UriSchemeHttps);
    }

    public static void AddError(Dictionary<string, List<string>> errors, string field, string message)
    {
        if (!errors.TryGetValue(field, out var list))
        {
            list = new List<string>();
            errors[field] = list;
        }
        list.Add(message);
    }
}

public sealed class AuthValidator
{
    public Dictionary<string, List<string>> ValidateLogin(LoginRequest req)
    {
        var errors = new Dictionary<string, List<string>>();
        if (!ValidationHelper.IsValidEmail(req.Email))
            ValidationHelper.AddError(errors, "email", "INVALID_EMAIL");
        if (string.IsNullOrWhiteSpace(req.Password) || req.Password.Length < 4)
            ValidationHelper.AddError(errors, "password", "PASSWORD_TOO_SHORT");
        return errors;
    }

    public Dictionary<string, List<string>> ValidateRegister(RegisterRequest req)
    {
        var errors = new Dictionary<string, List<string>>();
        var name = (req.FullName ?? string.Empty).Trim();
        var aff = (req.AcademicAffiliation ?? string.Empty).Trim();
        if (name.Length < 2 || name.Length > 150)
            ValidationHelper.AddError(errors, "fullName", "INVALID_FULL_NAME");
        if (!ValidationHelper.IsValidEmail(req.Email))
            ValidationHelper.AddError(errors, "email", "INVALID_EMAIL");
        if (aff.Length < 2 || aff.Length > 250)
            ValidationHelper.AddError(errors, "academicAffiliation", "INVALID_AFFILIATION");
        if (string.IsNullOrEmpty(req.Password) || req.Password.Length < 8)
            ValidationHelper.AddError(errors, "password", "PASSWORD_MIN_8");
        if (req.ConfirmPassword != null && req.Password != req.ConfirmPassword)
            ValidationHelper.AddError(errors, "confirmPassword", "PASSWORD_MISMATCH");
        return errors;
    }

    public Dictionary<string, List<string>> ValidateProfile(UpdateProfileRequest req)
    {
        var errors = new Dictionary<string, List<string>>();
        var name = (req.FullName ?? string.Empty).Trim();
        var aff = (req.AcademicAffiliation ?? string.Empty).Trim();
        if (name.Length < 2 || name.Length > 150)
            ValidationHelper.AddError(errors, "fullName", "INVALID_FULL_NAME");
        if (aff.Length > 250)
            ValidationHelper.AddError(errors, "academicAffiliation", "INVALID_AFFILIATION");
        return errors;
    }

    public Dictionary<string, List<string>> ValidateChangePassword(ChangePasswordRequest req)
    {
        var errors = new Dictionary<string, List<string>>();
        if (string.IsNullOrEmpty(req.CurrentPassword))
            ValidationHelper.AddError(errors, "currentPassword", "CURRENT_PASSWORD_REQUIRED");
        if (string.IsNullOrEmpty(req.NewPassword) || req.NewPassword.Length < 8)
            ValidationHelper.AddError(errors, "newPassword", "PASSWORD_MIN_8");
        if (req.ConfirmPassword != null && req.NewPassword != req.ConfirmPassword)
            ValidationHelper.AddError(errors, "confirmPassword", "PASSWORD_MISMATCH");
        return errors;
    }
}

public sealed class ArticleValidator
{
    public Dictionary<string, List<string>> ValidateSave(SaveArticleRequest req)
    {
        var errors = new Dictionary<string, List<string>>();
        var title = (req.Title ?? string.Empty).Trim();
        if (title.Length < 3 || title.Length > 400)
            ValidationHelper.AddError(errors, "title", "INVALID_ARTICLE_TITLE");

        var authors = (req.Authors ?? new List<string>()).Select(a => a.Trim()).Where(a => a.Length >= 2).ToList();
        if (authors.Count == 0)
            ValidationHelper.AddError(errors, "authors", "AUTHORS_REQUIRED");

        if (req.PublicationYear < 1900 || req.PublicationYear > 2100)
            ValidationHelper.AddError(errors, "publicationYear", "INVALID_PUBLICATION_YEAR");

        if (!string.IsNullOrWhiteSpace(req.Doi) && !ValidationHelper.IsValidDoi(req.Doi))
            ValidationHelper.AddError(errors, "doi", "INVALID_DOI_FORMAT");

        if (!ValidationHelper.IsValidHttpUrl(req.ExternalAccessUrl))
            ValidationHelper.AddError(errors, "externalAccessUrl", "INVALID_EXTERNAL_URL");

        if (req.CategoryIds == null || req.CategoryIds.Count == 0)
            ValidationHelper.AddError(errors, "categoryIds", "CATEGORIES_REQUIRED");

        return errors;
    }
}

public sealed class ReadingListValidator
{
    public Dictionary<string, List<string>> ValidateSummary(SaveSummaryRequest req)
    {
        var errors = new Dictionary<string, List<string>>();
        var title = (req.SummaryTitle ?? string.Empty).Trim();
        var content = (req.ContentText ?? string.Empty).Trim();
        if (title.Length < 2)
            ValidationHelper.AddError(errors, "summaryTitle", "INVALID_SUMMARY_TITLE");
        if (content.Length < 5)
            ValidationHelper.AddError(errors, "contentText", "INVALID_SUMMARY_CONTENT");
        return errors;
    }

    public Dictionary<string, List<string>> ValidateNote(SaveNoteRequest req)
    {
        var errors = new Dictionary<string, List<string>>();
        var text = (req.NoteText ?? string.Empty).Trim();
        if (text.Length < 1)
            ValidationHelper.AddError(errors, "noteText", "NOTE_TEXT_REQUIRED");
        if (req.PageReference.HasValue && req.PageReference.Value < 1)
            ValidationHelper.AddError(errors, "pageReference", "INVALID_PAGE_REFERENCE");
        return errors;
    }
}

public sealed class ShareValidator
{
    public Dictionary<string, List<string>> ValidateCreate(CreateShareRequest req)
    {
        var errors = new Dictionary<string, List<string>>();
        if (req.UserArticleId < 1)
            ValidationHelper.AddError(errors, "userArticleId", "INVALID_USER_ARTICLE_ID");
        if (req.RecipientUserId < 1)
            ValidationHelper.AddError(errors, "recipientUserId", "INVALID_RECIPIENT_ID");
        return errors;
    }
}

public sealed class FeedbackValidator
{
    public Dictionary<string, List<string>> ValidateAddComment(AddCommentRequest req)
    {
        var errors = new Dictionary<string, List<string>>();
        var text = (req.CommentText ?? string.Empty).Trim();
        if (text.Length < 1)
            ValidationHelper.AddError(errors, "commentText", "COMMENT_TEXT_REQUIRED");
        if (req.IsSectionSpecific)
        {
            if (string.IsNullOrWhiteSpace(req.TargetSectionTitle))
                ValidationHelper.AddError(errors, "targetSectionTitle", "SECTION_TITLE_REQUIRED");
            if (!req.TargetPageNumber.HasValue || req.TargetPageNumber.Value < 1)
                ValidationHelper.AddError(errors, "targetPageNumber", "SECTION_PAGE_REQUIRED");
        }
        return errors;
    }

    public Dictionary<string, List<string>> ValidateUpdateComment(UpdateCommentRequest req)
    {
        var errors = new Dictionary<string, List<string>>();
        if (string.IsNullOrWhiteSpace(req.CommentText))
            ValidationHelper.AddError(errors, "commentText", "COMMENT_TEXT_REQUIRED");
        return errors;
    }

    public Dictionary<string, List<string>> ValidateReview(SubmitReviewRequest req)
    {
        var errors = new Dictionary<string, List<string>>();
        if (req.RelevanceScore < 1 || req.RelevanceScore > 5)
            ValidationHelper.AddError(errors, "relevanceScore", "INVALID_SCORE_RANGE");
        if (req.ClarityScore < 1 || req.ClarityScore > 5)
            ValidationHelper.AddError(errors, "clarityScore", "INVALID_SCORE_RANGE");
        if (req.MethodologyScore < 1 || req.MethodologyScore > 5)
            ValidationHelper.AddError(errors, "methodologyScore", "INVALID_SCORE_RANGE");
        return errors;
    }
}

public sealed class CategoryValidator
{
    public Dictionary<string, List<string>> ValidateSave(SaveCategoryRequest req)
    {
        var errors = new Dictionary<string, List<string>>();
        var name = (req.Name ?? string.Empty).Trim();
        var slug = (req.Slug ?? string.Empty).Trim().ToLowerInvariant();
        if (name.Length < 2 || name.Length > 120)
            ValidationHelper.AddError(errors, "name", "INVALID_CATEGORY_NAME");
        if (!ValidationHelper.IsValidSlug(slug))
            ValidationHelper.AddError(errors, "slug", "INVALID_CATEGORY_SLUG");
        if (req.Description != null && req.Description.Trim().Length > 400)
            ValidationHelper.AddError(errors, "description", "INVALID_CATEGORY_DESCRIPTION");
        return errors;
    }
}

public sealed class AttachmentValidator
{
    public const long MaxFileSizeBytes = 20L * 1024L * 1024L;
    private static readonly byte[] PdfMagicBytes = { 0x25, 0x50, 0x44, 0x46 }; // %PDF

    public async Task<Dictionary<string, List<string>>> ValidatePdfAsync(IFormFile? file, CancellationToken ct = default)
    {
        var errors = new Dictionary<string, List<string>>();
        if (file == null || file.Length == 0)
        {
            ValidationHelper.AddError(errors, "file", "FILE_REQUIRED");
            return errors;
        }

        if (file.Length > MaxFileSizeBytes)
        {
            ValidationHelper.AddError(errors, "file", "FILE_TOO_LARGE");
        }

        var ext = Path.GetExtension(file.FileName ?? string.Empty);
        if (!string.Equals(ext, ".pdf", StringComparison.OrdinalIgnoreCase))
        {
            ValidationHelper.AddError(errors, "file", "INVALID_FILE_EXTENSION");
        }

        if (!string.Equals(file.ContentType, "application/pdf", StringComparison.OrdinalIgnoreCase))
        {
            ValidationHelper.AddError(errors, "file", "INVALID_CONTENT_TYPE");
        }

        if (file.Length >= 4)
        {
            var header = new byte[4];
            await using var stream = file.OpenReadStream();
            var read = await stream.ReadAsync(header.AsMemory(0, 4), ct);
            if (read < 4 ||
                header[0] != PdfMagicBytes[0] ||
                header[1] != PdfMagicBytes[1] ||
                header[2] != PdfMagicBytes[2] ||
                header[3] != PdfMagicBytes[3])
            {
                ValidationHelper.AddError(errors, "file", "INVALID_PDF_MAGIC_BYTES");
            }
        }
        else
        {
            ValidationHelper.AddError(errors, "file", "INVALID_PDF_MAGIC_BYTES");
        }

        return errors;
    }
}
