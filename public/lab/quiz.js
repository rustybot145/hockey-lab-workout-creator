// Free product: "Figure out exactly why you lack confidence in game"
// Flow: 5 questions -> email to save the result -> one of 4 results -> game situation 1 (watch, freeze, pick a play)
// -> Wyatt's breakdown (replay with the options drawn on + one rule) -> game situation 2 (apply the rule: tap the open
// space before the pass arrives) -> "you can see it, can you make it?" -> "2 ways" -> Wyatt's plan -> /academy (the price shows there, never in the test).
// Everything happens on the phone; the physical drill for their result goes out by email (api/_funnel.js).
// The 4 results are coaching recommendations from the answers, not scores. The plays are drawn top-down (a coach's
// whiteboard), not real footage. ALL COPY IS A DRAFT IN WYATT'S NAME (needs his OK).
const el = (id) => document.getElementById(id);
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

const QUESTIONS = [
  { q: "You have the puck. A defender skates at you. What do you think first?", a: [
    ["Get rid of it, fast.", { rush: 2 }],
    ["What move do I do?", { freeze: 2 }],
    ["Please don't lose it.", { eyes: 2 }],
    ["I know what to do.", { speed: 2 }],
  ] },
  { q: "Do you play better in practice than in games?", a: [
    ["Way better.", { rush: 1, freeze: 1 }],
    ["A little better.", { rush: 0.5, eyes: 0.5 }],
    ["About the same.", { speed: 1 }],
  ] },
  { q: "The other team steals the puck from you. What do you do next?", a: [
    ["I stop asking for the puck.", { freeze: 1, eyes: 0.5 }],
    ["I play it safe the rest of the game.", { rush: 1 }],
    ["I keep thinking about it.", { freeze: 1 }],
    ["I forget it and keep going.", { speed: 1 }],
  ] },
  { q: "How often do you see a play, but wait too long to make it?", a: [
    ["Almost every shift.", { freeze: 1.5 }],
    ["A few times a game.", { freeze: 0.5, rush: 0.5 }],
    ["Once in a while.", { eyes: 0.5 }],
    ["Almost never.", { speed: 1 }],
  ] },
  { q: "When you train at home, how do you pick what to work on?", a: [
    ["I find random drills online.", {}],
    ["I do the same drills every day.", {}],
    ["I don't really train at home.", {}],
    ["I follow a plan.", {}],
  ] },
];

const RESULTS = {
  rush: { title: "You rush with the puck.", fix: "Puck control", module: "Puck Control",
    problem: "When a defender comes at you, you panic. You get rid of the puck too fast. You pass before you look, so you miss the open player.",
    why: "The puck doesn't feel safe on your stick yet. So you want it gone.",
    how: "Train puck control every day, with a plan. When the puck feels safe, you can hold it one more second. That second is when the play opens up.",
    steps: ["Keep the puck out in front of you, not at your feet.", "When a defender comes, count \u201Cone\u201D before you move the puck."],
    bridge: "puck control" },
  eyes: { title: "You watch the puck, not the play.", fix: "Puck awareness", module: "Hand Speed",
    problem: "You look down to check the puck. While you look down, you can't see your teammates or the open ice. When you look up, the play is gone.",
    why: "Your hands don't trust themselves yet. So your eyes have to help them.",
    how: "Train your hands every day, with a plan, until you can feel the puck without looking. Then your eyes are free to see the play.",
    steps: ["Stickhandle with your eyes on one spot on the wall.", "Feel the puck with your bottom hand."],
    bridge: "hands you can trust without looking" },
  freeze: { title: "You freeze with the puck.", fix: "Decision-making", module: "Advanced Handling and Finesse",
    problem: "You get the puck and stop to think. Pass? Shoot? Which move? That one second is all the defender needs. Then the chance is gone.",
    why: "You know the moves. You just haven't done them enough to do them without thinking.",
    how: "Do the same moves every day, with a plan, until they happen on their own. Then pick your move before the puck gets to you.",
    steps: ["Pick one move. Do it at full speed, every day.", "Look up and decide before the puck gets to you."],
    bridge: "moves you can do without thinking" },
  speed: { title: "You lose the puck when you skate.", fix: "Control at speed", module: "Power and Movement",
    problem: "Standing still, your hands are good. But in a game, you're always moving. When your feet move, your touches get big. The puck slides away right when it matters.",
    why: "Your hands and feet haven't learned to work together yet.",
    how: "Train your hands and feet together every day, with a plan, so the puck stays close while you skate.",
    steps: ["Do drills where your feet move while you handle the puck.", "Keep the puck in the same spot in front of you."],
    bridge: "hands and feet that work together" },
};

