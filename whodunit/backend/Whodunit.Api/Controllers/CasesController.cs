using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Whodunit.Api.Common;
using Whodunit.Api.DTOs;
using Whodunit.Api.Services.Interfaces;

namespace Whodunit.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/cases")]
public class CasesController : ControllerBase
{
    private readonly ICaseService _cases;
    private readonly IInterrogationService _interrogation;
    private readonly IVerdictService _verdicts;

    public CasesController(ICaseService cases, IInterrogationService interrogation, IVerdictService verdicts)
    {
        _cases = cases;
        _interrogation = interrogation;
        _verdicts = verdicts;
    }

    /// <summary>Writes a new case with the AI (one call) and returns the public case file.</summary>
    [HttpPost]
    public async Task<ActionResult<CaseDto>> Create(CreateCaseRequest request, CancellationToken ct)
    {
        var dto = await _cases.CreateAsync(User.GetUserId(), request, ct);
        return CreatedAtAction(nameof(Get), new { id = dto.Id }, dto);
    }

    /// <summary>Lists your games with scores.</summary>
    [HttpGet]
    public async Task<ActionResult<List<CaseSummaryDto>>> List(CancellationToken ct)
        => Ok(await _cases.ListAsync(User.GetUserId(), ct));

    /// <summary>The public case file. No culprit while the case is active.</summary>
    [HttpGet("{id:guid}")]
    public async Task<ActionResult<CaseDto>> Get(Guid id, CancellationToken ct)
        => Ok(await _cases.GetAsync(User.GetUserId(), id, ct));

    /// <summary>Ask one suspect one question. Costs one question.</summary>
    [HttpPost("{id:guid}/ask")]
    public async Task<ActionResult<AskResponse>> Ask(Guid id, AskRequest request, CancellationToken ct)
        => Ok(await _interrogation.AskAsync(User.GetUserId(), id, request, ct));

    /// <summary>Accuse a suspect. Returns the verdict, the reveal, the score breakdown and career progress.</summary>
    [HttpPost("{id:guid}/accuse")]
    public async Task<ActionResult<VerdictResponse>> Accuse(Guid id, AccuseRequest request, CancellationToken ct)
        => Ok(await _verdicts.AccuseAsync(User.GetUserId(), id, request, ct));

    /// <summary>Called when the countdown hits zero. The server checks its own clock before closing the case.</summary>
    [HttpPost("{id:guid}/timeout")]
    public async Task<ActionResult<VerdictResponse>> Timeout(Guid id, CancellationToken ct)
        => Ok(await _verdicts.TimeoutAsync(User.GetUserId(), id, ct));

    /// <summary>Saves the detective's notebook.</summary>
    [HttpPut("{id:guid}/notes")]
    public async Task<IActionResult> UpdateNotes(Guid id, UpdateNotesRequest request, CancellationToken ct)
    {
        await _cases.UpdateNotesAsync(User.GetUserId(), id, request.Notes, ct);
        return NoContent();
    }
}
