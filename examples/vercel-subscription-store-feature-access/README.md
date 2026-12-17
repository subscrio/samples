# Add plan feature values to Vercel Academy's subscription store

This companion example shows how to replace a broad “has an active subscription” check with Subscrio's resolved `report-export` feature and `monthly-report-limit` value. The tested portion is a server-side TypeScript access service and its boundary tests; it is not a complete fork of Vercel Academy's course project.

## Versions tested

- Node.js 22 or later
- Subscrio TypeScript 0.5.0
- TypeScript 6.0.2
- tsx 4.23.12

The course currently describes Next.js 16 and React 19. The helper is framework-independent TypeScript and is designed to be called from a Next.js server route or Server Action. No Vercel, Supabase, Stripe, or PostgreSQL credentials are needed for these tests.

## Run the checks

From this directory:

```bash
npm ci
npm test
```

The tests type-check the real Subscrio SDK adapter contract and exercise allow, deny, missing limit, invalid limit, and limit-reached behavior with a fake `FeatureChecker` and atomic usage-store contract. They do not connect to Subscrio's database, Supabase, or Stripe.

## Connect the helper to the Subscrio client

In a server-only module, create the client from server configuration and pass its `featureChecker` to `requestReportExport`:

```ts
import { requestReportExport } from "./access.js";
import { getSubscrio } from "./subscrio.js";

const decision = await requestReportExport(
  getSubscrio().featureChecker,
  usageStore,
  "storefront",
  authenticatedUser.id,
);
```

`authenticatedUser.id` must come from the verified Supabase server session, never from a submitted form field or query parameter. `usageStore` must reserve capacity atomically in persistent storage. The in-memory store in tests demonstrates the contract only; it is not safe for concurrent production requests.

## Catalog expected by the helper

Create a `storefront` product and associate two features:

- `report-export`: boolean, false by default.
- `monthly-report-limit`: numeric, 0 by default.

Give the paid plan `report-export=true` and an appropriate integer limit, then assign the billing cycle to the customer through your trusted billing synchronization. An active customer override can change the resolved limit for a negotiated exception. Use `featureChecker.isEnabledForCustomer()` and `getValueForCustomer()` at the server boundary as shown; do not encode Stripe price IDs or plan names into client-side checks.

## Responsibilities

- Supabase verifies the signed-in user. Your server maps that identity to the stable Subscrio customer key.
- Stripe remains responsible for checkout and subscription status. After verifying a Stripe webhook, reconcile from the current subscription state and update Subscrio through a server-side synchronization path.
- Subscrio resolves the feature and limit from the customer's current plan and overrides.
- Your application records and atomically reserves report usage, then performs the export only after a successful reservation.
- The client may show an upgrade message, but it cannot authorize the export.

The sample does not implement the course's checkout, Supabase session setup, Stripe webhook, catalog seeding, or a production usage table. Those integrations depend on the application's existing starter code and must be wired and tested in its environment.
