using System.Text;
using System.Text.Json;
using Whodunit.Api.Common;
using Whodunit.Api.Models.CaseData;
using Whodunit.Api.Models.Entities;

namespace Whodunit.Api.AI.Agents;

/// <summary>
/// One piece of code, many personas. Each call gets that suspect's own sheet, the shared facts,
/// the conversation so far and the rules. Innocent suspects are never told who the culprit is;
/// only the culprit's own prompt contains the truth.
/// </summary>
public class SuspectAgent : ISuspectAgent
{
    private readonly IGeminiClient _ai;
    private readonly ILogger<SuspectAgent> _logger;

    public SuspectAgent(IGeminiClient ai, ILogger<SuspectAgent> logger)
    {
        _ai = ai;
        _logger = logger;
    }

    public async Task<SuspectReply> AnswerAsync(
        CaseData data, SuspectSheet suspect, IReadOnlyList<Message> history,
        string question, Difficulty difficulty, CancellationToken ct = default)
    {
        var heldClues = data.Clues.Where(c => c.HeldBy == suspect.Id).ToList();
        var system = BuildSystemPrompt(data, suspect, heldClues, difficulty);

        // True facts go in the system prompt every time; the history keeps the conversation consistent.
        var turns = new List<ChatTurn>();
        foreach (var m in history)
        {
            turns.Add(m.Role == MessageRole.Detective
                ? new ChatTurn("user", m.Text)
                : new ChatTurn("model", JsonSerializer.Serialize(new { reply = m.Text, revealedClueIds = Array.Empty<string>(), clueQuote = m.ClueQuote ?? "", nervesDelta = 0 })));
        }
        turns.Add(new ChatTurn("user", question));

        var raw = await _ai.GenerateAsync(system, turns, jsonOutput: true, temperature: 0.8, ct);
        var reply = Parse(raw);

        // Server decides which clues are real: only clues this suspect actually holds count.
        var allowed = heldClues.Select(c => c.Id).ToHashSet();
        var ids = reply.RevealedClueIds.Where(allowed.Contains).Distinct().Take(1).ToList();

        // The quote is only kept if it really appears in the reply, so the UI can underline it.
        string? quote = null;
        if (ids.Count > 0 && !string.IsNullOrWhiteSpace(reply.ClueQuote))
        {
            var q = reply.ClueQuote.Trim().Trim('"', '\'', '.', ',');
            var at = reply.Reply.IndexOf(q, StringComparison.OrdinalIgnoreCase);
            if (q.Length >= 3 && at >= 0) quote = reply.Reply.Substring(at, q.Length);
        }

        return reply with
        {
            RevealedClueIds = ids,
            ClueQuote = quote,
            NervesDelta = Math.Clamp(reply.NervesDelta, -10, 25)
        };
    }

    private SuspectReply Parse(string raw)
    {
        try
        {
            using var doc = JsonDocument.Parse(JsonDefaults.StripFences(raw));
            var root = doc.RootElement;
            var text = root.TryGetProperty("reply", out var r) ? r.GetString() ?? "" : "";
            var ids = root.TryGetProperty("revealedClueIds", out var arr) && arr.ValueKind == JsonValueKind.Array
                ? arr.EnumerateArray().Where(e => e.ValueKind == JsonValueKind.String).Select(e => e.GetString() ?? "").Where(s => s.Length > 0).ToList()
                : new List<string>();
            var quote = root.TryGetProperty("clueQuote", out var cq) && cq.ValueKind == JsonValueKind.String ? cq.GetString() : null;
            var delta = root.TryGetProperty("nervesDelta", out var nd) && nd.ValueKind == JsonValueKind.Number && nd.TryGetInt32(out var n) ? n : 0;

            if (string.IsNullOrWhiteSpace(text)) text = "*stares at you in silence*";
            return new SuspectReply(text.Trim(), ids, quote, delta);
        }
        catch (JsonException)
        {
            // If the model ignored JSON mode, treat the whole thing as dialogue.
            _logger.LogWarning("Suspect reply wasn't JSON; using raw text.");
            return new SuspectReply(raw.Trim(), new List<string>(), null, 0);
        }
    }

    private static string BuildSystemPrompt(CaseData data, SuspectSheet me, List<ClueInfo> heldClues, Difficulty difficulty)
    {
        var sb = new StringBuilder();
        sb.AppendLine(Prompts.SuspectRules);

        sb.AppendLine("## Your character sheet");
        sb.AppendLine($"Name: {me.Name}, age {me.Age}, {me.Occupation}");
        sb.AppendLine($"Relation to the victim: {me.RelationToVictim}");
        sb.AppendLine($"Personality and way of speaking: {me.Personality}");
        sb.AppendLine($"Your alibi (what you tell people): {me.Alibi}");
        sb.AppendLine("Things you know:");
        foreach (var k in me.Knows) sb.AppendLine($"- {k}");
        sb.AppendLine();

        sb.AppendLine(me.Id == data.CulpritId
            ? Prompts.CulpritAddendum(data.Motive, data.Method, data.TrueTimeline, difficulty)
            : Prompts.InnocentAddendum(me.Secret));

        sb.AppendLine("## Shared facts");
        sb.AppendLine($"Place: {data.Setting.Place}. Time: {data.Setting.Time}.");
        sb.AppendLine($"Victim: {data.Victim.Name} ({data.Victim.Description}). Cause of death: {data.Victim.CauseOfDeath}. Time of death: {data.Victim.TimeOfDeath}. Found by: {data.Victim.FoundBy}.");
        foreach (var f in data.PublicFacts) sb.AppendLine($"- {f}");
        sb.AppendLine();

        sb.AppendLine("## Other people present");
        foreach (var s in data.Suspects.Where(s => s.Id != me.Id))
            sb.AppendLine($"- {s.Name}, {s.Occupation}, {s.RelationToVictim}");
        sb.AppendLine();

        sb.AppendLine("## Clues you hold");
        if (heldClues.Count == 0) sb.AppendLine("(none)");
        foreach (var c in heldClues) sb.AppendLine($"- [{c.Id}] {c.Text}");

        return sb.ToString();
    }
}
