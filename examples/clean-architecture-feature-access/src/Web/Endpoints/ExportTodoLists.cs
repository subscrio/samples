using System.Text;
using clean_architecture_feature_access.Application.TodoLists.Queries.ExportTodoLists;
using Microsoft.AspNetCore.Http.HttpResults;

namespace clean_architecture_feature_access.Web.Endpoints;

public static class ExportTodoLists
{
    public static async Task<FileContentHttpResult> Export(ISender sender)
    {
        var csv = await sender.Send(new ExportTodoListsQuery());
        return TypedResults.File(
            Encoding.UTF8.GetBytes(csv),
            "text/csv; charset=utf-8",
            "todo-lists.csv");
    }
}
