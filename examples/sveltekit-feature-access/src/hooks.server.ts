import type { Handle } from '@sveltejs/kit/hooks';
import { readDemoCustomer } from './lib/server/identity.js';

export const handle: Handle = async ({ event, resolve }) => {
  event.locals.customer = readDemoCustomer(event.cookies.get('demo_session'));
  return resolve(event);
};

