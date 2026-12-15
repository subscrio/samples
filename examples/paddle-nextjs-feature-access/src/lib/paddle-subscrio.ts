import type { PaddleSubscriptionSnapshot, SubscriptionAccessApi } from "./sync-paddle-subscription";
import { getSubscrio } from "./subscrio";

export const accessApi: SubscriptionAccessApi = {
  customers: {
    getCustomer: (key) => getSubscrio().customers.getCustomer(key),
    createCustomer: (input) => getSubscrio().customers.createCustomer(input),
  },
  subscriptions: {
    getSubscription: (key) => getSubscrio().subscriptions.getSubscription(key),
    createSubscription: (input) => getSubscrio().subscriptions.createSubscription(input),
    updateSubscription: (key, input) => getSubscrio().subscriptions.updateSubscription(key, input),
  },
};

export function snapshotFromPaddle(value: {
  id: string; status: string; customerId: string; customData: Record<string, unknown> | null;
  items: Array<{ price: { id: string } }>;
  currentBillingPeriod: { startsAt: string; endsAt: string } | null;
  scheduledChange: { action: string; effectiveAt: string } | null;
  canceledAt: string | null;
}): PaddleSubscriptionSnapshot {
  return {
    id: value.id,
    status: value.status,
    customerId: value.customerId,
    customData: value.customData,
    items: value.items,
    currentBillingPeriod: value.currentBillingPeriod,
    scheduledChange: value.scheduledChange,
    canceledAt: value.canceledAt,
  };
}
