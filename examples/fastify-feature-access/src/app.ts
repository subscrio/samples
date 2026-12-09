import fastify, { type FastifyInstance } from 'fastify';
import featureAccessPlugin, { type FeatureChecker } from './feature-access-plugin.js';

export interface Account {
  customerKey: string;
}

export type Authenticate = (
  authorization: string | undefined
) => Promise<Account | null>;

declare module 'fastify' {
  interface FastifyRequest {
    account: Account | null;
  }
}

export async function buildApp(
  featureChecker: FeatureChecker,
  authenticate: Authenticate
): Promise<FastifyInstance> {
  const app = fastify({ logger: false });
  const exportsQueue: string[] = [];
  const reportsByCustomer = new Map<string, number>();

  app.register(featureAccessPlugin, {
    featureChecker,
    productKey: 'reportdesk'
  });

  app.decorateRequest('account', null);
  app.addHook('preHandler', async (request) => {
    const authorization = request.headers.authorization;
    request.account = await authenticate(
      typeof authorization === 'string' ? authorization : undefined
    );
  });

  app.post('/exports', {
    preHandler: async (request, reply) => {
      if (!request.account) {
        return reply.code(401).send({ code: 'authentication_required' });
      }

      const allowed = await app.featureAccess.isEnabledForCustomer(
        request.account.customerKey,
        'data-export'
      );
      if (!allowed) {
        return reply.code(403).send({
          code: 'feature_not_included',
          feature: 'data-export'
        });
      }
    }
  }, async (request, reply) => {
    const customerKey = request.account!.customerKey;
    exportsQueue.push(customerKey);
    return reply.code(202).send({ queued: true, customerKey });
  });

  app.post('/reports', async (request, reply) => {
    if (!request.account) {
      return reply.code(401).send({ code: 'authentication_required' });
    }

    const customerKey = request.account.customerKey;
    const limit = await app.featureAccess.getNumericValueForCustomer(
      customerKey,
      'saved-report-limit'
    );
    const used = reportsByCustomer.get(customerKey) ?? 0;

    if (used >= limit) {
      return reply.code(409).send({
        code: 'report_limit_reached',
        limit,
        used
      });
    }

    const nextUsed = used + 1;
    reportsByCustomer.set(customerKey, nextUsed);
    return reply.code(201).send({ created: true, limit, used: nextUsed });
  });

  await app.ready();
  return app;
}
