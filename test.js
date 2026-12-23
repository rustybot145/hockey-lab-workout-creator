// Every answer combination through the Workout Builder (public/builder/plan.js): 4 weeks, every day fits the time,
// no drill twice in a day, no week repeated, all 15 course drills used, and every clip is on disk.
const fs = require("fs"), path = require("path");
const { QUESTIONS, DRILLS, WEEKS, buildPlan } = require("./public/builder/plan.js");
const clips = new Set(fs.readdirSync(path.join(__dirname, "public/builder/clips")));
const opts = (id) => QUESTIONS.find((q) => q.id === id).options.map((o) => o.v);
const assert = (ok, msg, a) => { if (!ok) { console.error("FAIL:", msg, JSON.stringify(a)); process.exit(1); } };

let n = 0;
for (const age of opts("age")) for (const level of opts("level")) for (const minutes of opts("minutes")) for (const days of opts("days")) {
  const a = { age, level, minutes, days }, p = buildPlan(a), used = new Set(), weeks = new Set();
  assert(p.weeks.length === WEEKS && p.perDay >= 1, "4 weeks, at least one drill a day", a);
  for (const w of p.weeks) {
    assert(w.days.length === days, "one workout per training day", a);
    weeks.add(JSON.stringify(w.days.map((d) => d.drills.map((x) => x.name))));
    for (const d of w.days) {
      assert(d.drills.length === p.perDay && d.mins <= minutes, "fills the time without going over", a);
      assert(new Set(d.drills.map((x) => x.name)).size === d.drills.length, "no drill twice in a day", a);
      for (const x of d.drills) { used.add(x.name); assert(clips.has(`${x.clip}.mp4`), `clip ${x.clip}`, a); }
    }
  }
  assert(weeks.size === WEEKS, "no week repeated", a);
  assert(used.size === DRILLS.length, "all 15 drills used", a);
  n++;
}
assert(JSON.stringify(buildPlan({})) === JSON.stringify(buildPlan({ age: "14-17", level: "intermediate", minutes: 20, days: 3 })), "defaults");
console.log(`ok: ${n} answer combinations`);
