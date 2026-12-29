using Whodunit.Api.Models.Entities;

namespace Whodunit.Api.Repositories.Interfaces;

public interface ICaseRepository : IRepository<Case>
{
    /// <summary>Returns the case only if it belongs to the given owner.</summary>
    Task<Case?> GetForOwnerAsync(Guid caseId, int ownerId, bool includeDetails = false, CancellationToken ct = default);
    Task<List<Case>> ListForOwnerAsync(int ownerId, CancellationToken ct = default);
}
