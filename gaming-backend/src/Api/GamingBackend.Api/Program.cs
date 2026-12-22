using System.Text.Json.Serialization;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.RateLimiting;
using GamingBackend.Api.Extensions;
using GamingBackend.Api.Hubs;
using GamingBackend.Modules.Cricket.Infrastructure;
using GamingBackend.Modules.Identity.Application.Interfaces;
using GamingBackend.Modules.Identity.Infrastructure;
using GamingBackend.Shared.Common;
using GamingBackend.Shared.Infrastructure;
using GamingBackend.Shared.Infrastructure.Middleware;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Mvc;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi;
using Serilog;

var builder = WebApplication.CreateBuilder(args);

// ---------- Structured logging (Serilog) ----------
Log.Logger = new LoggerConfiguration()
    .ReadFrom.Configuration(builder.Configuration)
    .Enrich.FromLogContext()
    .WriteTo.Console()
    .WriteTo.File("logs/gaming-backend-.log", rollingInterval: RollingInterval.Day)
    .CreateLogger();
builder.Host.UseSerilog();

// ---------- Centralized config sections ----------
var corsOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? Array.Empty<string>();

// Enums travel as words ("Live"), never as numbers.
builder.Services.AddControllers()
    .AddJsonOptions(options => options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter(allowIntegerValues: false)));

// ---------- Consistent API responses for model validation failures ----------
// Must stay after AddControllers, which otherwise replaces it with the framework's own format.
builder.Services.Configure<ApiBehaviorOptions>(options =>
{
    options.InvalidModelStateResponseFactory = context =>
    {
        var invalid = context.ModelState.Where(kvp => kvp.Value?.Errors.Count > 0).ToList();
        // Keys starting with "$" are JSON that couldn't be read. Its raw message is only useful to developers.
        var unreadable = invalid.Where(kvp => kvp.Key.StartsWith('$')).ToList();
        var errors = (unreadable.Count > 0
                ? unreadable.Select(kvp => $"{kvp.Key.TrimStart('$', '.')}: this value isn't valid.")
                : invalid.SelectMany(kvp => kvp.Value!.Errors.Select(e => e.ErrorMessage)))
            .Distinct()
            .ToList();
        return new BadRequestObjectResult(ApiResponse.Fail(string.Join(" ", errors), errors));
    };
});

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(options =>
{
    options.SwaggerDoc("v1", new OpenApiInfo
    {
        Title = "Baazigar11 Gaming Backend API",
        Version = "v1",
        Description = "Fantasy Cricket & Match Prediction platform API (Sprint 1 foundation)."
    });

    var jwtScheme = new OpenApiSecurityScheme
    {
        Scheme = "bearer",
        BearerFormat = "JWT",
        Name = "Authorization",
        In = ParameterLocation.Header,
        Type = SecuritySchemeType.Http,
        Description = "Enter your JWT access token."
    };
    options.AddSecurityDefinition("Bearer", jwtScheme);
    options.AddSecurityRequirement(_ => new OpenApiSecurityRequirement
    {
        { new OpenApiSecuritySchemeReference("Bearer"), new List<string>() }
    });
});

// ---------- Shared infrastructure (PostgreSQL connection factory + Redis cache) ----------
builder.Services.AddSharedInfrastructure(builder.Configuration);

// ---------- Identity module (auth, users, roles) ----------
builder.Services.AddIdentityModule(builder.Configuration);

// ---------- Cricket module (matches, squads, data provider) ----------
builder.Services.AddCricketModule();

// ---------- JWT authentication ----------
var jwtSecret = builder.Configuration["Jwt:SecretKey"]
    ?? throw new InvalidOperationException("Jwt:SecretKey is not configured.");

builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true,
        ValidateAudience = true,
        ValidateLifetime = true,
        ValidateIssuerSigningKey = true,
        ValidIssuer = builder.Configuration["Jwt:Issuer"],
        ValidAudience = builder.Configuration["Jwt:Audience"],
        IssuerSigningKey = new SymmetricSecurityKey(Convert.FromBase64String(jwtSecret)),
        ClockSkew = TimeSpan.FromSeconds(30)
    };

    // A blocked or deleted user is refused at their next request, even with a token that hasn't expired.
    options.Events = new JwtBearerEvents
    {
        OnTokenValidated = async context =>
        {
            var userId = context.Principal?.TryGetUserId();
            var access = context.HttpContext.RequestServices.GetRequiredService<IUserAccess>();
            if (userId is null || !await access.IsAllowedAsync(userId.Value))
            {
                context.Fail("This account can no longer be used.");
            }
        }
    };
});
builder.Services.AddAuthorization();

// ---------- Rate limiting for OTP & login endpoints ----------
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;

    options.AddFixedWindowLimiter("otp", limiterOptions =>
    {
        limiterOptions.PermitLimit = 5;
        limiterOptions.Window = TimeSpan.FromMinutes(5);
        limiterOptions.QueueProcessingOrder = QueueProcessingOrder.OldestFirst;
        limiterOptions.QueueLimit = 0;
    });

    options.AddFixedWindowLimiter("login", limiterOptions =>
    {
        limiterOptions.PermitLimit = 10;
        limiterOptions.Window = TimeSpan.FromMinutes(5);
        limiterOptions.QueueProcessingOrder = QueueProcessingOrder.OldestFirst;
        limiterOptions.QueueLimit = 0;
    });
});

// ---------- CORS for the mobile app and admin panel ----------
builder.Services.AddCors(options =>
{
    options.AddPolicy("GamingClients", policy =>
    {
        policy.WithOrigins(corsOrigins)
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials();
    });
});

builder.Services.AddSignalR();

var app = builder.Build();

app.UseMiddleware<ExceptionHandlingMiddleware>();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseSerilogRequestLogging();
app.UseHttpsRedirection();
app.UseCors("GamingClients");
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();
app.MapHub<NotificationHub>("/hubs/notifications");
app.MapGet("/", () => Results.Redirect("/swagger"));

app.Run();

public partial class Program { }
