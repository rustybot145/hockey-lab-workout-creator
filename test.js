// Runs every answer through the Workout Builder (public/builder/plan.js): each workout fills the time and every clip is on disk.
const fs = require("fs"), path = require("path");
const { QUESTIONS, buildPlan } = require("./public/builder/plan.js");
const clips = new Set(fs.readdirSync(path.join(__dirname, "public/builder/clips")));
const opts = (id) => QUESTIONS.find((q) => q.id === id).options.map((o) => o.v);
const assert = (ok, msg, a) => { if (!ok) { console.error("FAIL:", msg, JSON.stringify(a)); process.exit(1); } };

let n = 0;
for (const level of opts("level")) for (const minutes of opts("minutes")) {
  const a = { level, minutes }, p = buildPlan(a);
  assert(p.level === level && p.drills.length > 0, "workout for level", a);
  assert(p.drills.reduce((t, d) => t + parseFloat(d.rx), 0) === minutes, "fills the time", a);
  for (const d of p.drills) assert(Number.isInteger(parseFloat(d.rx)) && clips.has(`${d.clip}.mp4`) && clips.has(`${d.clip}.jpg`), `drill ${d.name}`, a);
  n++;
}
console.log(`ok: ${n} combinations`);
