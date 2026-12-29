using Microsoft.EntityFrameworkCore;
using Whodunit.Api.Data;
using Whodunit.Api.Models.Entities;
using Whodunit.Api.Repositories.Interfaces;

namespace Whodunit.Api.Repositories;

public class UserRepository : Repository<User>, IUserRepository
{
    public UserRepository(AppDbContext db) : base(db) { }

    public Task<User?> GetByUsernameAsync(string username, CancellationToken ct = default)
        => Set.FirstOrDefaultAsync(u => u.Username == username, ct);

    public Task<bool> UsernameExistsAsync(string username, CancellationToken ct = default)
        => Set.AnyAsync(u => u.Username == username, ct);
}
