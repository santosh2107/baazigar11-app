using GamingBackend.Modules.Identity.Application.Dtos;
using GamingBackend.Modules.Identity.Application.Interfaces;
using GamingBackend.Modules.Identity.Application.Services;
using GamingBackend.Shared.Common.Constants;
using GamingBackend.Shared.Common.Exceptions;
using Moq;
using Xunit;

namespace GamingBackend.Identity.Tests;

public class ProfileServiceTests
{
    private readonly Mock<IUserRepository> _users = new();
    private readonly Mock<IAuthService> _auth = new();
    private readonly Mock<IUserAccess> _access = new();
    private readonly ProfileService _service;

    public ProfileServiceTests()
    {
        _auth.Setup(a => a.GetProfileAsync(5)).ReturnsAsync(new UserProfileDto { Id = 5 });
        _service = new ProfileService(_users.Object, _auth.Object, _access.Object);
    }

    [Theory]
    [InlineData("Asha", "Asha")]
    [InlineData("  Asha   Rao  ", "Asha Rao")]
    [InlineData("Om", "Om")]
    [InlineData("Ravi\tKumar", "Ravi Kumar")]
    public async Task UpdateName_SavesTheCleanName(string typed, string saved)
    {
        var profile = await _service.UpdateNameAsync(5, typed);

        _users.Verify(u => u.UpdateNameAsync(5, saved), Times.Once);
        Assert.Equal(5, profile.Id);
    }

    [Fact]
    public async Task UpdateName_FiftyCharactersIsTheLimit()
    {
        await _service.UpdateNameAsync(5, new string('a', 50));
        await Assert.ThrowsAsync<ValidationAppException>(() => _service.UpdateNameAsync(5, new string('a', 51)));
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData("A")]
    [InlineData(" A ")]
    [InlineData("As\u0001ha")]
    public async Task UpdateName_RefusesEmptyShortOrHiddenCharacters(string typed)
    {
        await Assert.ThrowsAsync<ValidationAppException>(() => _service.UpdateNameAsync(5, typed));
        _users.Verify(u => u.UpdateNameAsync(It.IsAny<long>(), It.IsAny<string>()), Times.Never);
    }

    [Fact]
    public async Task Delete_PlayerIsDeletedAndForgottenAtOnce()
    {
        _users.Setup(u => u.GetRoleNamesAsync(5)).ReturnsAsync(new List<string> { RoleNames.Player });

        await _service.DeleteAccountAsync(5);

        _users.Verify(u => u.DeleteAsync(5), Times.Once);
        _access.Verify(a => a.Forget(5), Times.Once);
    }

    [Theory]
    [InlineData(RoleNames.SuperAdmin)]
    [InlineData(RoleNames.GameManager)]
    [InlineData(RoleNames.SupportExecutive)]
    public async Task Delete_StaffIsRefused(string role)
    {
        _users.Setup(u => u.GetRoleNamesAsync(5)).ReturnsAsync(new List<string> { RoleNames.Player, role });

        await Assert.ThrowsAsync<ForbiddenAppException>(() => _service.DeleteAccountAsync(5));
        _users.Verify(u => u.DeleteAsync(It.IsAny<long>()), Times.Never);
    }
}
