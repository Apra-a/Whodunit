using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Whodunit.Api.AI;

namespace Whodunit.Api.Controllers;

/// <summary>
/// Diagnostics. GET /api/health/ai sends a one-word prompt to each configured Gemini model and says
/// which ones answer right now. Only available in Development, because it spends real API calls.
/// </summary>
[ApiController]
[AllowAnonymous]
[Route("api/health")]
public class HealthController : ControllerBase
{
    private readonly IGeminiClient _ai;
    private readonly IWebHostEnvironment _env;

    public HealthController(IGeminiClient ai, IWebHostEnvironment env)
    {
        _ai = ai;
        _env = env;
    }

    [HttpGet("ai")]
    public async Task<ActionResult<IReadOnlyList<ModelProbe>>> Ai(CancellationToken ct)
    {
        if (!_env.IsDevelopment()) return NotFound();
        return Ok(await _ai.ProbeAsync(ct));
    }
}
