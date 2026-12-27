using Hamkhan.Contracts.Auth;
using Hamkhan.Data;
using Hamkhan.Data.Interfaces;
using Hamkhan.Domain.Entities;
using Hamkhan.Domain.Enums;
using Hamkhan.Services.Interfaces;
using Hamkhan.Validators;

namespace Hamkhan.Services.Implementations;

public sealed class AuthService : IAuthService
{
    private readonly IUserRepository _users;
    private readonly DemoPasswordStore _passwords;
    private readonly AuthValidator _validator;
    private readonly INotificationService _notifications;
    private readonly IAuditLogStore _auditLogs;

    public AuthService(
        IUserRepository users,
        DemoPasswordStore passwords,
        AuthValidator validator,
        INotificationService notifications,
        IAuditLogStore auditLogs)
    {
        _users = users;
        _passwords = passwords;
        _validator = validator;
        _notifications = notifications;
        _auditLogs = auditLogs;
    }

    public async Task<ServiceResult<UserDto>> GetMeAsync(int userId, CancellationToken ct = default)
    {
        var user = await _users.GetByIdAsync(userId, ct);
        if (user == null) return ServiceResult<UserDto>.Fail(404, "USER_NOT_FOUND", "User was not found.");
        if (!user.IsActive) return ServiceResult<UserDto>.Fail(403, "ACCOUNT_INACTIVE", "User account is inactive.");
        return ServiceResult<UserDto>.Ok(ToDto(user));
    }

    // SC-01 | BR-02: Login with email/password + active account check
    public async Task<ServiceResult<UserDto>> LoginAsync(LoginRequest req, CancellationToken ct = default)
    {
        var errors = _validator.ValidateLogin(req);
        if (errors.Count > 0) return ServiceResult<UserDto>.ValidationError(errors);

        var user = await _users.GetByEmailAsync(req.Email, ct);
        if (user == null)
        {
            await _auditLogs.RecordAsync(null, "Anonymous", "LOGIN_FAILED", "Auth", "unknown", "DENIED", "reason=user_not_found", ct);
            return ServiceResult<UserDto>.Fail(401, "INVALID_CREDENTIALS", "Invalid email or password.");
        }

        if (!user.IsActive)
        {
            await _auditLogs.RecordAsync(user.UserId, user.FullName, "LOGIN_FAILED", "Auth", user.UserId.ToString(), "DENIED", $"userId={user.UserId}, reason=account_inactive", ct);
            return ServiceResult<UserDto>.Fail(403, "ACCOUNT_INACTIVE", "This account has been deactivated by an administrator.");
        }

        var validPwd = await _passwords.VerifyAsync(user.Email, req.Password, ct);
        if (!validPwd)
        {
            await _auditLogs.RecordAsync(user.UserId, user.FullName, "LOGIN_FAILED", "Auth", user.UserId.ToString(), "DENIED", $"userId={user.UserId}, reason=invalid_password", ct);
            return ServiceResult<UserDto>.Fail(401, "INVALID_CREDENTIALS", "Invalid email or password.");
        }

        return ServiceResult<UserDto>.Ok(ToDto(user), "LOGIN_SUCCESS", "Signed in successfully.");
    }

    // SC-01 | BR-02: Quick demo login (Phase 3 session simulation)
    public async Task<ServiceResult<UserDto>> DemoLoginAsync(DemoLoginRequest req, CancellationToken ct = default)
    {
        var user = await _users.GetByIdAsync(req.UserId, ct);
        if (user == null)
        {
            return ServiceResult<UserDto>.Fail(404, "USER_NOT_FOUND", "Demo user was not found.");
        }

        if (!user.IsActive)
        {
            await _auditLogs.RecordAsync(user.UserId, user.FullName, "LOGIN_FAILED", "Auth", user.UserId.ToString(), "DENIED", $"userId={user.UserId}, reason=account_inactive", ct);
            return ServiceResult<UserDto>.Fail(403, "ACCOUNT_INACTIVE", "This account is inactive.");
        }

        return ServiceResult<UserDto>.Ok(ToDto(user), "LOGIN_SUCCESS", "Demo session started.");
    }

