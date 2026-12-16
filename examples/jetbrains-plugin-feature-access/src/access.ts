export interface FeatureChecker {
  isEnabledForCustomer(customerKey: string, productKey: string, featureKey: string): Promise<boolean>;
  getValueForCustomer(customerKey: string, productKey: string, featureKey: string, defaultValue: number): Promise<number | null>;
}

export interface LicenseIdentity {
  customerKey: string;
}

export type LicenseResolver = (authorization: string | undefined) => Promise<LicenseIdentity | null>;

export interface AccessDecision {
  allowed: boolean;
  monthlyReviewLimit: number;
  used: number;
}

export class FeatureAccessService {
  private readonly usedByCustomer = new Map<string, number>();

  constructor(
    private readonly checker: FeatureChecker,
    private readonly productKey: string,
    private readonly now: () => Date = () => new Date(),
  ) {}

  private usageKey(customerKey: string): string {
    return `${customerKey}:${this.now().toISOString().slice(0, 7)}`;
  }

  async inspect(customerKey: string): Promise<AccessDecision> {
    const [allowed, rawLimit] = await Promise.all([
      this.checker.isEnabledForCustomer(customerKey, this.productKey, 'code-review'),
      this.checker.getValueForCustomer(customerKey, this.productKey, 'monthly-review-limit', 0),
    ]);
    const monthlyReviewLimit = rawLimit ?? 0;
    if (!Number.isSafeInteger(monthlyReviewLimit) || monthlyReviewLimit < 0) {
      throw new Error('monthly-review-limit must resolve to a non-negative integer');
    }
    return { allowed, monthlyReviewLimit, used: this.usedByCustomer.get(this.usageKey(customerKey)) ?? 0 };
  }

  async requestReview(customerKey: string): Promise<AccessDecision & { accepted: boolean }> {
    const current = await this.inspect(customerKey);
    if (!current.allowed || current.used >= current.monthlyReviewLimit) {
      return { ...current, accepted: false };
    }
    const used = current.used + 1;
    this.usedByCustomer.set(this.usageKey(customerKey), used);
    return { ...current, used, accepted: true };
  }
}
