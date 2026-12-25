namespace Hamkhan.Domain.Entities;

public sealed class ArticleCategory
{
    public int ArticleId { get; set; }
    public int CategoryId { get; set; }
    public string AssignedAt { get; set; } = string.Empty;
}
