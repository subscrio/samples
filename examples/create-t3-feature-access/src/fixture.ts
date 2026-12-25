import { featureAccess, type Checker } from "./access.js";
import { appRouter, type Context } from "./router.js";

export function fixture(customerKey: string | null) {
  const reports = new Map<string, string[]>();
  // These values represent resolved customer values, including an override for pilot.
  const checker: Checker = {
    async isEnabledForCustomer(customer, _product, feature) {
      return feature === "report-export" && ["team", "pilot"].includes(customer);
    },
    async getValueForCustomer(customer, _product, feature, fallback) {
      if (feature !== "saved-report-limit") return fallback;
      return customer === "team" ? 3 : customer === "pilot" ? 2 : 1;
    }
  };
  const ctx: Context = {
    session: customerKey ? { customerKey } : null,
    access: featureAccess(checker, "reportdesk"),
    reports: {
      async count(customer) { return reports.get(customer)?.length ?? 0; },
      async create(customer, name) {
        const list = reports.get(customer) ?? [];
        list.push(name);
        reports.set(customer, list);
        return String(list.length);
      }
    }
  };
  return appRouter.createCaller(ctx);
}

