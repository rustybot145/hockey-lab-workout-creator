// api/waitlist.js against a fake Resend: bad requests, a new signup, a repeat, someone already on another client's list,
// no RESEND_FROM, and Resend being down. Plus the welcome email's facts. No network.
const assert = require("assert");
const handler = require("./api/waitlist.js");
let contacts, calls, down;
globalThis.fetch = async (url, init = {}) => {
  const p = url.replace("https://api.resend.com", ""), m = init.method || "GET", body = init.body && JSON.parse(init.body);
  calls.push(`${m} ${p}`);
  const J = (status, o) => ({ ok: status < 300, status, json: async () => o, text: async () => JSON.stringify(o) });
  if (down) return J(500, {});
  const hit = p.match(/^\/contacts\/([^/]+)$/);
  if (m === "GET" && hit) return contacts[decodeURIComponent(hit[1])] ? J(200, contacts[decodeURIComponent(hit[1])]) : J(404, {});
  if (p === "/contacts") { const c = (contacts[body.email] ||= { properties: {} }); Object.assign(c.properties, Object.fromEntries(Object.entries(body.properties).map(([k, v]) => [k, { value: v }]))); c.segments = body.segments; return J(201, {}); }
  return J(200, {});
};
const run = async (body, { origin = "https://www.puckcontrolacademy.com", method = "POST" } = {}) => {
  calls = []; let out;
  const res = { status: (s) => ({ json: (o) => (out = { s, ...o }) }) };
  await handler({ method, headers: { origin, host: "www.puckcontrolacademy.com" }, body }, res);
  return out;
};

(async () => {
  Object.assign(process.env, { RESEND_API_KEY: "re_test", RESEND_FROM: "Wyatt <w@x.com>", RESEND_SEGMENT_ID: "seg1" });
  contacts = { "fan@h2b.com": { properties: { h2b_source: { value: "guide" } } } }; down = false;
  console.error = () => {}; // expected failures log

  assert.equal((await run({}, { method: "GET" })).s, 405);
  assert.equal((await run({ email: "a@b.co" }, { origin: "https://evil.com" })).s, 403);
  assert.deepEqual([(await run({ email: "a@b.co", hp_field: "x" })).s, calls.length], [200, 0], "honeypot: fake ok, nothing saved");
  for (const bad of ["", "nope", "a@b", "a b@c.com", "x".repeat(250) + "@b.co"]) assert.equal((await run({ email: bad })).s, 400, bad);

  let r = await run({ email: " New@Player.com ", source: "lab" });
  assert.deepEqual([r.s, r.already], [200, undefined]);
  assert.equal(contacts["new@player.com"].properties.pca_waitlist.value, "lab");
  assert.deepEqual(contacts["new@player.com"].segments, [{ id: "seg1" }]);
  assert.deepEqual(calls, ["GET /contacts/new%40player.com", "POST /contacts", "POST /emails"]);

  r = await run({ email: "new@player.com" });
  assert.deepEqual([r.s, r.already, calls.length], [200, true, 1], "repeat: no second save or email");

  r = await run({ email: "fan@h2b.com" });
  assert.equal(r.s, 200);
  assert.deepEqual(calls, ["GET /contacts/fan%40h2b.com", "POST /contacts", "POST /contacts/fan%40h2b.com/segments/seg1", "POST /emails"]);
  assert.equal(contacts["fan@h2b.com"].properties.h2b_source.value, "guide", "other client's data kept");
  assert.equal(contacts["fan@h2b.com"].properties.pca_waitlist.value, "academy");

  delete process.env.RESEND_FROM;
  r = await run({ email: "nofrom@x.com" });
  assert.equal(r.s, 200); assert.ok(!calls.includes("POST /emails"), "no from: saved, no email");

  down = true;
  assert.equal((await run({ email: "down@x.com" })).s, 502);

  const { SUBJECT, TEXT, HTML } = handler.email;
  for (const t of [TEXT, HTML]) {
    for (const must of ["Warm-up Routine", "11 moves", "free when you buy the Academy at launch", "https://www.puckcontrolacademy.com/lab", "Hand Speed", "Puck Control", "Power And Movement", "Advanced Handling And Finesse", "Start Here", "Workout Builder"]) assert.ok(t.includes(must), must);
    assert.ok(!/\bAI\b|guarantee|refund|only \d+ left|hurry|2026|january|february|march|monday|sunday/i.test(t), "no AI, guarantees, refunds, fake urgency or dates");
    assert.ok(!/\$\s*\d|price|spots/i.test(t), "no price before launch");
  }
  assert.ok(SUBJECT && !/\{|\}|undefined/.test(TEXT + HTML));
  console.log("ok: waitlist api");
})().catch((e) => { console.log("FAIL:", e.message); process.exit(1); });
