using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Whodunit.Api.Common;
using Whodunit.Api.DTOs;
using Whodunit.Api.Services.Interfaces;

namespace Whodunit.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/profile")]
public class ProfileController : ControllerBase
{
    private readonly IProfileService _profile;
    public ProfileController(IProfileService profile) => _profile = profile;

    /// <summary>Your career: total points, rank, and progress to the next rank.</summary>
    [HttpGet]
    public async Task<ActionResult<ProfileDto>> Get(CancellationToken ct)
        => Ok(await _profile.GetAsync(User.GetUserId(), User.FindFirstValue(ClaimTypes.Name) ?? "", ct));
}
