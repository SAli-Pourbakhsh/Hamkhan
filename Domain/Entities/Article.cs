namespace Hamkhan.Domain.Entities;

public sealed class Article
{
    public int ArticleId { get; set; }
    public string Title { get; set; } = string.Empty;
    public List<string> Authors { get; set; } = new();
    public int PublicationYear { get; set; }
    public string? Doi { get; set; }
    public string? VenueOrJournal { get; set; }
    public string? AbstractText { get; set; }
    public List<string> Keywords { get; set; } = new();
    public string? ExternalAccessUrl { get; set; }
    public int CreatedByUserId { get; set; }
}
