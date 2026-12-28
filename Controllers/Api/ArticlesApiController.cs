using Hamkhan.Contracts.Articles;
using Hamkhan.Security;
using Hamkhan.Services.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace Hamkhan.Controllers.Api;

[Route("api/articles")]
[RequireAuth]
public sealed class ArticlesApiController : ApiControllerBase
{
    private readonly IArticleService _articleService;

    public ArticlesApiController(IArticleService articleService)
    {
        _articleService = articleService;
    }

    [HttpGet]
    public async Task<IActionResult> Search([FromQuery] ArticleFilterQuery? filter, CancellationToken ct)
    {
        var result = await _articleService.SearchAsync(filter ?? new ArticleFilterQuery(), CurrentUserId, ct);
        return FromResult(result);
    }

    [HttpGet("years")]
    public async Task<IActionResult> GetYears(CancellationToken ct)
    {
        var result = await _articleService.GetPublicationYearsAsync(ct);
        return FromResult(result);
    }

    [HttpGet("{articleId:int}")]
    public async Task<IActionResult> GetById(int articleId, CancellationToken ct)
    {
        var result = await _articleService.GetByIdAsync(articleId, CurrentUserId, ct);
        return FromResult(result);
    }

    [HttpPost("check-duplicate")]
    public async Task<IActionResult> CheckDuplicate([FromBody] CheckDuplicateRequest req, CancellationToken ct)
    {
        var result = await _articleService.CheckDuplicateAsync(req ?? new CheckDuplicateRequest(), ct);
        return FromResult(result);
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] SaveArticleRequest req, CancellationToken ct)
    {
        var result = await _articleService.CreateAsync(req ?? new SaveArticleRequest(), CurrentUserId, ct);
        return FromResult(result);
    }

    [HttpPut("{articleId:int}")]
    public async Task<IActionResult> Update(int articleId, [FromBody] SaveArticleRequest req, CancellationToken ct)
    {
        var result = await _articleService.UpdateAsync(articleId, req ?? new SaveArticleRequest(), CurrentUserId, CurrentUserRole, ct);
        return FromResult(result);
    }
}
