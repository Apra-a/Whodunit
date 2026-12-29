using System.ComponentModel.DataAnnotations;
using Whodunit.Api.Models.Entities;

namespace Whodunit.Api.DTOs;

// ---------- Requests ----------
public record CreateCaseRequest(
    [Required, StringLength(120, MinimumLength = 2)] string Theme,
    Difficulty Difficulty = Difficulty.Medium);

public record AskRequest(
    [Required] string SuspectId,
    [Required, StringLength(300, MinimumLength = 2)] string Question);

public record AccuseRequest([Required] string SuspectId);

public record UpdateNotesRequest([StringLength(5000)] string Notes);

// ---------- Responses (public: never contain the culprit while a case is active) ----------
public record SettingDto(string Place, string Time, string Description);

public record VictimDto(string Name, string Description, string CauseOfDeath, string TimeOfDeath, string FoundBy);

public record AppearanceDto(string Gender, string Hair, string HairColor, string FacialHair, string Accessory, string Build);

public record SuspectDto(string Id, string Name, int Age, string Occupation, string RelationToVictim,
    string PublicDescription, AppearanceDto Appearance);

/// <summary>HeldBy is "scene" or the id of the suspect who let it slip (not who it points to).</summary>
public record ClueDto(string Id, string Text, string Source, string HeldBy);

public record MessageDto(int Id, string SuspectId, string Role, string Text, string? ClueId, string? ClueQuote, DateTime CreatedAt);

public record SolutionDto(string CulpritId, string CulpritName, string Motive, string Method, string TrueTimeline);

public record ScoreBreakdownDto(int Verdict, int Questions, int Time, int Evidence, int Total, int Max, int Stars, string Rating);

public record CareerDto(int Points, string Rank, int RankStartsAt, string? NextRank, int? NextRankAt, int Solved, int Played);

public record ResultDto(bool Correct, string? AccusedSuspectId, int QuestionsUsed, int SecondsLeft,
    int CluesFound, int CluesTotal, string Reveal, ScoreBreakdownDto Breakdown);

public record CaseDto(
    Guid Id,
    string Title,
    string Theme,
    Difficulty Difficulty,
    CaseStatus Status,
    int MaxQuestions,
    int QuestionsLeft,
    int TimeLimitSeconds,
    int SecondsLeft,
    SettingDto Setting,
    VictimDto Victim,
    List<string> PublicFacts,
    List<SuspectDto> Suspects,
    Dictionary<string, int> Nerves,
    List<ClueDto> DiscoveredClues,
    int CluesTotal,
    List<MessageDto> Messages,
    string Notes,
    DateTime CreatedAt,
    ResultDto? Result,
    SolutionDto? Solution);

public record CaseSummaryDto(
    Guid Id, string Title, string Theme, Difficulty Difficulty, CaseStatus Status,
    int QuestionsLeft, int MaxQuestions, int? Score, int? Stars, DateTime CreatedAt);

public record AskResponse(string SuspectId, string Reply, int QuestionsLeft, int SecondsLeft,
    int Nerves, string? ClueQuote, List<ClueDto> NewClues);

public record VerdictResponse(
    CaseStatus Outcome,
    bool Correct,
    string? AccusedId,
    string CulpritId,
    string CulpritName,
    string Motive,
    string Method,
    string Reveal,
    int QuestionsUsed,
    int SecondsLeft,
    ScoreBreakdownDto Breakdown,
    CareerDto CareerBefore,
    CareerDto CareerAfter);

public record ProfileDto(string Username, CareerDto Career);

public record LeaderboardEntryDto(int Rank, string Username, int TotalScore, int Solved, int Played);
