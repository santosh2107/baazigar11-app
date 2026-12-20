using Microsoft.AspNetCore.Mvc;

namespace GamingBackend.Api.Controllers;

[ApiController]
[Route("api/health")]
public class HealthController : ControllerBase
{
    [HttpGet]
    public IActionResult Get() => Ok(new { status = "healthy", timeUtc = DateTime.UtcNow });
}
