// POST /api/lead {email, result, consent, hp_field}: the free eyes-up test's "send my result" form.
// Saves the contact in Resend as a funnel lead, adds it to the free-test segment (the subscribe list) and sends
// email L0, their result, right away. FUNNEL_SEND only gates the later daily emails (api/funnel.js), not this one.
// Env: RESEND_API_KEY, RESEND_FROM, FUNNEL_SECRET (signs unsubscribe links), RESEND_LEAD_SEGMENT_ID (the list).
const F = require("./_funnel");
const S = require("./_store");
const crypto = require("node:crypto");
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ error: "post_only" });
  try { if (new URL(req.headers.origin).host !== req.headers.host) return res.status(403).json({ error: "forbidden" }); }
  catch { return res.status(403).json({ error: "forbidden" }); }
  const body = typeof req.body === "string" ? (() => { try { return JSON.parse(req.body); } catch { return {}; } })() : req.body || {};
  if (body.hp_field) return res.status(200).json({ ok: true });
  const email = String(body.email || "").trim().toLowerCase();
  if (email.length > 254 || !EMAIL.test(email)) return res.status(400).json({ error: "invalid_email" });
  if (body.consent !== true) return res.status(400).json({ error: "no_consent" }); // the "13 or older / parent, emails OK" box
  const result = Object.hasOwn(F.RESULT, body.result) ? body.result : "eyes";
  // 5 sign-ups an hour per network and 3 per email, so the form can't be used to spam inboxes (needs the store)
  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim();
  try {
    if (!(await S.allow("lead-ip:" + ip, 5, 3600)) || !(await S.allow("lead-email:" + email, 3, 3600))) return res.status(429).json({ error: "slow_down" });
  } catch (e) { console.error("lead-limit", String(e.message).slice(0, 200)); } // a store outage never blocks a real sign-up
  const key = process.env.RESEND_API_KEY, segment = process.env.RESEND_LEAD_SEGMENT_ID;
  if (!key) return res.status(503).json({ error: "not_configured" });

  try {
    const path = `/contacts/${encodeURIComponent(email)}`;
    const found = await F.resend(key, path);
    if (!found.ok && found.status !== 404) throw new Error(`lookup ${found.status}`);
    const c = found.ok ? F.fromResend(await found.json()) : {};
    if (c.funnel === "buyer" || c.funnel === "coaching") return res.status(200).json({ ok: true, already: "buyer" });
    const fresh = c.funnel !== "lead"; // a retest from an existing lead just updates the result
    const props = { pca_funnel: "lead", pca_result: result, ...(fresh ? { pca_lead_at: new Date().toISOString(), pca_lseq: "0" } : {}) };
    // new contacts go straight into the segment; an existing contact (say, from the waitlist) is updated, then added
    const saved = found.ok
      ? await F.resend(key, path, { method: "PATCH", body: { properties: props } })
      : await F.resend(key, "/contacts", { method: "POST", body: { email, properties: props, ...(segment ? { segments: [{ id: segment }] } : {}) } });
    if (!saved.ok) throw new Error(`save ${saved.status} ${(await saved.text()).slice(0, 200)}`);
    if (segment && found.ok) {
      const added = await F.resend(key, `${path}/segments/${segment}`, { method: "POST" });
      if (!added.ok) console.error("segment", added.status, (await added.text()).slice(0, 200)); // never blocks the signup
    }

    if (!c.unsubscribed && process.env.RESEND_FROM && process.env.FUNNEL_SECRET) { // a retest gets its new result too
      const m = F.render(F.leadEmail(0, { result }), email, process.env.FUNNEL_SECRET);
      const sent = await F.resend(key, "/emails", { method: "POST", idem: `pca-lead0-${email}-${result}`,
        body: { from: process.env.RESEND_FROM, to: [email], subject: m.subject, text: m.text, html: m.html, headers: m.headers } });
      if (!sent.ok) console.error("lead0", sent.status, (await sent.text()).slice(0, 200)); // never blocks the signup
    }
    // tracking: tie this visitor to a hashed email, so a later Whop purchase can be traced back to its source
    try {
      const vid = typeof body.vid === "string" ? body.vid.slice(0, 64) : "";
      if (vid) await S.push({ ts: Date.now(), e: "lead", vid, p: { result, email_hash: crypto.createHash("sha256").update(email).digest("hex").slice(0, 32) },
        first: S.obj(body.first), last: S.obj(body.last) });
    } catch (e) { console.error("lead-track", String(e.message).slice(0, 200)); }
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error("lead", String(e.message).slice(0, 300));
    return res.status(502).json({ error: "save_failed" });
  }
};
