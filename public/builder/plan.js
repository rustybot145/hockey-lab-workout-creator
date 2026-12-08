// Workout Builder: two questions (level, time a day) -> a week-by-week program. 4 weeks at a level, then the next
// level (beginner -> intermediate -> expert). Pure: answers + week in, that week's workout out (builder.js draws it,
// test.js checks every answer and week). Same answers, same workout.
//
// Every drill is one of the 15 Puck Control Academy lessons, in course order (module 1 = easiest, module 4 = hardest),
// 5 per level so each lesson is used once. Clips are 4 s cut from that lesson's video (Wyatt's Drive originals, slowed set).
// Beginner = Hand Speed + first 2 Puck Control; Intermediate = rest of Puck Control + first 3 Power And Movement;
// Expert = last Power And Movement + all of Advanced Handling And Finesse.

const WORKOUTS = {
  beginner: { title: "Hand speed + control", gear: "your stick, 2 pucks and something to go around, like a cone", drills: [
    { name: "Isolated top hand dribble", clip: "c-top-hand" },
    { name: "Two puck switch", clip: "c-two-puck-switch" },
    { name: "Quick touch front dribble", clip: "c-quick-touch-front" },
    { name: "Circular pushes around an obstacle", clip: "c-circular-pushes" },
    { name: "Circular toe drags around an obstacle", clip: "c-circular-toe-drags" },
  ] },
  intermediate: { title: "Control + power", gear: "your stick, 5 pucks and something to go around, like a cone", drills: [
    { name: "Figure eights", clip: "c-figure-eights" },
    { name: "Five puck weave", clip: "c-five-puck-weave" },
    { name: "Wide set dribble", clip: "c-wide-set" },
    { name: "Five puck weave with quick touches", clip: "c-weave-quick-touches" },
    { name: "Forehand to backhand quick stick fakes", clip: "c-fh-bh-fakes" },
  ] },
  expert: { title: "Advanced handling", gear: "your stick, a few pucks and something to go around, like a cone", drills: [
    { name: "Backhand to forehand quick stick fakes", clip: "c-bh-fh-fakes" },
    { name: "L drill crossbody toe drag", clip: "c-l-crossbody" },
    { name: "Circular backhand toe drags around an obstacle", clip: "c-backhand-toe-drags" },
    { name: "Toe drag and push figure eight", clip: "c-toe-drag-push-8" },
    { name: "L drill with extra push through", clip: "c-l-push-through" },
  ] },
};

const QUESTIONS = [
  { id: "level", title: "Your level", how: "4 weeks at your level, then you move up.", options: [
    { v: "beginner", l: "Beginner", d: "Learning to handle the puck" },
    { v: "intermediate", l: "Intermediate", d: "Comfortable, want quicker hands" },
    { v: "expert", l: "Expert", d: "Ready for harder drills" }] },
  { id: "minutes", title: "Time a day", how: "How long can you practice each day?", layout: "three",
    options: [10, 20, 30].map((n) => ({ v: n, l: String(n), d: "minutes" })) },
];

const LEVELS = ["beginner", "intermediate", "expert"], WEEKS = 4; // weeks at each level before moving up

// a.week counts finished weeks since they started (0 = week 1). Every drill gets an equal share of the time.
function buildPlan(a) {
  const start = Math.max(0, LEVELS.indexOf(a.level)), total = (LEVELS.length - start) * WEEKS;
  const done = Math.min(Math.max(0, Math.floor(a.week) || 0), total - 1); // past the end: stay on the last week
  const level = LEVELS[start + Math.floor(done / WEEKS)], week = (done % WEEKS) + 1;
  const w = WORKOUTS[level], minutes = a.minutes || 20, each = minutes / w.drills.length;
  return { ...w, level, week, weeks: WEEKS, minutes, last: done === total - 1,
    next: week === WEEKS && done < total - 1 ? LEVELS[start + Math.floor(done / WEEKS) + 1] : null, // moving up after this week
    drills: w.drills.map((d) => ({ ...d, rx: `${each} min` })) };
}

if (typeof module !== "undefined") module.exports = { QUESTIONS, WORKOUTS, LEVELS, WEEKS, buildPlan };
