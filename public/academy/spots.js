// The page never shows how many spots are left (Ben, Dec 28). /api/spots (Whop stock on the first-30 plan) is only used
// to swap the line once the group is full, so it never tells people to hurry for a spot that's gone.
fetch("/api/spots").then((r) => (r.ok ? r.json() : null)).then((d) => {
  if (!d || typeof d.left !== "number" || d.left > 0) return;
  for (const el of document.querySelectorAll("[data-spots-text]")) el.textContent = "The first group is full.";
}).catch(() => {});
