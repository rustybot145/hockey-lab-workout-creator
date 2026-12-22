// TEMPORARY, remove after use. GET /api/setup-email (Authorization: Bearer $FUNNEL_SECRET).
// Creates, once, what /api/lead needs in Resend: the "Hockey Lab · Free test" segment and the pca_* contact properties.
// ?check=<email> instead reports that contact (properties + segments) and its last emails, to verify a test signup.
// ?delete=<email> removes a test contact. Uses the site's own RESEND_API_KEY, so the key never leaves Vercel.
const F = require("./_funnel");
const NAME = "Hockey Lab · Free test";
const PROPS = ["pca_funnel", "pca_result", "pca_lead_at", "pca_lseq", "pca_buyer_at", "pca_bseq"];

module.exports = async (req, res) => {
  const secret = process.env.FUNNEL_SECRET, key = process.env.RESEND_API_KEY;
  if (!secret || req.headers.authorization !== `Bearer ${secret}`) return res.status(401).json({ error: "unauthorized" });
  const url = new URL(req.url, "http://x"), out = {};
  const j = async (r) => ({ status: r.status, body: await r.json().catch(() => null) });
  try {
    const check = url.searchParams.get("check"), del = url.searchParams.get("delete");
    if (del) return res.json(await j(await F.resend(key, `/contacts/${encodeURIComponent(del)}`, { method: "DELETE" })));
    if (check) {
      const p = `/contacts/${encodeURIComponent(check)}`;
      out.contact = await j(await F.resend(key, p));
      out.segments = await j(await F.resend(key, `${p}/segments`));
      const emails = await j(await F.resend(key, "/emails?limit=20"));
      out.emails = (emails.body?.data || []).filter((e) => (e.to || []).includes(check))
        .map((e) => ({ id: e.id, subject: e.subject, last_event: e.last_event, created_at: e.created_at }));
      if (!out.emails.length) out.emails_status = emails.status;
      return res.json(out);
    }
    const segs = await j(await F.resend(key, "/segments"));
    out.segments_before = (segs.body?.data || []).map((s) => ({ id: s.id, name: s.name }));
    let seg = out.segments_before.find((s) => s.name === NAME);
    if (!seg) { const c = await j(await F.resend(key, "/segments", { method: "POST", body: { name: NAME } })); out.segment_create = c; seg = c.body?.id ? { id: c.body.id, name: NAME } : null; }
    out.segment = seg;
    const props = await j(await F.resend(key, "/contact-properties"));
    const have = new Set((props.body?.data || []).map((p) => p.key));
    out.properties_before = [...have];
    out.properties_created = [];
    for (const k of PROPS) if (!have.has(k)) {
      const c = await j(await F.resend(key, "/contact-properties", { method: "POST", body: { key: k, type: "string", fallback_value: "" } }));
      out.properties_created.push({ k, status: c.status, err: c.status >= 300 ? c.body : undefined });
    }
    const dom = await j(await F.resend(key, "/domains"));
    out.domains = (dom.body?.data || []).map((d) => ({ name: d.name, status: d.status }));
    out.from_set = !!process.env.RESEND_FROM;
    return res.json(out);
  } catch (e) { return res.status(502).json({ error: String(e.message).slice(0, 300), out }); }
};
