using Microsoft.AspNetCore.SignalR;

namespace GamingBackend.Api.Hubs;

/// <summary>
/// Placeholder real-time hub for Sprint 1. Future sprints will push live match score updates
/// and notifications through this hub; no server-to-client push is wired up yet.
/// </summary>
public class NotificationHub : Hub
{
    public override Task OnConnectedAsync()
    {
        return base.OnConnectedAsync();
    }
}
