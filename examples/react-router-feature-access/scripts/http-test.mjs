import { createHmac } from "node:crypto";
import { spawn } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";
const secret = "local-test-only-0123456789abcdef0123456789abcdef";
const port = 18987;
const server = spawn(process.execPath, ["node_modules/@react-router/serve/bin.cjs", "./build/server/index.js"], {
  env: { ...process.env, PORT: String(port), HOST: "127.0.0.1", FEATURE_READER: "fixture", DEMO_SESSION_SECRET: secret },
  stdio: ["ignore", "pipe", "pipe"]
});
let logs = ""; server.stderr.on("data", x => logs += x); server.stdout.on("data", x => logs += x);
const origin = "http://127.0.0.1:" + port;
function token(sub) {
  const payload = Buffer.from(JSON.stringify({ sub, exp: Math.floor(Date.now()/1000) + 300 })).toString("base64url");
  return payload + "." + createHmac("sha256", secret).update(payload).digest("base64url");
}
try {
  let ready = false;
  for (let i=0;i<100;i++) { try { await fetch(origin); ready = true; break; } catch { await sleep(200); } }
  if (!ready) throw Error("Server did not start: " + logs);
  for (const [customer, count, expected] of [[null,1,401],["forged",1,401],["starter",1,403],["team",3,200],["team",4,409],["pilot",4,200],["team",0,400]]) {
    const cookie = customer ? "demo_session=" + (customer === "forged" ? "invalid.signature" : token(customer)) : "";
    const response = await fetch(origin + "/?index", { method: "POST", headers: { cookie, origin, "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({count:String(count)}) });
    if (response.status !== expected) throw Error(customer + ": expected " + expected + ", got " + response.status + " " + (await response.text()).slice(0,300));
  }
  const response = await fetch(origin, {headers:{cookie:"demo_session="+token("pilot")}});
  if (response.status !== 200 || !(await response.text()).includes("Batch limit")) throw Error("Loader failed");
  console.log("React Router HTTP checks passed: identity, feature, limit, override and loader.");
} finally { server.kill(); }
