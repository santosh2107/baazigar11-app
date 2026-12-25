using GamingBackend.Modules.Identity.Application.Dtos;
using GamingBackend.Modules.Identity.Application.Interfaces;
using GamingBackend.Modules.Identity.Application.Services;
using GamingBackend.Modules.Identity.Domain.Entities;
using GamingBackend.Shared.Common.Constants;
using GamingBackend.Shared.Common.Exceptions;
using Moq;
using Xunit;

namespace GamingBackend.Identity.Tests;

public class AuthServiceTests
{
    private readonly Mock<IUserRepository> _userRepository = new();
    private readonly Mock<IRefreshTokenRepository> _refreshTokenRepository = new();
    private readonly Mock<IOtpService> _otpService = new();
    private readonly Mock<IJwtTokenService> _jwtTokenService = new();
    private readonly Mock<IPasswordHasher> _passwordHasher = new();
    private readonly AuthService _sut;

    public AuthServiceTests()
    {
        _jwtTokenService.Setup(s => s.AccessTokenExpirySeconds).Returns(900);
        _jwtTokenService.Setup(s => s.GenerateAccessToken(It.IsAny<User>(), It.IsAny<List<string>>())).Returns("fake-access-token");
        _jwtTokenService.Setup(s => s.GenerateRefreshToken()).Returns("fake-refresh-token");

        _sut = new AuthService(
            _userRepository.Object,
            _refreshTokenRepository.Object,
            _otpService.Object,
            _jwtTokenService.Object,
            _passwordHasher.Object);
    }

    [Fact]
    public async Task RequestOtpAsync_NewMobileNumber_GeneratesOtp()
    {
        _userRepository.Setup(r => r.GetByMobileNumberAsync("9876543210")).ReturnsAsync((User?)null);
        _otpService.Setup(s => s.GenerateAndSendOtpAsync("9876543210")).ReturnsAsync("123456");
        _otpService.Setup(s => s.OtpExpirySeconds).Returns(300);

        var result = await _sut.RequestOtpAsync(new RegisterRequestDto { MobileNumber = "9876543210" });

        Assert.Equal("9876543210", result.MobileNumber);
        Assert.Equal("123456", result.DevOtp);
        Assert.Equal(300, result.OtpExpirySeconds);
    }

    [Fact]
    public async Task RequestOtpAsync_SuspendedUser_ThrowsForbidden()
    {
        _userRepository.Setup(r => r.GetByMobileNumberAsync("9876543210"))
            .ReturnsAsync(new User { Id = 1, MobileNumber = "9876543210", Status = UserStatus.Suspended });

        await Assert.ThrowsAsync<ForbiddenAppException>(() =>
            _sut.RequestOtpAsync(new RegisterRequestDto { MobileNumber = "9876543210" }));
    }

    [Theory]
    [InlineData(RoleNames.SupportExecutive)]
    [InlineData(RoleNames.GameManager)]
    [InlineData(RoleNames.SuperAdmin)]
    public async Task RequestOtpAsync_StaffNumber_IsRefusedAndSendsNoOtp(string role)
    {
        _userRepository.Setup(r => r.GetByMobileNumberAsync("9000000090"))
            .ReturnsAsync(new User { Id = 2, MobileNumber = "9000000090", Status = UserStatus.Active });
        _userRepository.Setup(r => r.GetRoleNamesAsync(2L)).ReturnsAsync(new List<string> { role });

        var refusal = await Assert.ThrowsAsync<ForbiddenAppException>(() =>
            _sut.RequestOtpAsync(new RegisterRequestDto { MobileNumber = "9000000090" }));

        Assert.Contains("admin site", refusal.Message);
        _otpService.Verify(s => s.GenerateAndSendOtpAsync(It.IsAny<string>()), Times.Never);
    }

    [Fact]
    public async Task RequestOtpAsync_ExistingPlayer_GeneratesOtp()
    {
        _userRepository.Setup(r => r.GetByMobileNumberAsync("9876543210"))
            .ReturnsAsync(new User { Id = 5, MobileNumber = "9876543210", Status = UserStatus.Active });
        _userRepository.Setup(r => r.GetRoleNamesAsync(5L)).ReturnsAsync(new List<string> { RoleNames.Player });
        _otpService.Setup(s => s.GenerateAndSendOtpAsync("9876543210")).ReturnsAsync("123456");

        var result = await _sut.RequestOtpAsync(new RegisterRequestDto { MobileNumber = "9876543210" });

        Assert.Equal("123456", result.DevOtp);
    }

