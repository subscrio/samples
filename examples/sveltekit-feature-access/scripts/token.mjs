import { createHmac } from 'node:crypto';
import { pathToFileURL } from 'node:url';
export function tokenFor(sub, secret, exp = Math.floor(Date.now() / 1000) + 3600) {
  const payload = Buffer.from(JSON.stringify({ sub, exp })).toString('base64url');
  return payload + '.' + createHmac('sha256', secret).update(payload).digest('base64url');
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (!process.env.DEMO_SESSION_SECRET || process.env.DEMO_SESSION_SECRET.length < 32) throw new Error('Set DEMO_SESSION_SECRET');
  console.log(tokenFor(process.argv[2] || 'team', process.env.DEMO_SESSION_SECRET));
}
