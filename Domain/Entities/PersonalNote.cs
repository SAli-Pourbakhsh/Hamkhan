namespace Hamkhan.Domain.Entities;

public sealed class PersonalNote
{
    public int PersonalNoteId { get; set; }
    public int UserArticleId { get; set; }
    public string NoteText { get; set; } = string.Empty;
    public int? PageReference { get; set; }
    public string CreatedAt { get; set; } = string.Empty;
    public string UpdatedAt { get; set; } = string.Empty;
}
