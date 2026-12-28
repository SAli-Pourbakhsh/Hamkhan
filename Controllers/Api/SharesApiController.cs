using Hamkhan.Contracts.Shares;
using Hamkhan.Security;
using Hamkhan.Services.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace Hamkhan.Controllers.Api;

[Route("api/shares")]
[RequireAuth]
public sealed class SharesApiController : ApiControllerBase
{
    private readonly IShareService _shareService;

    public SharesApiController(IShareService shareService)
    {
        _shareService = shareService;
    }

    [HttpGet("owned")]
    public async Task<IActionResult> GetOwned(CancellationToken ct)
    {
        var result = await _shareService.GetOwnedAsync(CurrentUserId, ct);
        return FromResult(result);
    }

    [HttpGet("received")]
    public async Task<IActionResult> GetReceived([FromQuery] bool onlyActive = false, CancellationToken ct = default)
    {
        var result = await _shareService.GetReceivedAsync(CurrentUserId, onlyActive, ct);
        return FromResult(result);
    }

    [HttpGet("{shareId:int}")]
    public async Task<IActionResult> GetById(int shareId, CancellationToken ct)
    {
        var result = await _shareService.GetByIdAsync(shareId, CurrentUserId, ct);
        return FromResult(result);
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateShareRequest req, CancellationToken ct)
    {
        var result = await _shareService.CreateAsync(req ?? new CreateShareRequest(), CurrentUserId, ct);
        return FromResult(result);
    }

    [HttpPut("{shareId:int}/revoke")]
    public async Task<IActionResult> Revoke(int shareId, CancellationToken ct)
    {
        var result = await _shareService.RevokeAsync(shareId, CurrentUserId, ct);
        return FromResult(result);
    }
}
