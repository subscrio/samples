import { AccessError, type FeatureAccess } from "./entitlements.js";

export interface UserContext { user: { id: string } | null }
export interface ReportStore {
  listForUser(userId: string): Promise<string[]>;
  countForUser(userId: string): Promise<number>;
  createForUser(userId: string): Promise<string>;
}

export async function exportReports(context: UserContext, access: FeatureAccess, reports: ReportStore): Promise<string[]> {
  if (!context.user) throw new AccessError(401, "Sign in to continue.");
  const customerKey = context.user.id;
  if (!await access.canUse(customerKey, "report-export")) {
    throw new AccessError(403, "This plan does not include report export.");
  }
  return reports.listForUser(context.user.id);
}

export async function createReport(context: UserContext, access: FeatureAccess, reports: ReportStore): Promise<{ id: string; limit: number }> {
  if (!context.user) throw new AccessError(401, "Sign in to continue.");
  const customerKey = context.user.id;
  const limit = await access.numericValue(customerKey, "saved-report-limit", 0);
  const used = await reports.countForUser(context.user.id);
  if (used >= limit) throw new AccessError(409, "The saved-report allowance is used.");
  // The sample store is in-memory. Use an atomic database operation in a real app.
  const id = await reports.createForUser(context.user.id);
  return { id, limit };
}

