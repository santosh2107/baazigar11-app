using GamingBackend.Modules.Identity.Domain.Entities;

namespace GamingBackend.Modules.Identity.Application.Interfaces;

public interface IPasswordHasher
{
    string Hash(string password);
    bool Verify(string password, string hash);
}

public interface IJwtTokenService
{
    string GenerateAccessToken(User user, List<string> roles);
    string GenerateRefreshToken();
    int AccessTokenExpirySeconds { get; }
}

public interface IOtpService
{
    /// <summary>Generates and "sends" an OTP for the given mobile number. Returns the OTP in dev mode only.</summary>
    Task<string> GenerateAndSendOtpAsync(string mobileNumber);
    Task<bool> VerifyOtpAsync(string mobileNumber, string otp);
    int OtpExpirySeconds { get; }
}
