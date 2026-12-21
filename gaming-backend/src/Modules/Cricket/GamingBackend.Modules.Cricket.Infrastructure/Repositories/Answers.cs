using GamingBackend.Modules.Cricket.Application.Dtos;

namespace GamingBackend.Modules.Cricket.Infrastructure.Repositories;

internal static class Answers
{
    /// <summary>The three columns of an answer are all null when the player hasn't answered.</summary>
    public static AnswerDto? ToDto(long? teamId, string? status, int? points) => teamId is null ? null : new AnswerDto
    {
        TeamId = teamId.Value,
        Status = Enum.Parse<PredictionStatus>(status!, ignoreCase: true),
        Points = points!.Value
    };
}
