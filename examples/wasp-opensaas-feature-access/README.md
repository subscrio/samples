# Wasp Open SaaS feature-access sample

A runnable TypeScript sample for the server-side entitlement boundary used by Open SaaS. It tests the decision and operation logic with a fake feature reader; it does not start Wasp, Stripe, or a Subscrio database.

## Requirements and checks

- Node.js 22+
- Subscrio TypeScript client 0.5.0 (used only by the server adapter)
- TypeScript 6.0.2
- Tests require no credentials or database.

    npm ci
    npm test

## Wasp integration

In an Open SaaS Wasp action, reject a missing user, derive the customer key from authenticated server context, and check access before reading data:

    import { HttpError } from "wasp/server";
    import { featureAccess } from "./subscrio-client";

    export const exportReports = async (_args, context) => {
      if (!context.user) throw new HttpError(401, "Sign in to continue.");

      const customerKey = context.user.id;
      const allowed = await featureAccess.canUse(customerKey, "report-export");
      if (!allowed) throw new HttpError(403, "Report export is not included.");

      return context.entities.Report.findMany({
        where: { userId: context.user.id },
        select: { id: true, title: true }
      });
    };

Declare Report as an entity on the Wasp action so it is injected into context. The user ID is derived from authenticated server state. Do not accept a customer ID, plan, or payment state from the browser.

Create the Subscrio client once in server-only code. Set SUBSCRIO_DATABASE_URL to an existing Subscrio database and configure the product key to the product in your catalog. This sample does not create or migrate the database.

## Billing boundary

Keep Open SaaS as the payment and customer-portal layer. After its verified payment event handling confirms a subscription or one-time purchase, project the result into the Subscrio customer and plan/feature values through one idempotent server-side sync path. Deduplicate provider events in your application store; do not trust client callbacks. A one-time purchase may change a customer-specific feature value or allowance, but the application's durable usage counter remains its responsibility.

This sample deliberately does not implement an Open SaaS payment webhook or claim provider synchronization has been tested. Provider lifecycle and retries depend on the chosen payment processor and should be covered by the app's webhook tests.

## What is covered

- unauthenticated operation fails before feature lookup;
- boolean feature allow and deny use authenticated customer context;
- numeric allowance is checked before a report is created;
- an individual customer override is exercised;
- the sample uses an in-memory store, not a database-safe atomic quota reservation.

