// Free Lab Session: pick a level, then click through 3 drills. Free products use only Wyatt's PUBLIC reels (never the
// paid lessons). Each drill's name and cue are his burned-in captions from the reel in `reel`; its clip is 4 s of that reel.
// Easy = one puck, standing dribbles. Medium = more pucks and obstacles to go around. Hard = handling through a stick,
// eyes closed, fakes and footwork.
const LEVELS = {
  beginner: {
    name: "Beginner",
    need: "A stick and a puck or ball. A mat or tiles helps.",
    drills: [
      { name: "Front dribble", clip: "front-dribble", reel: "DSYkNg7j99K", cue: "Head up, eyes up. Rapid touches. Controlled body." },
      { name: "Front wide", clip: "front-wide", reel: "DSqhOCvkhwC", cue: "Use as much space as possible." },
      { name: "Forehand dribble", clip: "forehand-dribble", reel: "DRTKEpuDGg0" },
    ],
  },
  intermediate: {
    name: "Intermediate",
    need: "A stick and 3 pucks. Something to go around helps.",
    drills: [
      { name: "Wide handle between pucks", clip: "wide-handle", reel: "DWSG6f6AeBC", cue: "All you need is 3 pucks." },
      { name: "Figure 8's", clip: "figure-eights", reel: "DdVae0ox6xF" },
      { name: "Forehand push around obstacle", clip: "push-around-obstacle", reel: "DTJSQImEgY0", reps: 20 },
    ],
  },
  advanced: {
    name: "Advanced",
    need: "A stick, pucks, and a second stick to lay on the floor.",
    drills: [
      { name: "Quick handles through stick", clip: "handles-through-stick", reel: "DT240QGEf5S", cue: "Then repeat it with your eyes closed." },
      { name: "Flip to pull fake", clip: "flip-pull-fake", reel: "DSYkNg7j99K", cue: "Powerful movements. Fake, then shift with your lower and upper body." },
      { name: "Two step shuffle", clip: "two-step-shuffle", reel: "DVU06-9EUMh", cue: "Train your footwork and hands together." },
    ],
  },
};

const $ = (s) => document.querySelector(s);
const screens = [...document.querySelectorAll("[data-screen]")];
const video = $("[data-video]");
let level = null;

function show(name, focus = true) {
  screens.forEach((s) => (s.hidden = s.dataset.screen !== name));
  if (name !== "drill") video.pause();
  window.scrollTo(0, 0);
  if (focus) document.querySelector(`[data-screen="${name}"] h2`)?.focus();
}

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text) n.textContent = text;
  return n;
}

function intro(key) {
  level = LEVELS[key];
  $("[data-level-name]").textContent = level.name;
  $("[data-need]").textContent = level.need;
  $("[data-preview]").replaceChildren(...level.drills.map((d, i) => {
    const li = el("li");
    li.append(el("span", "n", String(i + 1)), el("b", null, d.name));
    return li;
  }));
  // warm the first clip while they read
  video.src = `/lab/clips/${level.drills[0].clip}.mp4`;
  show("intro");
}

let step = 0;
function drill(i) {
  step = i;
  const d = level.drills[i];
  $("[data-count]").textContent = `${level.name} · Drill ${i + 1} of 3`;
  document.querySelectorAll(".dots i").forEach((dot, j) => dot.classList.toggle("on", j <= i));
  video.poster = `/lab/clips/${d.clip}.jpg`;
  if (!video.src.endsWith(`/${d.clip}.mp4`)) video.src = `/lab/clips/${d.clip}.mp4`;
  video.play().catch(() => {});
  $("[data-name]").textContent = d.name;
  // how long: 45 s each (ours, needs Wyatt's OK) unless his reel gives reps
  $("[data-dose]").textContent = `Go for ${d.reps ? `${d.reps} reps` : "45 seconds"}, then rest 30 seconds.`;
  $("[data-cue]").textContent = d.cue || "";
  $("[data-cue]").hidden = !d.cue;
  $("[data-reel]").href = `https://www.instagram.com/reel/${d.reel}/`;
  $("[data-next]").textContent = i < 2 ? `Next: drill ${i + 2}` : "Finish";
  show("drill");
}

document.querySelectorAll("[data-level]").forEach((b) => b.addEventListener("click", () => {
  history.pushState(null, "", `?level=${b.dataset.level}`);
  intro(b.dataset.level);
}));
document.querySelectorAll("[data-go]").forEach((b) => b.addEventListener("click", () => {
  if (b.dataset.go === "pick") { history.pushState(null, "", location.pathname); show("pick", false); }
  else drill(Number(b.dataset.go) - 1);
}));
$("[data-next]").addEventListener("click", () => (step < 2 ? drill(step + 1) : show("done")));
$("[data-prev]").addEventListener("click", () => (step > 0 ? drill(step - 1) : show("intro")));

// a level link (?level=beginner, e.g. from a DM) opens straight on that level; anything else shows the picker
function fromUrl() {
  const key = new URLSearchParams(location.search).get("level");
  if (Object.hasOwn(LEVELS, key)) intro(key); else show("pick", false);
}
addEventListener("popstate", fromUrl);
fromUrl();
