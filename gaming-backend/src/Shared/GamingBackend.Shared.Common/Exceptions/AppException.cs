namespace GamingBackend.Shared.Common.Exceptions;

public abstract class AppException : Exception
{
    protected AppException(string message) : base(message) { }
}

public class NotFoundException : AppException
{
    public NotFoundException(string message) : base(message) { }
}

public class ValidationAppException : AppException
{
    public List<string> Errors { get; }

    public ValidationAppException(string message, List<string>? errors = null) : base(message)
    {
        Errors = errors ?? new List<string> { message };
    }
}

public class UnauthorizedAppException : AppException
{
    public UnauthorizedAppException(string message) : base(message) { }
}

public class ConflictException : AppException
{
    public ConflictException(string message) : base(message) { }
}

public class ForbiddenAppException : AppException
{
    public ForbiddenAppException(string message) : base(message) { }
}
