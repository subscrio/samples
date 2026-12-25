import assert from "node:assert/strict";
import { test } from "node:test";
import { fixture } from "../src/fixture.js";

test("anonymous calls stop before checking access", async () => {
  await assert.rejects(fixture(null).exportReport(), { code: "UNAUTHORIZED" });
});
test("a customer without export cannot use the procedure", async () => {
  await assert.rejects(fixture("starter").exportReport(), { code: "FORBIDDEN" });
});
test("team and customer override can export", async () => {
  for (const customer of ["team", "pilot"]) {
    assert.deepEqual(await fixture(customer).exportReport(), { customer, format: "csv" });
  }
});
test("numeric allowance limits saved reports", async () => {
  const caller = fixture("pilot");
  assert.equal((await caller.saveReport({ name: "First" })).limit, 2);
  await caller.saveReport({ name: "Second" });
  await assert.rejects(caller.saveReport({ name: "Third" }), { code: "FORBIDDEN" });
});

