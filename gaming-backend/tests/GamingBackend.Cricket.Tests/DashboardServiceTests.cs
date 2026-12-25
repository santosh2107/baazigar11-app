using GamingBackend.Modules.Cricket.Application.Dtos;
using GamingBackend.Modules.Cricket.Application.Interfaces;
using GamingBackend.Modules.Cricket.Application.Services;
using GamingBackend.Shared.Common.Exceptions;
using Moq;

namespace GamingBackend.Cricket.Tests;

public class DashboardServiceTests
{
    private static readonly DateTime Start = new(2026, 12, 21, 18, 30, 0, DateTimeKind.Utc);
    private readonly Mock<IDashboardRepository> _dashboard = new();
    private readonly DashboardService _service;

    public DashboardServiceTests()
    {
        _dashboard.Setup(d => d.GetAsync(It.IsAny<DateTime>(), It.IsAny<DateTime>())).ReturnsAsync(new DashboardDto { Players = 3 });
        _service = new DashboardService(_dashboard.Object);
    }

    [Theory]
    [InlineData(24)]
    [InlineData(23)]
    [InlineData(25)]
    public async Task Get_ADayIsAllowed(int hours)
    {
        Assert.Equal(3, (await _service.GetAsync(Start, Start.AddHours(hours))).Players);
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-24)]
    [InlineData(27)]
    public async Task Get_AnythingElseIsRefused(int hours)
    {
        await Assert.ThrowsAsync<ValidationAppException>(() => _service.GetAsync(Start, Start.AddHours(hours)));
        _dashboard.Verify(d => d.GetAsync(It.IsAny<DateTime>(), It.IsAny<DateTime>()), Times.Never);
    }
}
