using Whodunit.Api.Models.CaseData;
using Whodunit.Api.Models.Entities;

namespace Whodunit.Api.AI.Agents;

public interface ICaseWriterAgent
{
    Task<CaseData> WriteAsync(string theme, Difficulty difficulty, CancellationToken ct = default);
}

public record SuspectReply(string Reply, List<string> RevealedClueIds, string? ClueQuote, int NervesDelta);

public interface ISuspectAgent
{
    Task<SuspectReply> AnswerAsync(
        CaseData data, SuspectSheet suspect, IReadOnlyList<Message> history,
        string question, Difficulty difficulty, CancellationToken ct = default);
}

public interface INarratorAgent
{
    Task<string> NarrateAsync(
        CaseData data, string? accusedId, bool correct, IReadOnlyCollection<string> discoveredClueIds,
        IReadOnlyList<Message> transcript, int questionsUsed, CancellationToken ct = default);
}
