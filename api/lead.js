// POST /api/lead {email, result, hp_field}: the free eyes-up test's "send my result" form.
// Saves the contact in Resend as a funnel lead and (only when FUNNEL_SEND=on) sends email L0, the result.
// Env: RESEND_API_KEY, RESEND_FROM, FUNNEL_SECRET (signs unsubscribe links), FUNNEL_SEND ("on" to really send).
const F = require("./_funnel");
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ error: "post_only" });
  try { if (new URL(req.headers.origin).host !== req.headers.host) return res.status(403).json({ error: "forbidden" }); }
  catch { return res.status(403).json({ error: "forbidden" }); }
  const body = typeof req.body === "string" ? (() => { try { return JSON.parse(req.body); } catch { return {}; } })() : req.body || {};
  if (body.hp_field) return res.status(200).json({ ok: true });
  const email = String(body.email || "").trim().toLowerCase();
  if (email.length > 254 || !EMAIL.test(email)) return res.status(400).json({ error: "invalid_email" });
  const result = Object.hasOwn(F.RESULT, body.result) ? body.result : "eyes";
  const key = process.env.RESEND_API_KEY;
  if (!key) return res.status(503).json({ error: "not_configured" });

  try {
    const path = `/contacts/${encodeURIComponent(email)}`;
    const found = await F.resend(key, path);
    if (!found.ok && found.status !== 404) throw new Error(`lookup ${found.status}`);
    const c = found.ok ? F.fromResend(await found.json()) : {};
    if (c.funnel === "buyer" || c.funnel === "coaching") return res.status(200).json({ ok: true, already: "buyer" });
    const fresh = c.funnel !== "lead"; // a retest from an existing lead just updates the result
    const props = { pca_funnel: "lead", pca_result: result, ...(fresh ? { pca_lead_at: new Date().toISOString(), pca_lseq: "0" } : {}) };
    const saved = await F.resend(key, "/contacts", { method: "POST", body: { email, properties: props } }); // upserts
    if (!saved.ok) throw new Error(`save ${saved.status} ${(await saved.text()).slice(0, 200)}`);

    if (fresh && process.env.FUNNEL_SEND === "on" && process.env.RESEND_FROM && process.env.FUNNEL_SECRET) {
      const m = F.render(F.leadEmail(0, { result }), email, process.env.FUNNEL_SECRET);
      const sent = await F.resend(key, "/emails", { method: "POST", idem: `pca-lead0-${email}`,
        body: { from: process.env.RESEND_FROM, to: [email], subject: m.subject, text: m.text, html: m.html, headers: m.headers } });
      if (!sent.ok) console.error("lead0", sent.status, (await sent.text()).slice(0, 200)); // never blocks the signup
    }
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error("lead", String(e.message).slice(0, 300));
    return res.status(502).json({ error: "save_failed" });
  }
};