// What they told us (questions 2-4), opening their problem paragraph
const TOLD = [
  ["you play way better in practice than in games", "you play a little better in practice than in games", "you play about the same in practice and games"],
  ["when you lose the puck, you stop asking for it", "when you lose the puck, you play it safe the rest of the game", "when you lose the puck, you keep thinking about it", "when you lose the puck, you forget it and keep going"],
  ["you wait too long on a play almost every shift", "you wait too long on a play a few times a game", "you wait too long on a play once in a while", "you almost never wait too long"],
];

// How they train now (question 5), shown on the "how do I fix it" screen
const TRAIN = [
  "You told me you find random drills online. Random drills don't build on each other. That's why you're stuck.",
  "You told me you do the same drills every day. Good habit. But they have to get harder each week, or you stop getting better.",
  "You told me you don't really train at home yet. Good news: that's the easiest place to start.",
  "You told me you follow a plan. Good. Make sure it trains your exact problem.",
];

// Play 2: same idea (the read is "look")
const READS2 = {
  look: "Right! Look up first. The right side was wide open.",
  watch: "Not quite. If you watch the puck, you miss the open ice. It was on the right.",
  back: "Not quite. Look for open ice first. It was on the right.",
  charge: "Not quite. That's where the defenders were. The open ice was on the right.",
};

// Play 1: one sentence, right or wrong and why (the read is "space")
const READS = {
  space: "Right! The left side was wide open. So you skate there.",
  pass: "Not quite. Your teammate was covered. The open ice was on the left.",
  around: "Not quite. The defender was right there. The open ice was on the left.",
  protect: "Not quite. That stops the play. The open ice was on the left.",
};

const SCREENS = ["intro", "quiz", "save", "result", "play1", "breakdown", "play2", "breakdown2", "bridge", "fix", "built"];
let qi = 0, picks = [], key = null, read1 = null, read2 = null;

// Screen changes: the old screen fades up and out, the new one rises in with its blocks staggered.
// The game test (play screens) slides up like a sheet. Reduced motion: instant.
let current = null, swapT = 0;
const OUT_MS = reduce ? 0 : 200;
function enter(sec) {
  [...sec.children].forEach((c, i) => c.style.setProperty("--i", Math.min(i, 8)));
  sec.classList.remove("enter", "sheet"); void sec.offsetWidth;
  sec.classList.add("enter"); if (sec.dataset.sheet != null) sec.classList.add("sheet");
}
function show(name) {
  const next = el(name), prev = current && el(current);
  const swap = () => {
    for (const s of SCREENS) { el(s).hidden = s !== name; el(s).classList.remove("leave"); }
    enter(next);
    window.scrollTo(0, 0);
    const h = next.querySelector("h1,h2"); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
    if (name === "play1") play1();
    if (name === "breakdown") breakdown();
    if (name === "play2") play2();
    if (name === "breakdown2") breakdown2();
  };
  // Front-loaded: big jumps on the first questions, small ones near the end, so it feels quick.
  const Q = [18, 30, 40, 48, 55];
  const AT = { intro: 4, save: 61, result: 67, play1: 73, breakdown: 78, play2: 83, breakdown2: 87, bridge: 91, fix: 95, built: 100 };
  el("progress").style.width = (name === "quiz" ? Q[qi] : AT[name]) + "%";
  const label = { intro: "Confidence test", quiz: "Question " + (qi + 1) + " of 5", save: "Your result", result: "Your result",
    play1: "Play 1 of 2", breakdown: "Play 1 of 2", play2: "Play 2 of 2", breakdown2: "Play 2 of 2", bridge: "Your fix", fix: "Your fix", built: "Your fix" }[name];
  const bl = el("bar-label");
  if (bl.textContent !== label) { bl.classList.remove("flip"); void bl.offsetWidth; bl.classList.add("flip"); bl.textContent = label; }
  clearTimeout(swapT);
  if (prev && prev !== next && OUT_MS) { prev.classList.add("leave"); swapT = setTimeout(swap, OUT_MS); }
  else swap();
  current = name;
}

