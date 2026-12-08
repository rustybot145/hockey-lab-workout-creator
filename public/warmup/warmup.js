// Warm-up Routine: Wyatt's pre-workout / pre-game stretch list (his note, sent by Ben 2026-12-07), one move at a time on a timer.
// Move names and order are Wyatt's; the one-line cues and the 30 seconds per move are ours, for Wyatt to approve.
const SECS = 30;
const MOVES = [
  { name: "Lunge with torso twist", cue: "Step into a lunge and turn your chest toward your front knee.", sides: true },
  { name: "Lateral lunge side to side", cue: "Wide stance. Sit into one hip, keep the other leg straight, then shift across." },
  { name: "Hug knee into lunge", cue: "Pull one knee to your chest, then step forward into a lunge.", sides: true },
  { name: "90/90 hip stretch", cue: "Sit with both knees bent at 90 degrees, one in front, one to the side. Chest tall.", sides: true },
  { name: "Overhead arm stretch", cue: "Reach one arm overhead, bend the elbow and pull it gently with your other hand.", sides: true },
  { name: "Wrist rolls, both wrists", cue: "Roll both wrists in circles. Change direction halfway.", sides: true },
  { name: "Wide squat on your toes", cue: "Sit low on your toes, knees wide, and shift your weight side to side." },
  { name: "Butterfly groin stretch", cue: "Sit with the soles of your feet together and let your knees drop out." },
  { name: "Arm swings, both directions", cue: "Big arm circles forward, then backward.", sides: true },
  { name: "Leg swings", cue: "Hold a wall. Swing one leg front to back, loose and easy.", sides: true },
  { name: "Squat jumps", cue: "Squat down, jump up, land soft. Go straight into the next one." },
];

const $ = (s) => document.querySelector(s);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const screens = { intro: $("#intro"), go: $("#go"), done: $("#done"), moves: $("#moves") };
function show(name) { for (const [k, s] of Object.entries(screens)) s.hidden = k !== name; scrollTo(0, 0); }

const mins = Math.round((MOVES.length * SECS) / 60);
document.querySelectorAll("[data-count]").forEach((e) => (e.textContent = MOVES.length));
document.querySelectorAll("[data-mins]").forEach((e) => (e.textContent = mins));
$("[data-total]").textContent = `${MOVES.length} moves · ${SECS} sec each · about ${mins} min`;
$("[data-items]").replaceChildren(...MOVES.map((m, k) => {
  const li = el("li", "ex"), txt = el("span");
  txt.append(el("b", "", m.name), el("span", "", `${SECS} sec${m.sides ? ", switch halfway" : ""}. ${m.cue}`));
  li.append(el("span", "n", k + 1), txt);
  return li;
}));

// ---- a short beep when a move starts or it's time to switch (Web Audio, no files) ----
let audio;
function beep(freq = 880) {
  try {
    audio ||= new AudioContext();
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
    o.frequency.value = freq; g.gain.setValueAtTime(.25, t); g.gain.exponentialRampToValueAtTime(.001, t + .25);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .25);
  } catch {}
  navigator.vibrate?.(120);
}

// ---- follow along ----
let i = 0, endsAt = 0, left = SECS * 1000, paused = false, timer = 0, switched = false, lock = null;
function start() {
  i = 0; show("go"); move();
  clearInterval(timer); timer = setInterval(tick, 200);
  navigator.wakeLock?.request("screen").then((l) => (lock = l)).catch(() => {});  // keep the phone awake
}
function move() {
  const m = MOVES[i];
  $("[data-step]").textContent = `Move ${i + 1} of ${MOVES.length}`;
  $("[data-name]").textContent = m.name;
  $("[data-cue]").textContent = m.cue;
  $("[data-next]").textContent = i < MOVES.length - 1 ? `Up next: ${MOVES[i + 1].name}` : "Last one";
  $("[data-switch]").textContent = "";
  $(".progress").replaceChildren(...MOVES.map((_, k) => { const s = el("i"); s.style.setProperty("--p", k < i ? 1 : 0); return s; }));
  $("[data-prev]").disabled = i === 0;
  left = SECS * 1000; endsAt = Date.now() + left; switched = false; setPaused(false);
  beep(); draw();
}
function tick() {
  if (paused) return;
  left = endsAt - Date.now();
  if (MOVES[i].sides && !switched && left <= (SECS * 1000) / 2) { switched = true; $("[data-switch]").textContent = "Switch"; beep(660); }
  if (left <= 0) return next();
  draw();
}
function draw() {
  $("[data-left]").textContent = Math.max(0, Math.ceil(left / 1000));
  $("[data-clock]").style.setProperty("--p", 1 - Math.max(0, left) / (SECS * 1000));
}
function next() { if (i < MOVES.length - 1) { i++; move(); } else finish(); }
function finish() { clearInterval(timer); lock?.release().catch(() => {}); lock = null; beep(1040); show("done"); }
function setPaused(p) {
  paused = p;
  if (!p) endsAt = Date.now() + left;
  $("[data-pause]").textContent = p ? "Resume" : "Pause";
  screens.go.classList.toggle("paused", p);
}

$("[data-pause]").addEventListener("click", () => setPaused(!paused));
$("[data-skip]").addEventListener("click", next);
$("[data-prev]").addEventListener("click", () => { if (i > 0) { i--; move(); } });
$("[data-stop]").addEventListener("click", () => { clearInterval(timer); lock?.release().catch(() => {}); lock = null; show("intro"); });
document.querySelectorAll("[data-start]").forEach((b) => b.addEventListener("click", start));
document.querySelectorAll("[data-list]").forEach((b) => b.addEventListener("click", () => show("moves")));
$("[data-home]").addEventListener("click", () => show("intro"));
// coming back to the tab: the wake lock drops when hidden, so ask again
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && !screens.go.hidden && !lock) navigator.wakeLock?.request("screen").then((l) => (lock = l)).catch(() => {});
  if (document.visibilityState === "hidden") lock = null;
});
