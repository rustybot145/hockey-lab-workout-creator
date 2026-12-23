// Live "spots left" from /api/spots (Whop stock on the first-30 plan). If it can't load, the line just says "Only 30 spots".
fetch("/api/spots").then((r) => (r.ok ? r.json() : null)).then((d) => {
  if (!d || typeof d.left !== "number") return;
  const txt = d.left <= 0 ? "Sold out" : d.left + " left";
  for (const el of document.querySelectorAll("[data-spots] [data-left]")) el.textContent = txt;
}).catch(() => {});