function question() {
  const Q = QUESTIONS[qi];
  el("q-text").textContent = Q.q;
  el("q-answers").replaceChildren(...Q.a.map(([text], i) => {
    const b = document.createElement("button");
    b.className = "ghost" + (picks[qi] === i ? " picked" : ""); b.textContent = text; b.style.setProperty("--j", i);
    b.onclick = () => { picks[qi] = i; if (qi < 4) { qi++; question(); } else score(); };
    return b;
  }));
  el("q-back").hidden = qi === 0;
  show("quiz");
}

// Highest total wins; a tie goes to the answer to question 1 (the moment they picture most clearly).
function score() {
  const t = { rush: 0, eyes: 0, freeze: 0, speed: 0 };
  picks.forEach((p, i) => { for (const [k, v] of Object.entries(QUESTIONS[i].a[p][1])) t[k] += v; });
  const first = Object.keys(QUESTIONS[0].a[picks[0]][1])[0];
  key = Object.keys(t).reduce((best, k) => (t[k] > t[best] || (t[k] === t[best] && k === first) ? k : best), first);
  try { localStorage.setItem("pca_quiz", JSON.stringify({ key, picks, at: Date.now() })); } catch {}
  fill();
  show("save");
}

function fill() {
  const r = RESULTS[key], t = [TOLD[0][picks[1]], TOLD[1][picks[2]], TOLD[2][picks[3]]];
  el("r-title").textContent = r.title;
  const cap = (x) => x[0].toUpperCase() + x.slice(1) + ".";
  el("r-problem").textContent = "You told me: " + t.map(cap).join(" ") + " Here's what that means. " + r.problem;
  el("r-why").textContent = r.why;
  el("r-fix-text").textContent = r.how;
  el("built-module").textContent = r.module;
  el("r-steps").replaceChildren(...r.steps.map((x) => Object.assign(document.createElement("li"), { textContent: x })), el("r-cta"));
  el("fix-you").textContent = TRAIN[picks[4]] ?? "";
  el("bridge-you").replaceChildren("You need ", Object.assign(document.createElement("strong"), { textContent: r.bridge }), ".");
}

// ---------- the rink: a top-down whiteboard play, attacking up the screen ----------
const NS = "http://www.w3.org/2000/svg";
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const mk = (tag, at, parent) => { const n = document.createElementNS(NS, tag); for (const k in at) n.setAttribute(k, at[k]); if (parent) parent.appendChild(n); return n; };
const lerp = (a, b, t) => a + (b - a) * t;

