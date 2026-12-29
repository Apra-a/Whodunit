using Whodunit.Api.Models.CaseData;

namespace Whodunit.Api.Services;

/// <summary>Plain C# checks on what the AI wrote. An empty list means the case is playable.</summary>
public static class CaseValidator
{
    /// <summary>Fixes harmless AI sloppiness (nulls, casing, stray spaces) before validating.</summary>
    public static void Normalize(CaseData d)
    {
        d.Setting ??= new SettingInfo();
        d.Victim ??= new VictimInfo();
        d.Suspects ??= new List<SuspectSheet>();
        d.Clues ??= new List<ClueInfo>();
        d.PublicFacts ??= new List<string>();
        d.CulpritId = (d.CulpritId ?? "").Trim();

        foreach (var s in d.Suspects)
        {
            s.Id = (s.Id ?? "").Trim();
            s.Name = (s.Name ?? "").Trim();
            s.Knows ??= new List<string>();
            s.Appearance = NormalizeAppearance(s.Appearance, s.Age);
        }
        foreach (var c in d.Clues)
        {
            c.Id = (c.Id ?? "").Trim();
            c.PointsTo = (c.PointsTo ?? "").Trim();
            c.HeldBy = string.IsNullOrWhiteSpace(c.HeldBy) || c.HeldBy.Trim().Equals("scene", StringComparison.OrdinalIgnoreCase)
                ? "scene"
                : c.HeldBy.Trim();
        }
    }

    private static readonly string[] Genders = { "male", "female", "nonbinary" };
    private static readonly string[] Hairs = { "short", "long", "bald", "bun", "curly", "slicked", "bob" };
    private static readonly string[] HairColors = { "black", "brown", "blonde", "red", "grey", "white" };
    private static readonly string[] FacialHairs = { "none", "mustache", "beard", "stubble" };
    private static readonly string[] Accessories = { "none", "glasses", "hat", "earrings", "monocle", "scarf" };
    private static readonly string[] Builds = { "slim", "average", "heavy" };

    private static string Pick(string? value, string[] allowed, string fallback)
    {
        var v = (value ?? "").Trim().ToLowerInvariant();
        if (v == "moustache") v = "mustache";
        if (v == "gray") v = "grey";
        if (v == "blond") v = "blonde";
        return allowed.Contains(v) ? v : fallback;
    }

    private static Appearance NormalizeAppearance(Appearance? a, int age)
    {
        a ??= new Appearance();
        var gender = Pick(a.Gender, Genders, "male");
        return new Appearance
        {
            Gender = gender,
            Hair = Pick(a.Hair, Hairs, gender == "female" ? "long" : "short"),
            HairColor = Pick(a.HairColor, HairColors, age >= 60 ? "grey" : "brown"),
            FacialHair = gender == "female" ? "none" : Pick(a.FacialHair, FacialHairs, "none"),
            Accessory = Pick(a.Accessory, Accessories, "none"),
            Build = Pick(a.Build, Builds, "average")
        };
    }

    public static List<string> Validate(CaseData d)
    {
        Normalize(d);
        var errors = new List<string>();

        if (string.IsNullOrWhiteSpace(d.Title)) errors.Add("Missing title.");
        if (string.IsNullOrWhiteSpace(d.Victim.Name)) errors.Add("Missing victim name.");

        if (d.Suspects.Count is < 4 or > 5)
            errors.Add($"There must be 4 or 5 suspects, found {d.Suspects.Count}.");

        var ids = d.Suspects.Select(s => s.Id).ToList();
        if (ids.Any(string.IsNullOrWhiteSpace)) errors.Add("Every suspect needs an id.");
        if (ids.Distinct().Count() != ids.Count) errors.Add("Suspect ids must be unique.");
        if (d.Suspects.Any(s => string.IsNullOrWhiteSpace(s.Name))) errors.Add("Every suspect needs a name.");
        if (d.Suspects.Select(s => s.Name).Distinct(StringComparer.OrdinalIgnoreCase).Count() != d.Suspects.Count)
            errors.Add("Suspect names must be unique.");

        var idSet = ids.ToHashSet();
        if (!idSet.Contains(d.CulpritId)) errors.Add($"culpritId '{d.CulpritId}' is not one of the suspect ids.");

        if (d.Clues.Count is < 4 or > 8) errors.Add($"There must be 5 to 7 clues, found {d.Clues.Count}.");
        var clueIds = d.Clues.Select(c => c.Id).ToList();
        if (clueIds.Any(string.IsNullOrWhiteSpace) || clueIds.Distinct().Count() != clueIds.Count)
            errors.Add("Clue ids must be present and unique.");

        foreach (var c in d.Clues)
        {
            if (!idSet.Contains(c.PointsTo)) errors.Add($"Clue {c.Id} points to unknown suspect '{c.PointsTo}'.");
            if (c.HeldBy != "scene" && !idSet.Contains(c.HeldBy)) errors.Add($"Clue {c.Id} is held by unknown '{c.HeldBy}'.");
            if (string.IsNullOrWhiteSpace(c.Text)) errors.Add($"Clue {c.Id} has no text.");
        }

        if (!d.Clues.Any(c => c.HeldBy == "scene")) errors.Add("At least one clue must be held by 'scene'.");
        if (!d.Clues.Any(c => c.PointsTo == d.CulpritId && !c.IsRedHerring))
            errors.Add("At least one non-red-herring clue must point to the culprit.");

        // Safety: no innocent's "knows" facts should name the culprit as the killer outright.
        var culpritName = d.Suspects.FirstOrDefault(s => s.Id == d.CulpritId)?.Name;
        if (culpritName is not null)
        {
            foreach (var s in d.Suspects.Where(s => s.Id != d.CulpritId))
            foreach (var k in s.Knows)
            {
                var lower = k.ToLowerInvariant();
                if (lower.Contains(culpritName.ToLowerInvariant()) && (lower.Contains("killed") || lower.Contains("murdered")))
                    errors.Add($"{s.Name}'s knowledge names the killer outright.");
            }
        }

        return errors;
    }
}
