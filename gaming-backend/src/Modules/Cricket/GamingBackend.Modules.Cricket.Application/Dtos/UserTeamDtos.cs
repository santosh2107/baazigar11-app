using System.ComponentModel.DataAnnotations;

namespace GamingBackend.Modules.Cricket.Application.Dtos;

/// <summary>One user's fantasy team for one match. Player details come from the match's player list.</summary>
public class UserTeamDto
{
    public long[] PlayerIds { get; set; } = Array.Empty<long>();
    public long CaptainId { get; set; }
    public long ViceCaptainId { get; set; }
    public decimal TotalPoints { get; set; }
    public DateTime UpdatedAtUtc { get; set; }
}

/// <summary>Only ids are accepted. Credits, roles and points always come from the database.</summary>
public class SaveUserTeamRequest
{
    [Required(ErrorMessage = "Choose your players."), MaxLength(50, ErrorMessage = "Choose exactly 11 players.")]
    public long[] PlayerIds { get; set; } = Array.Empty<long>();
    public long CaptainId { get; set; }
    public long ViceCaptainId { get; set; }
}
