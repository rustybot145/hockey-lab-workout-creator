// The public endpoints against fake Resend/Upstash: /api/lead (consent, honeypot, rate limit, sanitized tracking),
// /api/t, /api/events (bearer secret) and /api/launch. No network.
const assert = require("node:assert/strict");
Object.assign(process.env, { RESEND_API_KEY: "k", RESEND_FROM: "Wyatt <w@x.com>", FUNNEL_SECRET: "s", ANALYTICS_SECRET: "sec",
  KV_REST_API_URL: "https://kv.test", KV_REST_API_TOKEN: "t" });
const kv = {}, mail = [];
global.fetch = async (url, o = {}) => {
  const ok = (j, status = 200) => ({ ok: status < 400, status, json: async () => j, text: async () => JSON.stringify(j) });
  if (url === "https://kv.test") {
    const [c, k, ...a] = JSON.parse(o.body);
    if (c === "RPUSH") (kv[k] ||= []).push(a[0]);
    if (c === "LRANGE") return ok({ result: kv[k] || [] });
    if (c === "INCR") return ok({ result: (kv[k] = (kv[k] || 0) + 1) });
    return ok({ result: "OK" });
  }
  if (url.includes("/contacts/") && !o.method) return ok({}, 404);
  if (url.endsWith("/emails")) mail.push(JSON.parse(o.body));
  return ok({ id: "x" });
};
const call = (h, req) => new Promise((done) => {
  const res = { code: 200, headers: {}, status(c) { this.code = c; return this; }, setHeader(k, v) { this.headers[k] = v; return this; },
    json(b) { done({ code: this.code, body: b }); }, end(b) { done({ code: this.code, body: b }); }, send(b) { done({ code: this.code, body: b }); } };
  h({ method: "POST", query: {}, headers: { origin: "https://www.puckcontrolacademy.com", host: "www.puckcontrolacademy.com", "x-forwarded-for": "1.2.3.4" }, ...req }, res);
});
(async () => {
  const lead = require("./api/lead.js");
  const base = { email: "Kid@Team.com", result: "rush", consent: true, vid: "v1", first: { src: "ig", x: { y: { z: 1 } } }, last: "nope" };
  assert.equal((await call(lead, { body: { ...base, consent: undefined } })).code, 400, "no consent, no sign-up");
  assert.equal((await call(lead, { body: { ...base, hp_field: "bot" } })).code, 200);
  assert.equal(mail.length, 0, "honeypot sends nothing");
  assert.equal((await call(lead, { body: { ...base, email: "bad" } })).code, 400);
  assert.equal((await call(lead, { body: base, headers: { origin: "https://evil.com", host: "www.puckcontrolacademy.com" } })).code, 403);
  assert.equal((await call(lead, { body: base })).code, 200);
  assert.equal(mail.length, 1, "result email sent");
  const ev = JSON.parse(Object.entries(kv).find(([k]) => k.startsWith("ev:"))[1][0]);
  assert.equal(ev.e, "lead"); assert.deepEqual(ev.last, {}); assert.deepEqual(ev.first.x, { y: {} }, "nesting is cut at one level");
  assert(!JSON.stringify(ev).includes("kid@team.com"), "email only stored hashed");
  for (let i = 0; i < 2; i++) await call(lead, { body: base });
  assert.equal((await call(lead, { body: base })).code, 429, "4th sign-up an hour for one email is refused");

  const t = require("./api/t.js");
  assert.equal((await call(t, { body: JSON.stringify({ e: "view", vid: "v2", path: "/lab" }) })).code, 204);
  assert.equal((await call(t, { body: "x".repeat(5000) })).code, 413);
  assert.equal((await call(t, { body: { e: 1 } })).code, 400);

  const events = require("./api/events.js"), today = new Date().toISOString().slice(0, 10);
  assert.equal((await call(events, { method: "GET", query: { from: today, to: today }, headers: { authorization: "Bearer nope" } })).code, 401);
  assert.equal((await call(events, { method: "GET", query: { from: today, to: today }, headers: { authorization: "Bearer sec" } })).code, 200);

  const launch = require("./api/launch.js");
  for (const page of ["academy", "lab"]) {
    const html = String((await call(launch, { method: "GET", query: { page } })).body);
    assert(html.includes(page === "lab" ? 'id="save-form"' : "plan_PNlGI8SbMx54v"), page);
  }
  console.log("ok: api");
})().catch((e) => { console.error(e); process.exit(1); });