    [Fact]
    public async Task VerifyOtpAsync_StaffNumber_IsRefusedAndGetsNoTokens()
    {
        _otpService.Setup(s => s.VerifyOtpAsync("9000000090", "123456")).ReturnsAsync(true);
        _userRepository.Setup(r => r.GetByMobileNumberAsync("9000000090"))
            .ReturnsAsync(new User { Id = 2, MobileNumber = "9000000090", Status = UserStatus.Active });
        _userRepository.Setup(r => r.GetRoleNamesAsync(2L)).ReturnsAsync(new List<string> { RoleNames.SupportExecutive });

        await Assert.ThrowsAsync<ForbiddenAppException>(() =>
            _sut.VerifyOtpAsync(new VerifyOtpRequestDto { MobileNumber = "9000000090", Otp = "123456" }));

        _refreshTokenRepository.Verify(r => r.CreateAsync(It.IsAny<RefreshToken>()), Times.Never);
        _jwtTokenService.Verify(s => s.GenerateAccessToken(It.IsAny<User>(), It.IsAny<List<string>>()), Times.Never);
    }

    [Fact]
    public async Task VerifyOtpAsync_InvalidOtp_ThrowsValidationException()
    {
        _otpService.Setup(s => s.VerifyOtpAsync("9876543210", "000000")).ReturnsAsync(false);

        await Assert.ThrowsAsync<ValidationAppException>(() =>
            _sut.VerifyOtpAsync(new VerifyOtpRequestDto { MobileNumber = "9876543210", Otp = "000000" }));
    }

    [Fact]
    public async Task VerifyOtpAsync_NewUser_CreatesAccountAssignsPlayerRoleAndIssuesTokens()
    {
        _otpService.Setup(s => s.VerifyOtpAsync("9876543210", "123456")).ReturnsAsync(true);
        _userRepository.SetupSequence(r => r.GetByMobileNumberAsync("9876543210"))
            .ReturnsAsync((User?)null);
        _userRepository.Setup(r => r.CreateAsync(It.IsAny<User>())).ReturnsAsync(42L);
        _userRepository.Setup(r => r.GetByIdAsync(42L))
            .ReturnsAsync(new User { Id = 42, MobileNumber = "9876543210", Status = UserStatus.Active });
        _userRepository.Setup(r => r.GetRoleNamesAsync(42L)).ReturnsAsync(new List<string> { RoleNames.Player });

        var result = await _sut.VerifyOtpAsync(new VerifyOtpRequestDto { MobileNumber = "9876543210", Otp = "123456", FullName = "Test Player" });

        _userRepository.Verify(r => r.AssignRoleAsync(42L, RoleNames.Player), Times.Once);
        _refreshTokenRepository.Verify(r => r.CreateAsync(It.IsAny<RefreshToken>()), Times.Once);
        Assert.Equal("fake-access-token", result.AccessToken);
        Assert.Equal("fake-refresh-token", result.RefreshToken);
        Assert.Equal(900, result.ExpiresInSeconds);
    }

    [Fact]
    public async Task VerifyOtpAsync_SuspendedExistingUser_ThrowsForbidden()
    {
        _otpService.Setup(s => s.VerifyOtpAsync("9876543210", "123456")).ReturnsAsync(true);
        _userRepository.Setup(r => r.GetByMobileNumberAsync("9876543210"))
            .ReturnsAsync(new User { Id = 7, MobileNumber = "9876543210", Status = UserStatus.Suspended });

        await Assert.ThrowsAsync<ForbiddenAppException>(() =>
            _sut.VerifyOtpAsync(new VerifyOtpRequestDto { MobileNumber = "9876543210", Otp = "123456" }));
    }

    [Fact]
    public async Task AdminLoginAsync_WrongPassword_ThrowsUnauthorized()
    {
        _userRepository.Setup(r => r.GetByEmailAsync("admin@baazigar11.dev"))
            .ReturnsAsync(new User { Id = 1, Email = "admin@baazigar11.dev", PasswordHash = "hash", Status = UserStatus.Active });
        _passwordHasher.Setup(h => h.Verify("wrong", "hash")).Returns(false);

        await Assert.ThrowsAsync<UnauthorizedAppException>(() =>
            _sut.AdminLoginAsync(new AdminLoginRequestDto { Email = "admin@baazigar11.dev", Password = "wrong" }));
    }

