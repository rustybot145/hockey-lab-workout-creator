// Free product: "Figure out exactly why you lack confidence in game"
// Flow: 5 questions -> email to save the result -> one of 4 results (exact problem, what it looks like in a game,
// why, how to fix it, today's drill, next steps) -> "now the hard part" -> "2 ways" with Wyatt's plan -> /academy
// (the price shows there, never in the test). The same result + drill also goes out by email (api/_funnel.js).
// The 4 results are coaching recommendations from the answers, not scores. ALL COPY IS IN WYATT'S NAME (needs his OK).
const el = (id) => document.getElementById(id);
const track = (name, props) => { try { window.hlTrack && window.hlTrack(name, props); } catch {} };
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
    bridge: "puck control",
    game: "In practice, no one is coming at you, so you have time. In a game, a defender comes at you and your brain says: get rid of it.",
    drillName: "Push around an object", drill: ["Put a shoe or water bottle in front of you.", "Push the puck out around it, then pull it back. Go for 20 seconds.", "Now slow down. Keep the puck out in front. Soft hands. Smooth first, then fast.", "Rest, then go again."] },
  eyes: { title: "You watch the puck, not the play.", fix: "Puck awareness", module: "Hand Speed",
    problem: "You look down to check the puck. While you look down, you can't see your teammates or the open ice. When you look up, the play is gone.",
    why: "Your hands don't trust themselves yet. So your eyes have to help them.",
    how: "Train your hands every day, with a plan, until you can feel the puck without looking. Then your eyes are free to see the play.",
    steps: ["Stickhandle with your eyes on one spot on the wall.", "Feel the puck with your bottom hand."],
    bridge: "hands you can trust without looking",
    game: "In practice, you can look down and nothing bad happens. In a game, looking down is when you miss the pass, or get hit.",
    drillName: "Eyes-up front dribble", drill: ["Stand with the puck in front of you.", "Make quick, small touches for 20 seconds.", "Now pick a spot on the wall at eye level. Keep your eyes on it. Feel the puck with your bottom hand.", "Rest, then go again."] },
  freeze: { title: "You freeze with the puck.", fix: "Decision-making", module: "Advanced Handling and Finesse",
    problem: "You get the puck and stop to think. Pass? Shoot? Which move? That one second is all the defender needs. Then the chance is gone.",
    why: "You know the moves. You just haven't done them enough to do them without thinking.",
    how: "Do the same moves every day, with a plan, until they happen on their own. Then pick your move before the puck gets to you.",
    steps: ["Pick one move. Do it at full speed, every day.", "Look up and decide before the puck gets to you."],
    bridge: "moves you can do without thinking",
    game: "In practice, you know what's coming. In a game, you have to pick a move in one second. If you never practiced picking fast, you freeze.",
    drillName: "Flip to pull fake", drill: ["Fake one way, then pull the puck the other way. Go for 20 seconds.", "Now pick your move before you start it.", "Do it at full speed. No stopping to think.", "Rest, then go again."] },
  speed: { title: "You lose the puck when you skate.", fix: "Control at speed", module: "Power and Movement",
    problem: "Standing still, your hands are good. But in a game, you're always moving. When your feet move, your touches get big. The puck slides away right when it matters.",
    why: "Your hands and feet haven't learned to work together yet.",
    how: "Train your hands and feet together every day, with a plan, so the puck stays close while you skate.",
    steps: ["Do drills where your feet move while you handle the puck.", "Keep the puck in the same spot in front of you."],
    bridge: "hands and feet that work together",
    game: "You skate up the ice with the puck. You go faster, your touches get bigger, and the puck gets away from you. The defender takes it.",
    drillName: "Two-step shuffle", drill: ["Put the puck in front of you.", "Shuffle two steps to the side and back, for 20 seconds.", "Keep the puck in the same spot while your feet move. Use small touches.", "Rest, then go again."] },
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

const SCREENS = ["intro", "quiz", "save", "result", "bridge", "fix"];
let qi = 0, picks = [], key = null;

