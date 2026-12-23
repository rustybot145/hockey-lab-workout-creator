// GET or POST /api/unsubscribe?e=<email>&t=<token>: one click, stops every funnel email to that address.
const F = require("./_funnel");
const S = require("./_store");
module.exports = async (req, res) => {
  const url = new URL(req.url, "http://x");
  const email = String(url.searchParams.get("e") || "").toLowerCase(), t = url.searchParams.get("t") || "";
  const secret = process.env.FUNNEL_SECRET, key = process.env.RESEND_API_KEY;
  const page = (msg, code = 200) => res.status(code).setHeader("Content-Type", "text/html; charset=utf-8")
    .send(`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>Hockey Lab</title><body style="background:#0b0c0c;color:#eef2ec;font:18px/1.5 system-ui;padding:40px 20px;text-align:center"><p>${msg}</p></body>`);
  if (!secret || !key || !email || !S.same(t, F.unsubToken(email, secret))) return page("That link didn't work.", 400);
  const r = await F.resend(key, `/contacts/${encodeURIComponent(email)}`, { method: "PATCH", body: { unsubscribed: true } });
  return r.ok ? page("You're unsubscribed. No more emails from Hockey Lab.") : page("Something went wrong. Try again later.", 502);
};
