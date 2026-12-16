import assert from 'node:assert/strict';
import test from 'node:test';
import { FeatureAccessService, type FeatureChecker } from '../src/access.js';
import { buildApp } from '../src/app.js';

function build(checker: FeatureChecker, now: () => Date = () => new Date()) {
  const access = new FeatureAccessService(checker, 'ide-assistant', now);
  const resolve = async (authorization: string | undefined) => authorization === 'Bearer valid-demo-license' ? { customerKey: 'customer-42' } : null;
  return buildApp(access, resolve);
}

test('identity comes from validated server-side license mapping', async () => {
  const app = build({
    async isEnabledForCustomer(customerKey) { assert.equal(customerKey, 'customer-42'); return true; },
    async getValueForCustomer() { return 1; },
  });
  const response = await app.inject({ method: 'GET', url: '/api/features' });
  assert.equal(response.statusCode, 401);
  await app.close();
});

test('denies a feature absent from the customer catalog', async () => {
  const app = build({ async isEnabledForCustomer() { return false; }, async getValueForCustomer() { return 3; } });
  const response = await app.inject({ method: 'POST', url: '/api/code-review', headers: { authorization: 'Bearer valid-demo-license' } });
  assert.equal(response.statusCode, 403);
  assert.equal(response.json().code, 'feature_not_included');
  await app.close();
});

test('allows exactly the resolved monthly limit, then starts a fresh UTC month', async () => {
  const checker = { async isEnabledForCustomer() { return true; }, async getValueForCustomer() { return 1; } };
  let now = new Date('2026-12-31T23:59:00Z');
  const app = build(checker, () => now);
  const headers = { authorization: 'Bearer valid-demo-license' };
  const first = await app.inject({ method: 'POST', url: '/api/code-review', headers });
  const second = await app.inject({ method: 'POST', url: '/api/code-review', headers });
  assert.equal(first.statusCode, 202);
  assert.equal(first.json().used, 1);
  assert.equal(second.statusCode, 429);
  assert.equal(second.json().used, 1);
  now = new Date('2027-01-01T00:01:00Z');
  const newMonth = await app.inject({ method: 'POST', url: '/api/code-review', headers });
  assert.equal(newMonth.statusCode, 202);
  assert.equal(newMonth.json().used, 1);
  await app.close();
});
