import { Subscrio } from "subscrio";
let sdk: Subscrio | undefined;
export async function featureValues(customer: string) {
  if (process.env.FEATURE_READER === "fixture") {
    return { enabled: customer === "team" || customer === "pilot", limit: customer === "pilot" ? 5 : 3 };
  }
  if (!process.env.DATABASE_URL) throw new Error("Set DATABASE_URL");
  sdk ??= new Subscrio({ database: { connectionString: process.env.DATABASE_URL } });
  const product = process.env.SUBSCRIO_PRODUCT;
  const toggle = process.env.SUBSCRIO_EXPORT_FEATURE;
  const cap = process.env.SUBSCRIO_BATCH_LIMIT;
  if (!product || !toggle || !cap) throw new Error("Set the Subscrio product and feature keys");
  const enabled = await sdk.featureChecker.isEnabledForCustomer(customer, product, toggle);
  const limit = await sdk.featureChecker.getValueForCustomer(customer, product, cap, 0) ?? 0;
  if (!Number.isSafeInteger(limit) || limit < 0) throw new Error("Invalid batch limit");
  return { enabled, limit };
}
