import "reflect-metadata";
import assert from "node:assert/strict";
import { test } from "node:test";
import { Test } from "@nestjs/testing";
import { featureAccess, type Checker } from "../src/access.js";
import { FeatureModule } from "../src/feature.module.js";

test("HTTP guards and numeric limits use the authenticated customer", async () => {
  const checker: Checker = {
    async isEnabledForCustomer(customer, _product, feature) {
      if (customer === "broken") throw new Error("Lookup unavailable");
      return feature === "report-export" && ["team", "pilot"].includes(customer);
    },
    async getValueForCustomer(customer, _product, feature, fallback) {
      if (feature !== "saved-report-limit") return fallback;
      return customer === "pilot" ? 2 : 1;
    }
  };
  const module = await Test.createTestingModule({
    imports: [FeatureModule.register(featureAccess(checker, "reportdesk"), async header => {
      if (header === "Bearer team") return "team";
      if (header === "Bearer starter") return "starter";
      if (header === "Bearer pilot") return "pilot";
      if (header === "Bearer broken") return "broken";
      return null;
    })]
  }).compile();
  const app = module.createNestApplication({ logger: false });
  await app.listen(0, "127.0.0.1");
  const url = await app.getUrl();
  const call = (path: string, who?: string, method = "GET") =>
    fetch(url + path, { method, headers: who ? { authorization: "Bearer " + who } : {} });
  try {
    assert.equal((await call("/reports/export")).status, 401);
    const denied = await call("/reports/export", "starter");
    assert.equal(denied.status, 403);
    assert.equal((await denied.json()).code, "feature_not_included");
    assert.deepEqual(await (await call("/reports/export", "team")).json(), { customer: "team", format: "csv" });
    assert.equal((await call("/reports/export", "pilot")).status, 200);
    assert.equal((await call("/reports/export", "broken")).status, 500);
    assert.equal((await call("/reports", "pilot", "POST")).status, 201);
    assert.equal((await call("/reports", "pilot", "POST")).status, 201);
    const full = await call("/reports", "pilot", "POST");
    assert.equal(full.status, 403);
    assert.equal((await full.json()).code, "report_limit_reached");
  } finally {
    await app.close();
  }
});


