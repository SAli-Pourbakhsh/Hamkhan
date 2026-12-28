using Hamkhan.Security;
using Hamkhan.Services.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace Hamkhan.Controllers.Api;

[Route("api/categories")]
[RequireAuth]
public sealed class CategoriesApiController : ApiControllerBase
{
    private readonly IAdminService _adminService;

    public CategoriesApiController(IAdminService adminService)
    {
        _adminService = adminService;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] string? query = null, [FromQuery] bool onlyActive = false, CancellationToken ct = default)
    {
        var result = await _adminService.GetCategoriesAsync(query, onlyActive, ct);
        return FromResult(result);
    }
}
