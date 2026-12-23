// GET /api/events?from=YYYY-MM-DD&to=YYYY-MM-DD (Authorization: Bearer $ANALYTICS_SECRET)
// Raw funnel events for those UTC days, plus Whop buyers (email hashed, so buyers match leads without exposing emails).
const crypto = require("node:crypto");
const S = require("./_store");
const hash = (e) => crypto.createHash("sha256").update(String(e).trim().toLowerCase()).digest("hex").slice(0, 32);
const PLANS = { plan_PNlGI8SbMx54v: "academy_first30", plan_yQmjWHWCYmrJB: "academy", plan_gJEOLP832mYuk: "coaching" };
module.exports = async (req, res) => {
  const secret = process.env.ANALYTICS_SECRET;
  if (!secret || !S.same(req.headers.authorization || "", `Bearer ${secret}`)) return res.status(401).json({ error: "unauthorized" });
  const url = new URL(req.url, "http://x"), today = new Date().toISOString().slice(0, 10);
  const from = url.searchParams.get("from") || today, to = url.searchParams.get("to") || from;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to)) return res.status(400).json({ error: "dates" });
  const days = []; for (let d = new Date(from + "T00:00:00Z"); d <= new Date(to + "T00:00:00Z") && days.length < 92; d.setUTCDate(d.getUTCDate() + 1)) days.push(d.toISOString().slice(0, 10));
  const out = { store: S.configured(), days, events: [], buyers: [] };
  for (const d of days) out.events.push(...(await S.day(d)));
  const key = process.env.WHOP_API_KEY;
  if (key) {
    for (const plan of Object.keys(PLANS)) {
      let after = null;
      do {
        const q = new URLSearchParams({ company_id: "biz_1q5mDCYm5uTfvo", plan_ids: plan, first: "100", ...(after ? { after } : {}) });
        const r = await fetch("https://api.whop.com/api/v1/memberships?" + q, { headers: { Authorization: `Bearer ${key}` } });
        if (!r.ok) { out.whop_error = r.status; break; }
        const d = await r.json();
        for (const m of d.data || []) {
          const email = m.user?.email || m.email || "";
          out.buyers.push({ plan: PLANS[plan], status: m.status, at: m.created_at, email_hash: email ? hash(email) : null });
        }
        after = d.page_info?.has_next_page ? d.page_info.end_cursor : null;
      } while (after);
    }
  }
  return res.status(200).json(out);
};
