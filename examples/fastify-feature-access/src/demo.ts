import assert from 'node:assert/strict';
import { buildApp } from './app.js';
import type { FeatureChecker } from './feature-access-plugin.js';

const enabledByCustomer = new Map([
  ['starter-customer:data-export', false],
  ['team-customer:data-export', true]
]);
const limitByCustomer = new Map([
  ['starter-customer', 1],
  ['team-customer', 3]
]);

const checker: FeatureChecker = {
  async isEnabledForCustomer(customerKey, _productKey, featureKey) {
    return enabledByCustomer.get(`${customerKey}:${featureKey}`) ?? false;
  },
  async getValueForCustomer(customerKey, _productKey, featureKey, defaultValue) {
    if (featureKey !== 'saved-report-limit') return defaultValue;
    return limitByCustomer.get(customerKey) ?? defaultValue;
  }
};

const app = await buildApp(checker, async (authorization) => {
  if (authorization === 'Bearer starter-token') return { customerKey: 'starter-customer' };
  if (authorization === 'Bearer team-token') return { customerKey: 'team-customer' };
  return null;
});

try {
  const unauthorized = await app.inject({ method: 'POST', url: '/exports' });
  assert.equal(unauthorized.statusCode, 401);
  console.log(`No authenticated account: ${unauthorized.statusCode} ${unauthorized.body}`);

  const starterExport = await app.inject({
    method: 'POST',
    url: '/exports',
    headers: { authorization: 'Bearer starter-token' }
  });
  assert.equal(starterExport.statusCode, 403);
  console.log(`Starter export: ${starterExport.statusCode} ${starterExport.body}`);

  const teamExport = await app.inject({
    method: 'POST',
    url: '/exports',
    headers: { authorization: 'Bearer team-token' }
  });
  assert.equal(teamExport.statusCode, 202);
  console.log(`Team export: ${teamExport.statusCode} ${teamExport.body}`);

  for (let requestNumber = 1; requestNumber <= 2; requestNumber += 1) {
    const response = await app.inject({
      method: 'POST',
      url: '/reports',
      headers: { authorization: 'Bearer starter-token' }
    });
    console.log(`Starter report ${requestNumber}: ${response.statusCode} ${response.body}`);
  }
} finally {
  await app.close();
}
