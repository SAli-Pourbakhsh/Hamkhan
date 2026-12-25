using Hamkhan.Domain.Enums;

namespace Hamkhan.Domain.Entities;

public sealed class User
{
    public int UserId { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public UserRole Role { get; set; } = UserRole.Researcher;
    public string AcademicAffiliation { get; set; } = string.Empty;
    public bool IsActive { get; set; } = true;
    public string CreatedAt { get; set; } = string.Empty;
}
