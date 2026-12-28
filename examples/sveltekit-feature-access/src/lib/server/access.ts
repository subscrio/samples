import { Subscrio } from 'subscrio';

export interface Checker {
  isEnabledForCustomer(customer: string, product: string, feature: string): Promise<boolean>;
  getValueForCustomer(customer: string, product: string, feature: string, fallback: number): Promise<number | null>;
}

let sdk: Subscrio | undefined;
function checker(): Checker {
  if (process.env.FEATURE_READER === 'fixture') {
    return {
      async isEnabledForCustomer(customer, _product, feature) {
        if (customer === 'broken') throw new Error('Feature lookup unavailable');
        return feature === 'report-export' && ['team', 'pilot'].includes(customer);
      },
      async getValueForCustomer(customer, _product, feature, fallback) {
        if (customer === 'broken') throw new Error('Feature lookup unavailable');
        if (feature !== 'saved-report-limit') return fallback;
        return customer === 'team' ? 5 : customer === 'pilot' ? 2 : 1;
      }
    };
  }
  if (!process.env.DATABASE_URL) throw new Error('Set DATABASE_URL or explicitly select FEATURE_READER=fixture');
  sdk ??= new Subscrio({ database: { connectionString: process.env.DATABASE_URL } });
  return sdk.featureChecker;
}

export async function featureValues(customer: string) {
  const reader = checker();
  const prefix = process.env.SAMPLE_KEY_PREFIX || 'sveltekit-guide';
  const fixture = process.env.FEATURE_READER === 'fixture';
  const product = fixture ? 'reportdesk' : prefix + '-product';
  const toggle = fixture ? 'report-export' : prefix + '-report-export';
  const cap = fixture ? 'saved-report-limit' : prefix + '-saved-report-limit';
  const enabled = await reader.isEnabledForCustomer(customer, product, toggle);
  const limit = await reader.getValueForCustomer(customer, product, cap, 0) ?? 0;
  if (!Number.isSafeInteger(limit) || limit < 0) throw new Error('Invalid report limit');
  return { enabled, limit };
}

// In-memory storage is for this single-process sample. Use an atomic database
// transaction for the count and insert in a multi-instance application.
const reports = new Map<string, string[]>();
export function countReports(customer: string) { return reports.get(customer)?.length ?? 0; }
export function addReport(customer: string, name: string) {
  const list = reports.get(customer) ?? [];
  list.push(name);
  reports.set(customer, list);
  return list.length;
}
