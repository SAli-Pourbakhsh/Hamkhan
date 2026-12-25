namespace Hamkhan.Domain.Entities;

public sealed class HamkhanDatabase
{
    public string SchemaVersion { get; set; } = "1.0.0";
    public List<User> Users { get; set; } = new();
    public List<Category> Categories { get; set; } = new();
    public List<Article> Articles { get; set; } = new();
    public List<ArticleCategory> ArticleCategories { get; set; } = new();
    public List<UserArticle> UserArticles { get; set; } = new();
    public List<Summary> Summaries { get; set; } = new();
    public List<PersonalNote> PersonalNotes { get; set; } = new();
    public List<ArticleShare> ArticleShares { get; set; } = new();
    public List<Comment> Comments { get; set; } = new();
    public List<Review> Reviews { get; set; } = new();
    public List<Attachment> Attachments { get; set; } = new();
}
