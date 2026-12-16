# Feature access for externally licensed JetBrains plugins

This TypeScript sample puts Subscrio behind a plugin vendor's trusted API. It resolves a boolean `code-review` feature and numeric `monthly-review-limit` for a customer, then checks them before accepting plugin work. The plugin vendor remains responsible for payment, license validation, identity, and its own support policy.

## Requirements

- Node.js 22 or later
- npm
- An existing development PostgreSQL database for a real Subscrio-backed run; this sample never creates or initializes a database
- A Subscrio catalog with product `ide-assistant`, boolean feature `code-review`, and integer feature `monthly-review-limit`
- A server-side mapping from a validated plugin license/account to a Subscrio customer key

## Run the isolated tests

```bash
npm ci
npm test
```

Tests use an in-memory `FeatureChecker`; they do not connect to PostgreSQL or call Subscrio's database. To run the server with real Subscrio data, set `DATABASE_URL`, `SUBSCRIO_PRODUCT_KEY`, and a local demo token in your shell before `npm run dev`. Point it only at an existing development database. Create the Subscrio catalog and assign a customer before requesting feature access. Do not use the demo token or in-memory usage counter in production.

## API

- `GET /api/features` resolves the mapped customer's feature and limit.
- `POST /api/code-review` demonstrates an access check before work begins.

The demo resolver only recognizes one configured bearer token and maps it to a fixed sample key. Replace it with your real license validation or authenticated account service. Never accept a Subscrio customer key from the plugin as proof of identity. The sample counter is intentionally in memory and resets on UTC calendar-month boundaries; enforce production limits in persistent storage with an atomic transaction or equivalent concurrency control, and align the usage window to the period you sell.

## Responsibility split

- Your vendor system collects payment and validates licenses or accounts.
- Your trusted backend maps verified identity to the stable Subscrio customer key.
- Subscrio resolves the customer's configured feature values and exceptions.
- Your API authenticates requests, enforces its limits, and performs the protected operation.
- The IDE plugin calls your API and presents its response; it does not contain a Subscrio secret.

This sample does not implement JetBrains Marketplace checkout, plugin signing, license-key generation, or a full IntelliJ plugin UI. Those belong to the vendor's chosen licensing flow and the JetBrains plugin project. The backend and unit tests are the runnable portion provided here.
