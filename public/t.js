// First-party funnel tracking for /lab and /academy. Sends small events to /api/t (same site, no third parties).
// Who: a random visitor id (localStorage) and a per-tab session id. No names, no raw emails.
// Where from: first-touch and latest-touch source (utm_*, referrer host, ad click ids).
// What: page views, steps (window.hlTrack), checkout clicks, how far they scrolled and where they left.
(() => {
  const LS = (() => { try { return window.localStorage; } catch { return null; } })();
  const SS = (() => { try { return window.sessionStorage; } catch { return null; } })();
  const rid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
  const get = (s, k) => { try { return s && s.getItem(k); } catch { return null; } };
  const set = (s, k, v) => { try { s && s.setItem(k, v); } catch {} };

  let vid = get(LS, "hl_vid"); if (!vid) { vid = rid(); set(LS, "hl_vid", vid); }
  let sid = get(SS, "hl_sid"); const newSession = !sid; if (!sid) { sid = rid(); set(SS, "hl_sid", sid); }

  // source: what brought them here this time
  const q = new URLSearchParams(location.search);
  let refHost = ""; try { refHost = document.referrer ? new URL(document.referrer).hostname : ""; } catch {}
  if (refHost === location.hostname) refHost = "";
  const touch = {};
  for (const k of ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "src"]) if (q.get(k)) touch[k] = q.get(k).slice(0, 100);
  for (const k of ["fbclid", "gclid", "ttclid", "igshid"]) if (q.get(k)) touch[k] = 1;
  if (refHost) touch.ref = refHost;
  const hasTouch = Object.keys(touch).length > 0;
  if (hasTouch || newSession) {
    const t = { ...touch, landing: location.pathname, at: Date.now() };
    if (!get(LS, "hl_first")) set(LS, "hl_first", JSON.stringify(t));
    if (hasTouch || !get(LS, "hl_last")) set(LS, "hl_last", JSON.stringify(t));
  }
  const first = JSON.parse(get(LS, "hl_first") || "{}"), last = JSON.parse(get(LS, "hl_last") || "{}");

  let lastStep = "", maxScroll = 0, t0 = Date.now();
  function send(name, props = {}) {
    const body = JSON.stringify({ e: name, p: props, vid, sid, path: location.pathname, step: lastStep, first, last, t: Date.now() });
    try { if (navigator.sendBeacon && navigator.sendBeacon("/api/t", new Blob([body], { type: "application/json" }))) return; } catch {}
    try { fetch("/api/t", { method: "POST", body, headers: { "Content-Type": "application/json" }, keepalive: true }); } catch {}
  }
  window.hlTrack = (name, props) => { if (name === "step" && props && props.name) lastStep = props.name; send(name, props); };
  window.hlVisitor = () => ({ vid, first, last });

  send("view", { title: document.title.slice(0, 80), w: innerWidth, h: innerHeight });

  addEventListener("scroll", () => {
    const d = document.documentElement, pct = Math.round(((scrollY + innerHeight) / Math.max(1, d.scrollHeight)) * 100);
    if (pct > maxScroll) maxScroll = Math.min(100, pct);
  }, { passive: true });

  // Wyatt's video on /academy: play, then 25/50/75/100% watched
  addEventListener("DOMContentLoaded", () => {
    const v = document.querySelector("video[data-vsl]"); if (!v) return;
    const hit = new Set();
    v.addEventListener("play", () => { if (!hit.has("play")) { hit.add("play"); send("video", { at: "play", muted: v.muted }); } });
    v.addEventListener("volumechange", () => { if (!v.muted && !hit.has("sound")) { hit.add("sound"); send("video", { at: "sound_on" }); } });
    v.addEventListener("timeupdate", () => {
      if (!v.duration) return;
      for (const m of [25, 50, 75, 95]) if (v.currentTime / v.duration * 100 >= m && !hit.has(m)) { hit.add(m); send("video", { at: m + "%" }); }
    });
  });

  // checkout + outbound clicks
  document.addEventListener("click", (ev) => {
    const a = ev.target.closest && ev.target.closest("a[href]"); if (!a) return;
    const href = a.getAttribute("href") || "";
    const plan = (href.match(/checkout\/(plan_[A-Za-z0-9]+)/) || [])[1];
    if (plan) send("checkout_click", { plan, where: a.className.split(" ")[0] || "link", label: a.textContent.trim().slice(0, 40) });
    else if (/^https?:/.test(href) && !href.includes(location.hostname)) send("outbound", { to: href.slice(0, 120) });
    else if (a.id) send("click", { id: a.id, to: href.slice(0, 120) });
  }, true);

  // leaving: where they were, how far they scrolled, how long they stayed
  let left = false;
  const leave = () => { if (left) return; left = true; send("leave", { scroll: maxScroll, secs: Math.round((Date.now() - t0) / 1000) }); };
  addEventListener("pagehide", leave);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") leave(); else { left = false; } });
})();
