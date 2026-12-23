// Event store for funnel tracking: Upstash Redis over REST (Vercel Marketplace "Upstash for Redis" sets these env vars).
// One list per UTC day: ev:2026-12-22. Kept 400 days. With no store configured, events go to the function log only.
const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const configured = () => !!(URL_ && TOKEN);
async function cmd(...args) {
  const r = await fetch(URL_, { method: "POST", headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" }, body: JSON.stringify(args) });
  if (!r.ok) throw new Error("store " + r.status);
  return (await r.json()).result;
}
const dayKey = (ts) => "ev:" + new Date(ts).toISOString().slice(0, 10);
async function push(ev) {
  if (!configured()) { console.log("ev", JSON.stringify(ev)); return false; }
  const k = dayKey(ev.ts);
  await cmd("RPUSH", k, JSON.stringify(ev));
  await cmd("EXPIRE", k, 400 * 86400);
  return true;
}
async function day(d) { return configured() ? (await cmd("LRANGE", "ev:" + d, 0, -1)).map((x) => JSON.parse(x)) : []; }
module.exports = { configured, push, day };
