using System.Security.Claims;

namespace Whodunit.Api.Common;

public static class ClaimsExtensions
{
    public static int GetUserId(this ClaimsPrincipal user)
    {
        var raw = user.FindFirstValue(ClaimTypes.NameIdentifier);
        return int.TryParse(raw, out var id)
            ? id
            : throw new AppException("You need to sign in again.", StatusCodes.Status401Unauthorized);
    }
}
