using System.ComponentModel.DataAnnotations;
using GamingBackend.Modules.Cricket.Application.Dtos;

namespace GamingBackend.Cricket.Tests;

public class RequestValidationTests
{
    private static List<string?> Problems(object request)
    {
        var results = new List<ValidationResult>();
        Validator.TryValidateObject(request, new ValidationContext(request), results, validateAllProperties: true);
        return results.Select(r => r.ErrorMessage).ToList();
    }

    [Fact]
    public void AnEmptyEntryInAPlayerListIsRefused()
    {
        const string expected = "The player list has an empty entry.";
        Assert.Equal(expected, Assert.Single(Problems(new SaveMatchPlayersRequest { Players = { new(), null! } })));
        Assert.Equal(expected, Assert.Single(Problems(new SaveResultRequest { Players = { new(), null! } })));
    }

    [Fact]
    public void AnEmptyOrFilledPlayerListIsAccepted()
    {
        Assert.Empty(Problems(new SaveMatchPlayersRequest()));
        Assert.Empty(Problems(new SaveResultRequest { Players = { new(), new() } }));
    }
}
