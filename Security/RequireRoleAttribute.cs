using Hamkhan.Contracts;
using Hamkhan.Domain.Enums;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;

namespace Hamkhan.Security;

[AttributeUsage(AttributeTargets.Class | AttributeTargets.Method)]
public sealed class RequireRoleAttribute : Attribute, IAsyncActionFilter
{
    private readonly UserRole[] _allowedRoles;

    public RequireRoleAttribute(params UserRole[] allowedRoles)
    {
        _allowedRoles = allowedRoles;
    }

    public async Task OnActionExecutionAsync(ActionExecutingContext context, ActionExecutionDelegate next)
    {
        var userCtx = context.HttpContext.RequestServices.GetRequiredService<ICurrentUserContext>();
        if (userCtx.IsInactiveAccount)
        {
            context.Result = new ObjectResult(
                ApiResponse<object>.Fail("ACCOUNT_INACTIVE", "Your account is inactive.", context.HttpContext.TraceIdentifier))
            {
                StatusCode = StatusCodes.Status403Forbidden
            };
            return;
        }

        if (!userCtx.IsAuthenticated)
        {
            context.Result = new ObjectResult(
                ApiResponse<object>.Fail("UNAUTHORIZED", "Authentication is required.", context.HttpContext.TraceIdentifier))
            {
                StatusCode = StatusCodes.Status401Unauthorized
            };
            return;
        }

        if (!userCtx.Role.HasValue || !_allowedRoles.Contains(userCtx.Role.Value))
        {
            context.Result = new ObjectResult(
                ApiResponse<object>.Fail("FORBIDDEN", "You do not have permission to access this resource.", context.HttpContext.TraceIdentifier))
            {
                StatusCode = StatusCodes.Status403Forbidden
            };
            return;
        }

        await next();
    }
}
