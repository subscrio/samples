import Fastify from 'fastify';
import { FeatureAccessService, type LicenseResolver } from './access.js';

export function buildApp(access: FeatureAccessService, resolveLicense: LicenseResolver) {
  const app = Fastify({ logger: false });
  app.get('/api/features', async (request, reply) => {
    const identity = await resolveLicense(request.headers.authorization);
    if (!identity) return reply.code(401).send({ code: 'license_required' });
    return access.inspect(identity.customerKey);
  });
  app.post('/api/code-review', async (request, reply) => {
    const identity = await resolveLicense(request.headers.authorization);
    if (!identity) return reply.code(401).send({ code: 'license_required' });
    const decision = await access.requestReview(identity.customerKey);
    if (!decision.allowed) return reply.code(403).send({ code: 'feature_not_included' });
    if (!decision.accepted) return reply.code(429).send({ code: 'monthly_limit_reached', ...decision });
    const { accepted: _accepted, ...details } = decision;
    return reply.code(202).send({ accepted: true, ...details });
  });
  return app;
}
