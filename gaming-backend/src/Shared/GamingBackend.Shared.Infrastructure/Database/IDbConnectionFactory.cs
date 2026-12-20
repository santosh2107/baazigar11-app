using System.Data;

namespace GamingBackend.Shared.Infrastructure.Database;

public interface IDbConnectionFactory
{
    IDbConnection CreateConnection();
}
