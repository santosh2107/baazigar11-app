namespace GamingBackend.Modules.Identity.Domain.Entities;

public enum UserStatus
{
    PendingVerification = 0,
    Active = 1,
    Suspended = 2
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
