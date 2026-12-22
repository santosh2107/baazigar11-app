using GamingBackend.Modules.Identity.Application.Dtos;
using GamingBackend.Modules.Identity.Application.Interfaces;
using GamingBackend.Modules.Identity.Application.Services;
using GamingBackend.Shared.Common.Exceptions;
using Moq;
using Xunit;

namespace GamingBackend.Identity.Tests;

public class UserAdminServiceTests
{
    private readonly Mock<IUserAdminRepository> _users = new();
    private readonly Mock<IUserAccess> _access = new();
    private readonly UserAdminService _service;

    public UserAdminServiceTests()
    {
        _users.Setup(u => u.ListAsync(It.IsAny<string?>(), It.IsAny<int>(), It.IsAny<int>()))
            .ReturnsAsync((new List<AdminUserDto>(), 0));
        _service = new UserAdminService(_users.Object, _access.Object);
    }

    [Theory]
    [InlineData(1, 0)]
    [InlineData(3, 100)]
    [InlineData(0, 0)]
    [InlineData(-4, 0)]
    public async Task List_PagesOfFifty(int page, int offset)
    {
        var result = await _service.ListAsync(null, page);

        _users.Verify(u => u.ListAsync(null, offset, 50), Times.Once);
        Assert.Equal(Math.Max(page, 1), result.Page);
    }

    [Theory]
    [InlineData("  asha ", "asha")]
    [InlineData("   ", null)]
    [InlineData(null, null)]
    public async Task List_SearchIsTrimmed(string? typed, string? used)
    {
        await _service.ListAsync(typed, 1);
        _users.Verify(u => u.ListAsync(used, 0, 50), Times.Once);
    }

    [Fact]
    public async Task List_LongSearchIsRefused()
    {
        await Assert.ThrowsAsync<ValidationAppException>(() => _service.ListAsync(new string('9', 101), 1));
    }

    [Fact]
    public async Task SetBlocked_ForgetsTheUserSoTheNextRequestIsChecked()
    {
        _users.Setup(u => u.GetAsync(7)).ReturnsAsync(new AdminUserDto { Id = 7, Status = AccountStatus.Blocked });

        var user = await _service.SetBlockedAsync(1, 7, true);

        _users.Verify(u => u.SetBlockedAsync(1, 7, true), Times.Once);
        _access.Verify(a => a.Forget(7), Times.Once);
        Assert.Equal(AccountStatus.Blocked, user.Status);
    }

    [Fact]
    public async Task SetBlocked_RefusedByTheDatabaseChangesNothingElse()
    {
        _users.Setup(u => u.SetBlockedAsync(1, 1, true)).ThrowsAsync(new ConflictException("You can't block your own account."));

        await Assert.ThrowsAsync<ConflictException>(() => _service.SetBlockedAsync(1, 1, true));
        _access.Verify(a => a.Forget(It.IsAny<long>()), Times.Never);
    }
}
