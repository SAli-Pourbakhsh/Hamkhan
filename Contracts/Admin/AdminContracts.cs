using Hamkhan.Contracts.Auth;

namespace Hamkhan.Contracts.Admin;

public sealed class SaveCategoryRequest
{
    public string Name { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public string? Description { get; set; }
    public bool IsActive { get; set; } = true;
}

public sealed class DeleteCategoryRequest
{
    public int? ReplacementCategoryId { get; set; }
}

public sealed class DeleteCategoryResult
{
    public string DeletedName { get; set; } = string.Empty;
    public string? ReplacementName { get; set; }
    public int MovedCount { get; set; }
}

public sealed class AdminCategoryDto
{
    public int CategoryId { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public string? Description { get; set; }
    public bool IsActive { get; set; }
    public int ArticleCount { get; set; }
}

public sealed class AdminUserFilterQuery
{
    public string? Query { get; set; }
    public string? Role { get; set; }
    public string? Status { get; set; }
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 5;
}

public sealed class ReportFilterQuery
{
    public string? Time { get; set; } = "ALL";
    public int? CategoryId { get; set; }
    public string? Status { get; set; } = "ALL";
}

public sealed class ChartPointDto
{
    public string Label { get; set; } = string.Empty;
    public decimal Value { get; set; }
    public string? Color { get; set; }
}

public sealed class AdminOverviewDto
{
    public int TotalUsers { get; set; }
    public int ActiveUsers { get; set; }
    public int InactiveUsers { get; set; }
    public int TotalArticles { get; set; }
    public int TotalCategories { get; set; }
    public int TotalShares { get; set; }
    public int ActiveShares { get; set; }
    public int TotalComments { get; set; }
    public int TotalReviews { get; set; }
    public int TotalUserArticles { get; set; }
    public int TotalAttachments { get; set; }
    public decimal AverageReviewScore { get; set; }
    public int ToReadCount { get; set; }
    public int InProgressCount { get; set; }
    public int CompletedCount { get; set; }
    public List<ChartPointDto> ArticlesPerCategory { get; set; } = new();
}

public sealed class ReportResultDto
{
    public string ReportCode { get; set; } = string.Empty;
    public bool IsEmpty { get; set; }
    public Dictionary<string, decimal> Metrics { get; set; } = new();
    public List<ChartPointDto> Chart { get; set; } = new();
    public List<Dictionary<string, object?>> Rows { get; set; } = new();
}
