import type { FastifyInstance } from 'fastify';
import type { Subscrio } from 'subscrio';
import featureAccessPlugin from './feature-access-plugin.js';

export function registerSubscrioFeatureAccess(
  app: FastifyInstance,
  subscrio: Subscrio
): void {
  app.register(featureAccessPlugin, {
    featureChecker: subscrio.featureChecker,
    productKey: 'reportdesk'
  });
}
