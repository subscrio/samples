import { error, fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { addReport, countReports, featureValues } from '../lib/server/access.js';

export const load: PageServerLoad = async ({ locals }) => {
  if (!locals.customer) error(401, 'Sign in required');
  const values = await featureValues(locals.customer);
  return { ...values, used: countReports(locals.customer) };
};

export const actions: Actions = {
  save: async ({ locals, request }) => {
    if (!locals.customer) return fail(401, { message: 'Sign in required' });
    const form = await request.formData();
    const name = form.get('name');
    if (typeof name !== 'string' || !name.trim() || name.length > 80)
      return fail(400, { message: 'Enter a report name of at most 80 characters' });
    const { limit } = await featureValues(locals.customer);
    if (countReports(locals.customer) >= limit)
      return fail(403, { message: 'Saved report limit reached' });
    const used = addReport(locals.customer, name.trim());
    return { message: 'Report saved', used };
  }
};
