# Paddle Billing + Subscrio feature access in Next.js

A complete, minimal Next.js App Router sample that extends PaddleHQ's Next.js starter pattern. The sample keeps Paddle as payment and subscription lifecycle authority, uses Supabase Auth to identify the signed-in account, and uses Subscrio to resolve plan features and limits at an application API boundary.

## Requirements

- Node.js 20.19 or later
- PostgreSQL database already provisioned for development (this sample does not create a database)
- Paddle sandbox account and notification destination
- Supabase project with the same authentication cookie integration as the Paddle starter
- Subscrio catalog: product `studio`, feature `data-export` (boolean), feature `saved-report-limit` (number), plans and billing cycles

## Configure

Copy `.env.example` to `.env.local`, fill in the existing development database, Paddle sandbox, and Supabase values. `PADDLE_PRICE_TO_CYCLE_JSON` maps each Paddle price ID to the matching Subscrio billing-cycle key. Configure Paddle notifications for the public webhook route and copy its destination secret. Do not use production credentials for the sample.

## Run

```bash
npm ci
npm test
npm run build
npm run dev
```

Sign in through the existing Supabase auth flow before using checkout. The browser can request a plan by a public plan alias; the server chooses the Paddle price and sets `subscrioCustomerKey` from the verified Supabase user ID. The browser cannot select another customer. After Paddle confirms the purchase, the signed webhook fetches current subscription state and syncs it into Subscrio.

## What is demonstrated

- Server-created Paddle transactions with server-set user metadata.
- Raw-body Paddle signature verification.
- Webhook-driven reconciliation from Paddle's canonical subscription API response, so late and repeated notifications do not roll an account back to an older event payload.
- Stable Subscrio subscription keys derived from Paddle subscription IDs.
- Explicit access policy: active/trialing access ends at the current period end, or earlier at a scheduled cancellation or pause; past-due, canceled, and paused subscriptions fail closed immediately. Teams may choose a grace period, but should encode it deliberately. The mapping supports one recurring Paddle price per subscription.
- Authentication before feature checks; boolean and numeric checks before the protected operation.

The tests exercise the state mapping in isolation. They do not claim a live Paddle sandbox transaction or database integration was run.
