export type PaddleSubscriptionSnapshot = {
  id: string;
  status: "active" | "trialing" | "past_due" | "canceled" | "paused" | string;
  customerId: string;
  customData?: Record<string, unknown> | null;
  items: Array<{ price?: { id?: string | null } | null }>;
  currentBillingPeriod?: { startsAt?: string | null; endsAt?: string | null } | null;
  scheduledChange?: { effectiveAt?: string | null; action?: string | null } | null;
  canceledAt?: string | null;
};

export type SubscriptionAccessApi = {
  customers: {
    getCustomer(key: string): Promise<unknown | null>;
    createCustomer(input: { key: string; displayName: string }): Promise<unknown>;
  };
  subscriptions: {
    getSubscription(key: string): Promise<unknown | null>;
    createSubscription(input: { key: string; customerKey: string; billingCycleKey: string; currentPeriodStart?: string; currentPeriodEnd?: string; expirationDate?: string }): Promise<unknown>;
    updateSubscription(key: string, input: { billingCycleKey: string; currentPeriodStart?: string; currentPeriodEnd?: string; expirationDate?: string }): Promise<unknown>;
  };
};

export type SyncResult = { subscriptionKey: string; customerKey: string; billingCycleKey: string; expiresAt: string; status: string };

export async function syncPaddleSubscription(
  subscription: PaddleSubscriptionSnapshot,
  app: SubscriptionAccessApi,
  cycleByPriceId: Record<string, string>,
  now: () => Date = () => new Date()
): Promise<SyncResult> {
  const customerKey = subscription.customData?.subscrioCustomerKey;
  if (typeof customerKey !== "string" || customerKey.length === 0) {
    throw new Error("Paddle subscription is missing server-set Subscrio customer metadata.");
  }
  if (subscription.items.length !== 1) throw new Error("This sample supports one recurring Paddle price per subscription.");
  const priceId = subscription.items[0]?.price?.id;
  const billingCycleKey = priceId ? cycleByPriceId[priceId] : undefined;
  if (!billingCycleKey) throw new Error("Paddle price is not mapped to a Subscrio billing cycle.");

  const periodEnd = subscription.currentBillingPeriod?.endsAt;
  let expiresAt: string;
  switch (subscription.status) {
    case "active":
    case "trialing":
      expiresAt = (subscription.scheduledChange?.action === "cancel" || subscription.scheduledChange?.action === "pause") && subscription.scheduledChange.effectiveAt
        ? subscription.scheduledChange.effectiveAt : periodEnd ?? "";
      break;
    case "past_due":
      // Sample policy: remove paid access immediately while collection is overdue.
      expiresAt = now().toISOString();
      break;
    case "canceled":
      // Paddle reports a canceled status only once cancellation takes effect.
      expiresAt = subscription.canceledAt ?? now().toISOString();
      break;
    case "paused":
      // Sample policy: pause suspends paid feature access immediately.
      expiresAt = now().toISOString();
      break;
    default:
      throw new Error("Unsupported Paddle subscription status: " + subscription.status);
  }
  if (!expiresAt) throw new Error("Paddle subscription has no current billing-period end.");

  const subscriptionKey = "paddle-" + subscription.id;
  if (!(await app.customers.getCustomer(customerKey))) {
    await app.customers.createCustomer({ key: customerKey, displayName: customerKey });
  }
  const currentPeriodStart = subscription.currentBillingPeriod?.startsAt ?? undefined;
  const currentPeriodEnd = periodEnd ?? undefined;
  const existing = await app.subscriptions.getSubscription(subscriptionKey);
  if (existing) {
    await app.subscriptions.updateSubscription(subscriptionKey, { billingCycleKey, currentPeriodStart, currentPeriodEnd, expirationDate: expiresAt });
  } else {
    await app.subscriptions.createSubscription({ key: subscriptionKey, customerKey, billingCycleKey, currentPeriodStart, currentPeriodEnd, expirationDate: expiresAt });
  }
  return { subscriptionKey, customerKey, billingCycleKey, expiresAt, status: subscription.status };
}
