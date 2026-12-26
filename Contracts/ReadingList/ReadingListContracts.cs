using Hamkhan.Contracts.Articles;
using Hamkhan.Domain.Entities;
using Hamkhan.Domain.Enums;

namespace Hamkhan.Contracts.ReadingList;

public sealed class AddReadingListRequest
{
    public int ArticleId { get; set; }
    public PersonalPriority PersonalPriority { get; set; } = PersonalPriority.NORMAL;
}

public sealed class UpdateStatusRequest
{
    public ReadingStatus ReadingStatus { get; set; }
}

public sealed class SaveSummaryRequest
{
    public string SummaryTitle { get; set; } = string.Empty;
    public string ContentText { get; set; } = string.Empty;
    public List<string> KeyFindings { get; set; } = new();
}

public sealed class SaveNoteRequest
{
    public string NoteText { get; set; } = string.Empty;
    public int? PageReference { get; set; }
}

public sealed class UserArticleDto
{
    public int UserArticleId { get; set; }
    public int UserId { get; set; }
    public int ArticleId { get; set; }
    public ReadingStatus ReadingStatus { get; set; }
    public string AddedAt { get; set; } = string.Empty;
    public string? StartedReadingAt { get; set; }
    public string? CompletedReadingAt { get; set; }
    public PersonalPriority PersonalPriority { get; set; }
    public ArticleDto? Article { get; set; }
    public Summary? Summary { get; set; }
    public int NotesCount { get; set; }
}

public sealed class WorkspaceDto
{
    public UserArticleDto Entry { get; set; } = new();
    public Summary? Summary { get; set; }
    public List<Attachment> SummaryAttachments { get; set; } = new();
    public List<PersonalNote> Notes { get; set; } = new();
}
