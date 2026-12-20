using GamingBackend.Modules.Identity.Application.Dtos;
using GamingBackend.Modules.Identity.Application.Services;
using GamingBackend.Shared.Common;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace GamingBackend.Api.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController : ControllerBase
{
    private readonly IAuthService _authService;

    public AuthController(IAuthService authService)
    {
        _authService = authService;
    }

    [HttpPost("request-otp")]
    [EnableRateLimiting("otp")]
    public async Task<ActionResult<ApiResponse<RegisterResponseDto>>> RequestOtp(RegisterRequestDto request)
    {
        var result = await _authService.RequestOtpAsync(request);
        return Ok(ApiResponse<RegisterResponseDto>.Ok(result, "OTP sent successfully."));
    }

    [HttpPost("verify-otp")]
    [EnableRateLimiting("otp")]
    public async Task<ActionResult<ApiResponse<TokenResponseDto>>> VerifyOtp(VerifyOtpRequestDto request)
    {
        var result = await _authService.VerifyOtpAsync(request);
        return Ok(ApiResponse<TokenResponseDto>.Ok(result, "Login successful."));
    }

    [HttpPost("admin-login")]
    [EnableRateLimiting("login")]
    public async Task<ActionResult<ApiResponse<TokenResponseDto>>> AdminLogin(AdminLoginRequestDto request)
    {
        var result = await _authService.AdminLoginAsync(request);
        return Ok(ApiResponse<TokenResponseDto>.Ok(result, "Login successful."));
    }

    [HttpPost("refresh-token")]
    public async Task<ActionResult<ApiResponse<TokenResponseDto>>> RefreshToken(RefreshTokenRequestDto request)
    {
        var result = await _authService.RefreshTokenAsync(request);
        return Ok(ApiResponse<TokenResponseDto>.Ok(result, "Token refreshed."));
    }

    [HttpPost("logout")]
    [Authorize]
    public async Task<ActionResult<ApiResponse>> Logout(LogoutRequestDto request)
    {
        await _authService.LogoutAsync(request);
        return Ok(ApiResponse.Ok("Logged out successfully."));
    }
}
