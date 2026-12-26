import type { Subscrio } from "subscrio";

export interface Checker {
  isEnabledForCustomer(customer: string, product: string, feature: string): Promise<boolean>;
  getValueForCustomer(customer: string, product: string, feature: string, fallback: number): Promise<number | null>;
}

export function featureAccess(checker: Checker, product: string) {
  return {
    enabled: (customer: string, feature: string) =>
      checker.isEnabledForCustomer(customer, product, feature),
    async limit(customer: string, feature: string) {
      const value = (await checker.getValueForCustomer(customer, product, feature, 0)) ?? 0;
      if (!Number.isSafeInteger(value) || value < 0) throw new Error("Invalid feature limit");
      return value;
    }
  };
}

export type FeatureAccess = ReturnType<typeof featureAccess>;
export function subscrioAccess(subscrio: Subscrio, product: string): FeatureAccess {
  return featureAccess(subscrio.featureChecker, product);
}