// Screen changes: the old screen fades up and out, the new one rises in with its blocks staggered.
// Reduced motion: instant.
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
  };
  // Front-loaded: big jumps on the first questions, small ones near the end, so it feels quick.
  const Q = [18, 30, 40, 48, 55];
  const AT = { intro: 4, save: 61, result: 75, bridge: 88, fix: 100 };
  el("progress").style.width = (name === "quiz" ? Q[qi] : AT[name]) + "%";
  const label = { intro: "Confidence test", quiz: "Question " + (qi + 1) + " of 5", save: "Your result", result: "Your result",
    bridge: "Your fix", fix: "Your fix" }[name];
  const bl = el("bar-label");
  if (bl.textContent !== label) { bl.classList.remove("flip"); void bl.offsetWidth; bl.classList.add("flip"); bl.textContent = label; }
  clearTimeout(swapT);
  if (prev && prev !== next && OUT_MS) { prev.classList.add("leave"); swapT = setTimeout(swap, OUT_MS); }
  else swap();
  current = name;
  track("step", { name: name === "quiz" ? "q" + (qi + 1) : name, ...(key && name !== "quiz" && name !== "intro" ? { result: key } : {}) });
}

function question() {
  const Q = QUESTIONS[qi];
  el("q-text").textContent = Q.q;
  el("q-answers").replaceChildren(...Q.a.map(([text], i) => {
    const b = document.createElement("button");
    b.className = "ghost" + (picks[qi] === i ? " picked" : ""); b.textContent = text; b.style.setProperty("--j", i);
    b.onclick = () => { picks[qi] = i; track("answer", { q: qi + 1, a: i, text: text.slice(0, 40) }); if (qi < 4) { qi++; question(); } else score(); };
    return b;
  }));
  el("q-back").hidden = qi === 0;
  show("quiz");
}

// Highest total wins; a tie goes to the answer to question 1 (the moment they picture most clearly).
// /free is the same quiz for people already on Wyatt's email list: no email step, straight to the result.
// (vercel.json rewrites /free to this page; ?noemail does the same for local preview.)
const NO_EMAIL = location.pathname.replace(/\/$/, "") === "/free" || new URLSearchParams(location.search).has("noemail");

function score() {
  const t = { rush: 0, eyes: 0, freeze: 0, speed: 0 };
  picks.forEach((p, i) => { for (const [k, v] of Object.entries(QUESTIONS[i].a[p][1])) t[k] += v; });
  const first = Object.keys(QUESTIONS[0].a[picks[0]][1])[0];
  key = Object.keys(t).reduce((best, k) => (t[k] > t[best] || (t[k] === t[best] && k === first) ? k : best), first);
  try { localStorage.setItem("pca_quiz", JSON.stringify({ key, picks, at: Date.now() })); } catch {}
  fill();
  track("result", { result: key, picks: picks.join(""), version: NO_EMAIL ? "free" : "lab" });
  show(NO_EMAIL ? "result" : "save");
}

function fill() {
  const r = RESULTS[key], t = [TOLD[0][picks[1]], TOLD[1][picks[2]], TOLD[2][picks[3]]];
  el("r-title").textContent = r.title;
  const cap = (x) => x[0].toUpperCase() + x.slice(1) + ".";
  el("r-problem").textContent = "You told me: " + t.map(cap).join(" ") + " Here's what that means. " + r.problem;
  el("r-why").textContent = r.why;
  el("r-fix-text").textContent = r.how;
  el("r-game").textContent = r.game;
  el("r-drill-name").textContent = r.drillName;
  const li = (x) => Object.assign(document.createElement("li"), { textContent: x });
  el("r-drill").replaceChildren(...r.drill.map(li));
  el("r-steps").replaceChildren(...r.steps.map(li));
  el("fix-you").textContent = TRAIN[picks[4]] ?? "";
  el("fix-for").textContent = "Your fix: " + r.title.replace(/^You /, "you ").replace(/\.$/, "");
  el("bridge-you").replaceChildren("You need ", Object.assign(document.createElement("strong"), { textContent: r.bridge }), ".");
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
      body: JSON.stringify({ email, result: key, home: picks[4], consent: true, hp_field: form.hp_field.value, ...(window.hlVisitor ? window.hlVisitor() : {}) }) });
    if (!res.ok) throw new Error(res.status);
    track("email", { saved: true });
    show("result");
  } catch {
    button.disabled = false; msg.textContent = "That didn't go through. Try again, or skip for now.";
  }
});

el("start").onclick = () => { qi = 0; question(); };
el("q-back").onclick = () => { if (qi > 0) { qi--; question(); } };
el("skip").onclick = () => { track("email", { saved: false, skipped: true }); show("result"); };
for (const b of document.querySelectorAll("[data-go]")) b.onclick = () => show(b.dataset.go);
show("intro");
