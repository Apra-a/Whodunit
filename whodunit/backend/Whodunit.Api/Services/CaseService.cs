using System.Text.Json;
using Whodunit.Api.AI.Agents;
using Whodunit.Api.Common;
using Whodunit.Api.DTOs;
using Whodunit.Api.Models.Entities;
using Whodunit.Api.Repositories.Interfaces;
using Whodunit.Api.Services.Interfaces;

namespace Whodunit.Api.Services;

public class CaseService : ICaseService
{
    private readonly ICaseRepository _cases;
    private readonly ICaseWriterAgent _writer;
    private readonly IVerdictService _verdicts;

    public CaseService(ICaseRepository cases, ICaseWriterAgent writer, IVerdictService verdicts)
    {
        _cases = cases;
        _writer = writer;
        _verdicts = verdicts;
    }

    public static int MaxQuestionsFor(Difficulty difficulty) => difficulty switch
    {
        Difficulty.Easy => 15,
        Difficulty.Hard => 10,
        _ => 12
    };

    public async Task<CaseDto> CreateAsync(int userId, CreateCaseRequest request, CancellationToken ct = default)
    {
        var theme = request.Theme.Trim();
        var data = await _writer.WriteAsync(theme, request.Difficulty, ct);
        var max = MaxQuestionsFor(request.Difficulty);

        var entity = new Case
        {
            OwnerId = userId,
            Theme = theme,
            Difficulty = request.Difficulty,
            Title = data.Title,
            MaxQuestions = max,
            QuestionsLeft = max,
            TimeLimitSeconds = TimeRules.LimitFor(request.Difficulty),
            CaseJson = JsonSerializer.Serialize(data, JsonDefaults.Options),
            // The clock starts now, after the (slow) AI call, so writing time isn't charged to the player.
            CreatedAt = DateTime.UtcNow
        };
        CaseMapper.WriteDiscovered(entity, data.Clues.Where(c => c.HeldBy == "scene").Select(c => c.Id));
        CaseMapper.WriteNerves(entity, data.Suspects.ToDictionary(s => s.Id, _ => 10));

        await _cases.AddAsync(entity, ct);
        await _cases.SaveChangesAsync(ct);
        return CaseMapper.ToDto(entity);
    }

    public async Task<CaseDto> GetAsync(int userId, Guid caseId, CancellationToken ct = default)
    {
        var c = await _cases.GetForOwnerAsync(caseId, userId, includeDetails: true, ct)
                ?? throw new NotFoundException("Case not found.");

        if (await _verdicts.CloseIfAbandonedAsync(c, ct))
            c = await _cases.GetForOwnerAsync(caseId, userId, includeDetails: true, ct) ?? c;

        return CaseMapper.ToDto(c);
    }

    public async Task<List<CaseSummaryDto>> ListAsync(int userId, CancellationToken ct = default)
    {
        var list = await _cases.ListForOwnerAsync(userId, ct);
        return list.Select(c => new CaseSummaryDto(
            c.Id, c.Title, c.Theme, c.Difficulty, c.Status, c.QuestionsLeft, c.MaxQuestions,
            c.Result?.Score,
            c.Result is null ? null : CaseMapper.Breakdown(c, c.Result).Stars,
            c.CreatedAt)).ToList();
    }

    public async Task UpdateNotesAsync(int userId, Guid caseId, string notes, CancellationToken ct = default)
    {
        var c = await _cases.GetForOwnerAsync(caseId, userId, ct: ct)
                ?? throw new NotFoundException("Case not found.");
        c.Notes = notes ?? string.Empty;
        await _cases.SaveChangesAsync(ct);
    }
}
