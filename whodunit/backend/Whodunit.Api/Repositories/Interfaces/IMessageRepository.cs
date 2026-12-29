using Whodunit.Api.Models.Entities;

namespace Whodunit.Api.Repositories.Interfaces;

public interface IMessageRepository : IRepository<Message>
{
    Task<List<Message>> GetForCaseAsync(Guid caseId, CancellationToken ct = default);
    Task<List<Message>> GetForSuspectAsync(Guid caseId, string suspectId, CancellationToken ct = default);
    Task AddRangeAsync(IEnumerable<Message> messages, CancellationToken ct = default);
}
