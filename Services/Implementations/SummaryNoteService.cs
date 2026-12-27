using Hamkhan.Contracts.ReadingList;
using Hamkhan.Data.Interfaces;
using Hamkhan.Domain.Entities;
using Hamkhan.Services.Interfaces;
using Hamkhan.Validators;

namespace Hamkhan.Services.Implementations;

public sealed class SummaryNoteService : ISummaryNoteService
{
    private readonly IReadingListRepository _readingList;
    private readonly IArticleRepository _articles;
    private readonly IAttachmentRepository _attachments;
    private readonly IFileStorageService _storage;
    private readonly ReadingListValidator _validator;

    public SummaryNoteService(
        IReadingListRepository readingList,
        IArticleRepository articles,
        IAttachmentRepository attachments,
        IFileStorageService storage,
        ReadingListValidator validator)
    {
        _readingList = readingList;
        _articles = articles;
        _attachments = attachments;
        _storage = storage;
        _validator = validator;
    }

    // SC-11 | BR-08, BR-09: Owner-only personal workspace
    public async Task<ServiceResult<WorkspaceDto>> GetWorkspaceAsync(int userArticleId, int currentUserId, CancellationToken ct = default)
    {
        var ua = await _readingList.GetByIdAsync(userArticleId, ct);
        if (ua == null)
            return ServiceResult<WorkspaceDto>.Fail(404, "USER_ARTICLE_NOT_FOUND", "Reading list entry was not found.");
        if (ua.UserId != currentUserId)
            return ServiceResult<WorkspaceDto>.Fail(403, "FORBIDDEN", "Only the entry owner can access this personal workspace.");

        var art = await _articles.GetByIdAsync(ua.ArticleId, ct);
        var cats = art != null ? await _articles.GetCategoriesForArticleAsync(art.ArticleId, ct) : new List<Category>();
        var sum = await _readingList.GetSummaryByUserArticleIdAsync(userArticleId, ct);
        var sumAtts = sum != null ? await _attachments.GetBySummaryIdAsync(sum.SummaryId, ct) : new List<Attachment>();
        var notes = await _readingList.GetNotesByUserArticleIdAsync(userArticleId, ct);

        return ServiceResult<WorkspaceDto>.Ok(new WorkspaceDto
        {
            Entry = new UserArticleDto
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
            },
            Summary = sum,
            SummaryAttachments = sumAtts,
            Notes = notes
        });
    }

    // SC-11 | BR-08: Create or update single summary per UserArticle (owner-only)
    public async Task<ServiceResult<Summary>> SaveSummaryAsync(int userArticleId, SaveSummaryRequest req, int currentUserId, CancellationToken ct = default)
    {
        var ua = await _readingList.GetByIdAsync(userArticleId, ct);
        if (ua == null)
            return ServiceResult<Summary>.Fail(404, "USER_ARTICLE_NOT_FOUND", "Reading list entry was not found.");
        if (ua.UserId != currentUserId)
            return ServiceResult<Summary>.Fail(403, "FORBIDDEN", "Only the entry owner can save its summary.");

        var errors = _validator.ValidateSummary(req);
        if (errors.Count > 0) return ServiceResult<Summary>.ValidationError(errors);

        var saved = await _readingList.SaveSummaryAsync(new Summary
        {
            UserArticleId = userArticleId,
            SummaryTitle = req.SummaryTitle.Trim(),
            ContentText = req.ContentText.Trim(),
            KeyFindings = (req.KeyFindings ?? new List<string>()).Select(k => k.Trim()).Where(k => k.Length > 0).ToList()
        }, ct);

        return ServiceResult<Summary>.Ok(saved, "SUMMARY_SAVED", "Summary saved successfully.");
    }

    // SC-11 | BR-08: Delete summary + its attachment files (owner-only)
    public async Task<ServiceResult<bool>> DeleteSummaryAsync(int userArticleId, int currentUserId, CancellationToken ct = default)
    {
        var ua = await _readingList.GetByIdAsync(userArticleId, ct);
        if (ua == null)
            return ServiceResult<bool>.Fail(404, "USER_ARTICLE_NOT_FOUND", "Reading list entry was not found.");
        if (ua.UserId != currentUserId)
            return ServiceResult<bool>.Fail(403, "FORBIDDEN", "Only the entry owner can delete its summary.");

        var (deleted, files) = await _readingList.DeleteSummaryAsync(userArticleId, ct);
        foreach (var f in files) _storage.DeleteIfExists(f);
        return deleted
            ? ServiceResult<bool>.Ok(true, "SUMMARY_DELETED", "Summary deleted successfully.")
            : ServiceResult<bool>.Fail(404, "SUMMARY_NOT_FOUND", "No summary exists for this reading list entry.");
    }

    // SC-12 | BR-09: Strict Anti-IDOR privacy for PersonalNotes (owner-only; forbidden for recipient & admin)
    public async Task<ServiceResult<List<PersonalNote>>> GetNotesAsync(int userArticleId, int currentUserId, CancellationToken ct = default)
    {
        var ua = await _readingList.GetByIdAsync(userArticleId, ct);
        if (ua == null)
            return ServiceResult<List<PersonalNote>>.Fail(404, "USER_ARTICLE_NOT_FOUND", "Reading list entry was not found.");
        if (ua.UserId != currentUserId)
            return ServiceResult<List<PersonalNote>>.Fail(403, "FORBIDDEN_PRIVATE_NOTE", "Personal notes are strictly private to the owner.");

        var notes = await _readingList.GetNotesByUserArticleIdAsync(userArticleId, ct);
        return ServiceResult<List<PersonalNote>>.Ok(notes);
    }

    // SC-12 | BR-09: Add personal note (owner-only)
    public async Task<ServiceResult<PersonalNote>> AddNoteAsync(int userArticleId, SaveNoteRequest req, int currentUserId, CancellationToken ct = default)
    {
        var ua = await _readingList.GetByIdAsync(userArticleId, ct);
        if (ua == null)
            return ServiceResult<PersonalNote>.Fail(404, "USER_ARTICLE_NOT_FOUND", "Reading list entry was not found.");
        if (ua.UserId != currentUserId)
            return ServiceResult<PersonalNote>.Fail(403, "FORBIDDEN_PRIVATE_NOTE", "Personal notes are strictly private to the owner.");

        var errors = _validator.ValidateNote(req);
        if (errors.Count > 0) return ServiceResult<PersonalNote>.ValidationError(errors);

        var created = await _readingList.AddNoteAsync(new PersonalNote
        {
            UserArticleId = userArticleId,
            NoteText = req.NoteText.Trim(),
            PageReference = req.PageReference
        }, ct);

        return ServiceResult<PersonalNote>.Created(created, "NOTE_CREATED", "Personal note saved.");
    }

    // SC-12 | BR-09: Update personal note (owner-only)
    public async Task<ServiceResult<PersonalNote>> UpdateNoteAsync(int noteId, SaveNoteRequest req, int currentUserId, CancellationToken ct = default)
    {
        var note = await _readingList.GetNoteByIdAsync(noteId, ct);
        if (note == null)
            return ServiceResult<PersonalNote>.Fail(404, "NOTE_NOT_FOUND", "Personal note was not found.");

        var ua = await _readingList.GetByIdAsync(note.UserArticleId, ct);
        if (ua == null || ua.UserId != currentUserId)
            return ServiceResult<PersonalNote>.Fail(403, "FORBIDDEN_PRIVATE_NOTE", "Personal notes are strictly private to the owner.");

        var errors = _validator.ValidateNote(req);
        if (errors.Count > 0) return ServiceResult<PersonalNote>.ValidationError(errors);

        note.NoteText = req.NoteText.Trim();
        note.PageReference = req.PageReference;
        var updated = await _readingList.UpdateNoteAsync(note, ct);
        return ServiceResult<PersonalNote>.Ok(updated!, "NOTE_UPDATED", "Personal note updated.");
    }

    // SC-12 | BR-09: Delete personal note (owner-only)
    public async Task<ServiceResult<bool>> DeleteNoteAsync(int noteId, int currentUserId, CancellationToken ct = default)
    {
        var note = await _readingList.GetNoteByIdAsync(noteId, ct);
        if (note == null)
            return ServiceResult<bool>.Fail(404, "NOTE_NOT_FOUND", "Personal note was not found.");

        var ua = await _readingList.GetByIdAsync(note.UserArticleId, ct);
        if (ua == null || ua.UserId != currentUserId)
            return ServiceResult<bool>.Fail(403, "FORBIDDEN_PRIVATE_NOTE", "Personal notes are strictly private to the owner.");

        await _readingList.DeleteNoteAsync(noteId, ct);
        return ServiceResult<bool>.Ok(true, "NOTE_DELETED", "Personal note deleted.");
    }
}
