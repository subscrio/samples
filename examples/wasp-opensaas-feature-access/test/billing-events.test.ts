import assert from "node:assert/strict";
import test from "node:test";
import { createBillingProjection, type ProjectionStore, type VerifiedPlanEvent } from "../src/billing-events.js";

class SequentialProjectionStore implements ProjectionStore {
  private readonly eventIds = new Set<string>();
  private readonly latestByCustomer = new Map<string, number>();

  async applyIfCurrent(event: VerifiedPlanEvent, apply: () => Promise<void>) {
    if (this.eventIds.has(event.eventId)) return "duplicate" as const;
    const latest = this.latestByCustomer.get(event.customerKey);
    if (latest !== undefined && event.providerOccurredAt <= latest) {
      this.eventIds.add(event.eventId);
      return "stale" as const;
    }
    await apply();
    this.eventIds.add(event.eventId);
    this.latestByCustomer.set(event.customerKey, event.providerOccurredAt);
    return "applied" as const;
  }
}

const event = (eventId: string, time: number, accessState: "active" | "inactive"): VerifiedPlanEvent => ({
  eventId, customerKey: "wasp-user-42", providerOccurredAt: time,
  planKey: accessState === "active" ? "pro" : null, accessState
});

test("duplicate verified provider delivery is projected once", async () => {
  const store = new SequentialProjectionStore();
  const applied: string[] = [];
  const project = createBillingProjection(store, async (e) => { applied.push(e.eventId); });
  assert.equal(await project(event("evt-1", 100, "active")), "applied");
  assert.equal(await project(event("evt-1", 100, "active")), "duplicate");
  assert.deepEqual(applied, ["evt-1"]);
});

test("an older event cannot roll a newer entitlement snapshot backward", async () => {
  const store = new SequentialProjectionStore();
  const applied: string[] = [];
  const project = createBillingProjection(store, async (e) => { applied.push(e.eventId); });
  assert.equal(await project(event("evt-new", 200, "inactive")), "applied");
  assert.equal(await project(event("evt-old", 100, "active")), "stale");
  assert.deepEqual(applied, ["evt-new"]);
});

