namespace Whodunit.Api.Common;

public class AppException : Exception
{
    public int StatusCode { get; }
    public AppException(string message, int statusCode = StatusCodes.Status400BadRequest) : base(message)
        => StatusCode = statusCode;
}

public class NotFoundException : AppException
{
    public NotFoundException(string message) : base(message, StatusCodes.Status404NotFound) { }
}

public class ConflictException : AppException
{
    public ConflictException(string message) : base(message, StatusCodes.Status409Conflict) { }
}

public class AiUnavailableException : AppException
{
    public AiUnavailableException(string message) : base(message, StatusCodes.Status503ServiceUnavailable) { }
}
