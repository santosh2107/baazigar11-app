using GamingBackend.Modules.Identity.Application.Dtos;

namespace GamingBackend.Modules.Identity.Application.Services;

public interface IAuthService
{
    Task<RegisterResponseDto> RequestOtpAsync(RegisterRequestDto request);
    Task<TokenResponseDto> VerifyOtpAsync(VerifyOtpRequestDto request);
    Task<TokenResponseDto> AdminLoginAsync(AdminLoginRequestDto request);
    Task<TokenResponseDto> RefreshTokenAsync(RefreshTokenRequestDto request);
    Task LogoutAsync(LogoutRequestDto request);
    Task<UserProfileDto> GetProfileAsync(long userId);
}
