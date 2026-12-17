# Subscrio samples

Runnable C# and TypeScript examples for Subscrio how-to articles.

Start with the [ASP.NET Core feature-entitlement example](examples/feature-entitlements-aspnet-core). It includes SQL Server LocalDB setup and an executable check of the real HTTP endpoint. The [sample index](samples.json) tracks ready examples and the remaining planned articles.

For Node.js, run the [TypeScript feature-entitlement example](examples/feature-entitlements-typescript). It demonstrates boolean access checks, numeric allowances, and text-based support routing against PostgreSQL.

## Repository layout

Each article gets its own folder under `examples/`, named for the implementation it teaches and the language or framework it uses. Most examples will be small .NET console or TypeScript Node applications. Samples that demonstrate an HTTP boundary include a minimal server; the Stripe renewal example includes the webhook endpoints it needs.

C# examples use Microsoft SQL Server LocalDB on Windows. TypeScript examples use PostgreSQL. Each sample documents its own prerequisites and connection setup.

```text
examples/
  feature-entitlements-aspnet-core/
  feature-entitlements-typescript/
  ...
  stripe-subscription-renewals/
    dotnet/
    typescript/
```

These paths are reserved in the index and will be created as their samples are implemented. Each sample will include its own README, complete source, dependency declarations, configuration example, verification commands, and expected output. Samples must run from a clone of this repository without private workspace dependencies.

There are 33 single-language article samples and one Stripe renewal article with both languages: 34 article folders and 35 runnable applications when the series is complete.

## Start here

Choose an entry marked `ready` in [samples.json](samples.json), open its folder, and follow that folder's README. Each README will identify the matching article and the versions tested. Until an entry is ready, its folder may not exist.

See [CONTRIBUTING.md](CONTRIBUTING.md) for sample requirements.

## Subscrio

- [Subscrio website](https://subscrio.com)
- [Documentation](https://docs.subscrio.com)
- [TypeScript library](https://github.com/subscrio/subscrio-typescript)
- [.NET library](https://github.com/subscrio/subscrio-dotnet)

## License

MIT. See [LICENSE](LICENSE).

## More runnable examples

- [Check paid feature access in Fastify](examples/fastify-feature-access). A typed Fastify plugin checks a Subscrio boolean feature before a route and reads a customer's numeric plan limit.
- [Replace hardcoded plan checks in C#](examples/replace-hardcoded-plan-checks-csharp). A new plan name keeps its purchased CSV export access.
- [Keep feature access stable when Stripe prices change](examples/stripe-price-id-feature-access). Two Stripe Price IDs map to one plan, while the Next.js and ASP.NET Core endpoints check the same feature key.
- [Enforce feature access in TypeScript](examples/server-side-feature-gating-typescript). Direct HTTP requests receive the correct publication decision.
- [Transition a C# trial to read-only access](examples/trial-to-free-subscriptions-csharp). An explicit lifecycle job replaces an expired trial.
- [Add feature access to a .NET Aspire starter app](examples/aspire-feature-access). A Blazor app calls a protected API that checks a toggle, a numeric limit, and a customer-specific override.
- [Add plan features and report limits to Vercel Academy's subscription store](examples/vercel-subscription-store-feature-access). A server-side TypeScript helper checks the Subscrio feature and numeric allowance before reserving usage.

## Quotas, credits, and purchases

The ready entries in [samples.json](samples.json) now include monthly quotas, billing-period metering, monthly credit grants, shared wallets, timed overrides, subscription composition, whole-app one-time purchases, and prepaid jobs. Each points to its dedicated runnable folder.

The [Stripe renewal examples](examples/stripe-subscription-renewals) include passing C# and TypeScript runners with sandbox lifecycle fixtures. The website article examples include [scheduled activation](examples/scheduled-subscription-activation-typescript), [feature bundles](examples/subscription-feature-bundles-typescript), and [capacity packs](examples/subscription-capacity-packs-csharp).
