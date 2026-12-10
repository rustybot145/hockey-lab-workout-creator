// Workout Builder: 4 questions (age, level, time per workout, days a week) -> a 4-week plan. Pure: answers in, plan out
// (builder.js draws it, test.js checks every answer combo). Same answers, same plan.
//
// Every drill is one of the 15 Puck Control Academy lessons, in course order (Hand Speed 3, Puck Control 4,
// Power And Movement 4, Advanced Handling And Finesse 4). Clips are 4 s cut from that lesson's video.
// Base numbers are the course's (builds/wyatt-beck/descriptions-draft.md): every drill 5 times through, 25-30 s on
// for timed drills, 10-15 reps for counted ones. Those are the middle (Intermediate, 14-17); age and level scale them.

const DRILLS = [
  { name: "Isolated top hand dribble", clip: "c-top-hand", mod: 0, secs: 25 },
  { name: "Two puck switch", clip: "c-two-puck-switch", mod: 0, secs: 30 },
  { name: "Quick touch front dribble", clip: "c-quick-touch-front", mod: 0, secs: 30 },
  { name: "Circular pushes around an obstacle", clip: "c-circular-pushes", mod: 1, reps: 15, unit: "each direction" },
  { name: "Circular toe drags around an obstacle", clip: "c-circular-toe-drags", mod: 1, reps: 15, unit: "each direction" },
  { name: "Figure eights", clip: "c-figure-eights", mod: 1, reps: 12, unit: "figure eights" },
  { name: "Five puck weave", clip: "c-five-puck-weave", mod: 1, reps: 10, unit: "each way" },
  { name: "Wide set dribble", clip: "c-wide-set", mod: 2, secs: 30 },
  { name: "Five puck weave with quick touches", clip: "c-weave-quick-touches", mod: 2, reps: 10, unit: "each way" },
  { name: "Forehand to backhand quick stick fakes", clip: "c-fh-bh-fakes", mod: 2, reps: 15, unit: "fakes" },
  { name: "Backhand to forehand quick stick fakes", clip: "c-bh-fh-fakes", mod: 2, reps: 15, unit: "fakes" },
  { name: "L drill crossbody toe drag", clip: "c-l-crossbody", mod: 3, reps: 15, unit: "reps" },
  { name: "Circular backhand toe drags around an obstacle", clip: "c-backhand-toe-drags", mod: 3, reps: 15, unit: "each direction" },
  { name: "Toe drag and push figure eight", clip: "c-toe-drag-push-8", mod: 3, reps: 15, unit: "reps" },
  { name: "L drill with extra push through", clip: "c-l-push-through", mod: 3, reps: 15, unit: "reps" },
];
const MODULES = ["Hand Speed", "Puck Control", "Power And Movement", "Advanced Handling And Finesse"];

const QUESTIONS = [
  { id: "age", title: "Your age", how: "Younger players get fewer reps and more rest.", layout: "two", options: [
    { v: "u10", l: "Under 10" }, { v: "10-13", l: "10-13" }, { v: "14-17", l: "14-17" }, { v: "18+", l: "18+" }] },
  { id: "level", title: "Your level", how: "Sets your speed and how many reps.", options: [
    { v: "beginner", l: "Beginner", d: "Learning to handle the puck" },
    { v: "intermediate", l: "Intermediate", d: "Comfortable, want quicker hands" },
    { v: "advanced", l: "Advanced", d: "Ready for harder drills" }] },
  { id: "minutes", title: "Time per workout", how: "How long is each workout?", layout: "nums",
    options: [15, 20, 30, 45, 60].map((n) => ({ v: n, l: String(n), d: "min" })) },
  { id: "days", title: "Days per week", how: "How many days a week can you train?", layout: "nums",
    options: [2, 3, 4, 5].map((n) => ({ v: n, l: String(n), d: n === 1 ? "day" : "days" })) },
];

const WEEKS = 4, SETS = 5; // course rule: every drill 5 times through
// Reps and work time = course number × level × age (Intermediate 14-17 = the course's own numbers)
const LOAD = { level: { beginner: 0.7, intermediate: 1, advanced: 1.2 }, age: { u10: 0.7, "10-13": 0.85, "14-17": 1, "18+": 1.1 } };
// Rest between rounds, seconds = level base + age extra (20-60 s, the course uses 25-60)
const REST = { level: { beginner: 45, intermediate: 35, advanced: 25 }, age: { u10: 15, "10-13": 5, "14-17": 0, "18+": -5 } };
const TEMPOS = [ // picked by load
  { max: 0.75, l: "Slow and controlled", d: "Clean touches first. Look down if you need to. Speed comes later." },
  { max: 1.05, l: "Quick but clean", d: "Push the pace. If you lose the puck, slow down a notch." },
  { max: Infinity, l: "Game speed", d: "As fast as you can stay clean, eyes up like there's a defender on you." },
];

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const to5 = (n) => 5 * Math.round(n / 5);

