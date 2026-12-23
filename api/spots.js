// GET /api/spots -> { left } : spots left in the first group = Whop stock on the Academy + Warm-up plan.
// Env: WHOP_API_KEY. Cached 60 s at the edge so a busy page doesn't hammer Whop.
const PLAN = "plan_PNlGI8SbMx54v";
module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "public, s-maxage=60, stale-while-revalidate=300");
  const key = process.env.WHOP_API_KEY;
  if (!key) return res.status(503).json({ error: "not_configured" });
  try {
    const r = await fetch(`https://api.whop.com/api/v1/plans/${PLAN}`, { headers: { Authorization: `Bearer ${key}` } });
    if (!r.ok) throw new Error("whop " + r.status);
    const p = await r.json();
    if (p.unlimited_stock) return res.status(200).json({ left: null });
    return res.status(200).json({ left: Math.max(0, Number(p.stock) || 0) });
  } catch (e) { console.error("spots", String(e.message).slice(0, 200)); return res.status(502).json({ error: "whop" }); }
};
