using Hamkhan.Contracts;
using Hamkhan.Contracts.Auth;
using Hamkhan.Middleware;
using Hamkhan.Security;
using Hamkhan.Services.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace Hamkhan.Controllers.Api;

[Route("api/auth")]
public sealed class AuthApiController : ApiControllerBase
{
    private readonly IAuthService _authService;

    public AuthApiController(IAuthService authService)
    {
        _authService = authService;
    }

    [HttpGet("me")]
    public async Task<IActionResult> Me(CancellationToken ct)
    {
        if (CurrentUser.IsInactiveAccount)
        {
            return StatusCode(StatusCodes.Status403Forbidden,
                ApiResponse<object>.Fail("ACCOUNT_INACTIVE", "Your account is inactive.", HttpContext.TraceIdentifier));
        }

        if (!CurrentUser.IsAuthenticated || !CurrentUser.UserId.HasValue)
        {
            return StatusCode(StatusCodes.Status401Unauthorized,
                ApiResponse<object>.Fail("UNAUTHORIZED", "Not authenticated.", HttpContext.TraceIdentifier));
        }

        var result = await _authService.GetMeAsync(CurrentUser.UserId.Value, ct);
        return FromResult(result);
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginRequest req, CancellationToken ct)
    {
        var result = await _authService.LoginAsync(req ?? new LoginRequest(), ct);
        if (result.IsSuccess && result.Data != null)
        {
            SetSessionCookie(result.Data.UserId);
        }
        return FromResult(result);
    }

    [HttpPost("demo-login")]
    public async Task<IActionResult> DemoLogin([FromBody] DemoLoginRequest req, CancellationToken ct)
    {
        var result = await _authService.DemoLoginAsync(req ?? new DemoLoginRequest(), ct);
        if (result.IsSuccess && result.Data != null)
        {
            SetSessionCookie(result.Data.UserId);
        }
        return FromResult(result);
    }

    [HttpPost("register")]
    public async Task<IActionResult> Register([FromBody] RegisterRequest req, CancellationToken ct)
    {
        var result = await _authService.RegisterAsync(req ?? new RegisterRequest(), ct);
        if (result.IsSuccess && result.Data != null)
        {
            SetSessionCookie(result.Data.UserId);
        }
        return FromResult(result);
    }

    [HttpPost("logout")]
    public IActionResult Logout()
    {
        Response.Cookies.Delete(UserContextMiddleware.SessionCookieName, new CookieOptions
        {
            Path = "/",
            HttpOnly = true,
            SameSite = SameSiteMode.Lax,
            Secure = Request.IsHttps
        });

        return Ok(ApiResponse<object>.Ok(new { loggedOut = true }, HttpContext.TraceIdentifier, "LOGGED_OUT", "Signed out successfully."));
    }

    [HttpPut("profile")]
    [RequireAuth]
    public async Task<IActionResult> UpdateProfile([FromBody] UpdateProfileRequest req, CancellationToken ct)
    {
        var result = await _authService.UpdateProfileAsync(CurrentUserId, req ?? new UpdateProfileRequest(), ct);
        return FromResult(result);
    }

    [HttpPost("change-password")]
    [RequireAuth]
    public async Task<IActionResult> ChangePassword([FromBody] ChangePasswordRequest req, CancellationToken ct)
    {
        var result = await _authService.ChangePasswordAsync(CurrentUserId, req ?? new ChangePasswordRequest(), ct);
        return FromResult(result);
    }

    [HttpGet("recipients")]
    [RequireAuth]
    public async Task<IActionResult> GetRecipients(CancellationToken ct)
    {
        var result = await _authService.GetActiveRecipientsAsync(CurrentUserId, ct);
        return FromResult(result);
    }

    private void SetSessionCookie(int userId)
    {
        // CookieOptions.Secure is boolean; Request.IsHttps implements SameAsRequest policy
        Response.Cookies.Append(UserContextMiddleware.SessionCookieName, userId.ToString(), new CookieOptions
        {
            Path = "/",
            HttpOnly = true,
            SameSite = SameSiteMode.Lax,
            Secure = Request.IsHttps,
            IsEssential = true,
            Expires = DateTimeOffset.UtcNow.AddDays(7)
        });
    }
}
