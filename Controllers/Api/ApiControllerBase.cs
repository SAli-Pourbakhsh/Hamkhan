using Hamkhan.Contracts;
using Hamkhan.Domain.Enums;
using Hamkhan.Security;
using Hamkhan.Services;
using Microsoft.AspNetCore.Mvc;

namespace Hamkhan.Controllers.Api;

[ApiController]
public abstract class ApiControllerBase : ControllerBase
{
    protected ICurrentUserContext CurrentUser =>
        HttpContext.RequestServices.GetRequiredService<ICurrentUserContext>();

    protected int CurrentUserId => CurrentUser.UserId ?? 0;

    protected UserRole CurrentUserRole => CurrentUser.Role ?? UserRole.Researcher;

    protected IActionResult FromResult<T>(ServiceResult<T> result)
    {
        var traceId = HttpContext.TraceIdentifier;
        if (result.IsSuccess)
        {
            var payload = ApiResponse<T>.Ok(result.Data, traceId, result.Code, result.Message);
            return StatusCode(result.StatusCode, payload);
        }

        var errorPayload = ApiResponse<T>.Fail(
            result.Code,
            result.Message,
            traceId,
            result.FieldErrors,
            result.Data);

        return StatusCode(result.StatusCode, errorPayload);
    }
}
