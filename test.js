// Runs every answer and every week through the Workout Builder (public/builder/plan.js): each workout fills the time,
// every clip is on disk, and the weeks go 1-4 at a level, then up a level, ending after expert week 4.
const fs = require("fs"), path = require("path");
const { QUESTIONS, LEVELS, WEEKS, buildPlan } = require("./public/builder/plan.js");
const clips = new Set(fs.readdirSync(path.join(__dirname, "public/builder/clips")));
const opts = (id) => QUESTIONS.find((q) => q.id === id).options.map((o) => o.v);
const assert = (ok, msg, a) => { if (!ok) { console.error("FAIL:", msg, JSON.stringify(a)); process.exit(1); } };

let n = 0;
for (const level of opts("level")) for (const minutes of opts("minutes")) {
  const total = (LEVELS.length - LEVELS.indexOf(level)) * WEEKS;
  for (let week = 0; week < total + 2; week++) { // +2: past the end stays on the last week
    const a = { level, minutes, week }, p = buildPlan(a), d = Math.min(week, total - 1);
    assert(p.level === LEVELS[LEVELS.indexOf(level) + Math.floor(d / WEEKS)] && p.week === d % WEEKS + 1, "level/week", a);
    assert(p.last === (d === total - 1) && (p.next !== null) === (p.week === WEEKS && !p.last), "last/next", a);
    assert(p.drills.reduce((t, x) => t + parseFloat(x.rx), 0) === minutes, "fills the time", a);
    for (const x of p.drills) assert(Number.isInteger(parseFloat(x.rx)) && clips.has(`${x.clip}.mp4`) && clips.has(`${x.clip}.jpg`), `drill ${x.name}`, a);
    n++;
  }
}
assert(buildPlan({ level: "beginner", minutes: 20 }).week === 1, "no week = week 1");
console.log(`ok: ${n} answer/week combinations`);
