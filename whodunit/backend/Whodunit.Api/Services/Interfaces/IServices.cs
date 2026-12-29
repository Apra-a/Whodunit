using Whodunit.Api.DTOs;
using Whodunit.Api.Models.Entities;

namespace Whodunit.Api.Services.Interfaces;

public interface IAuthService
{
    Task<AuthResponse> RegisterAsync(RegisterRequest request, CancellationToken ct = default);
    Task<AuthResponse> LoginAsync(LoginRequest request, CancellationToken ct = default);
}

public interface ITokenService
{
    string CreateToken(User user);
}

public interface ICaseService
{
    Task<CaseDto> CreateAsync(int userId, CreateCaseRequest request, CancellationToken ct = default);
    Task<CaseDto> GetAsync(int userId, Guid caseId, CancellationToken ct = default);
    Task<List<CaseSummaryDto>> ListAsync(int userId, CancellationToken ct = default);
    Task UpdateNotesAsync(int userId, Guid caseId, string notes, CancellationToken ct = default);
}

public interface IInterrogationService
{
    Task<AskResponse> AskAsync(int userId, Guid caseId, AskRequest request, CancellationToken ct = default);
}

/// <summary>Closes cases: by accusation, or when the clock runs out.</summary>
public interface IVerdictService
{
    Task<VerdictResponse> AccuseAsync(int userId, Guid caseId, AccuseRequest request, CancellationToken ct = default);
    Task<VerdictResponse> TimeoutAsync(int userId, Guid caseId, CancellationToken ct = default);

    /// <summary>Closes an abandoned case as cold if its deadline is long gone. Returns true if it closed it.</summary>
    Task<bool> CloseIfAbandonedAsync(Case c, CancellationToken ct = default);
}

public interface IProfileService
{
    Task<ProfileDto> GetAsync(int userId, string username, CancellationToken ct = default);
}

public interface ILeaderboardService
{
    Task<List<LeaderboardEntryDto>> GetTopAsync(int top, CancellationToken ct = default);
}
