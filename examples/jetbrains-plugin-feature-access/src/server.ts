import { Subscrio } from 'subscrio';
import { FeatureAccessService, type LicenseResolver } from './access.js';
import { buildApp } from './app.js';

const productKey = process.env.SUBSCRIO_PRODUCT_KEY ?? 'ide-assistant';
const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error('Set DATABASE_URL to an existing Subscrio development database.');
const client = new Subscrio({ database: { connectionString } });
const access = new FeatureAccessService(client.featureChecker, productKey);

// Demo only: replace with your license validation or authenticated-account lookup.
// The bearer value maps to a server-owned customer key; clients never choose customerKey.
const demoToken = process.env.DEMO_LICENSE_BEARER;
const resolveLicense: LicenseResolver = async (authorization) => {
  if (!demoToken || authorization !== `Bearer ${demoToken}`) return null;
  return { customerKey: 'customer-from-server-side-license-map' };
};

const app = buildApp(access, resolveLicense);
const port = Number(process.env.PORT ?? 8787);
await app.listen({ host: '127.0.0.1', port });
