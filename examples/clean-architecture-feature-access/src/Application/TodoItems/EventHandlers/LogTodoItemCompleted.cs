using clean_architecture_feature_access.Domain.Events;
using Microsoft.Extensions.Logging;

namespace clean_architecture_feature_access.Application.TodoItems.EventHandlers;

public class LogTodoItemCompleted : INotificationHandler<TodoItemCompletedEvent>
{
    private readonly ILogger<LogTodoItemCompleted> _logger;

    public LogTodoItemCompleted(ILogger<LogTodoItemCompleted> logger)
    {
        _logger = logger;
    }

    public Task Handle(TodoItemCompletedEvent notification, CancellationToken cancellationToken)
    {
        _logger.LogInformation("clean_architecture_feature_access Domain Event: {DomainEvent}", notification.GetType().Name);

        return Task.CompletedTask;
    }
}
