using Hamkhan.Contracts;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;

namespace Hamkhan.Security;

[AttributeUsage(AttributeTargets.Class | AttributeTargets.Method)]
public sealed class RequireAuthAttribute : Attribute, IAsyncActionFilter
{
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

        await next();
    }
}
