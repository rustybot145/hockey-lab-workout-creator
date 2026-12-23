// POST /api/t: one funnel event from public/t.js. Adds server-side context (time, country, device), never the IP.
const S = require("./_store");
const clean = (v, n = 120) => (typeof v === "string" ? v.slice(0, n) : typeof v === "number" || typeof v === "boolean" ? v : undefined);
const obj = (o, depth = 0) => {
  if (!o || typeof o !== "object" || depth > 1) return {};
  const out = {}; let n = 0;
  for (const [k, v] of Object.entries(o)) { if (n++ > 20) break; out[String(k).slice(0, 30)] = v && typeof v === "object" ? obj(v, depth + 1) : clean(v); }
  return out;
};
module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).end();
  try { const o = req.headers.origin; if (o && new URL(o).host !== req.headers.host) return res.status(403).end(); } catch { return res.status(403).end(); }
  let b = req.body;
  if (typeof b === "string") { if (b.length > 4000) return res.status(413).end(); try { b = JSON.parse(b); } catch { return res.status(400).end(); } }
  if (!b || typeof b.e !== "string" || typeof b.vid !== "string") return res.status(400).end();
  const ua = String(req.headers["user-agent"] || "");
  const ev = {
    ts: Date.now(), e: b.e.slice(0, 40), vid: b.vid.slice(0, 64), sid: clean(b.sid, 64), path: clean(b.path, 60), step: clean(b.step, 40),
    p: obj(b.p), first: obj(b.first), last: obj(b.last),
    country: req.headers["x-vercel-ip-country"] || "", region: req.headers["x-vercel-ip-country-region"] || "",
    device: /iPhone|iPad|iPod/.test(ua) ? "ios" : /Android/.test(ua) ? "android" : /Mobile/.test(ua) ? "mobile" : "desktop",
    app: /Instagram/.test(ua) ? "instagram" : /FBAN|FBAV/.test(ua) ? "facebook" : /musical_ly|TikTok|BytedanceWebview/.test(ua) ? "tiktok" : "",
  };
  try { await S.push(ev); } catch (e) { console.error("t", String(e.message).slice(0, 200)); }
  return res.status(204).end();
};
