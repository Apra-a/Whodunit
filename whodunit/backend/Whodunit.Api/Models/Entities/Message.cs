namespace Whodunit.Api.Models.Entities;

public class Message
{
    public int Id { get; set; }

    public Guid CaseId { get; set; }
    public Case? Case { get; set; }

    public string SuspectId { get; set; } = string.Empty;
    public MessageRole Role { get; set; }
    public string Text { get; set; } = string.Empty;

    /// <summary>If this reply let a clue slip: which clue, and the exact words that gave it away.</summary>
    public string? ClueId { get; set; }
    public string? ClueQuote { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
