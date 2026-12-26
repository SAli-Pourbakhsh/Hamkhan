using Hamkhan.Domain.Entities;
using Hamkhan.Domain.Enums;

namespace Hamkhan.Contracts.Articles;

public sealed class SaveArticleRequest
{
    public string Title { get; set; } = string.Empty;
    public List<string> Authors { get; set; } = new();
    public int PublicationYear { get; set; }
    public string? Doi { get; set; }
    public string? VenueOrJournal { get; set; }
    public string? AbstractText { get; set; }
    public List<string> Keywords { get; set; } = new();
    public string? ExternalAccessUrl { get; set; }
    public List<int> CategoryIds { get; set; } = new();
    public PersonalPriority PersonalPriority { get; set; } = PersonalPriority.NORMAL;
    public bool ConfirmSimilar { get; set; } = true;
}

public sealed class CheckDuplicateRequest
{
    public string? Doi { get; set; }
    public string? Title { get; set; }
    public string? FirstAuthor { get; set; }
    public int? PublicationYear { get; set; }
    public int? ExcludeArticleId { get; set; }
}

public sealed class SimilarityCheckResult
{
    public bool HasDuplicateDoi { get; set; }
    public ArticleDto? ExistingDoiArticle { get; set; }
    public List<ArticleDto> SimilarArticles { get; set; } = new();
}

public sealed class ArticleFilterQuery
{
    public string? Query { get; set; }
    public int? CategoryId { get; set; }
    public int? Year { get; set; }
    public string? Status { get; set; }
    public string? Sort { get; set; } = "year_desc";
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 8;
}

public sealed class ArticleDto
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
    public List<Category> Categories { get; set; } = new();
    public UserArticleBriefDto? MyEntry { get; set; }
}

public sealed class UserArticleBriefDto
{
    public int UserArticleId { get; set; }
    public ReadingStatus ReadingStatus { get; set; }
    public PersonalPriority PersonalPriority { get; set; }
    public int NotesCount { get; set; }
    public bool HasSummary { get; set; }
}

public sealed class PagedResult<T>
{
    public List<T> Items { get; set; } = new();
    public int TotalCount { get; set; }
    public int Page { get; set; }
    public int PageSize { get; set; }
    public int TotalPages { get; set; }
}
