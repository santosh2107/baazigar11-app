using GamingBackend.Modules.Identity.Application.Dtos;
using GamingBackend.Modules.Identity.Application.Interfaces;
using GamingBackend.Modules.Identity.Domain.Entities;
using GamingBackend.Shared.Common.Constants;
using GamingBackend.Shared.Common.Exceptions;

namespace GamingBackend.Modules.Identity.Application.Services;

public class AuthService : IAuthService
{
    private readonly IUserRepository _userRepository;
    private readonly IRefreshTokenRepository _refreshTokenRepository;
    private readonly IOtpService _otpService;
    private readonly IJwtTokenService _jwtTokenService;
    private readonly IPasswordHasher _passwordHasher;

    public AuthService(
        IUserRepository userRepository,
        IRefreshTokenRepository refreshTokenRepository,
        IOtpService otpService,
        IJwtTokenService jwtTokenService,
        IPasswordHasher passwordHasher)
    {
        _userRepository = userRepository;
        _refreshTokenRepository = refreshTokenRepository;
        _otpService = otpService;
        _jwtTokenService = jwtTokenService;
        _passwordHasher = passwordHasher;
    }

    public async Task<RegisterResponseDto> RequestOtpAsync(RegisterRequestDto request)
    {
        var user = await _userRepository.GetByMobileNumberAsync(request.MobileNumber);
        if (user is not null && user.Status == UserStatus.Suspended)
        {
            throw new ForbiddenAppException("This account has been suspended. Contact support.");
        }

        if (user is not null)
        {
            await RefuseStaffAsync(user.Id);
        }

        var devOtp = await _otpService.GenerateAndSendOtpAsync(request.MobileNumber);

        return new RegisterResponseDto
        {
            MobileNumber = request.MobileNumber,
            OtpExpirySeconds = _otpService.OtpExpirySeconds,
            DevOtp = devOtp
        };
    }

    public async Task<TokenResponseDto> VerifyOtpAsync(VerifyOtpRequestDto request)
    {
        var isValid = await _otpService.VerifyOtpAsync(request.MobileNumber, request.Otp);
        if (!isValid)
        {
            throw new ValidationAppException("The OTP is invalid or has expired.");
        }

        var user = await _userRepository.GetByMobileNumberAsync(request.MobileNumber);
        if (user is null)
        {
            var newUser = new User
            {
                MobileNumber = request.MobileNumber,
                FullName = request.FullName,
                Status = UserStatus.Active,
                CreatedAt = DateTime.UtcNow
            };
            var newUserId = await _userRepository.CreateAsync(newUser);
            await _userRepository.AssignRoleAsync(newUserId, RoleNames.Player);
            user = await _userRepository.GetByIdAsync(newUserId);
        }
        else if (user.Status == UserStatus.Suspended)
        {
            throw new ForbiddenAppException("This account has been suspended. Contact support.");
        }
        else
        {
            await RefuseStaffAsync(user.Id);
            if (user.Status == UserStatus.PendingVerification)
            {
                await _userRepository.UpdateStatusAsync(user.Id, UserStatus.Active);
            }
        }

        return await IssueTokensAsync(user!);
    }

    /// <summary>
    /// The OTP login is for players. A staff number would otherwise get a token with its staff roles and no
    /// password, so staff are sent to the admin site, where they log in with their password.
    /// </summary>
    private async Task RefuseStaffAsync(long userId)
    {
        var roles = await _userRepository.GetRoleNamesAsync(userId);
        if (roles.Any(role => RoleNames.AdminRoles.Contains(role)))
        {
            throw new ForbiddenAppException("This number belongs to a staff account. Log in on the admin site instead.");
        }
    }

    public async Task<TokenResponseDto> AdminLoginAsync(AdminLoginRequestDto request)
    {
        var user = await _userRepository.GetByEmailAsync(request.Email);
        if (user is null || string.IsNullOrEmpty(user.PasswordHash) || !_passwordHasher.Verify(request.Password, user.PasswordHash))
        {
            throw new UnauthorizedAppException("Invalid email or password.");
        }

        if (user.Status != UserStatus.Active)
        {
            throw new ForbiddenAppException("This account is not active. Contact the super admin.");
        }

        var roles = await _userRepository.GetRoleNamesAsync(user.Id);
        if (!roles.Any(r => RoleNames.AdminRoles.Contains(r)))
        {
            throw new ForbiddenAppException("This account does not have admin panel access.");
        }

        return await IssueTokensAsync(user);
    }

    public async Task<TokenResponseDto> RefreshTokenAsync(RefreshTokenRequestDto request)
    {
        var existingToken = await _refreshTokenRepository.GetByTokenAsync(request.RefreshToken);
        if (existingToken is null || !existingToken.IsActive)
        {
            throw new UnauthorizedAppException("Refresh token is invalid or has expired.");
        }

        var user = await _userRepository.GetByIdAsync(existingToken.UserId);
        if (user is null || user.Status == UserStatus.Deleted)
        {
            throw new UnauthorizedAppException("User no longer exists.");
        }

        if (user.Status == UserStatus.Suspended)
        {
            throw new ForbiddenAppException("This account has been suspended. Contact support.");
        }

        await _refreshTokenRepository.RevokeAsync(request.RefreshToken);

        return await IssueTokensAsync(user);
    }

    public async Task LogoutAsync(LogoutRequestDto request)
    {
        await _refreshTokenRepository.RevokeAsync(request.RefreshToken);
    }

    public async Task<UserProfileDto> GetProfileAsync(long userId)
    {
        var user = await _userRepository.GetByIdAsync(userId)
            ?? throw new NotFoundException("User not found.");
        var roles = await _userRepository.GetRoleNamesAsync(userId);

        return new UserProfileDto
        {
            Id = user.Id,
            MobileNumber = user.MobileNumber,
            Email = user.Email,
            FullName = user.FullName,
            Status = user.Status.ToString(),
            Roles = roles
        };
    }

    private async Task<TokenResponseDto> IssueTokensAsync(User user)
    {
        var roles = await _userRepository.GetRoleNamesAsync(user.Id);
        var accessToken = _jwtTokenService.GenerateAccessToken(user, roles);
        var refreshTokenValue = _jwtTokenService.GenerateRefreshToken();

        await _refreshTokenRepository.CreateAsync(new RefreshToken
        {
            UserId = user.Id,
            Token = refreshTokenValue,
            ExpiresAt = DateTime.UtcNow.AddDays(30),
            CreatedAt = DateTime.UtcNow
        });

        return new TokenResponseDto
        {
            AccessToken = accessToken,
            RefreshToken = refreshTokenValue,
            ExpiresInSeconds = _jwtTokenService.AccessTokenExpirySeconds
        };
    }
}
