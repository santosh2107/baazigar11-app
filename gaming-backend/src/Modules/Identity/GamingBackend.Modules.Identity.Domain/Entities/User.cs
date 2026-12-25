namespace GamingBackend.Modules.Identity.Domain.Entities;

public enum UserStatus
{
    PendingVerification = 0,
    Active = 1,
    /// <summary>Blocked by an admin.</summary>
    Suspended = 2,
    /// <summary>The user deleted their account. Name, mobile number and email are removed.</summary>
    Deleted = 3
}

public class User
{
    public long Id { get; set; }
    public string MobileNumber { get; set; } = string.Empty;
    public string? Email { get; set; }
    public string? FullName { get; set; }
    public string? PasswordHash { get; set; }
    public UserStatus Status { get; set; } = UserStatus.PendingVerification;
    public DateTime CreatedAt { get; set; }
    public DateTime? UpdatedAt { get; set; }
}
