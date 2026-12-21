using clean_architecture_feature_access.Application.Common.Exceptions;
using clean_architecture_feature_access.Application.Common.Interfaces;
using clean_architecture_feature_access.Application.TodoLists.Queries.ExportTodoLists;
using Moq;
using NUnit.Framework;

namespace clean_architecture_feature_access.Application.UnitTests.TodoLists.Queries;

public class ExportTodoListsTests
{
    [Test]
    public async Task Handle_WhenCsvExportIsNotIncluded_DeniesBeforeReadingApplicationData()
    {
        var context = new Mock<IApplicationDbContext>();
        var featureAccess = new Mock<IFeatureAccess>();
        var currentUser = new Mock<IUser>();
        currentUser.Setup(user => user.Id).Returns("customer-42");
        featureAccess
            .Setup(access => access.IsEnabledForCustomerAsync(
                "customer-42",
                "clean-architecture-feature-access",
                "csv-export"))
            .ReturnsAsync(false);

        var handler = new ExportTodoListsQueryHandler(
            context.Object,
            featureAccess.Object,
            currentUser.Object);

        await Assert.ThrowsAsync<ForbiddenAccessException>(
            () => handler.Handle(new ExportTodoListsQuery(), CancellationToken.None));
        context.VerifyGet(application => application.TodoLists, Times.Never);
    }

    [Test]
    public async Task Handle_WhenNoAuthenticatedCustomer_DoesNotQuerySubscrio()
    {
        var context = new Mock<IApplicationDbContext>();
        var featureAccess = new Mock<IFeatureAccess>();
        var currentUser = new Mock<IUser>();

        var handler = new ExportTodoListsQueryHandler(
            context.Object,
            featureAccess.Object,
            currentUser.Object);

        await Assert.ThrowsAsync<ForbiddenAccessException>(
            () => handler.Handle(new ExportTodoListsQuery(), CancellationToken.None));
        featureAccess.Verify(
            access => access.IsEnabledForCustomerAsync(
                It.IsAny<string>(),
                It.IsAny<string>(),
                It.IsAny<string>()),
            Times.Never);
    }
}
