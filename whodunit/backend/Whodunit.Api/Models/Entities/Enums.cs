namespace Whodunit.Api.Models.Entities;

public enum Difficulty { Easy, Medium, Hard }

/// <summary>Cold = the clock ran out before an accusation.</summary>
public enum CaseStatus { Active, Solved, Failed, Cold }

public enum MessageRole { Detective, Suspect }
