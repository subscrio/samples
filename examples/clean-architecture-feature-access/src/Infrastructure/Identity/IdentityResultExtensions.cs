using clean_architecture_feature_access.Application.Common.Models;
using Microsoft.AspNetCore.Identity;

namespace clean_architecture_feature_access.Infrastructure.Identity;

public static class IdentityResultExtensions
{
    public static Result ToApplicationResult(this IdentityResult result)
    {
        return result.Succeeded
            ? Result.Success()
            : Result.Failure(result.Errors.Select(e => e.Description));
    }
}
