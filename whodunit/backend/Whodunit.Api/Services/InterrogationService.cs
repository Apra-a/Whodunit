using Whodunit.Api.AI.Agents;
using Whodunit.Api.Common;
using Whodunit.Api.DTOs;
using Whodunit.Api.Models.Entities;
using Whodunit.Api.Repositories.Interfaces;
using Whodunit.Api.Services.Interfaces;

namespace Whodunit.Api.Services;

public class InterrogationService : IInterrogationService
{
    private readonly ICaseRepository _cases;
    private readonly IMessageRepository _messages;
    private readonly ISuspectAgent _suspect;

    public InterrogationService(ICaseRepository cases, IMessageRepository messages, ISuspectAgent suspect)
    {
        _cases = cases;
        _messages = messages;
        _suspect = suspect;
    }

    public async Task<AskResponse> AskAsync(int userId, Guid caseId, AskRequest request, CancellationToken ct = default)
    {
        var c = await _cases.GetForOwnerAsync(caseId, userId, ct: ct)
                ?? throw new NotFoundException("Case not found.");

        if (c.Status != CaseStatus.Active) throw new AppException("This case is closed.");
        if (TimeRules.IsPast(c, TimeRules.GraceSeconds))
            throw new AppException("Time’s up. The case has gone cold.", StatusCodes.Status409Conflict);
        if (c.QuestionsLeft <= 0) throw new AppException("You’re out of questions. Time to make an accusation.");

        var data = CaseMapper.ReadData(c);
        var suspect = data.Suspects.FirstOrDefault(s => s.Id == request.SuspectId)
                      ?? throw new NotFoundException("That suspect isn’t part of this case.");

        var question = request.Question.Trim();
        var history = await _messages.GetForSuspectAsync(caseId, suspect.Id, ct);

        var reply = await _suspect.AnswerAsync(data, suspect, history, question, c.Difficulty, ct);

        // Only charge a question once the AI has actually answered.
        c.QuestionsLeft -= 1;

        var discovered = CaseMapper.ReadDiscovered(c);
        var newIds = reply.RevealedClueIds.Where(id => !discovered.Contains(id)).ToList();
        CaseMapper.WriteDiscovered(c, discovered.Concat(newIds));

        var nerves = CaseMapper.ReadNerves(c);
        var level = Math.Clamp(nerves.GetValueOrDefault(suspect.Id, 10) + reply.NervesDelta, 0, 100);
        nerves[suspect.Id] = level;
        CaseMapper.WriteNerves(c, nerves);

        var clueId = newIds.FirstOrDefault();
        var quote = clueId is null ? null : reply.ClueQuote;

        var now = DateTime.UtcNow;
        await _messages.AddRangeAsync(new[]
        {
            new Message { CaseId = c.Id, SuspectId = suspect.Id, Role = MessageRole.Detective, Text = question, CreatedAt = now },
            new Message
            {
                CaseId = c.Id, SuspectId = suspect.Id, Role = MessageRole.Suspect, Text = reply.Reply,
                ClueId = clueId, ClueQuote = quote, CreatedAt = now.AddMilliseconds(1)
            }
        }, ct);
        await _cases.SaveChangesAsync(ct);

        var newClues = data.Clues.Where(cl => newIds.Contains(cl.Id)).Select(cl => CaseMapper.ToClueDto(cl, data)).ToList();
        return new AskResponse(suspect.Id, reply.Reply, c.QuestionsLeft, TimeRules.SecondsLeft(c), level, quote, newClues);
    }
}
