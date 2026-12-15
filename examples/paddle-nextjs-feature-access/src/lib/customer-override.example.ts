import { OverrideType, type Subscrio } from "subscrio";

// Run only in a trusted administrative script after verifying the customer's agreement.
export async function setNegotiatedReportLimit(app: Subscrio, paddleSubscriptionId: string, limit: number) {
  if (!Number.isSafeInteger(limit) || limit < 0) throw new Error("limit must be a non-negative integer");
  await app.subscriptions.addFeatureOverride(`paddle-${paddleSubscriptionId}`, "saved-report-limit", String(limit), OverrideType.Permanent);
}
