using Microsoft.EntityFrameworkCore;
using Whodunit.Api.Data;
using Whodunit.Api.Models.Entities;
using Whodunit.Api.Repositories.Interfaces;

namespace Whodunit.Api.Repositories;

public class CaseRepository : Repository<Case>, ICaseRepository
{
    public CaseRepository(AppDbContext db) : base(db) { }

    public Task<Case?> GetForOwnerAsync(Guid caseId, int ownerId, bool includeDetails = false, CancellationToken ct = default)
    {
        IQueryable<Case> q = Set;
        if (includeDetails)
            q = q.Include(c => c.Result)
                 .Include(c => c.Messages.OrderBy(m => m.CreatedAt).ThenBy(m => m.Id));
        return q.FirstOrDefaultAsync(c => c.Id == caseId && c.OwnerId == ownerId, ct);
    }

    public Task<List<Case>> ListForOwnerAsync(int ownerId, CancellationToken ct = default)
        => Set.AsNoTracking()
              .Include(c => c.Result)
              .Where(c => c.OwnerId == ownerId)
              .OrderByDescending(c => c.CreatedAt)
              .ToListAsync(ct);
}
