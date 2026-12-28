using Hamkhan.Contracts.ReadingList;
using Hamkhan.Security;
using Hamkhan.Services.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace Hamkhan.Controllers.Api;

[Route("api/reading-list")]
[RequireAuth]
public sealed class ReadingListApiController : ApiControllerBase
{
    private readonly IReadingListService _readingListService;
    private readonly ISummaryNoteService _summaryNoteService;

    public ReadingListApiController(
        IReadingListService readingListService,
        ISummaryNoteService summaryNoteService)
    {
        _readingListService = readingListService;
        _summaryNoteService = summaryNoteService;
    }

    [HttpGet]
    public async Task<IActionResult> GetList([FromQuery] string? status = null, [FromQuery] string? query = null, CancellationToken ct = default)
    {
        var result = await _readingListService.GetForUserAsync(CurrentUserId, status, query, ct);
        return FromResult(result);
    }

    [HttpPost]
    public async Task<IActionResult> Add([FromBody] AddReadingListRequest req, CancellationToken ct)
    {
        var result = await _readingListService.AddAsync(req ?? new AddReadingListRequest(), CurrentUserId, ct);
        return FromResult(result);
    }

    [HttpPut("{userArticleId:int}/status")]
    public async Task<IActionResult> UpdateStatus(int userArticleId, [FromBody] UpdateStatusRequest req, CancellationToken ct)
    {
        var result = await _readingListService.UpdateStatusAsync(userArticleId, req ?? new UpdateStatusRequest(), CurrentUserId, ct);
        return FromResult(result);
    }

    [HttpDelete("{userArticleId:int}")]
    public async Task<IActionResult> Remove(int userArticleId, CancellationToken ct)
    {
        var result = await _readingListService.RemoveAsync(userArticleId, CurrentUserId, ct);
        return FromResult(result);
    }

    [HttpGet("{userArticleId:int}/workspace")]
    public async Task<IActionResult> GetWorkspace(int userArticleId, CancellationToken ct)
    {
        var result = await _summaryNoteService.GetWorkspaceAsync(userArticleId, CurrentUserId, ct);
        return FromResult(result);
    }

    [HttpPut("{userArticleId:int}/summary")]
    public async Task<IActionResult> SaveSummary(int userArticleId, [FromBody] SaveSummaryRequest req, CancellationToken ct)
    {
        var result = await _summaryNoteService.SaveSummaryAsync(userArticleId, req ?? new SaveSummaryRequest(), CurrentUserId, ct);
        return FromResult(result);
    }

    [HttpDelete("{userArticleId:int}/summary")]
    public async Task<IActionResult> DeleteSummary(int userArticleId, CancellationToken ct)
    {
        var result = await _summaryNoteService.DeleteSummaryAsync(userArticleId, CurrentUserId, ct);
        return FromResult(result);
    }

    [HttpGet("{userArticleId:int}/notes")]
    public async Task<IActionResult> GetNotes(int userArticleId, CancellationToken ct)
    {
        var result = await _summaryNoteService.GetNotesAsync(userArticleId, CurrentUserId, ct);
        return FromResult(result);
    }

    [HttpPost("{userArticleId:int}/notes")]
    public async Task<IActionResult> AddNote(int userArticleId, [FromBody] SaveNoteRequest req, CancellationToken ct)
    {
        var result = await _summaryNoteService.AddNoteAsync(userArticleId, req ?? new SaveNoteRequest(), CurrentUserId, ct);
        return FromResult(result);
    }

    [HttpPut("notes/{noteId:int}")]
    public async Task<IActionResult> UpdateNote(int noteId, [FromBody] SaveNoteRequest req, CancellationToken ct)
    {
        var result = await _summaryNoteService.UpdateNoteAsync(noteId, req ?? new SaveNoteRequest(), CurrentUserId, ct);
        return FromResult(result);
    }

    [HttpDelete("notes/{noteId:int}")]
    public async Task<IActionResult> DeleteNote(int noteId, CancellationToken ct)
    {
        var result = await _summaryNoteService.DeleteNoteAsync(noteId, CurrentUserId, ct);
        return FromResult(result);
    }
}
