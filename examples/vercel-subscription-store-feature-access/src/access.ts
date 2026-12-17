export interface FeatureChecker {
  isEnabledForCustomer(customerKey: string, productKey: string, featureKey: string): Promise<boolean>;
  getValueForCustomer<T = string>(customerKey: string, productKey: string, featureKey: string, defaultValue?: T): Promise<T | null>;
}

export interface UsageStore {
  /** Atomically reserve one report for this customer and period. */
  reserveReport(customerKey: string, limit: number): Promise<{ accepted: boolean; used: number }>;
}

export type ExportDecision =
  | { status: "allowed"; monthlyLimit: number; used: number }
  | { status: "feature_not_included" }
  | { status: "monthly_limit_reached"; monthlyLimit: number; used: number };

export async function requestReportExport(
  checker: FeatureChecker,
  usage: UsageStore,
  productKey: string,
  customerKey: string,
): Promise<ExportDecision> {
  const [enabled, rawLimit] = await Promise.all([
    checker.isEnabledForCustomer(customerKey, productKey, "report-export"),
    checker.getValueForCustomer<number>(customerKey, productKey, "monthly-report-limit", 0),
  ]);

  if (!enabled) return { status: "feature_not_included" };
  const monthlyLimit = rawLimit ?? 0;
  if (!Number.isSafeInteger(monthlyLimit) || monthlyLimit < 0) {
    throw new Error("monthly-report-limit must resolve to a non-negative integer");
  }

  const reservation = await usage.reserveReport(customerKey, monthlyLimit);
  if (!reservation.accepted) {
    return { status: "monthly_limit_reached", monthlyLimit, used: reservation.used };
  }
  return { status: "allowed", monthlyLimit, used: reservation.used };
}
