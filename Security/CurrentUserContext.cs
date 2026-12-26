using Hamkhan.Domain.Entities;
using Hamkhan.Domain.Enums;

namespace Hamkhan.Security;

public sealed class CurrentUserContext : ICurrentUserContext
{
    public bool IsAuthenticated => User != null && User.IsActive && !IsInactiveAccount;
    public bool IsInactiveAccount { get; private set; }
    public int? UserId => IsAuthenticated ? User!.UserId : null;
    public UserRole? Role => IsAuthenticated ? User!.Role : null;
    public User? User { get; private set; }

    public void SetUser(User? user, bool isInactiveAccount = false)
    {
        User = user;
        IsInactiveAccount = isInactiveAccount;
    }
}
