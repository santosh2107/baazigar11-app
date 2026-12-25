namespace GamingBackend.Modules.Cricket.Infrastructure.Repositories;

internal static class PostgresArray
{
    /// <summary>Text for CAST(@Ids AS BIGINT[]), because Dapper expands an array parameter into a list of values.</summary>
    public static string From(IEnumerable<long> ids) => $"{{{string.Join(',', ids)}}}";
}
