import { createHmac, timingSafeEqual } from 'node:crypto';

// Sample-only identities. Replace with your verified session and membership lookup.
const customers: Record<string, string> = {
  starter: 'starter', team: 'team', pilot: 'pilot', broken: 'broken'
};

export function readDemoCustomer(token: string | undefined): string | null {
  const secret = process.env.DEMO_SESSION_SECRET;
  if (!secret || secret.length < 32 || !token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, signature] = parts;
  const expected = createHmac('sha256', secret).update(payload).digest();
  let supplied: Buffer;
  try { supplied = Buffer.from(signature, 'base64url'); } catch { return null; }
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return null;
  try {
    const value = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (typeof value.sub !== 'string' || !Number.isSafeInteger(value.exp)
      || value.exp <= Math.floor(Date.now() / 1000)) return null;
    if (!Object.hasOwn(customers, value.sub)) return null;
    return process.env.FEATURE_READER === 'fixture' ? customers[value.sub]
      : (process.env.SAMPLE_KEY_PREFIX || 'sveltekit-guide') + '-' + customers[value.sub];
  } catch { return null; }
}
