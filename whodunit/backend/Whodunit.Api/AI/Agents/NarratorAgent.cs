using System.Text;
using System.Text.Json;
using Whodunit.Api.Common;
using Whodunit.Api.Models.CaseData;
using Whodunit.Api.Models.Entities;

namespace Whodunit.Api.AI.Agents;

/// <summary>One call at the end to write the reveal. Falls back to a plain C# summary if the AI fails.</summary>
public class NarratorAgent : INarratorAgent
{
    private readonly IGeminiClient _ai;
    private readonly ILogger<NarratorAgent> _logger;

    public NarratorAgent(IGeminiClient ai, ILogger<NarratorAgent> logger)
    {
        _ai = ai;
        _logger = logger;
    }

    public async Task<string> NarrateAsync(
        CaseData data, string? accusedId, bool correct, IReadOnlyCollection<string> discoveredClueIds,
        IReadOnlyList<Message> transcript, int questionsUsed, CancellationToken ct = default)
    {
        var accused = accusedId is null ? null : data.Suspects.First(s => s.Id == accusedId);
        var culprit = data.Suspects.First(s => s.Id == data.CulpritId);

        var sb = new StringBuilder();
        sb.AppendLine("## The full truth of the case");
        sb.AppendLine(JsonSerializer.Serialize(data, JsonDefaults.Options));
        sb.AppendLine();
        sb.AppendLine(accused is null
            ? $"The detective ran out of time and made NO accusation. The case went cold. The real culprit is {culprit.Name}."
            : $"The detective accused: {accused.Name}. That accusation was {(correct ? "CORRECT" : "WRONG")}. The real culprit is {culprit.Name}.");
        sb.AppendLine($"Questions used: {questionsUsed}.");
        sb.AppendLine($"Clues the detective found: {(discoveredClueIds.Count == 0 ? "none" : string.Join(", ", discoveredClueIds))}.");
        sb.AppendLine();
        sb.AppendLine("## Interrogation transcript (most recent part)");
        var names = data.Suspects.ToDictionary(s => s.Id, s => s.Name);
        foreach (var m in transcript.TakeLast(30))
        {
            var who = m.Role == MessageRole.Detective ? $"Detective to {names.GetValueOrDefault(m.SuspectId, "?")}" : names.GetValueOrDefault(m.SuspectId, "?");
            sb.AppendLine($"{who}: {m.Text}");
        }

        try
        {
            var text = await _ai.GenerateAsync(Prompts.NarratorSystem, new[] { new ChatTurn("user", sb.ToString()) },
                jsonOutput: false, temperature: 0.9, ct);
            return text.Trim();
        }
        catch (AiUnavailableException ex)
        {
            _logger.LogWarning("Narrator failed, using fallback: {Message}", ex.Message);
            return Fallback(data, accused, culprit, correct);
        }
    }

    private static string Fallback(CaseData data, SuspectSheet? accused, SuspectSheet culprit, bool correct)
    {
        var verdict = accused is null
            ? $"The clock ran out and the case went cold. The killer was {culprit.Name}."
            : correct
                ? $"You were right. {culprit.Name} did it."
                : $"You pointed at {accused.Name}, but the killer was {culprit.Name}.";
        return $"{verdict}\n\nMotive: {data.Motive}\nMethod: {data.Method}\n\n{data.TrueTimeline}";
    }
}
