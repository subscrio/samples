import assert from "node:assert/strict";
import test from "node:test";
import { syncPaddleSubscription, type PaddleSubscriptionSnapshot, type SubscriptionAccessApi } from "../src/lib/sync-paddle-subscription.js";

function fakeApp(existing = false) {
  const calls: Array<{ name: string; input: unknown }> = [];
  const app: SubscriptionAccessApi = {
    customers: {
      async getCustomer(key) { calls.push({ name: "getCustomer", input: key }); return null; },
      async createCustomer(input) { calls.push({ name: "createCustomer", input }); return {}; }
    },
    subscriptions: {
      async getSubscription(key) { calls.push({ name: "getSubscription", input: key }); return existing ? {} : null; },
      async createSubscription(input) { calls.push({ name: "createSubscription", input }); return {}; },
      async updateSubscription(key, input) { calls.push({ name: "updateSubscription", input: { key, ...input } }); return {}; }
    }
  };
  return { app, calls };
}

const base: PaddleSubscriptionSnapshot = {
  id: "sub_123", status: "active", customerId: "ctm_123",
  customData: { subscrioCustomerKey: "auth-user-123" },
  items: [{ price: { id: "pri_team_monthly" } }],
  currentBillingPeriod: { startsAt: "2026-12-01T00:00:00Z", endsAt: "2027-01-01T00:00:00Z" }
};

test("creates one Subscrio subscription from the current Paddle snapshot", async () => {
  const { app, calls } = fakeApp();
  const result = await syncPaddleSubscription(base, app, { pri_team_monthly: "team-monthly" });
  assert.equal(result.customerKey, "auth-user-123");
  assert.equal(result.billingCycleKey, "team-monthly");
  assert.equal(calls.filter((call) => call.name === "createSubscription").length, 1);
  assert.equal((calls.find((call) => call.name === "createSubscription")?.input as { key: string }).key, "paddle-sub_123");
});

test("updates the stable Subscrio key when Paddle reports a plan change", async () => {
  const { app, calls } = fakeApp(true);
  const result = await syncPaddleSubscription({ ...base, items: [{ price: { id: "pri_pro_monthly" } }] }, app, { pri_pro_monthly: "pro-monthly" });
  assert.equal(result.billingCycleKey, "pro-monthly");
  assert.equal(calls.some((call) => call.name === "updateSubscription"), true);
});

test("uses Paddle's scheduled cancellation time when present", async () => {
  const { app } = fakeApp();
  const result = await syncPaddleSubscription({ ...base, scheduledChange: { action: "cancel", effectiveAt: "2026-12-20T00:00:00Z" } }, app, { pri_team_monthly: "team-monthly" });
  assert.equal(result.expiresAt, "2026-12-20T00:00:00Z");
});

test("fails closed for past-due subscriptions", async () => {
  const { app } = fakeApp();
  const result = await syncPaddleSubscription({ ...base, status: "past_due" }, app, { pri_team_monthly: "team-monthly" }, () => new Date("2026-12-15T15:00:00Z"));
  assert.equal(result.expiresAt, "2026-12-15T15:00:00.000Z");
});

test("fails closed when Paddle pauses the subscription", async () => {
  const { app } = fakeApp();
  const result = await syncPaddleSubscription({ ...base, status: "paused", currentBillingPeriod: null }, app, { pri_team_monthly: "team-monthly" }, () => new Date("2026-12-15T15:00:00Z"));
  assert.equal(result.expiresAt, "2026-12-15T15:00:00.000Z");
});

test("uses the scheduled pause time while the subscription remains active", async () => {
  const { app } = fakeApp();
  const result = await syncPaddleSubscription({ ...base, scheduledChange: { action: "pause", effectiveAt: "2026-12-20T00:00:00Z" } }, app, { pri_team_monthly: "team-monthly" });
  assert.equal(result.expiresAt, "2026-12-20T00:00:00Z");
});

test("rejects subscriptions with more than one Paddle price", async () => {
  const { app } = fakeApp();
  await assert.rejects(syncPaddleSubscription({ ...base, items: [...base.items, ...base.items] }, app, { pri_team_monthly: "team-monthly" }), /one recurring Paddle price/);
});
