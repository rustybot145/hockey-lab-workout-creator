// Workout Builder page: asks the 4 questions in plan.js one at a time, then draws the 4-week plan from buildPlan():
// Week 1-4 tabs, each week's days with every drill's dose, speed and Wyatt's clip. A.week = the open tab.
const STORE = "hl-builder-3";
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

// ---- the plan ----
const label = (id, v) => QUESTIONS.find((q) => q.id === id).options.find((o) => o.v === v).l;
const save = () => { try { localStorage.setItem(STORE, JSON.stringify(A)); } catch {} };
let plan;

function build(fresh) {
  if (fresh) { A.week = 0; save(); }
  plan = buildPlan(A);
  $("[data-summary]").textContent = `${label("age", plan.age)} · ${label("level", plan.level)} · ${plan.days} days a week · ${plan.minutes} min`;
  const row = (dt, dd, sub) => { const d = el("dd", "", dd); if (sub) d.append(el("span", "", sub)); return [el("dt", "", dt), d]; };
  $("[data-dose]").replaceChildren(
    ...row("Speed", plan.tempo.l, plan.tempo.d),
    ...row("Rounds", `${plan.sets} times through every drill`, "Wyatt's rule. Finish all 5 before the next drill."),
    ...row("Reps", `About ${Math.round(plan.load * 20) * 5}% of the course numbers`, "Set by your age and level."),
    ...row("Rest", `${plan.rest} s between rounds`));
  $("[data-weeks]").replaceChildren(...plan.weeks.map((w, i) => {
    const t = el("button", "tab", `Week ${w.n}`);
    t.type = "button"; t.id = `tab-${i}`;
    t.setAttribute("role", "tab"); t.setAttribute("aria-controls", "week-panel");
    t.addEventListener("click", () => openWeek(i));
    t.addEventListener("keydown", (e) => { // arrow keys move between tabs
      const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: plan.weeks.length - 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      openWeek((to + plan.weeks.length) % plan.weeks.length, true);
    });
    return t;
  }));
  $("[data-rest]").textContent = `Train ${plan.days} days a week, with a day off between when you can. Stay consistent.`;
  openWeek(Math.min(Math.max(0, A.week | 0), plan.weeks.length - 1));
  show("result");
  if (fresh) $("#r-title").focus({ preventScroll: true });
}

function openWeek(i, focus) {
  A.week = i; save();
  const w = plan.weeks[i];
  $("[data-weeks]").querySelectorAll(".tab").forEach((t, k) => { t.setAttribute("aria-selected", k === i); t.tabIndex = k === i ? 0 : -1; });
  if (focus) $(`#tab-${i}`).focus();
  const panel = $("[data-workout]");
  panel.setAttribute("aria-labelledby", `tab-${i}`);
  panel.replaceChildren(el("p", "focus", w.focus), ...w.days.map((day) => {
    const box = el("div", "session"), head = el("header"), ol = el("ol");
    const h = el("h4", "", `Day ${day.n}`);
    h.setAttribute("role", "heading"); h.setAttribute("aria-level", "2"); // h4 look, correct outline (h1 → h2)
    ol.setAttribute("role", "list"); // keeps list semantics in Safari with list-style: none
    head.append(h, el("span", "on", `${day.drills.length} drills · about ${day.mins} min`));
    ol.append(...day.drills.map((it, k) => {
      const li = el("li", "ex"), txt = el("span"), name = el("b", "", it.name), b = el("button", "demo", "Watch");
      if (it.isNew) name.append(" ", el("i", "new", "New"));
      txt.append(name, el("span", "", it.rx), el("span", "cue", it.cue));
      b.type = "button";
      b.setAttribute("aria-label", `Watch Wyatt: ${it.name}`);
      b.addEventListener("click", () => play(day.drills, k));
      li.append(el("span", "n", k + 1), txt, b);
      return li;
    }));
    const watch = el("button", "cta watch", "▶  Watch the workout");
    watch.type = "button";
    watch.setAttribute("aria-label", `Watch day ${day.n}`);
    watch.addEventListener("click", () => play(day.drills, 0));
    box.append(head, ol, watch);
    return box;
  }), el("p", "sub", "You need your stick, 5 pucks and something to go around, like a cone."));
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
$("[data-start]").addEventListener("click", () => { A = {}; at = 0; ask(); });
$("[data-back]").addEventListener("click", () => { if (at === 0) show("intro"); else { at--; ask(); } });
$("[data-rebuild]").addEventListener("click", () => { at = 0; ask(); });

// came back later: show their plan, on the week they had open
try {
  const saved = JSON.parse(localStorage.getItem(STORE));
  if (saved && QUESTIONS.every((q) => q.options.some((o) => o.v === saved[q.id]))) { A = saved; build(false); }
} catch {}
