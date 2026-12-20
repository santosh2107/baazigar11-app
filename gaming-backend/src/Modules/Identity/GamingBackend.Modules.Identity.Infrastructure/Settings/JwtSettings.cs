namespace GamingBackend.Modules.Identity.Infrastructure.Settings;

public class JwtSettings
{
    public string SecretKey { get; set; } = string.Empty;
    public string Issuer { get; set; } = string.Empty;
    public string Audience { get; set; } = string.Empty;
    public int AccessTokenExpiryMinutes { get; set; } = 15;
}

public class OtpSettings
{
    public int ExpirySeconds { get; set; } = 300;
    public int Length { get; set; } = 6;
}
