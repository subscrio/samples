import { Subscrio } from 'subscrio';
const prefix = process.env.SAMPLE_KEY_PREFIX || 'sveltekit-guide';
if (!/^[a-z][a-z0-9-]{2,45}$/.test(prefix)) throw new Error('Invalid sample key prefix');
if (!process.env.DATABASE_URL) throw new Error('Set DATABASE_URL to an existing development database');
const app = new Subscrio({ database: { connectionString: process.env.DATABASE_URL } });
const product = prefix + '-product';
const toggle = prefix + '-report-export';
const limit = prefix + '-saved-report-limit';
try {
  if (await app.verifySchema() === null) throw new Error('Install the Subscrio schema in the development database first');
  if (await app.products.getProduct(product)) throw new Error('Sample prefix already exists; choose a new prefix');
  await app.products.createProduct({ key: product, displayName: 'SvelteKit report guide' });
  for (const f of [
    { key: toggle, displayName: 'Report export', valueType: 'toggle', defaultValue: 'false' },
    { key: limit, displayName: 'Saved report limit', valueType: 'numeric', defaultValue: '0' }
  ]) {
    await app.features.createFeature(f);
    await app.products.associateFeature(product, f.key);
  }
  for (const [tier, enabled, cap] of [['starter','false','1'],['team','true','5']]) {
    const plan = prefix + '-' + tier + '-plan';
    const cycle = prefix + '-' + tier + '-cycle';
    await app.plans.createPlan({ key: plan, productKey: product, displayName: tier });
    await app.plans.setFeatureValue(plan, toggle, enabled);
    await app.plans.setFeatureValue(plan, limit, cap);
    await app.billingCycles.createBillingCycle({ key: cycle, planKey: plan, displayName: tier, durationUnit: 'forever' });
    for (const customer of tier === 'starter' ? ['starter','pilot'] : ['team','broken']) {
      await app.customers.createCustomer({ key: prefix + '-' + customer, displayName: customer });
      await app.subscriptions.createSubscription({ key: prefix + '-' + customer + '-sub', customerKey: prefix + '-' + customer, billingCycleKey: cycle });
    }
  }
  await app.subscriptions.addFeatureOverride(prefix + '-pilot-sub', toggle, 'true');
  await app.subscriptions.addFeatureOverride(prefix + '-pilot-sub', limit, '2');
  console.log('Created sample catalog for prefix ' + prefix);
} finally { await app.close(); }
