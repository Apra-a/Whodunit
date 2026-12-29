namespace Whodunit.Api.Models.CaseData;

/// <summary>
/// The complete, true story of a case as written by the Case Writer agent.
/// Stored as JSON on the Case entity. Only the server sees all of it.
/// </summary>
public class CaseData
{
    public string Title { get; set; } = string.Empty;
    public SettingInfo Setting { get; set; } = new();
    public VictimInfo Victim { get; set; } = new();
    public List<SuspectSheet> Suspects { get; set; } = new();

    public string CulpritId { get; set; } = string.Empty;
    public string Motive { get; set; } = string.Empty;
    public string Method { get; set; } = string.Empty;
    public string TrueTimeline { get; set; } = string.Empty;

    /// <summary>Facts every suspect knows and may talk about freely.</summary>
    public List<string> PublicFacts { get; set; } = new();

    public List<ClueInfo> Clues { get; set; } = new();
}

public class SettingInfo
{
    public string Place { get; set; } = string.Empty;
    public string Time { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
}

public class VictimInfo
{
    public string Name { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string CauseOfDeath { get; set; } = string.Empty;
    public string TimeOfDeath { get; set; } = string.Empty;
    public string FoundBy { get; set; } = string.Empty;
}

public class SuspectSheet
{
    public string Id { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public int Age { get; set; }
    public string Occupation { get; set; } = string.Empty;
    public string RelationToVictim { get; set; } = string.Empty;

    /// <summary>What the detective sees on the suspect card.</summary>
    public string PublicDescription { get; set; } = string.Empty;

    public string Personality { get; set; } = string.Empty;
    public string Alibi { get; set; } = string.Empty;
    public string Secret { get; set; } = string.Empty;
    public List<string> Knows { get; set; } = new();

    /// <summary>Drives the hand-drawn portrait on the frontend.</summary>
    public Appearance Appearance { get; set; } = new();
}

public class Appearance
{
    public string Gender { get; set; } = "male";          // male | female | nonbinary
    public string Hair { get; set; } = "short";           // short | long | bald | bun | curly | slicked | bob
    public string HairColor { get; set; } = "brown";      // black | brown | blonde | red | grey | white
    public string FacialHair { get; set; } = "none";      // none | mustache | beard | stubble
    public string Accessory { get; set; } = "none";       // none | glasses | hat | earrings | monocle | scarf
    public string Build { get; set; } = "average";        // slim | average | heavy
}

public class ClueInfo
{
    public string Id { get; set; } = string.Empty;
    public string Text { get; set; } = string.Empty;

    /// <summary>Suspect id this clue implicates.</summary>
    public string PointsTo { get; set; } = string.Empty;

    /// <summary>"scene" (visible from the start) or a suspect id (revealed in questioning).</summary>
    public string HeldBy { get; set; } = "scene";

    public bool IsRedHerring { get; set; }
}