// One drill at this load: reps or seconds on, rest, and the seconds 5 rounds take (a counted set ≈ 30 s at the course reps)
function dose(d, load, rest) {
  const work = clamp(to5((d.secs || 30) * load), 15, 40);
  const what = d.secs ? `${work} s on` : `${Math.max(5, Math.round(d.reps * load))} ${d.unit}`;
  return { rx: `${SETS} × ${what}, ${rest} s rest`, secs: SETS * (work + rest) };
}

function buildPlan(a) {
  const age = a.age in LOAD.age ? a.age : "14-17", level = a.level in LOAD.level ? a.level : "intermediate";
  const minutes = a.minutes || 20, days = a.days || 3, N = DRILLS.length;
  const load = LOAD.level[level] * LOAD.age[age], rest = REST.level[level] + REST.age[age];
  const tempo = TEMPOS.find((t) => load < t.max), doses = DRILLS.map((d) => dose(d, load, rest));
  const perDay = Math.min(12, Math.floor((minutes * 60) / Math.max(...doses.map((x) => x.secs)))); // the longest drill still fits
  const spw = days * perDay, k = Math.ceil((N - perDay) / 2);
  let seen = DRILLS.map(() => ({ n: 0, last: -1 })), slot = 0;
  const weeks = [];
  // one week from the current state; shift > 0 starts the review rotation that many drills later
  const buildWeek = (w, open, shift) => {
    const was = seen.map((x) => ({ ...x })), week = DRILLS.map(() => 0), fresh = new Set();
    let at = slot;
    const list = Array.from({ length: days }, (_, di) => {
      // never done first, then least done this week, then least recent
      const ranked = [...Array(open).keys()]
        .sort((x, y) => (was[x].n > 0) - (was[y].n > 0) || week[x] - week[y] || was[x].last - was[y].last || x - y);
      const firstDone = ranked.findIndex((i) => was[i].n > 0), s = di === 0 && firstDone >= 0 ? shift % (open - firstDone) : 0;
      const order = s ? [...ranked.slice(0, firstDone), ...ranked.slice(firstDone + s), ...ranked.slice(firstDone, firstDone + s)] : ranked;
      const pick = order.slice(0, perDay).sort((x, y) => x - y); // easiest first
      const drills = pick.map((i) => {
        const isNew = was[i].n === 0;
        if (isNew) fresh.add(DRILLS[i].mod);
        week[i]++; was[i].n++; was[i].last = at++;
        return { name: DRILLS[i].name, clip: DRILLS[i].clip, mod: DRILLS[i].mod, isNew, rx: doses[i].rx, cue: tempo.l };
      });
      return { n: di + 1, drills, mins: Math.round(pick.reduce((t, i) => t + doses[i].secs, 0) / 60) };
    });
    const mods = [...fresh].sort().map((m) => MODULES[m]).join(" + ");
    return { week: { n: w, days: list, focus: mods ? `New: ${mods}` : `Review: all ${N} drills` }, was, at,
      key: JSON.stringify(list.map((d) => d.drills.map((x) => x.name))) };
  };
  const keys = [];
  for (let w = 1; w <= WEEKS; w++) {
    // drills open by this week: 5 a week in course order, week 4 = review. Sooner when days are short (so all 15 still
    // fit) or long (so a day never repeats a drill, and each week still adds new ones)
    const open = Math.min(N, Math.max(Math.ceil((N * w) / 3), N - spw * (WEEKS - w), perDay + (w - 1) * k));
    let b = buildWeek(w, open, 0);
    for (let shift = 1; keys.includes(b.key) && shift < N; shift++) b = buildWeek(w, open, shift); // never repeat a week
    keys.push(b.key); weeks.push(b.week); seen = b.was; slot = b.at;
  }
  return { age, level, minutes, days, perDay, sets: SETS, rest, load, tempo, weeks };
}

if (typeof module !== "undefined") module.exports = { QUESTIONS, DRILLS, MODULES, WEEKS, SETS, LOAD, REST, TEMPOS, buildPlan };