function rinkBase(svg) {
  svg.replaceChildren();
  const d = mk("defs", {}, svg);
  for (const [id, c] of [["ok", "#1f9d55"], ["no", "#d4343b"], ["meh", "#d08a16"]]) {
    const m = mk("marker", { id: svg.id + "-" + id, viewBox: "0 0 10 10", refX: 7, refY: 5, markerWidth: 5, markerHeight: 5, orient: "auto-start-reverse" }, d);
    mk("path", { d: "M0,0 L10,5 L0,10 z", fill: c }, m);
  }
  mk("rect", { x: 6, y: 6, width: 288, height: 440, rx: 70, fill: "#eef4f8", stroke: "#9fb3c2", "stroke-width": 3 }, svg);
  mk("line", { x1: 6, y1: 52, x2: 294, y2: 52, stroke: "#d4343b", "stroke-width": 1.5 }, svg); // goal line
  mk("path", { d: "M135,52 a15,15 0 0 0 30,0", fill: "#bcd7f2", stroke: "#d4343b", "stroke-width": 1.2 }, svg); // crease
  mk("rect", { x: 140, y: 42, width: 20, height: 10, fill: "none", stroke: "#d4343b", "stroke-width": 2 }, svg); // net
  for (const x of [80, 220]) { mk("circle", { cx: x, cy: 112, r: 34, fill: "none", stroke: "#d4343b", "stroke-width": 1.2 }, svg); mk("circle", { cx: x, cy: 112, r: 3, fill: "#d4343b" }, svg); }
  mk("rect", { x: 6, y: 168, width: 288, height: 7, fill: "#2f6fe0" }, svg); // blue line
  mk("rect", { x: 6, y: 330, width: 288, height: 5, fill: "#d4343b", opacity: .85 }, svg); // red line
  mk("circle", { cx: 150, cy: 332, r: 4, fill: "#2f6fe0" }, svg);
  const g = mk("g", {}, svg); const top = mk("g", {}, svg);
  return { svg, g, top };
}

function skater(R, kind, label) {
  const n = mk("g", {}, R.g);
  const fill = kind === "you" ? "#2f6fe0" : kind === "mate" ? "#ffffff" : "#d4343b";
  mk("circle", { r: kind === "you" ? 12 : 11, fill, stroke: kind === "mate" ? "#2f6fe0" : "#0b0c0c", "stroke-width": kind === "mate" ? 3 : 1.5 }, n);
  const t = mk("text", { y: kind === "you" ? 27 : 25, "text-anchor": "middle", class: "lbl" }, n); t.textContent = label;
  return n;
}
const puck = (R) => mk("circle", { r: 4.5, fill: "#0b0c0c", stroke: "#fff", "stroke-width": 1.2 }, R.g);
const place = (n, x, y) => n.setAttribute("transform", `translate(${x},${y})`);

// tracks: [node, [x0,y0], [x1,y1]] (or a function t -> [x,y]); resolves when done
function animate(tracks, ms) {
  return new Promise((done) => {
    const t0 = performance.now(), dur = reduce ? 1 : ms;
    const frame = (now) => {
      const t = Math.min(1, (now - t0) / dur), e = ease(t);
      for (const [n, a, b] of tracks) { const [x, y] = typeof a === "function" ? a(e) : [lerp(a[0], b[0], e), lerp(a[1], b[1], e)]; place(n, x, y); }
      t < 1 ? requestAnimationFrame(frame) : done();
    };
    requestAnimationFrame(frame);
  });
}

function arrow(R, d, kind, label, lx, ly, dashed) {
  const p = mk("path", { d, fill: "none", stroke: kind === "ok" ? "#1f9d55" : kind === "no" ? "#d4343b" : "#d08a16", "stroke-width": kind === "ok" ? 5 : 3.5,
    "stroke-linecap": "round", "marker-end": `url(#${R.svg.id}-${kind})`, "stroke-dasharray": dashed ? "7 7" : "" }, R.top);
  if (!dashed && !reduce) { const L = p.getTotalLength(); p.style.strokeDasharray = L; p.style.strokeDashoffset = L; p.getBoundingClientRect(); p.style.transition = "stroke-dashoffset .7s ease-out"; p.style.strokeDashoffset = 0; }
  if (label) { const t = mk("text", { x: lx, y: ly, "text-anchor": "middle", class: "tag " + kind }, R.top); t.textContent = label; }
  return p;
}
const wait = (ms) => new Promise((r) => setTimeout(r, reduce ? 0 : ms));