    // SC-02 | BR-01: Register new researcher (role forced to Researcher, IsActive = true)
    public async Task<ServiceResult<UserDto>> RegisterAsync(RegisterRequest req, CancellationToken ct = default)
    {
        var errors = _validator.ValidateRegister(req);
        if (errors.Count > 0) return ServiceResult<UserDto>.ValidationError(errors);

        var existing = await _users.GetByEmailAsync(req.Email, ct);
        if (existing != null)
        {
            return ServiceResult<UserDto>.Fail(409, "DUPLICATE_EMAIL", "An account with this email already exists.");
        }

        var created = await _users.AddAsync(new User
        {
            FullName = req.FullName.Trim(),
            Email = req.Email.Trim().ToLowerInvariant(),
            Role = UserRole.Researcher,
            AcademicAffiliation = req.AcademicAffiliation.Trim(),
            IsActive = true,
            CreatedAt = DateTime.UtcNow.ToString("O")
        }, ct);

        await _passwords.SetPasswordAsync(created.Email, req.Password, ct);
        return ServiceResult<UserDto>.Created(ToDto(created), "REGISTER_SUCCESS", "Researcher account created successfully.");
    }

    // SC-03 | BR-01: Update own profile
    public async Task<ServiceResult<UserDto>> UpdateProfileAsync(int userId, UpdateProfileRequest req, CancellationToken ct = default)
    {
        var errors = _validator.ValidateProfile(req);
        if (errors.Count > 0) return ServiceResult<UserDto>.ValidationError(errors);

        var user = await _users.GetByIdAsync(userId, ct);
        if (user == null) return ServiceResult<UserDto>.Fail(404, "USER_NOT_FOUND", "User was not found.");

        user.FullName = req.FullName.Trim();
        user.AcademicAffiliation = (req.AcademicAffiliation ?? string.Empty).Trim();
        var updated = await _users.UpdateAsync(user, ct);
        return ServiceResult<UserDto>.Ok(ToDto(updated!), "PROFILE_UPDATED", "Profile updated successfully.");
    }

    // SC-04 | BR-02: Change password with current password verification
    public async Task<ServiceResult<bool>> ChangePasswordAsync(int userId, ChangePasswordRequest req, CancellationToken ct = default)
    {
        var errors = _validator.ValidateChangePassword(req);
        if (errors.Count > 0) return ServiceResult<bool>.ValidationError(errors);

        var user = await _users.GetByIdAsync(userId, ct);
        if (user == null) return ServiceResult<bool>.Fail(404, "USER_NOT_FOUND", "User was not found.");

        var validCurrent = await _passwords.VerifyAsync(user.Email, req.CurrentPassword, ct);
        if (!validCurrent)
        {
            return ServiceResult<bool>.Fail(400, "INVALID_CURRENT_PASSWORD", "Current password is incorrect.");
        }

        await _passwords.SetPasswordAsync(user.Email, req.NewPassword, ct);
        await _notifications.NotifyAsync(userId, "system", "NOTIF_PASSWORD_CHANGED", user.FullName, "Account Security", "/Profile", ct);
        await _auditLogs.RecordAsync(userId, user.FullName, "PASSWORD_CHANGED", "User", userId.ToString(), "SUCCESS", $"userId={userId}", ct);
        return ServiceResult<bool>.Ok(true, "PASSWORD_CHANGED", "Password changed successfully.");
    }

    public async Task<ServiceResult<List<UserDto>>> GetActiveRecipientsAsync(int currentUserId, CancellationToken ct = default)
    {
        var all = await _users.GetAllAsync(ct);
        var list = all
            .Where(u => u.IsActive && u.Role == UserRole.Researcher && u.UserId != currentUserId)
            .Select(ToDto)
            .ToList();
        return ServiceResult<List<UserDto>>.Ok(list);
    }

    public static UserDto ToDto(User u) => new()
    {
        UserId = u.UserId,
        FullName = u.FullName,
        Email = u.Email,
        Role = u.Role,
        AcademicAffiliation = u.AcademicAffiliation,
        IsActive = u.IsActive,
        CreatedAt = u.CreatedAt
    };
}
