using Hamkhan.Domain.Entities;
using Hamkhan.Domain.Enums;

namespace Hamkhan.Security;

public interface ICurrentUserContext
{
    bool IsAuthenticated { get; }
    bool IsInactiveAccount { get; }
    int? UserId { get; }
    UserRole? Role { get; }
    User? User { get; }
    void SetUser(User? user, bool isInactiveAccount = false);
}
