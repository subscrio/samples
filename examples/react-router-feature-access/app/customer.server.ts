import { createHmac, timingSafeEqual } from "node:crypto";
const customers = new Set(["starter", "team", "pilot"]);
export function customerFromRequest(request: Request): string | null {
  const secret = process.env.DEMO_SESSION_SECRET;
  const cookie = request.headers.get("cookie")?.split(";").map(x => x.trim())
    .find(x => x.startsWith("demo_session="))?.slice("demo_session=".length);
  if (!secret || secret.length < 32 || !cookie) return null;
  const [payload, signature, extra] = cookie.split(".");
  if (!payload || !signature || extra !== undefined) return null;
  const expected = createHmac("sha256", secret).update(payload).digest();
  const supplied = Buffer.from(signature, "base64url");
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return null;
  try {
    const value = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!customers.has(value.sub) || !Number.isSafeInteger(value.exp) || value.exp <= Date.now()/1000) return null;
    return process.env.FEATURE_READER === "fixture" ? value.sub : (process.env.SAMPLE_KEY_PREFIX || "router-guide") + "-" + value.sub;
  } catch { return null; }
}
