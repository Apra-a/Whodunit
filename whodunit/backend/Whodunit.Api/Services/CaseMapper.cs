using System.Text.Json;
using Whodunit.Api.Common;
using Whodunit.Api.DTOs;
using Whodunit.Api.Models.CaseData;
using Whodunit.Api.Models.Entities;

namespace Whodunit.Api.Services;

/// <summary>
/// The single place that decides what the browser may see.
/// While a case is active, nothing about the culprit, secrets or undiscovered clues leaves the server.
/// </summary>
public static class CaseMapper
{
    public static CaseData ReadData(Case c)
        => JsonSerializer.Deserialize<CaseData>(c.CaseJson, JsonDefaults.Options)
           ?? throw new AppException("This case file is damaged.", StatusCodes.Status500InternalServerError);

    public static HashSet<string> ReadDiscovered(Case c)
        => JsonSerializer.Deserialize<HashSet<string>>(c.DiscoveredClueIdsJson) ?? new HashSet<string>();

    public static void WriteDiscovered(Case c, IEnumerable<string> ids)
        => c.DiscoveredClueIdsJson = JsonSerializer.Serialize(ids.Distinct().ToList());

    public static Dictionary<string, int> ReadNerves(Case c)
        => JsonSerializer.Deserialize<Dictionary<string, int>>(string.IsNullOrWhiteSpace(c.NervesJson) ? "{}" : c.NervesJson)
           ?? new Dictionary<string, int>();

    public static void WriteNerves(Case c, Dictionary<string, int> nerves)
        => c.NervesJson = JsonSerializer.Serialize(nerves);

    /// <summary>Clues that have to be earned in questioning (scene clues are free).</summary>
    public static int EarnableClues(CaseData data) => data.Clues.Count(cl => cl.HeldBy != "scene");

    public static int EarnedClues(CaseData data, HashSet<string> discovered)
        => data.Clues.Count(cl => cl.HeldBy != "scene" && discovered.Contains(cl.Id));

    public static ClueDto ToClueDto(ClueInfo clue, CaseData data)
    {
        var source = clue.HeldBy == "scene"
            ? "Found at the scene"
            : $"From {data.Suspects.FirstOrDefault(s => s.Id == clue.HeldBy)?.Name ?? "a witness"}";
        return new ClueDto(clue.Id, clue.Text, source, clue.HeldBy);
    }

    public static AppearanceDto ToAppearanceDto(Appearance a)
        => new(a.Gender, a.Hair, a.HairColor, a.FacialHair, a.Accessory, a.Build);

    public static ScoreBreakdownDto Breakdown(Case c, Result r)
        => ScoreRules.Calculate(c.Status, r.QuestionsUsed, c.MaxQuestions, r.SecondsLeft, c.TimeLimitSeconds, r.CluesFound, r.CluesTotal);

    public static CaseDto ToDto(Case c)
    {
        var data = ReadData(c);
        var discovered = ReadDiscovered(c);
        var nerves = ReadNerves(c);
        var closed = c.Status != CaseStatus.Active;

        SolutionDto? solution = null;
        if (closed)
        {
            var culprit = data.Suspects.First(s => s.Id == data.CulpritId);
            solution = new SolutionDto(culprit.Id, culprit.Name, data.Motive, data.Method, data.TrueTimeline);
        }

        ResultDto? result = null;
        if (c.Result is { } r)
        {
            result = new ResultDto(r.Correct, string.IsNullOrEmpty(r.AccusedSuspectId) ? null : r.AccusedSuspectId,
                r.QuestionsUsed, r.SecondsLeft, r.CluesFound, r.CluesTotal, r.Reveal, Breakdown(c, r));
        }

        return new CaseDto(
            c.Id,
            c.Title,
            c.Theme,
            c.Difficulty,
            c.Status,
            c.MaxQuestions,
            c.QuestionsLeft,
            c.TimeLimitSeconds,
            closed ? 0 : TimeRules.SecondsLeft(c),
            new SettingDto(data.Setting.Place, data.Setting.Time, data.Setting.Description),
            new VictimDto(data.Victim.Name, data.Victim.Description, data.Victim.CauseOfDeath, data.Victim.TimeOfDeath, data.Victim.FoundBy),
            data.PublicFacts,
            data.Suspects.Select(s => new SuspectDto(s.Id, s.Name, s.Age, s.Occupation, s.RelationToVictim,
                s.PublicDescription, ToAppearanceDto(s.Appearance))).ToList(),
            data.Suspects.ToDictionary(s => s.Id, s => nerves.GetValueOrDefault(s.Id, 10)),
            data.Clues.Where(cl => discovered.Contains(cl.Id)).Select(cl => ToClueDto(cl, data)).ToList(),
            EarnableClues(data),
            c.Messages.Select(m => new MessageDto(m.Id, m.SuspectId, m.Role.ToString(), m.Text, m.ClueId, m.ClueQuote, m.CreatedAt)).ToList(),
            c.Notes,
            c.CreatedAt,
            result,
            solution);
    }
}
