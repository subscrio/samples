import 'dotenv/config';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { Subscrio } from 'subscrio';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error('Set DATABASE_URL to an existing development database.');
// Unique catalog keys allow reruns in an existing database without deleting data.
const run = 'matchpulse-' + randomUUID().replaceAll('-', '');
const product = run;
const feature = run + '-requests';
const customer = run + '-client';
const plan = run + '-plan';
const cycle = run + '-monthly';
const agreement = run + '-agreement';
const clock = { at: new Date('2030-04-12T10:59:00Z') };
const app = new Subscrio({
  database: { connectionString, poolSize: 4 },
  clock: { now: () => clock.at },
});

function check(label: string, actual: unknown, expected: unknown) {
  assert.deepEqual(actual, expected);
  console.log(label + ': ' + JSON.stringify(actual));
}

try {
  // Schema installation is opt-in, for an already provisioned development database.
  if (process.env.INSTALL_SCHEMA === 'true') await app.installSchema();
  await app.products.createProduct({ key: product, displayName: 'MatchPulse concurrency demo' });
  // article:meter:start
  await app.features.createFeature({
    key: feature,
    displayName: 'Sports data requests',
    valueType: 'metered',
    defaultValue: '0',
    meteredConfig: {
      resetPeriod: 'hourly',
      enforcement: 'hard',
      aggregation: 'count',
      usageScope: 'customer',
    },
  });
  // article:meter:end
  await app.products.associateFeature(product, feature, { subscriptionRule: 'most_generous' });
  await app.plans.createPlan({ key: plan, productKey: product, displayName: '100 requests per hour' });
  await app.plans.setFeatureValue(plan, feature, '100');
  await app.billingCycles.createBillingCycle({
    key: cycle, planKey: plan, displayName: 'Monthly', durationUnit: 'months', durationValue: 1,
  });
  await app.customers.createCustomer({ key: customer, displayName: 'MatchPulse demo client' });
  await app.subscriptions.createSubscription({
    key: agreement, customerKey: customer, billingCycleKey: cycle, activationDate: clock.at,
  });
  const read = () => app.metering.getUsage(customer, product, feature);
  const report = (idempotencyKey: string) => app.metering.reportUsage(
    customer, product, feature, 1, { idempotencyKey },
  );
  for (let i = 1; i <= 99; i++) await report('seed-' + i);

  // article:reads:start
  const advisory = await Promise.all([read(), read()]);
  check('Both reads allow one request', advisory.map(u => u.hasAccess), [true, true]);
  check('Both reads see one remaining', advisory.map(u => u.remaining), [1, 1]);
  check('Reads leave consumption unchanged', (await read()).consumed, 99);
  // article:reads:end

  // article:race:start
  const keys = ['request-a', 'request-b'];
  const race = await Promise.allSettled(keys.map(key => report(key)));
  const winners = race.filter(result => result.status === 'fulfilled');
  const losers = race.filter(result => result.status === 'rejected');
  check('Accepted requests', winners.length, 1);
  check('Denied requests', losers.length, 1);
  check('Denial is a quota error', losers[0].reason.name, 'UsageLimitExceededError');
  check('Consumed after the race', (await read()).consumed, 100);
  check('Remaining after the race', (await read()).remaining, 0);
  const winnerKey = keys[race.findIndex(result => result.status === 'fulfilled')];
  // article:race:end

  // article:retry:start
  const retried = await report(winnerKey);
  check('Retry returns the accepted snapshot', retried.usage.consumed, 100);
  check('Retry does not charge again', (await read()).consumed, 100);
  await assert.rejects(() => report('request-c'), { name: 'UsageLimitExceededError' });
  check('Third distinct request denied', true, true);
  // article:retry:end

  // article:boundary:start
  clock.at = new Date('2030-04-12T11:00:00Z');
  check('New hour starts unused', (await read()).consumed, 0);
  const oldRequest = await report(winnerKey);
  check('Old key returns the old snapshot', oldRequest.usage.consumed, 100);
  check('Old retry leaves the new hour unused', (await read()).consumed, 0);
  const newRequest = await report('request-next-hour');
  check('New operation uses the new hour', newRequest.usage.consumed, 1);
  // article:boundary:end

  // Eligibility still applies even when allowance remains.
  await app.subscriptions.updateSubscription(agreement, { expirationDate: clock.at });
  await assert.rejects(() => report('after-expiration'), { name: 'UsageLimitExceededError' });
  check('Expired subscription denied', true, true);
  console.log('PASS: MatchPulse concurrency and retry checks.');
  console.log('Retained demo catalog prefix: ' + run);
} finally {
  await app.close();
}
