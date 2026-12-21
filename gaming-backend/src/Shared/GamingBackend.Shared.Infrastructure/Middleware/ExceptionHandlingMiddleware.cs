using System.Net;
using System.Text.Json;
using GamingBackend.Shared.Common;
using GamingBackend.Shared.Common.Exceptions;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Logging;
using Npgsql;

namespace GamingBackend.Shared.Infrastructure.Middleware;

public class ExceptionHandlingMiddleware
{
    // Same camelCase names as every other response, so the clients can read the message.
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    private readonly RequestDelegate _next;
    private readonly ILogger<ExceptionHandlingMiddleware> _logger;

    public ExceptionHandlingMiddleware(RequestDelegate next, ILogger<ExceptionHandlingMiddleware> logger)
    {
        _next = next;
        _logger = logger;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await _next(context);
        }
        catch (Exception ex)
        {
            await HandleExceptionAsync(context, ex);
        }
    }

    private async Task HandleExceptionAsync(HttpContext context, Exception exception)
    {
        var (statusCode, response) = exception switch
        {
            NotFoundException => (HttpStatusCode.NotFound, ApiResponse.Fail(exception.Message)),
            ValidationAppException validationEx => (HttpStatusCode.BadRequest, ApiResponse.Fail(validationEx.Message, validationEx.Errors)),
            UnauthorizedAppException => (HttpStatusCode.Unauthorized, ApiResponse.Fail(exception.Message)),
            ForbiddenAppException => (HttpStatusCode.Forbidden, ApiResponse.Fail(exception.Message)),
            ConflictException => (HttpStatusCode.Conflict, ApiResponse.Fail(exception.Message)),
            // PostgreSQL can't store some invisible characters, such as \0. The text always comes from the request.
            PostgresException { SqlState: PostgresErrorCodes.CharacterNotInRepertoire or PostgresErrorCodes.UntranslatableCharacter } =>
                (HttpStatusCode.BadRequest, ApiResponse.Fail("The text has a character that can't be saved.")),
            _ => (HttpStatusCode.InternalServerError, ApiResponse.Fail("An unexpected error occurred."))
        };

        if (statusCode == HttpStatusCode.InternalServerError)
        {
            _logger.LogError(exception, "Unhandled exception for {Method} {Path}", context.Request.Method, context.Request.Path);
        }
        else
        {
            _logger.LogWarning("Handled exception {ExceptionType} for {Method} {Path}: {Message}",
                exception.GetType().Name, context.Request.Method, context.Request.Path, exception.Message);
        }

        context.Response.ContentType = "application/json";
        context.Response.StatusCode = (int)statusCode;
        await context.Response.WriteAsync(JsonSerializer.Serialize(response, JsonOptions));
    }
}
