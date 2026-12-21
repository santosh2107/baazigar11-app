using System.Data;
using GamingBackend.Shared.Common.Exceptions;
using GamingBackend.Shared.Infrastructure.Database;
using Npgsql;

namespace GamingBackend.Modules.Cricket.Infrastructure.Repositories;

internal static class DatabaseRules
{
    /// <summary>Turns a rule broken inside a database function into the matching API error.</summary>
    public static async Task<T> WithRulesAsync<T>(this IDbConnectionFactory factory, Func<IDbConnection, Task<T>> action)
    {
        using var connection = factory.CreateConnection();
        try
        {
            return await action(connection);
        }
        catch (PostgresException ex) when (ex.SqlState is "GA400" or "GA404" or "GA409")
        {
            throw ex.SqlState switch
            {
                "GA404" => new NotFoundException(ex.MessageText),
                "GA409" => new ConflictException(ex.MessageText),
                _ => new ValidationAppException(ex.MessageText)
            };
        }
    }
}
