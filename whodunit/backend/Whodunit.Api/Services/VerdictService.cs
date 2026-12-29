using Whodunit.Api.AI.Agents;
using Whodunit.Api.Common;
using Whodunit.Api.DTOs;
using Whodunit.Api.Models.Entities;
using Whodunit.Api.Repositories.Interfaces;
using Whodunit.Api.Services.Interfaces;

namespace Whodunit.Api.Services;

public class VerdictService : IVerdictService
{
    private readonly ICaseRepository _cases;
    private readonly IMessageRepository _messages;
    private readonly IResultRepository _results;
    private readonly INarratorAgent _narrator;

    public VerdictService(ICaseRepository cases, IMessageRepository messages, IResultRepository results, INarratorAgent narrator)
    {
        _cases = cases;
        _messages = messages;
        _results = results;
        _narrator = narrator;
    }

    public async Task<VerdictResponse> AccuseAsync(int userId, Guid caseId, AccuseRequest request, CancellationToken ct = default)
    {
        var c = await Load(userId, caseId, ct);
        if (c.Status != CaseStatus.Active) throw new AppException("You’ve already closed this case.");

        var data = CaseMapper.ReadData(c);
        if (data.Suspects.All(s => s.Id != request.SuspectId))
            throw new NotFoundException("That suspect isn’t part of this case.");

        // Too late: the accusation doesn't count and the case goes cold.
        if (TimeRules.IsPast(c, TimeRules.GraceSeconds))
            return await CloseAsync(c, userId, accusedId: null, ct);

        return await CloseAsync(c, userId, request.SuspectId, ct);
    }

    public async Task<VerdictResponse> TimeoutAsync(int userId, Guid caseId, CancellationToken ct = default)
    {
        var c = await Load(userId, caseId, ct);
        if (c.Status != CaseStatus.Active) throw new AppException("This case is already closed.");

        // Small tolerance for the browser's clock being a little ahead of ours.
        if (TimeRules.SecondsLeft(c) > 3) throw new AppException("There’s still time on the clock.");

        return await CloseAsync(c, userId, accusedId: null, ct);
    }

    public async Task<bool> CloseIfAbandonedAsync(Case c, CancellationToken ct = default)
    {
        if (c.Status != CaseStatus.Active || !TimeRules.IsPast(c, TimeRules.AutoCloseAfterSeconds)) return false;
        await CloseAsync(c, c.OwnerId, accusedId: null, ct);
        return true;
    }

    private async Task<Case> Load(int userId, Guid caseId, CancellationToken ct)
        => await _cases.GetForOwnerAsync(caseId, userId, ct: ct) ?? throw new NotFoundException("Case not found.");

    /// <summary>The verdict is plain C#. accusedId null means the clock ran out.</summary>
    private async Task<VerdictResponse> CloseAsync(Case c, int userId, string? accusedId, CancellationToken ct)
    {
        var data = CaseMapper.ReadData(c);
        var correct = accusedId is not null && accusedId == data.CulpritId;
        var outcome = accusedId is null ? CaseStatus.Cold : correct ? CaseStatus.Solved : CaseStatus.Failed;

        var discovered = CaseMapper.ReadDiscovered(c);
        var questionsUsed = c.MaxQuestions - c.QuestionsLeft;
        var secondsLeft = accusedId is null ? 0 : TimeRules.SecondsLeft(c);
        var cluesFound = CaseMapper.EarnedClues(data, discovered);
        var cluesTotal = CaseMapper.EarnableClues(data);

        var breakdown = ScoreRules.Calculate(outcome, questionsUsed, c.MaxQuestions, secondsLeft, c.TimeLimitSeconds, cluesFound, cluesTotal);

        var (points, solved, played) = await _results.GetCareerTotalsAsync(userId, ct);
        var before = RankRules.For(points, solved, played);
        var after = RankRules.For(points + breakdown.Total, solved + (correct ? 1 : 0), played + 1);

        var transcript = await _messages.GetForCaseAsync(c.Id, ct);
        var reveal = await _narrator.NarrateAsync(data, accusedId, correct, discovered, transcript, questionsUsed, ct);

        c.Status = outcome;
        await _results.AddAsync(new Result
        {
            CaseId = c.Id,
            UserId = userId,
            AccusedSuspectId = accusedId ?? string.Empty,
            Correct = correct,
            QuestionsUsed = questionsUsed,
            SecondsLeft = secondsLeft,
            CluesFound = cluesFound,
            CluesTotal = cluesTotal,
            Score = breakdown.Total,
            Reveal = reveal
        }, ct);
        await _results.SaveChangesAsync(ct);

        var culprit = data.Suspects.First(s => s.Id == data.CulpritId);
        return new VerdictResponse(outcome, correct, accusedId, culprit.Id, culprit.Name, data.Motive, data.Method,
            reveal, questionsUsed, secondsLeft, breakdown, before, after);
    }
}
