import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "../../../../src/lib/supabase-server";
import { getPaddle } from "../../../../src/lib/paddle";

const prices: Record<string, string | undefined> = {
  team: process.env.PADDLE_TEAM_PRICE_ID,
  pro: process.env.PADDLE_PRO_PRICE_ID,
};

export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "authentication_required" }, { status: 401 });

  const body: unknown = await request.json();
  const plan = typeof body === "object" && body !== null && "plan" in body ? body.plan : null;
  if (typeof plan !== "string" || !Object.hasOwn(prices, plan) || !prices[plan]) {
    return NextResponse.json({ error: "unknown_plan" }, { status: 400 });
  }

  // Identity comes from the verified Supabase session; the browser cannot select another customer's key.
  const transaction = await getPaddle().transactions.create({
    items: [{ priceId: prices[plan]!, quantity: 1 }],
    customData: { subscrioCustomerKey: user.id },
  });
  if (!transaction) return NextResponse.json({ error: "checkout_unavailable" }, { status: 502 });
  return NextResponse.json({ transactionId: transaction.id });
}