// ---------- situation 1: carrying up the middle, D closes from the right, right wing covered, left side empty ----------
const S1 = { you: [[150, 400], [150, 300]], puck: [[150, 386], [150, 286]], d1: [[212, 196], [178, 250]], d2: [[226, 150], [232, 196]], mate: [[248, 188], [252, 214]], d3: [[150, 120], [150, 140]] };
function scene1(svg) {
  const R = rinkBase(svg);
  const space = mk("ellipse", { cx: 78, cy: 232, rx: 58, ry: 70, fill: "#1f9d55", opacity: 0 }, R.g);
  const n = { mate: skater(R, "mate", "TEAMMATE"), d2: skater(R, "d", "D"), d3: skater(R, "d", "D"), d1: skater(R, "d", "D"), you: skater(R, "you", "YOU"), puck: puck(R) };
  for (const k in n) place(n[k], ...S1[k][0]);
  const run = () => animate(Object.keys(n).map((k) => [n[k], S1[k][0], S1[k][1]]), 2600);
  return { R, n, space, run, reset: () => { for (const k in n) place(n[k], ...S1[k][0]); R.top.replaceChildren(); space.setAttribute("opacity", 0); } };
}

let P1;
async function play1() {
  read1 = null; el("p1-ask").hidden = true; el("p1-next").hidden = true; el("replay1").hidden = true;
  for (const b of document.querySelectorAll("[data-read]")) b.classList.remove("picked");
  P1 = scene1(el("rink1"));
  await wait(500); await P1.run(); freeze(P1.R);
  el("replay1").hidden = false; el("p1-ask").hidden = false;
  el("p1-ask").scrollIntoView({ behavior: "smooth", block: "nearest" });
}
function freeze(R) { const t = mk("text", { x: 150, y: 396, "text-anchor": "middle", class: "freeze" }, R.top); t.textContent = "❚❚ FREEZE"; }

async function breakdown() {
  const right = read1 === "space";
  el("b-head").textContent = right ? "You got it." : "Here's the play.";
  el("b-why").textContent = READS[read1] || READS.pass;
  el("b-why").className = "verdict " + (right ? "yes" : "no");
  el("replay1b").hidden = true;
  const S = scene1(el("rink1b"));
  await wait(400); await S.run();
  arrow(S.R, "M150,286 Q120,260 82,196", "ok", "OPEN SPACE", 74, 170);
  S.space.style.transition = "opacity .6s"; S.space.setAttribute("opacity", .18);
  await wait(700); arrow(S.R, "M160,290 L238,218", "no", "COVERED", 262, 252, true);
  await wait(500); arrow(S.R, "M162,296 Q206,292 200,232", "meh", "INTO HIM", 230, 300);
  await wait(800); el("replay1b").hidden = false;
}

// ---------- play 2: pass coming from the right, both D on the left/middle, the right side is open ----------
const S2 = { you: [[92, 330], [96, 296]], mate: [[232, 372], [226, 360]], d1: [[94, 196], [96, 236]], d2: [[150, 178], [140, 204]], d3: [[120, 120], [116, 132]] };
async function play2() {
  read2 = null; el("p2-ask").hidden = true; el("p2-next").hidden = true; el("replay2").hidden = true;
  for (const b of document.querySelectorAll("[data-read2]")) b.classList.remove("picked");
  await runPlay2("rink2", 500); el("replay2").hidden = false;
  el("p2-ask").hidden = false; el("p2-ask").scrollIntoView({ behavior: "smooth", block: "nearest" });
}
async function runPlay2(svg, delay) {
  const R = rinkBase(el(svg));
  const n = { mate: skater(R, "mate", "TEAMMATE"), d1: skater(R, "d", "D"), d2: skater(R, "d", "D"), d3: skater(R, "d", "D"), you: skater(R, "you", "YOU"), puck: puck(R) };
  for (const k of ["mate", "d1", "d2", "d3", "you"]) place(n[k], ...S2[k][0]);
  place(n.puck, 220, 362);
  await wait(delay);
  const pass = (e) => [lerp(220, 104, e * 0.55), lerp(362, 300, e * 0.55)]; // freeze mid-pass
  await animate([...["mate", "d1", "d2", "d3", "you"].map((k) => [n[k], S2[k][0], S2[k][1]]), [n.puck, pass]], 1900);
  freeze(R); return R;
}

