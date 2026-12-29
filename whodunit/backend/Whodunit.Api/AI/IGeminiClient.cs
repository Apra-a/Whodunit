namespace Whodunit.Api.AI;

public record ChatTurn(string Role, string Text); // Role: "user" or "model"

/// <summary>Result of sending one tiny test prompt to one model.</summary>
public record ModelProbe(string Model, bool Ok, int? HttpStatus, string Detail, long Milliseconds);

/// <summary>
/// Thin abstraction over the LLM. Agents depend on this, not on Gemini directly,
/// so another model provider can be swapped in by writing one new implementation.
/// </summary>
public interface IGeminiClient
{
    Task<string> GenerateAsync(
        string systemInstruction,
        IReadOnlyList<ChatTurn> turns,
        bool jsonOutput,
        double temperature,
        CancellationToken ct = default);

    /// <summary>Sends a one-line prompt to every configured model and reports what happened. For diagnostics.</summary>
    Task<IReadOnlyList<ModelProbe>> ProbeAsync(CancellationToken ct = default);
}
