// Workout Builder page: asks the 2 questions in plan.js one at a time, then draws this week's workout from buildPlan().
// A.week = weeks finished; "Done with week N" moves them on (and up a level after every 4th week).
const STORE = "hl-builder-2";
const $ = (s) => document.querySelector(s);
const screens = { intro: $("#intro"), question: $("#question"), result: $("#result") };
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };

let A = {};  // answers
let at = 0;  // which question

function show(name) {
  for (const [key, s] of Object.entries(screens)) s.hidden = key !== name;
  scrollTo(0, 0);
}

// ---- asking: tap an answer and it moves on ----
function ask() {
  const st = QUESTIONS[at];
  $("[data-step]").textContent = `Question ${at + 1} of ${QUESTIONS.length}`;
  $("[data-title]").textContent = st.title;
  $("[data-how]").hidden = !st.how;
  $("[data-how]").textContent = st.how || "";
  $(".progress").replaceChildren(...QUESTIONS.map((_, i) => { const seg = el("i"); seg.style.setProperty("--p", i < at ? 1 : 0); return seg; }));
  const box = $(".choices");
  box.dataset.layout = st.layout || "";
  box.replaceChildren(...st.options.map((o) => {
    const b = el("button", "choice");
    b.type = "button";
    b.setAttribute("aria-pressed", A[st.id] === o.v);
    b.append(el("b", "", o.l), el("span", "", o.d));
    b.addEventListener("click", () => { A[st.id] = o.v; if (++at < QUESTIONS.length) ask(); else build(true); });
    return b;
  }));
  show("question");
  $("#q-title").focus({ preventScroll: true }); // keyboard + screen reader users land on the new question
  const card = screens.question;
  card.classList.remove("enter"); void card.offsetWidth; card.classList.add("enter");
}

// ---- the workout ----
function build(fresh) {
  if (fresh) { try { localStorage.setItem(STORE, JSON.stringify(A)); } catch {} }
  const p = buildPlan(A), name = (v) => QUESTIONS[0].options.find((o) => o.v === v).l;
  $("[data-week]").textContent = p.week;
  $("[data-weeks]").replaceChildren(...Array.from({ length: p.weeks }, (_, i) => { const seg = el("i"); seg.style.setProperty("--p", i < p.week ? 1 : 0); return seg; }));
  $("[data-summary]").textContent = `${name(p.level)} · Week ${p.week} of ${p.weeks} · ${p.minutes} minutes a day`;
  $("[data-rest]").textContent = p.last ? "Last week of the program. Keep it up after, or change your answers to start over."
    : p.next ? `Do it every day this week. After this week you move up to ${name(p.next)}.` : "Do it every day this week. Stay consistent.";
  const next = $("[data-next]");
  next.hidden = p.last;
  next.textContent = `I finished week ${p.week}`;

  const box = el("div", "session"), head = el("header"), ol = el("ol");
  const h = el("h4", "", p.title);
  h.setAttribute("role", "heading"); h.setAttribute("aria-level", "2"); // h4 look, correct outline (h1 → h2)
  ol.setAttribute("role", "list"); // keeps list semantics in Safari with list-style: none
  head.append(h, el("span", "on", `${p.drills.length} drills · ${p.minutes} min`));
  ol.append(...p.drills.map((it, k) => {
    const li = el("li", "ex"), txt = el("span"), b = el("button", "demo", "Watch");
    txt.append(el("b", "", it.name), el("span", "", [it.rx, it.cue].filter(Boolean).join(". ")));
    b.type = "button";
    b.setAttribute("aria-label", `Watch Wyatt: ${it.name}`);
    b.addEventListener("click", () => play(p.drills, k));
    li.append(el("span", "n", k + 1), txt, b);
    return li;
  }));
  const watch = el("button", "cta watch", "▶  Watch the workout");
  watch.type = "button";
  watch.setAttribute("aria-label", "Watch the workout");
  watch.addEventListener("click", () => play(p.drills, 0));
  box.append(head, ol, el("p", "sub", `You need ${p.gear}.`), watch);
  $("[data-workout]").replaceChildren(box);
  show("result");
  if (fresh) $("#r-title").focus({ preventScroll: true });
}

// ---- Wyatt doing it ----
const player = $("[data-player]"), video = $("[data-video]");
// looping video: tap/click/Enter/Space pauses it (WCAG 2.2.2); reduced-motion users start paused on the poster
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
if (still) video.removeAttribute("autoplay");
const toggle = () => (video.paused ? video.play().catch(() => {}) : video.pause());
video.addEventListener("click", toggle);
video.addEventListener("keydown", (e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); toggle(); } });
let queue = [], qi = 0;
function play(items, k) {
  queue = items; qi = k;
  clip();
  if (!player.open) player.showModal();
}
function clip() {
  const it = queue[qi];
  video.src = `/builder/clips/${it.clip}.mp4`;
  video.poster = `/builder/clips/${it.clip}.jpg`;
  if (!still) video.play().catch(() => {});
  $("[data-count]").textContent = `${qi + 1} of ${queue.length}`;
  $("[data-pname]").textContent = it.name;
  $("[data-prx]").textContent = [it.rx, it.cue].filter(Boolean).join(". ");
  $("[data-prev]").disabled = qi === 0;
  $("[data-fwd]").textContent = qi === queue.length - 1 ? "Done" : "Next";
}
$("[data-prev]").addEventListener("click", () => { if (qi > 0) { qi--; clip(); } });
$("[data-fwd]").addEventListener("click", () => { if (qi < queue.length - 1) { qi++; clip(); } else player.close(); });
$("[data-close]").addEventListener("click", () => player.close());
player.addEventListener("close", () => { video.pause(); video.removeAttribute("src"); video.load(); });
player.addEventListener("click", (e) => { if (e.target === player) player.close(); });  // tap outside

// ---- wiring ----
$("[data-start]").addEventListener("click", () => { A = { week: 0 }; at = 0; ask(); });
$("[data-back]").addEventListener("click", () => { if (at === 0) show("intro"); else { at--; ask(); } });
$("[data-rebuild]").addEventListener("click", () => { A.week = 0; at = 0; ask(); });
$("[data-next]").addEventListener("click", () => { A.week = (A.week || 0) + 1; build(true); scrollTo(0, 0); });

// came back later: show their workout
try { const saved = JSON.parse(localStorage.getItem(STORE)); if (WORKOUTS[saved?.level] && saved.minutes) { A = saved; build(false); } } catch {}
