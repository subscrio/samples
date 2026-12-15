import { OverrideType, Subscrio } from "subscrio";

const connectionString = process.env.DATABASE_URL;
const subscriptionKey = process.env.SUBSCRIPTION_KEY;
const limit = process.env.CUSTOM_REPORT_LIMIT;
if (!connectionString || !subscriptionKey || !limit) throw new Error("Set DATABASE_URL, SUBSCRIPTION_KEY, and CUSTOM_REPORT_LIMIT.");
if (!/^paddle-sub_/.test(subscriptionKey)) throw new Error("SUBSCRIPTION_KEY must be the stable key created by the webhook sync.");
if (!/^\d+$/.test(limit)) throw new Error("CUSTOM_REPORT_LIMIT must be a non-negative integer.");
const app = new Subscrio({ database: { connectionString } });
try {
  await app.subscriptions.addFeatureOverride(subscriptionKey, "saved-report-limit", limit, OverrideType.Permanent);
  console.log(`Set saved-report-limit=${limit} on ${subscriptionKey}.`);
} finally {
  await app.close();
}
