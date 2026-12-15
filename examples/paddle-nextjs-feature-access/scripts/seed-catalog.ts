import { Subscrio } from "subscrio";

const connectionString = process.env.DATABASE_URL;
const teamPriceId = process.env.PADDLE_TEAM_PRICE_ID;
if (!connectionString || !teamPriceId) throw new Error("Set DATABASE_URL and PADDLE_TEAM_PRICE_ID first.");
const app = new Subscrio({ database: { connectionString } });

try {
  if (await app.verifySchema() === null) await app.installSchema();
  if (!await app.products.getProduct("studio")) await app.products.createProduct({ key: "studio", displayName: "Studio" });
  for (const feature of [
    { key: "data-export", displayName: "Data export", valueType: "toggle", defaultValue: "false" },
    { key: "saved-report-limit", displayName: "Saved report limit", valueType: "numeric", defaultValue: "0" },
  ] as const) {
    if (!await app.features.getFeature(feature.key)) await app.features.createFeature(feature);
    await app.products.associateFeature("studio", feature.key);
  }
  for (const plan of [
    { key: "studio-free", displayName: "Free", exports: "false", limit: "1" },
    { key: "studio-team", displayName: "Team", exports: "true", limit: "10" },
  ]) {
    if (!await app.plans.getPlan(plan.key)) await app.plans.createPlan({ key: plan.key, productKey: "studio", displayName: plan.displayName });
    await app.plans.setFeatureValue(plan.key, "data-export", plan.exports);
    await app.plans.setFeatureValue(plan.key, "saved-report-limit", plan.limit);
  }
  if (!await app.billingCycles.getBillingCycle("studio-team-monthly")) {
    await app.billingCycles.createBillingCycle({ key: "studio-team-monthly", planKey: "studio-team", displayName: "Team monthly", durationUnit: "months", durationValue: 1, externalProductId: teamPriceId });
  }
  console.log("Studio catalog is ready. The Team Paddle price is mapped to studio-team-monthly.");
} finally {
  await app.close();
}
