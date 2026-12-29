namespace Whodunit.Api.Models.Entities;

public class Result
{
    public int Id { get; set; }

    public Guid CaseId { get; set; }
    public Case? Case { get; set; }

    public int UserId { get; set; }
    public User? User { get; set; }

    /// <summary>Empty when the case went cold without an accusation.</summary>
    public string AccusedSuspectId { get; set; } = string.Empty;
    public bool Correct { get; set; }

    public int QuestionsUsed { get; set; }
    public int SecondsLeft { get; set; }
    public int CluesFound { get; set; }
    public int CluesTotal { get; set; }

    public int Score { get; set; }
    public string Reveal { get; set; } = string.Empty;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
