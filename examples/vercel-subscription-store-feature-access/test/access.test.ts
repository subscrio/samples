import assert from "node:assert/strict";
import test from "node:test";
import { requestReportExport, type FeatureChecker, type UsageStore } from "../src/access.js";

function fixture(options: { enabled?: boolean; limit?: number } = {}) {
  let used = 0;
  const checker: FeatureChecker = {
    async isEnabledForCustomer(customerKey: string, productKey: string, featureKey: string) {
      assert.equal(customerKey, "supabase-user-42");
      assert.equal(productKey, "storefront");
      assert.equal(featureKey, "report-export");
      return options.enabled ?? true;
    },
    async getValueForCustomer<T = string>(customerKey: string, productKey: string, featureKey: string, fallback?: T) {
      assert.equal(customerKey, "supabase-user-42");
      assert.equal(productKey, "storefront");
      assert.equal(featureKey, "monthly-report-limit");
      return (options.limit ?? fallback) as T;
    },
  };
  const usage: UsageStore = {
    async reserveReport(_customerKey, limit) {
      if (used >= limit) return { accepted: false, used };
      used += 1;
      return { accepted: true, used };
    },
  };
  return { checker, usage };
}

test("denies exports when the customer's resolved feature is off", async () => {
  const { checker, usage } = fixture({ enabled: false, limit: 10 });
  assert.deepEqual(await requestReportExport(checker, usage, "storefront", "supabase-user-42"), {
    status: "feature_not_included",
  });
});

test("allows only the Subscrio-resolved monthly limit", async () => {
  const { checker, usage } = fixture({ enabled: true, limit: 2 });
  assert.deepEqual(await requestReportExport(checker, usage, "storefront", "supabase-user-42"), {
    status: "allowed", monthlyLimit: 2, used: 1,
  });
  assert.deepEqual(await requestReportExport(checker, usage, "storefront", "supabase-user-42"), {
    status: "allowed", monthlyLimit: 2, used: 2,
  });
  assert.deepEqual(await requestReportExport(checker, usage, "storefront", "supabase-user-42"), {
    status: "monthly_limit_reached", monthlyLimit: 2, used: 2,
  });
});

test("fails closed for a missing numeric value", async () => {
  const checker: FeatureChecker = {
    async isEnabledForCustomer() { return true; },
    async getValueForCustomer() { return null; },
  };
  const usage: UsageStore = { async reserveReport(_key, limit) { return { accepted: limit > 0, used: 0 }; } };
  assert.deepEqual(await requestReportExport(checker, usage, "storefront", "supabase-user-42"), {
    status: "monthly_limit_reached", monthlyLimit: 0, used: 0,
  });
});

test("rejects invalid numeric feature values", async () => {
  const { checker, usage } = fixture({ enabled: true, limit: -1 });
  await assert.rejects(requestReportExport(checker, usage, "storefront", "supabase-user-42"), /non-negative integer/);
});
