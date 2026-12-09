import fp from 'fastify-plugin';
import type { FastifyPluginAsync } from 'fastify';

export interface FeatureChecker {
  isEnabledForCustomer(
    customerKey: string,
    productKey: string,
    featureKey: string
  ): Promise<boolean>;
  getValueForCustomer(
    customerKey: string,
    productKey: string,
    featureKey: string,
    defaultValue: number
  ): Promise<number | null>;
}

export interface FeatureAccess {
  isEnabledForCustomer(customerKey: string, featureKey: string): Promise<boolean>;
  getNumericValueForCustomer(customerKey: string, featureKey: string): Promise<number>;
}

export interface FeatureAccessOptions {
  featureChecker: FeatureChecker;
  productKey: string;
}

declare module 'fastify' {
  interface FastifyInstance {
    featureAccess: FeatureAccess;
  }
}

const featureAccessPlugin: FastifyPluginAsync<FeatureAccessOptions> = async (
  fastify,
  { featureChecker, productKey }
) => {
  const featureAccess: FeatureAccess = {
    isEnabledForCustomer(customerKey, featureKey) {
      return featureChecker.isEnabledForCustomer(customerKey, productKey, featureKey);
    },
    async getNumericValueForCustomer(customerKey, featureKey) {
      const value =
        (await featureChecker.getValueForCustomer(
          customerKey,
          productKey,
          featureKey,
          0
        )) ?? 0;

      if (!Number.isFinite(value) || value < 0) {
        throw new Error(`Feature ${featureKey} must resolve to a non-negative number.`);
      }
      return value;
    }
  };

  fastify.decorate('featureAccess', featureAccess);
};

export default fp(featureAccessPlugin, {
  name: 'subscrio-feature-access',
  fastify: '5.x'
});
