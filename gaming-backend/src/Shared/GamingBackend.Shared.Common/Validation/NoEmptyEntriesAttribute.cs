using System.ComponentModel.DataAnnotations;

namespace GamingBackend.Shared.Common.Validation;

/// <summary>Refuses a list with an empty entry, such as [null].</summary>
[AttributeUsage(AttributeTargets.Property)]
public sealed class NoEmptyEntriesAttribute : ValidationAttribute
{
    public override bool IsValid(object? value) => value is not IEnumerable<object?> list || list.All(entry => entry is not null);
}
