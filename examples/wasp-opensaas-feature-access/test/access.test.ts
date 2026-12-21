import assert from "node:assert/strict";
import test from "node:test";
import { createFeatureAccess, AccessError, type FeatureReader } from "../src/entitlements.js";
import { createReport, exportReports, type ReportStore } from "../src/opensaas-operations.js";

const values = new Map<string, number>([
  ["free:saved-report-limit", 1], ["pro:saved-report-limit", 10],
  ["free:report-export", 0], ["pro:report-export", 1],
  ["override-user:saved-report-limit", 3]
]);
const calls: string[] = [];
const reader: FeatureReader = {
  async isEnabledForCustomer(customer, product, feature) {
    calls.push("toggle:" + customer + ":" + product + ":" + feature);
    return values.get(customer + ":" + feature) === 1;
  },
  async getValueForCustomer(customer, product, feature, fallback) {
    calls.push("number:" + customer + ":" + product + ":" + feature);
    return values.get(customer + ":" + feature) ?? fallback;
  }
};
const access = createFeatureAccess(reader, "open-saas-demo");
const state = new Map<string, string[]>();
const reports: ReportStore = {
  async listForUser(userId) { return state.get(userId) ?? []; },
  async countForUser(userId) { return (state.get(userId) ?? []).length; },
  async createForUser(userId) {
    const list = state.get(userId) ?? [];
    const id = "report-" + (list.length + 1);
    state.set(userId, [...list, id]);
    return id;
  }
};

test("unauthenticated operation fails before feature lookup", async () => {
  calls.length = 0;
  await assert.rejects(() => exportReports({ user: null }, access, reports), (error: unknown) =>
    error instanceof AccessError && error.statusCode === 401);
  assert.equal(calls.length, 0);
});

test("denies export when the customer lacks the feature", async () => {
  await assert.rejects(() => exportReports({ user: { id: "free" } }, access, reports), (error: unknown) =>
    error instanceof AccessError && error.statusCode === 403);
});

test("allows export for an entitled customer", async () => {
  state.set("pro", ["r1"]);
  assert.deepEqual(await exportReports({ user: { id: "pro" } }, access, reports), ["r1"]);
});

test("numeric plan limit and customer override both apply", async () => {
  const free = { user: { id: "free" } };
  await createReport(free, access, reports);
  await assert.rejects(() => createReport(free, access, reports), (error: unknown) =>
    error instanceof AccessError && error.statusCode === 409);
  const override = { user: { id: "override-user" } };
  await createReport(override, access, reports);
  await createReport(override, access, reports);
  await createReport(override, access, reports);
  await assert.rejects(() => createReport(override, access, reports), (error: unknown) =>
    error instanceof AccessError && error.statusCode === 409);
});

