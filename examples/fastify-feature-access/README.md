# Check paid feature access in Fastify with Subscrio

This TypeScript sample adds a Fastify plugin that reads boolean access and numeric limits from Subscrio. The export route checks the customer's feature in a `preHandler`; the saved-report route reads a numeric plan value and applies it to application-owned records.

## Requirements

- Node.js 22 or later
- npm

The tests use a small in-memory `FeatureChecker` so you can run them without PostgreSQL or external credentials. The production wiring example accepts a real `Subscrio` instance; the sample does not create or modify a database.

## Run it

```bash
npm ci
npm test
npm run demo
```

The test suite checks the unauthenticated path, denied and allowed feature access, and the exact numeric limit boundary. The demo prints the same outcomes. Its bearer-token authenticator and feature data are test doubles only. Replace them with your verified session or token validation and the actual customer's Subscrio data before exposing these routes.

## Connect a real Subscrio instance

The application that owns its database connection can register the plugin with Subscrio's feature checker:

```typescript
const subscrio = new Subscrio({
  database: { connectionString: process.env.DATABASE_URL! }
});

app.register(featureAccessPlugin, {
  featureChecker: subscrio.featureChecker,
  productKey: 'reportdesk'
});
```

Create the `reportdesk` product, associate the `data-export` toggle and `saved-report-limit` numeric feature, set their values on your plans, and assign the authenticated customer to the appropriate subscription or agreement. The `production-wiring.ts` file contains the type-checked adapter.

## What the sample does not provide

- Authentication, payment processing, and customer-to-session mapping remain application responsibilities.
- The export handler records that work was accepted; it does not generate or deliver a file.
- The report counter is in memory. A production app must read and update its own persistent report records. If concurrent requests can reach a numeric boundary together, enforce the count-and-create decision atomically in that store.
- The fake checker keeps tests isolated; it does not test Subscrio's PostgreSQL persistence layer.
