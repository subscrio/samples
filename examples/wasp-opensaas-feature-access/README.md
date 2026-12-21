# Wasp Open SaaS feature-access sample

A runnable TypeScript sample for the server-side entitlement boundary used by Open SaaS. It tests the decision and operation logic with a fake feature reader and a sequential event-store fake; it does not start Wasp, Stripe, or a Subscrio database.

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

Keep Open SaaS as the payment and customer-portal layer. Only call the projection helper after the chosen provider has verified its webhook signature. The event store contract must atomically deduplicate provider event IDs and reject snapshots older than the newest applied state. Implement that contract with a durable transaction or equivalent concurrency control in the host app; the sequential fake in this sample is only for tests.

The helper is provider-neutral and does not implement an Open SaaS webhook, provider signature validation, or database transaction. Tests cover a repeated event and a stale event so the same verified snapshot cannot apply twice or roll access backward. A one-time purchase still needs a separate verified, idempotent grant; do not turn it into a recurring subscription. A consumable credit balance remains application-owned.

