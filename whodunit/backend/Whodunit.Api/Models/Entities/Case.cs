namespace Whodunit.Api.Models.Entities;

/// <summary>
/// One game. CaseJson holds the full secret story (culprit included) and never leaves the server.
/// </summary>
public class Case
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public int OwnerId { get; set; }
    public User? Owner { get; set; }

    public string Theme { get; set; } = string.Empty;
    public Difficulty Difficulty { get; set; }
    public string Title { get; set; } = string.Empty;
    public CaseStatus Status { get; set; } = CaseStatus.Active;

    public int MaxQuestions { get; set; }
    public int QuestionsLeft { get; set; }

    /// <summary>The countdown starts at CreatedAt. The server is the only clock that counts.</summary>
    public int TimeLimitSeconds { get; set; }

    /// <summary>Full CaseData serialized as JSON (server-side only).</summary>
    public string CaseJson { get; set; } = "{}";

    /// <summary>JSON array of clue ids the detective has uncovered.</summary>
    public string DiscoveredClueIdsJson { get; set; } = "[]";

    /// <summary>JSON object of suspect id to nerves (0-100).</summary>
    public string NervesJson { get; set; } = "{}";

    /// <summary>The detective's own notebook text.</summary>
    public string Notes { get; set; } = string.Empty;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public List<Message> Messages { get; set; } = new();
    public Result? Result { get; set; }
}
