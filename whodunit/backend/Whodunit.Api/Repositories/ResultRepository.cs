using Microsoft.EntityFrameworkCore;
using Whodunit.Api.Data;
using Whodunit.Api.DTOs;
using Whodunit.Api.Models.Entities;
using Whodunit.Api.Repositories.Interfaces;

namespace Whodunit.Api.Repositories;

public class ResultRepository : Repository<Result>, IResultRepository
{
    public ResultRepository(AppDbContext db) : base(db) { }

    public Task<Result?> GetByCaseAsync(Guid caseId, CancellationToken ct = default)
        => Set.FirstOrDefaultAsync(r => r.CaseId == caseId, ct);

    public async Task<List<LeaderboardEntryDto>> GetLeaderboardAsync(int top, CancellationToken ct = default)
    {
        var rows = await Set.AsNoTracking()
            .GroupBy(r => r.User!.Username)
            .Select(g => new
            {
                Username = g.Key,
                TotalScore = g.Sum(r => r.Score),
                Solved = g.Count(r => r.Correct),
                Played = g.Count()
            })
            .OrderByDescending(x => x.TotalScore)
            .Take(top)
            .ToListAsync(ct);

        return rows.Select((r, i) => new LeaderboardEntryDto(i + 1, r.Username, r.TotalScore, r.Solved, r.Played)).ToList();
    }

    public async Task<(int Points, int Solved, int Played)> GetCareerTotalsAsync(int userId, CancellationToken ct = default)
    {
        var rows = await Set.AsNoTracking()
            .Where(r => r.UserId == userId)
            .Select(r => new { r.Score, r.Correct })
            .ToListAsync(ct);
        return (rows.Sum(r => r.Score), rows.Count(r => r.Correct), rows.Count);
    }
}
