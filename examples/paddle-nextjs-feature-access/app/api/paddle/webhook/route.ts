import { NextResponse } from "next/server";
import { EventName } from "@paddle/paddle-node-sdk";
import { getPaddle } from "../../../../src/lib/paddle";
import { accessApi, snapshotFromPaddle } from "../../../../src/lib/paddle-subscrio";
import { syncPaddleSubscription } from "../../../../src/lib/sync-paddle-subscription";

export async function POST(request: Request) {
  const signature = request.headers.get("paddle-signature");
  const secret = process.env.PADDLE_WEBHOOK_SECRET;
  if (!signature || !secret) return NextResponse.json({ error: "webhook_not_configured" }, { status: 400 });

  let event;
  try {
    // Do not call request.json() first; Paddle verifies the exact raw bytes.
    event = await getPaddle().webhooks.unmarshal(await request.text(), secret, signature);
  } catch {
    return NextResponse.json({ error: "invalid_signature" }, { status: 400 });
  }

  const subscriptionEvents = new Set<string>([
    EventName.SubscriptionCreated,
    EventName.SubscriptionUpdated,
    EventName.SubscriptionCanceled,
    EventName.SubscriptionPastDue,
    EventName.SubscriptionPaused,
    EventName.SubscriptionResumed,
    EventName.SubscriptionTrialing,
  ]);
  if (!subscriptionEvents.has(event.eventType)) return NextResponse.json({ received: true });

  try {
    // Treat webhook payloads as a signal to reconcile, not as ordered state. Fetch Paddle's latest state.
    const current = await getPaddle().subscriptions.get(event.data.id);
    if (!current) return NextResponse.json({ error: "subscription_not_found" }, { status: 502 });
    const cycleByPriceId = JSON.parse(process.env.PADDLE_PRICE_TO_CYCLE_JSON ?? "{}") as Record<string, string>;
    await syncPaddleSubscription(snapshotFromPaddle(current), accessApi, cycleByPriceId);
    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Paddle subscription reconciliation failed", error);
    return NextResponse.json({ error: "reconciliation_failed" }, { status: 500 });
  }
}
