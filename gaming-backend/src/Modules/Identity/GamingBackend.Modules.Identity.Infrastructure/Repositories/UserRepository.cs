using Dapper;
using GamingBackend.Modules.Identity.Application.Interfaces;
using GamingBackend.Modules.Identity.Domain.Entities;
using GamingBackend.Shared.Infrastructure.Database;

namespace GamingBackend.Modules.Identity.Infrastructure.Repositories;

/// <summary>
/// Calls PostgreSQL functions (see database/004_stored_procedures.sql) via plain SQL text —
/// Dapper's CommandType.StoredProcedure maps to Npgsql's own (incompatible) stored-procedure
/// calling convention, so every call here is "SELECT * FROM fn_name(@Args)" instead.
/// </summary>
public class UserRepository : IUserRepository
{
    private readonly IDbConnectionFactory _connectionFactory;

    public UserRepository(IDbConnectionFactory connectionFactory)
    {
        _connectionFactory = connectionFactory;
    }

    public async Task<User?> GetByMobileNumberAsync(string mobileNumber)
    {
        using var connection = _connectionFactory.CreateConnection();
        return await connection.QueryFirstOrDefaultAsync<User>(
            "SELECT * FROM sp_get_user_by_mobile(@MobileNumber)",
            new { MobileNumber = mobileNumber });
    }

    public async Task<User?> GetByEmailAsync(string email)
    {
        using var connection = _connectionFactory.CreateConnection();
        return await connection.QueryFirstOrDefaultAsync<User>(
            "SELECT * FROM sp_get_user_by_email(@Email)",
            new { Email = email });
    }

    public async Task<User?> GetByIdAsync(long id)
    {
        using var connection = _connectionFactory.CreateConnection();
        return await connection.QueryFirstOrDefaultAsync<User>(
            "SELECT * FROM sp_get_user_by_id(@Id)",
            new { Id = id });
    }

    public async Task<long> CreateAsync(User user)
    {
        using var connection = _connectionFactory.CreateConnection();
        return await connection.QuerySingleAsync<long>(
            "SELECT * FROM sp_create_user(@MobileNumber, @Email, @FullName, @PasswordHash, @Status)",
            new
            {
                user.MobileNumber,
                user.Email,
                user.FullName,
                user.PasswordHash,
                Status = (short)user.Status
            });
    }

    public async Task UpdateStatusAsync(long userId, UserStatus status)
    {
        using var connection = _connectionFactory.CreateConnection();
        await connection.ExecuteAsync(
            "SELECT sp_update_user_status(@UserId, @Status)",
            new { UserId = userId, Status = (short)status });
    }

    public async Task UpdatePasswordAsync(long userId, string passwordHash)
    {
        using var connection = _connectionFactory.CreateConnection();
        await connection.ExecuteAsync(
            "SELECT sp_update_user_password(@UserId, @PasswordHash)",
            new { UserId = userId, PasswordHash = passwordHash });
    }

    public async Task<List<string>> GetRoleNamesAsync(long userId)
    {
        using var connection = _connectionFactory.CreateConnection();
        var roles = await connection.QueryAsync<string>(
            "SELECT * FROM sp_get_user_roles(@UserId)",
            new { UserId = userId });
        return roles.ToList();
    }

    public async Task AssignRoleAsync(long userId, string roleName)
    {
        using var connection = _connectionFactory.CreateConnection();
        await connection.ExecuteAsync(
            "SELECT sp_assign_user_role(@UserId, @RoleName)",
            new { UserId = userId, RoleName = roleName });
    }

    public async Task UpdateNameAsync(long userId, string fullName)
    {
        using var connection = _connectionFactory.CreateConnection();
        await connection.ExecuteAsync(
            "SELECT sp_update_user_name(@UserId, @FullName)",
            new { UserId = userId, FullName = fullName });
    }

    public async Task DeleteAsync(long userId)
    {
        using var connection = _connectionFactory.CreateConnection();
        await connection.ExecuteAsync("SELECT sp_delete_user(@UserId)", new { UserId = userId });
    }
}
