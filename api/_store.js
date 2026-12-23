// Event store for funnel tracking: Upstash Redis over REST (Vercel Marketplace "Upstash for Redis" sets these env vars).
// One list per UTC day: ev:2026-12-22. Kept 400 days. With no store configured, events go to the function log only.
const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const crypto = require("node:crypto");
const configured = () => !!(URL_ && TOKEN);
const MAX_PER_DAY = 200000; // a day's list never grows past this, so a flood of fake events can't run up the store
// what a browser may send: short strings, numbers and booleans, one level of nesting, at most 20 keys
const clean = (v, n = 120) => (typeof v === "string" ? v.slice(0, n) : typeof v === "number" || typeof v === "boolean" ? v : undefined);
const obj = (o, depth = 0) => {
  if (!o || typeof o !== "object" || depth > 1) return {};
  const out = {}; let n = 0;
  for (const [k, v] of Object.entries(o)) { if (n++ > 20) break; out[String(k).slice(0, 30)] = v && typeof v === "object" ? obj(v, depth + 1) : clean(v); }
  return out;
};
// constant-time string compare for secrets and signed tokens
const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };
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
  await cmd("LTRIM", k, -MAX_PER_DAY, -1);
  await cmd("EXPIRE", k, 400 * 86400);
  return true;
}
async function day(d) { return configured() ? (await cmd("LRANGE", "ev:" + d, 0, -1)).map((x) => JSON.parse(x)) : []; }
// true while `id` has made fewer than `max` calls in this `secs` window. Without a store it always allows.
async function allow(id, max, secs) {
  if (!configured()) return true;
  const k = "rl:" + crypto.createHash("sha256").update(id).digest("hex").slice(0, 32) + ":" + Math.floor(Date.now() / 1000 / secs);
  const n = await cmd("INCR", k);
  if (n === 1) await cmd("EXPIRE", k, secs);
  return n <= max;
}
module.exports = { configured, push, day, allow, clean, obj, same };
