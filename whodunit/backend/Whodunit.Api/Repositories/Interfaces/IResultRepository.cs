using Whodunit.Api.DTOs;
using Whodunit.Api.Models.Entities;

namespace Whodunit.Api.Repositories.Interfaces;

public interface IResultRepository : IRepository<Result>
{
    Task<Result?> GetByCaseAsync(Guid caseId, CancellationToken ct = default);
    Task<List<LeaderboardEntryDto>> GetLeaderboardAsync(int top, CancellationToken ct = default);
    Task<(int Points, int Solved, int Played)> GetCareerTotalsAsync(int userId, CancellationToken ct = default);
}
