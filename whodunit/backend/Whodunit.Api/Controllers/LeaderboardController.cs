using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Whodunit.Api.DTOs;
using Whodunit.Api.Services.Interfaces;

namespace Whodunit.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/leaderboard")]
public class LeaderboardController : ControllerBase
{
    private readonly ILeaderboardService _leaderboard;
    public LeaderboardController(ILeaderboardService leaderboard) => _leaderboard = leaderboard;

    [HttpGet]
    public async Task<ActionResult<List<LeaderboardEntryDto>>> Get([FromQuery] int top = 10, CancellationToken ct = default)
        => Ok(await _leaderboard.GetTopAsync(top, ct));
}
