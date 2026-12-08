// Workout Builder: two questions (level, time a day) -> one at-home stickhandling workout. Pure: answers in,
// workout out (builder.js draws it, test.js checks every answer). Same answers, same workout.
//
// Every drill, name and cue comes off the burned-in captions of Wyatt's reels, and every clip is cut from that reel:
// w2 DWSG6f6AeBC, w3 DT240QGEf5S, w4 DRTKEpuDGg0, w6 DdVae0ox6xF.

const WORKOUTS = {
  beginner: { title: "The basics", gear: "a stick and a puck", drills: [
    { name: "Front dribble", clip: "w4-front-dribble" },
    { name: "Forehand dribble", clip: "w4-forehand-dribble" },
    { name: "Front dribble, wide", clip: "w4-front-space", cue: "Use as much space as possible." },
    { name: "Quick lateral pulls", clip: "w4-lateral-pulls" },
    { name: "Quick touches", clip: "w4-quick-touches", cue: "Until your forearms burn." },
  ] },
  intermediate: { title: "Hands around pucks", gear: "3 pucks", drills: [
    { name: "Quick tight handles", clip: "w6-tight-handles" },
    { name: "Circular pushes", clip: "w2-circular-pushes" },
    { name: "Circular toe drags", clip: "w2-circular-toe-drags" },
    { name: "Figure eights", clip: "w2-figure-eights" },
    { name: "Quick touches with head fakes", clip: "w6-head-fakes" },
  ] },
  expert: { title: "Hard mode", gear: "a second stick and a few pucks", drills: [
    { name: "Quick handles through a stick", clip: "w3-through-stick" },
    { name: "Quick handles, eyes closed", clip: "w3-eyes-closed" },
    { name: "Handle + toe drag through the stick", clip: "w3-handle-toe-drag" },
    { name: "Backhand toe drag through the stick", clip: "w3-backhand-toe-drag" },
    { name: "Figure 8s through the stick", clip: "w3-figure-8s" },
  ] },
};

const QUESTIONS = [
  { id: "level", title: "Your level", options: [
    { v: "beginner", l: "Beginner", d: "Learning to handle the puck" },
    { v: "intermediate", l: "Intermediate", d: "Comfortable, want quicker hands" },
    { v: "expert", l: "Expert", d: "Ready for harder drills" }] },
  { id: "minutes", title: "Time a day", how: "How long can you practice each day?", layout: "three",
    options: [10, 20, 30].map((n) => ({ v: n, l: String(n), d: "minutes" })) },
];

// the workout: every drill gets an equal share of the time
function buildPlan(a) {
  const w = WORKOUTS[a.level] || WORKOUTS.beginner, minutes = a.minutes || 20, each = minutes / w.drills.length;
  return { ...w, level: a.level in WORKOUTS ? a.level : "beginner", minutes, drills: w.drills.map((d) => ({ ...d, rx: `${each} min` })) };
}

if (typeof module !== "undefined") module.exports = { QUESTIONS, WORKOUTS, buildPlan };
