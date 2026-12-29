using Whodunit.Api.DTOs;
using Whodunit.Api.Repositories.Interfaces;
using Whodunit.Api.Services.Interfaces;

namespace Whodunit.Api.Services;

public class ProfileService : IProfileService
{
    private readonly IResultRepository _results;
    public ProfileService(IResultRepository results) => _results = results;

    public async Task<ProfileDto> GetAsync(int userId, string username, CancellationToken ct = default)
    {
        var (points, solved, played) = await _results.GetCareerTotalsAsync(userId, ct);
        return new ProfileDto(username, RankRules.For(points, solved, played));
    }
}
