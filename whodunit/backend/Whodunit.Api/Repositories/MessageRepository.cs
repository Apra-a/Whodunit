using Microsoft.EntityFrameworkCore;
using Whodunit.Api.Data;
using Whodunit.Api.Models.Entities;
using Whodunit.Api.Repositories.Interfaces;

namespace Whodunit.Api.Repositories;

public class MessageRepository : Repository<Message>, IMessageRepository
{
    public MessageRepository(AppDbContext db) : base(db) { }

    public Task<List<Message>> GetForCaseAsync(Guid caseId, CancellationToken ct = default)
        => Set.AsNoTracking()
              .Where(m => m.CaseId == caseId)
              .OrderBy(m => m.CreatedAt).ThenBy(m => m.Id)
              .ToListAsync(ct);

    public Task<List<Message>> GetForSuspectAsync(Guid caseId, string suspectId, CancellationToken ct = default)
        => Set.AsNoTracking()
              .Where(m => m.CaseId == caseId && m.SuspectId == suspectId)
              .OrderBy(m => m.CreatedAt).ThenBy(m => m.Id)
              .ToListAsync(ct);

    public Task AddRangeAsync(IEnumerable<Message> messages, CancellationToken ct = default)
        => Set.AddRangeAsync(messages, ct);
}
