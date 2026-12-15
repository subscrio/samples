import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "../../../src/lib/supabase-server";
import { getSubscrio } from "../../../src/lib/subscrio";

export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "authentication_required" }, { status: 401 });

  const body: unknown = await request.json();
  const title = typeof body === "object" && body !== null && "title" in body ? body.title : null;
  if (typeof title !== "string" || title.trim().length === 0 || title.length > 160) {
    return NextResponse.json({ error: "invalid_title" }, { status: 400 });
  }

  const productKey = process.env.SUBSCRIO_PRODUCT_KEY ?? "studio";
  const canExport = await getSubscrio().featureChecker.isEnabledForCustomer(user.id, productKey, "data-export");
  if (!canExport) return NextResponse.json({ error: "feature_not_included" }, { status: 403 });

  const rawLimit = await getSubscrio().featureChecker.getValueForCustomer(user.id, productKey, "saved-report-limit", "0");
  const savedReportLimit = Number(rawLimit);
  if (!Number.isSafeInteger(savedReportLimit) || savedReportLimit < 0) {
    return NextResponse.json({ error: "invalid_feature_configuration" }, { status: 500 });
  }

  // The RPC locks this user, counts, and inserts in one transaction. The value still comes from Subscrio.
  const { data: reportId, error } = await supabase.rpc("create_report_with_limit", {
    p_title: title.trim(), p_limit: savedReportLimit,
  });
  if (error?.message.includes("saved_report_limit_reached")) {
    return NextResponse.json({ error: "saved_report_limit_reached", limit: savedReportLimit }, { status: 409 });
  }
  if (error || !reportId) return NextResponse.json({ error: "report_create_failed" }, { status: 500 });
  return NextResponse.json({ accepted: true, reportId, savedReportLimit }, { status: 201 });
}
