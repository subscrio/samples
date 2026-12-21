export interface FeatureReader {
  isEnabledForCustomer(customerKey: string, productKey: string, featureKey: string): Promise<boolean>;
  getValueForCustomer(customerKey: string, productKey: string, featureKey: string, defaultValue: number): Promise<number | null>;
}

export interface FeatureAccess {
  canUse(customerKey: string, featureKey: string): Promise<boolean>;
  numericValue(customerKey: string, featureKey: string, fallback: number): Promise<number>;
}

export function createFeatureAccess(reader: FeatureReader, productKey: string): FeatureAccess {
  if (!productKey.trim()) throw new Error("productKey is required");
  return {
    canUse(customerKey, featureKey) {
      return reader.isEnabledForCustomer(customerKey, productKey, featureKey);
    },
    async numericValue(customerKey, featureKey, fallback) {
      const value = await reader.getValueForCustomer(customerKey, productKey, featureKey, fallback);
      const resolved = value ?? fallback;
      if (!Number.isFinite(resolved) || resolved < 0) {
        throw new Error("Feature value " + featureKey + " must be a non-negative number.");
      }
      return resolved;
    }
  };
}

export class AccessError extends Error {
  constructor(readonly statusCode: 401 | 403 | 409, message: string) {
    super(message);
    this.name = "AccessError";
  }
}

