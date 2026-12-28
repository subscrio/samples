# React Router feature access with Subscrio

This React Router 8 framework-mode sample resolves a signed test session in route middleware. A server loader displays the customer’s export allowance and an action checks the Subscrio toggle and batch limit before returning a decision.

## Run the checks

Use Node.js 24 and npm.

~~~sh
npm ci
npm run typecheck
npm run build
node scripts/http-test.mjs
~~~

The HTTP checks start the production server on port 18987 with a fake feature reader. They cover missing and forged sessions, disabled access, an allowed batch, an over-limit batch and a customer override.

## Connect the SDK

Set DATABASE_URL to an existing PostgreSQL database with the Subscrio schema. Set SUBSCRIO_PRODUCT, SUBSCRIO_EXPORT_FEATURE and SUBSCRIO_BATCH_LIMIT to the product, toggle and integer feature keys. Configure a customer subscription and an optional override in your catalog. Set SAMPLE_KEY_PREFIX to the prefix of the sample customer keys.

The signed demo cookie uses DEMO_SESSION_SECRET, at least 32 characters. Replace the demo identity lookup with your verified session and organization membership lookup before deploying. Never enable FEATURE_READER=fixture in production.

The action returns a decision. Add resource ownership checks and the actual export operation in your application. A per-request batch limit does not reserve shared usage.
