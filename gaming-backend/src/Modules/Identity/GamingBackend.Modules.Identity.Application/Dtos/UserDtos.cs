using System.ComponentModel.DataAnnotations;

namespace GamingBackend.Modules.Identity.Application.Dtos;

/// <summary>How an account looks in the admin site. The numbers match users.status in the database.</summary>
public enum AccountStatus
{
    Pending = 0,
    Active = 1,
    Blocked = 2,
    Deleted = 3
}

public class AdminUserDto
{
    public long Id { get; set; }
    /// <summary>"Deleted player" for a deleted account.</summary>
    public string? FullName { get; set; }
    /// <summary>Null for a deleted account.</summary>
    public string? MobileNumber { get; set; }
    public string? Email { get; set; }
    public AccountStatus Status { get; set; }
    public List<string> Roles { get; set; } = new();
    public DateTime CreatedAtUtc { get; set; }
    public int Teams { get; set; }
    /// <summary>Prediction answers, one per question.</summary>
    public int Answers { get; set; }
}

public class AdminUserPageDto
{
    public List<AdminUserDto> Users { get; set; } = new();
    /// <summary>All users that match the search, on every page.</summary>
    public int Total { get; set; }
    public int Page { get; set; }
    public int PageSize { get; set; }
}

public class SetUserBlockedRequest
{
    [Required]
    public bool? Blocked { get; set; }
}

public class UpdateProfileRequest
{
    [Required(ErrorMessage = "Enter your name.")]
    public string FullName { get; set; } = string.Empty;
}
