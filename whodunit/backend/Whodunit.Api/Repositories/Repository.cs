using Microsoft.EntityFrameworkCore;
using Whodunit.Api.Data;
using Whodunit.Api.Repositories.Interfaces;

namespace Whodunit.Api.Repositories;

public class Repository<T> : IRepository<T> where T : class
{
    protected readonly AppDbContext Db;
    protected DbSet<T> Set => Db.Set<T>();

    public Repository(AppDbContext db) => Db = db;

    public async Task<T?> GetByIdAsync(object id, CancellationToken ct = default)
        => await Set.FindAsync(new[] { id }, ct);

    public async Task AddAsync(T entity, CancellationToken ct = default)
        => await Set.AddAsync(entity, ct);

    public void Update(T entity) => Set.Update(entity);

    public void Remove(T entity) => Set.Remove(entity);

    // All repositories share one scoped DbContext, so this commits every pending change in the request.
    public Task SaveChangesAsync(CancellationToken ct = default) => Db.SaveChangesAsync(ct);
}