    [Fact]
    public async Task AdminLoginAsync_NonAdminRole_ThrowsForbidden()
    {
        _userRepository.Setup(r => r.GetByEmailAsync("player@baazigar11.dev"))
            .ReturnsAsync(new User { Id = 2, Email = "player@baazigar11.dev", PasswordHash = "hash", Status = UserStatus.Active });
        _passwordHasher.Setup(h => h.Verify("Admin@123", "hash")).Returns(true);
        _userRepository.Setup(r => r.GetRoleNamesAsync(2L)).ReturnsAsync(new List<string> { RoleNames.Player });

        await Assert.ThrowsAsync<ForbiddenAppException>(() =>
            _sut.AdminLoginAsync(new AdminLoginRequestDto { Email = "player@baazigar11.dev", Password = "Admin@123" }));
    }

    [Fact]
    public async Task AdminLoginAsync_ValidSuperAdmin_IssuesTokens()
    {
        _userRepository.Setup(r => r.GetByEmailAsync("admin@baazigar11.dev"))
            .ReturnsAsync(new User { Id = 3, Email = "admin@baazigar11.dev", PasswordHash = "hash", Status = UserStatus.Active });
        _passwordHasher.Setup(h => h.Verify("Admin@123", "hash")).Returns(true);
        _userRepository.Setup(r => r.GetRoleNamesAsync(3L)).ReturnsAsync(new List<string> { RoleNames.SuperAdmin });

        var result = await _sut.AdminLoginAsync(new AdminLoginRequestDto { Email = "admin@baazigar11.dev", Password = "Admin@123" });

        Assert.Equal("fake-access-token", result.AccessToken);
    }

    [Fact]
    public async Task RefreshTokenAsync_ExpiredToken_ThrowsUnauthorized()
    {
        _refreshTokenRepository.Setup(r => r.GetByTokenAsync("expired-token"))
            .ReturnsAsync(new RefreshToken { UserId = 1, Token = "expired-token", ExpiresAt = DateTime.UtcNow.AddDays(-1) });

        await Assert.ThrowsAsync<UnauthorizedAppException>(() =>
            _sut.RefreshTokenAsync(new RefreshTokenRequestDto { RefreshToken = "expired-token" }));
    }

    [Fact]
    public async Task RefreshTokenAsync_ValidToken_RevokesOldAndIssuesNewTokens()
    {
        _refreshTokenRepository.Setup(r => r.GetByTokenAsync("valid-token"))
            .ReturnsAsync(new RefreshToken { UserId = 5, Token = "valid-token", ExpiresAt = DateTime.UtcNow.AddDays(10) });
        _userRepository.Setup(r => r.GetByIdAsync(5L)).ReturnsAsync(new User { Id = 5, MobileNumber = "9876543210", Status = UserStatus.Active });
        _userRepository.Setup(r => r.GetRoleNamesAsync(5L)).ReturnsAsync(new List<string> { RoleNames.Player });

        var result = await _sut.RefreshTokenAsync(new RefreshTokenRequestDto { RefreshToken = "valid-token" });

        _refreshTokenRepository.Verify(r => r.RevokeAsync("valid-token"), Times.Once);
        Assert.Equal("fake-access-token", result.AccessToken);
    }

    [Theory]
    [InlineData(UserStatus.Suspended, typeof(ForbiddenAppException))]
    [InlineData(UserStatus.Deleted, typeof(UnauthorizedAppException))]
    public async Task RefreshTokenAsync_BlockedOrDeletedUser_IsRefusedAndKeepsNoNewLogin(UserStatus status, Type refusal)
    {
        _refreshTokenRepository.Setup(r => r.GetByTokenAsync("valid-token"))
            .ReturnsAsync(new RefreshToken { UserId = 5, Token = "valid-token", ExpiresAt = DateTime.UtcNow.AddDays(10) });
        _userRepository.Setup(r => r.GetByIdAsync(5L)).ReturnsAsync(new User { Id = 5, MobileNumber = "9876543210", Status = status });

        await Assert.ThrowsAsync(refusal, () => _sut.RefreshTokenAsync(new RefreshTokenRequestDto { RefreshToken = "valid-token" }));
        _refreshTokenRepository.Verify(r => r.CreateAsync(It.IsAny<RefreshToken>()), Times.Never);
    }

    [Fact]
    public async Task LogoutAsync_RevokesRefreshToken()
    {
        await _sut.LogoutAsync(new LogoutRequestDto { RefreshToken = "some-token" });

        _refreshTokenRepository.Verify(r => r.RevokeAsync("some-token"), Times.Once);
    }

    [Fact]
    public async Task GetProfileAsync_UnknownUser_ThrowsNotFound()
    {
        _userRepository.Setup(r => r.GetByIdAsync(99L)).ReturnsAsync((User?)null);

        await Assert.ThrowsAsync<NotFoundException>(() => _sut.GetProfileAsync(99L));
    }
}