async function breakdown2() {
  const right = read2 === "look";
  el("b2-head").textContent = right ? "You got it." : "Here's the play.";
  el("b2-why").textContent = READS2[read2] || READS2.watch;
  el("b2-why").className = "verdict " + (right ? "yes" : "no");
  el("replay2b").hidden = true;
  const R = await runPlay2("rink2b", 400);
  const space = mk("ellipse", { cx: 214, cy: 224, rx: 56, ry: 70, fill: "#1f9d55", opacity: 0 }, R.g);
  space.style.transition = "opacity .6s"; requestAnimationFrame(() => space.setAttribute("opacity", .18));
  arrow(R, "M104,300 Q170,284 206,212", "ok", "OPEN SPACE", 222, 146);
  await wait(700); arrow(R, "M100,292 L98,252", "no", "DEFENDERS", 50, 244, true);
  await wait(800); el("replay2b").hidden = false;
}

// ---------- email ----------
el("save-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const form = e.target, msg = el("save-msg"), button = form.querySelector("button");
  const email = el("email").value.trim();
  msg.hidden = false;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { msg.textContent = "Check that email and try again."; return; }
  if (!el("consent").checked) { msg.textContent = "Check the box first, so I can email you. Under 13? Ask a parent to use their email."; return; }
  button.disabled = true; msg.textContent = "Saving…";
  try {
    const res = await fetch("/api/lead", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, result: key, home: picks[4], hp_field: form.hp_field.value }) });
    if (!res.ok) throw new Error(res.status);
    show("result");
  } catch {
    button.disabled = false; msg.textContent = "That didn't go through. Try again, or skip for now.";
  }
});

el("start").onclick = () => { qi = 0; question(); };
el("q-back").onclick = () => { if (qi > 0) { qi--; question(); } };
el("skip").onclick = () => show("result");
el("replay1").onclick = async () => { el("replay1").hidden = true; P1.reset(); await P1.run(); freeze(P1.R); el("replay1").hidden = false; };
el("replay1b").onclick = () => breakdown();
el("replay2").onclick = async () => { el("replay2").hidden = true; await runPlay2("rink2", 0); el("replay2").hidden = false; };
el("replay2b").onclick = () => breakdown2();
el("p2-next").onclick = () => show("breakdown2");
el("p1-next").onclick = () => show("breakdown");
// "How it works" pops up between the result and play 1
function howto(open) {
  const m = el("howto");
  if (open) { m.hidden = false; m.classList.remove("closing"); document.body.classList.add("locked"); el("howto-go").focus({ preventScroll: true }); return; }
  m.classList.add("closing");
  setTimeout(() => { m.hidden = true; m.classList.remove("closing"); document.body.classList.remove("locked"); }, reduce ? 0 : 260);
}
el("to-game").onclick = () => howto(true);
el("howto-go").onclick = () => { howto(false); setTimeout(() => show("play1"), reduce ? 0 : 200); };
el("howto").addEventListener("click", (e) => { if (e.target === el("howto")) howto(false); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !el("howto").hidden) howto(false); });
for (const b of document.querySelectorAll("[data-go]")) b.onclick = () => show(b.dataset.go);
for (const b of document.querySelectorAll("[data-read]")) b.onclick = () => {
  for (const x of document.querySelectorAll("[data-read]")) x.classList.toggle("picked", x === b);
  read1 = b.dataset.read; el("p1-next").hidden = false;
  el("p1-next").scrollIntoView({ behavior: "smooth", block: "nearest" });
};
for (const b of document.querySelectorAll("[data-read2]")) b.onclick = () => {
  for (const x of document.querySelectorAll("[data-read2]")) x.classList.toggle("picked", x === b);
  read2 = b.dataset.read2; el("p2-next").hidden = false;
  el("p2-next").scrollIntoView({ behavior: "smooth", block: "nearest" });
};
show("intro");
