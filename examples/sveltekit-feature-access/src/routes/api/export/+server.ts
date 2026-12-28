import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { featureValues } from '../../../lib/server/access.js';

export const GET: RequestHandler = async ({ locals }) => {
  if (!locals.customer) error(401, 'Sign in required');
  const { enabled } = await featureValues(locals.customer);
  if (!enabled) error(403, 'Report export is not included');
  // Replace this response with an authorized export of this customer's data.
  return json({ customer: locals.customer, format: 'csv' });
};
