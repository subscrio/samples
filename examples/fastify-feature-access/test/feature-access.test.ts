import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { buildApp } from '../src/app.js';
import type { FeatureChecker } from '../src/feature-access-plugin.js';

const checker: FeatureChecker = {
  async isEnabledForCustomer(customerKey, _productKey, featureKey) {
    return customerKey === 'team-customer' && featureKey === 'data-export';
  },
  async getValueForCustomer(customerKey, _productKey, featureKey, defaultValue) {
    if (featureKey !== 'saved-report-limit') return defaultValue;
    return customerKey === 'starter-customer' ? 1 : 3;
  }
};

const app = await buildApp(checker, async (authorization) => {
  if (authorization === 'Bearer starter-token') return { customerKey: 'starter-customer' };
  if (authorization === 'Bearer team-token') return { customerKey: 'team-customer' };
  return null;
});

before(async () => app.ready());
after(async () => app.close());

test('requires authentication before checking paid access', async () => {
  const response = await app.inject({ method: 'POST', url: '/exports' });
  assert.equal(response.statusCode, 401);
  assert.deepEqual(response.json(), { code: 'authentication_required' });
});

test('denies a customer whose plan excludes data export', async () => {
  const response = await app.inject({
    method: 'POST',
    url: '/exports',
    headers: { authorization: 'Bearer starter-token' }
  });
  assert.equal(response.statusCode, 403);
  assert.deepEqual(response.json(), {
    code: 'feature_not_included',
    feature: 'data-export'
  });
});

test('runs the route action when the customer has data export', async () => {
  const response = await app.inject({
    method: 'POST',
    url: '/exports',
    headers: { authorization: 'Bearer team-token' }
  });
  assert.equal(response.statusCode, 202);
  assert.deepEqual(response.json(), { queued: true, customerKey: 'team-customer' });
});

test('checks the numeric allowance before accepting another saved report', async () => {
  const first = await app.inject({
    method: 'POST',
    url: '/reports',
    headers: { authorization: 'Bearer starter-token' }
  });
  const second = await app.inject({
    method: 'POST',
    url: '/reports',
    headers: { authorization: 'Bearer starter-token' }
  });

  assert.equal(first.statusCode, 201);
  assert.deepEqual(first.json(), { created: true, limit: 1, used: 1 });
  assert.equal(second.statusCode, 409);
  assert.deepEqual(second.json(), {
    code: 'report_limit_reached',
    limit: 1,
    used: 1
  });
});
