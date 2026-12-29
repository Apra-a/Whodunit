using Whodunit.Api.DTOs;
using Whodunit.Api.Models.Entities;

namespace Whodunit.Api.Services;

/// <summary>The countdown. The server's clock is the only one that counts.</summary>
public static class TimeRules
{
    /// <summary>Extra seconds allowed for a request already in flight when the clock hits zero.</summary>
    public const int GraceSeconds = 10;

    /// <summary>A case left open this long after its deadline is closed automatically next time it's opened.</summary>
    public const int AutoCloseAfterSeconds = 30;

    public static int LimitFor(Difficulty d) => d switch
    {
        Difficulty.Easy => 15 * 60,
        Difficulty.Hard => 8 * 60,
        _ => 12 * 60
    };

    public static DateTime Deadline(Case c)
        => DateTime.SpecifyKind(c.CreatedAt, DateTimeKind.Utc).AddSeconds(c.TimeLimitSeconds);

    public static int SecondsLeft(Case c, DateTime? now = null)
        => Math.Max(0, (int)Math.Floor((Deadline(c) - (now ?? DateTime.UtcNow)).TotalSeconds));

    /// <summary>True once the deadline plus the given grace has passed.</summary>
    public static bool IsPast(Case c, int graceSeconds, DateTime? now = null)
        => (now ?? DateTime.UtcNow) > Deadline(c).AddSeconds(graceSeconds);
}

/// <summary>
/// Every case is scored out of 1000 so a number always means the same thing:
/// 500 for the right culprit, up to 250 for questions saved, 150 for time left, 100 for evidence found.
/// A wrong accusation or a cold case scores 0.
/// </summary>
public static class ScoreRules
{
    public const int Max = 1000;
    public const int VerdictPoints = 500;
    public const int QuestionsMax = 250;
    public const int TimeMax = 150;
    public const int EvidenceMax = 100;

    public static ScoreBreakdownDto Calculate(CaseStatus outcome, int questionsUsed, int maxQuestions,
        int secondsLeft, int timeLimit, int cluesFound, int cluesTotal)
    {
        if (outcome != CaseStatus.Solved)
        {
            var title = outcome == CaseStatus.Cold ? "The case went cold" : "Wrong suspect";
            return new ScoreBreakdownDto(0, 0, 0, 0, 0, Max, 0, title);
        }

        var unused = Math.Max(0, maxQuestions - questionsUsed);
        var q = maxQuestions == 0 ? 0 : (int)Math.Round(QuestionsMax * (double)unused / maxQuestions);
        var t = timeLimit == 0 ? 0 : (int)Math.Round(TimeMax * Math.Clamp((double)secondsLeft / timeLimit, 0, 1));
        var e = cluesTotal == 0 ? EvidenceMax : (int)Math.Round(EvidenceMax * Math.Clamp((double)cluesFound / cluesTotal, 0, 1));
        var total = VerdictPoints + q + t + e;

        var (stars, rating) = total switch
        {
            >= 850 => (5, "Master detective"),
            >= 750 => (4, "Sharp detective"),
            >= 650 => (3, "Solid police work"),
            >= 575 => (2, "Got there in the end"),
            _ => (1, "A lucky hunch")
        };

        return new ScoreBreakdownDto(VerdictPoints, q, t, e, total, Max, stars, rating);
    }
}

/// <summary>Career rank grows with the total of all case scores.</summary>
public static class RankRules
{
    private static readonly (int At, string Title)[] Ranks =
    {
        (0, "Rookie"),
        (1500, "Constable"),
        (4000, "Sergeant"),
        (8000, "Inspector"),
        (14000, "Chief Inspector"),
        (22000, "Superintendent"),
        (32000, "Legend of the Yard")
    };

    public static CareerDto For(int points, int solved, int played)
    {
        var index = 0;
        for (var i = 0; i < Ranks.Length; i++)
            if (points >= Ranks[i].At) index = i;

        var current = Ranks[index];
        var next = index + 1 < Ranks.Length ? Ranks[index + 1] : ((int At, string Title)?)null;
        return new CareerDto(points, current.Title, current.At, next?.Title, next?.At, solved, played);
    }
}
