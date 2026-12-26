using Hamkhan.Data.Interfaces;
using Hamkhan.Security;

namespace Hamkhan.Middleware;

public sealed class UserContextMiddleware
{
    public const string SessionCookieName = "hamkhan_session_uid";
    public const string DemoHeaderName = "X-Demo-User-Id";

    private readonly RequestDelegate _next;

    public UserContextMiddleware(RequestDelegate next)
    {
        _next = next;
    }

    public async Task InvokeAsync(HttpContext context, IUserRepository userRepo, ICurrentUserContext userContext)
    {
        int? resolvedUserId = null;

        // Optional test header takes priority for automated API/Postman tests
        if (context.Request.Headers.TryGetValue(DemoHeaderName, out var headerVal) &&
            int.TryParse(headerVal.FirstOrDefault(), out var headerUid) &&
            headerUid > 0)
        {
            resolvedUserId = headerUid;
        }
        else if (context.Request.Cookies.TryGetValue(SessionCookieName, out var cookieVal) &&
                 int.TryParse(cookieVal, out var cookieUid) &&
                 cookieUid > 0)
        {
            resolvedUserId = cookieUid;
        }

        if (resolvedUserId.HasValue)
        {
            var user = await userRepo.GetByIdAsync(resolvedUserId.Value, context.RequestAborted);
            if (user != null)
            {
                if (user.IsActive)
                {
                    userContext.SetUser(user, isInactiveAccount: false);
                }
                else
                {
                    // BR-02: Inactive user cannot access protected endpoints
                    userContext.SetUser(user, isInactiveAccount: true);
                }
            }
        }

        await _next(context);
    }
}
