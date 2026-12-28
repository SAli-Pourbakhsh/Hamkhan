using Hamkhan.Contracts.Feedback;
using Hamkhan.Security;
using Hamkhan.Services.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace Hamkhan.Controllers.Api;

[Route("api/feedback")]
[RequireAuth]
public sealed class FeedbackApiController : ApiControllerBase
{
    private readonly IFeedbackService _feedbackService;

    public FeedbackApiController(IFeedbackService feedbackService)
    {
        _feedbackService = feedbackService;
    }

    [HttpGet("shares/{shareId:int}/comments")]
    public async Task<IActionResult> GetComments(int shareId, CancellationToken ct)
    {
        var result = await _feedbackService.GetCommentsAsync(shareId, CurrentUserId, ct);
        return FromResult(result);
    }

    [HttpPost("shares/{shareId:int}/comments")]
    public async Task<IActionResult> AddComment(int shareId, [FromBody] AddCommentRequest req, CancellationToken ct)
    {
        var result = await _feedbackService.AddCommentAsync(shareId, req ?? new AddCommentRequest(), CurrentUserId, ct);
        return FromResult(result);
    }

    [HttpPut("comments/{commentId:int}")]
    public async Task<IActionResult> UpdateComment(int commentId, [FromBody] UpdateCommentRequest req, CancellationToken ct)
    {
        var result = await _feedbackService.UpdateCommentAsync(commentId, req ?? new UpdateCommentRequest(), CurrentUserId, ct);
        return FromResult(result);
    }

    [HttpDelete("comments/{commentId:int}")]
    public async Task<IActionResult> DeleteComment(int commentId, CancellationToken ct)
    {
        var result = await _feedbackService.DeleteCommentAsync(commentId, CurrentUserId, ct);
        return FromResult(result);
    }

    [HttpGet("shares/{shareId:int}/review")]
    public async Task<IActionResult> GetReview(int shareId, CancellationToken ct)
    {
        var result = await _feedbackService.GetReviewAsync(shareId, CurrentUserId, ct);
        return FromResult(result);
    }

    [HttpPost("shares/{shareId:int}/review")]
    public async Task<IActionResult> SubmitReview(int shareId, [FromBody] SubmitReviewRequest req, CancellationToken ct)
    {
        var result = await _feedbackService.SubmitReviewAsync(shareId, req ?? new SubmitReviewRequest(), CurrentUserId, ct);
        return FromResult(result);
    }
}
