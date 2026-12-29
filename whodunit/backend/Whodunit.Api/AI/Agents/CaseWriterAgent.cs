using System.Text.Json;
using Whodunit.Api.Common;
using Whodunit.Api.Models.CaseData;
using Whodunit.Api.Models.Entities;
using Whodunit.Api.Services;

namespace Whodunit.Api.AI.Agents;

/// <summary>
/// One structured-JSON call per game. C# validates the result and retries
/// (feeding the errors back) if the AI breaks the rules.
/// </summary>
public class CaseWriterAgent : ICaseWriterAgent
{
    private const int MaxAttempts = 3;
    private readonly IGeminiClient _ai;
    private readonly ILogger<CaseWriterAgent> _logger;

    public CaseWriterAgent(IGeminiClient ai, ILogger<CaseWriterAgent> logger)
    {
        _ai = ai;
        _logger = logger;
    }

    public async Task<CaseData> WriteAsync(string theme, Difficulty difficulty, CancellationToken ct = default)
    {
        List<string>? errors = null;

        for (var attempt = 1; attempt <= MaxAttempts; attempt++)
        {
            var raw = await _ai.GenerateAsync(
                Prompts.CaseWriterSystem,
                new[] { new ChatTurn("user", Prompts.CaseWriterUser(theme, difficulty, errors)) },
                jsonOutput: true,
                temperature: 1.0,
                ct);

            CaseData? data;
            try
            {
                data = JsonSerializer.Deserialize<CaseData>(JsonDefaults.StripFences(raw), JsonDefaults.Options);
            }
            catch (JsonException ex)
            {
                _logger.LogWarning("Case JSON unparsable on attempt {Attempt}: {Error}", attempt, ex.Message);
                errors = new List<string> { "The response was not valid JSON matching the required shape." };
                continue;
            }

            if (data is null)
            {
                errors = new List<string> { "The response was empty." };
                continue;
            }

            errors = CaseValidator.Validate(data);
            if (errors.Count == 0) return data;

            _logger.LogWarning("Case rejected on attempt {Attempt}: {Errors}", attempt, string.Join("; ", errors));
        }

        throw new AiUnavailableException("The case writer couldn't produce a solvable mystery. Try again, or try a different theme.");
    }
}
