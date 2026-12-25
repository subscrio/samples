import { initTRPC, TRPCError } from "@trpc/server";
import { z } from "zod";
import type { FeatureAccess } from "./access.js";

export interface Context {
  session: { customerKey: string } | null;
  access: FeatureAccess;
  reports: { count(customer: string): Promise<number>; create(customer: string, name: string): Promise<string> };
}

const t = initTRPC.context<Context>().create();
export const authenticated = t.procedure.use(({ ctx, next }) => {
  if (!ctx.session?.customerKey) throw new TRPCError({ code: "UNAUTHORIZED" });
  return next({ ctx: { ...ctx, customerKey: ctx.session.customerKey } });
});

export const exportProcedure = authenticated.use(async ({ ctx, next }) => {
  if (!(await ctx.access.enabled(ctx.customerKey, "report-export"))) {
    throw new TRPCError({ code: "FORBIDDEN", message: "Report export is not included" });
  }
  return next();
});

export const appRouter = t.router({
  exportReport: exportProcedure.query(({ ctx }) => ({ customer: ctx.customerKey, format: "csv" })),
  saveReport: authenticated.input(z.object({ name: z.string().min(1) })).mutation(async ({ ctx, input }) => {
    const limit = await ctx.access.limit(ctx.customerKey, "saved-report-limit");
    const used = await ctx.reports.count(ctx.customerKey);
    if (used >= limit) throw new TRPCError({
      code: "FORBIDDEN", message: "Saved report limit reached"
    });
    return { id: await ctx.reports.create(ctx.customerKey, input.name), limit };
  })
});
export type AppRouter = typeof appRouter;

