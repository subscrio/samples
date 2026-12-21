using System.Text;
using clean_architecture_feature_access.Application.Common.Exceptions;
using clean_architecture_feature_access.Application.Common.Interfaces;

namespace clean_architecture_feature_access.Application.TodoLists.Queries.ExportTodoLists;

public sealed record ExportTodoListsQuery : IRequest<string>;

public sealed class ExportTodoListsQueryHandler(
    IApplicationDbContext context,
    IFeatureAccess featureAccess,
    IUser currentUser) : IRequestHandler<ExportTodoListsQuery, string>
{
    private const string ProductKey = "clean-architecture-feature-access";
    private const string FeatureKey = "csv-export";

    public async Task<string> Handle(ExportTodoListsQuery request, CancellationToken cancellationToken)
    {
        var customerKey = currentUser.Id;
        if (string.IsNullOrWhiteSpace(customerKey))
        {
            throw new ForbiddenAccessException();
        }

        var isExportEnabled = await featureAccess.IsEnabledForCustomerAsync(
            customerKey,
            ProductKey,
            FeatureKey);

        if (!isExportEnabled)
        {
            throw new ForbiddenAccessException();
        }

        var lists = await context.TodoLists
            .AsNoTracking()
            .OrderBy(list => list.Title)
            .Select(list => new { list.Title, list.Colour })
            .ToListAsync(cancellationToken);

        var csv = new StringBuilder("Title,Colour\r\n");
        foreach (var list in lists)
        {
            csv.Append(Escape(list.Title));
            csv.Append(',');
            csv.Append(Escape(list.Colour.ToString()));
            csv.Append("\r\n");
        }

        return csv.ToString();
    }

    private static string Escape(string? value) =>
        $"\"{(value ?? string.Empty).Replace("\"", "\"\"", StringComparison.Ordinal)}\"";
}
