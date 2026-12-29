using Whodunit.Api.DTOs;
using Whodunit.Api.Repositories.Interfaces;
using Whodunit.Api.Services.Interfaces;

namespace Whodunit.Api.Services;

public class LeaderboardService : ILeaderboardService
{
    private readonly IResultRepository _results;
    public LeaderboardService(IResultRepository results) => _results = results;

    public Task<List<LeaderboardEntryDto>> GetTopAsync(int top, CancellationToken ct = default)
        => _results.GetLeaderboardAsync(Math.Clamp(top, 1, 50), ct);
}
