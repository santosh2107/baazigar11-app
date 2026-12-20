using System.ComponentModel.DataAnnotations;

namespace GamingBackend.Modules.Identity.Application.Dtos;

public class RegisterRequestDto
{
    [Required]
    [RegularExpression(@"^[6-9]\d{9}$", ErrorMessage = "Enter a valid 10-digit mobile number.")]
    public string MobileNumber { get; set; } = string.Empty;

    public string? FullName { get; set; }
}

public class RegisterResponseDto
{
    public string MobileNumber { get; set; } = string.Empty;
    public int OtpExpirySeconds { get; set; }
    /// <summary>Returned only by the dev OTP provider so Sprint 1 can be tested without a real SMS gateway.</summary>
    public string? DevOtp { get; set; }
}

public class VerifyOtpRequestDto
{
    [Required]
    [RegularExpression(@"^[6-9]\d{9}$")]
    public string MobileNumber { get; set; } = string.Empty;

    [Required]
    [StringLength(6, MinimumLength = 4)]
    public string Otp { get; set; } = string.Empty;

    /// <summary>Optional; captured on first-time verification to complete registration.</summary>
    public string? FullName { get; set; }
}

public class AdminLoginRequestDto
{
    [Required]
    [EmailAddress]
    public string Email { get; set; } = string.Empty;

    [Required]
    public string Password { get; set; } = string.Empty;
}

public class RefreshTokenRequestDto
{
    [Required]
    public string RefreshToken { get; set; } = string.Empty;
}

public class LogoutRequestDto
{
    [Required]
    public string RefreshToken { get; set; } = string.Empty;
}

public class TokenResponseDto
{
    public string AccessToken { get; set; } = string.Empty;
    public string RefreshToken { get; set; } = string.Empty;
    public int ExpiresInSeconds { get; set; }
}

public class UserProfileDto
{
    public long Id { get; set; }
    public string MobileNumber { get; set; } = string.Empty;
    public string? Email { get; set; }
    public string? FullName { get; set; }
    public string Status { get; set; } = string.Empty;
    public List<string> Roles { get; set; } = new();
}
