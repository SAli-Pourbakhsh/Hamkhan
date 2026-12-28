using Hamkhan.Contracts;
using Hamkhan.Security;
using Hamkhan.Services.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace Hamkhan.Controllers.Api;

[Route("api/attachments")]
[RequireAuth]
public sealed class AttachmentsApiController : ApiControllerBase
{
    private readonly IAttachmentService _attachmentService;

    public AttachmentsApiController(IAttachmentService attachmentService)
    {
        _attachmentService = attachmentService;
    }

    [HttpGet("articles/{articleId:int}")]
    public async Task<IActionResult> GetForArticle(int articleId, [FromQuery] int? shareId = null, CancellationToken ct = default)
    {
        var result = await _attachmentService.GetForArticleAsync(articleId, CurrentUserId, CurrentUserRole, shareId, ct);
        return FromResult(result);
    }

    [HttpGet("summaries/{summaryId:int}")]
    public async Task<IActionResult> GetForSummary(int summaryId, CancellationToken ct = default)
    {
        var result = await _attachmentService.GetForSummaryAsync(summaryId, CurrentUserId, ct);
        return FromResult(result);
    }

    [HttpPost("articles/{articleId:int}")]
    [RequestSizeLimit(25 * 1024 * 1024)]
    public async Task<IActionResult> UploadForArticle(int articleId, IFormFile? file, CancellationToken ct)
    {
        var result = await _attachmentService.UploadForArticleAsync(articleId, file, CurrentUserId, CurrentUserRole, ct);
        return FromResult(result);
    }

    [HttpPost("summaries/{summaryId:int}")]
    [RequestSizeLimit(25 * 1024 * 1024)]
    public async Task<IActionResult> UploadForSummary(int summaryId, IFormFile? file, CancellationToken ct)
    {
        var result = await _attachmentService.UploadForSummaryAsync(summaryId, file, CurrentUserId, ct);
        return FromResult(result);
    }

    [HttpGet("{attachmentId:int}/download")]
    public async Task<IActionResult> Download(int attachmentId, CancellationToken ct)
    {
        var result = await _attachmentService.DownloadAsync(attachmentId, CurrentUserId, CurrentUserRole, ct);
        if (!result.IsSuccess || result.Data.Stream == null)
        {
            return StatusCode(result.StatusCode,
                ApiResponse<object>.Fail(result.Code, result.Message, HttpContext.TraceIdentifier, result.FieldErrors));
        }

        return File(result.Data.Stream, result.Data.ContentType, result.Data.OriginalFileName);
    }
}
