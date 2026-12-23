// Shared funnel logic for Puck Control Academy (files starting with "_" are not routes on Vercel).
//
// Stages, stored as Resend contact properties (strings):
//   pca_funnel   "lead" (took the free test and gave an email) | "buyer" ($48 Academy) | "coaching" ($197)
//   pca_result   rush | eyes | freeze | speed  (the free hockey IQ test result)
//   pca_lead_at  ISO time they became a lead     pca_lseq  last lead email sent (0-5)
//   pca_buyer_at ISO time of the $48 purchase    pca_bseq  last buyer email sent (0-4)
// Buyers come from Whop (memberships on the $48 plans), matched by email. A buyer stops getting lead emails.
// A coaching buyer stops getting coaching pitches.
//
// EVERY EMAIL BELOW IS A DRAFT IN WYATT'S NAME: it needs Wyatt's OK (agreement §4) before FUNNEL_SEND=on.
const crypto = require("node:crypto");

const SITE = "https://www.puckcontrolacademy.com";
const ACADEMY = "https://whop.com/checkout/plan_PNlGI8SbMx54v"; // first 30: Academy + free Warm-up Routine
const COACHING = "https://whop.com/checkout/plan_gJEOLP832mYuk";
const ACADEMY_PLANS = ["plan_yQmjWHWCYmrJB", "plan_PNlGI8SbMx54v"]; // public $48 + waitlist-bonus $48
const COACHING_PLANS = ["plan_gJEOLP832mYuk"];
const LEAD_DAYS = [0, 1, 2, 3, 5, 7]; // L0 is sent at signup, L1-L5 by the daily job
const BUYER_DAYS = [0, 1, 3, 5, 8]; // index 0 unused (Whop sends the receipt + access), B1-B4 by the daily job
const DAY = 864e5;

const RESULT = {
  rush: { title: "rushing under pressure", fix: "puck control", module: "Puck Control",
    drill: "Forehand push around obstacle. Push the puck out around something and pull it back for 20 seconds. Then slow it down: puck out in front, soft hands, smooth first, then fast. Go again.", reel: "DTJSQImEgY0",
    game: "In practice nobody is coming at you, so you have time. In a game a defender closes and your brain says get rid of it. The fix is control: when the puck feels safe on your stick, you stop rushing." },
  eyes: { title: "watching the puck, not the play", fix: "puck awareness", module: "Hand Speed",
    drill: "Front dribble. Quick touches in front of you for 20 seconds. Then pick a spot at eye level, keep your eyes on it and feel the puck with your bottom hand. Go again.", reel: "DSYkNg7j99K",
    game: "In practice you can look down and nothing happens. In a game, looking down is when you miss the pass or get hit. The fix is hands you trust, so your eyes can come up." },
  freeze: { title: "freezing with the puck", fix: "decision-making", module: "Advanced Handling and Finesse",
    drill: "Flip to pull fake. Fake one way, pull it the other, for 20 seconds. Then decide the move before you start it and commit at full effort. Go again.", reel: "DSYkNg7j99K",
    game: "In practice you know what's coming. In a game you have to pick a move in a second, and if you've never practiced picking fast, you freeze. The fix is moves you've done so often that choosing one is automatic." },
  speed: { title: "losing it when your feet move", fix: "control at speed", module: "Power and Movement",
    drill: "Two step shuffle. Shuffle two steps side to side with the puck in front of you for 20 seconds. Then keep the puck in the same spot while your feet move: small touches. Go again.", reel: "DVU06-9EUMh",
    game: "In practice you handle the puck standing still. In a game you're always moving. The fix is training your feet and hands together, so control doesn't disappear at speed." },
};

// The result exactly as the free test shows it (copied from public/lab/quiz.js RESULTS: keep the two in step).
const SCREEN = {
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

// ---------- copy (drafts) ----------
// Each email answers one question a player has at that point, for their own result. Short, plain, "Stay consistent".
// Facts only from /academy, course.json, the Builder and the DMs already on /academy. No results promised, no fake urgency.
function leadEmail(step, c) {
  const r = RESULT[c.result] || RESULT.eyes, s = SCREEN[c.result] || SCREEN.eyes;
  const lab = SITE + "/lab", reel = "https://www.instagram.com/reel/" + r.reel + "/";
  const E = [
    { subject: "Your confidence test result (and a drill)", lines: [
      `Hey, it's Wyatt from Hockey Lab. Here is your result, so you have it.`,
      `Your result: ${s.title}`,
      `Your exact problem: ${s.problem}`,
      `What it looks like in a game: ${s.game}`,
      `Why it happens: ${s.why}`,
      `How to fix it: ${s.how}`,
      `Your drill for today: ${s.drillName}. ${s.drill.map((x, i) => `${i + 1}) ${x}`).join(" ")}`,
      `Every day after that: 1) ${s.steps[0]} 2) ${s.steps[1]}`,
      `There are 2 ways to fix it. 1) Build your own plan and guess what to do each day. Guessing is how you got stuck. 2) Use my plan. It's the plan I train with myself, laid out day by day, and it starts you on ${r.module}, for your exact problem. The Workout Builder gives you a set plan for your skill level. You can ask me questions any time. It's a one-time fee, you keep it forever, and it costs less than 1 hour with a private coach. Join now and you also get my Warm-up Routine free. Only 30 players in total get the program in this first group, so now is the time to get in.`,
    ], cta: ["Show me the plan", SITE + "/academy"], alt: ["Watch the drill", reel] },
    { subject: "Why you play better in practice than games", lines: [
      `A lot of players told me they play better in practice than in games. Here's why.`,
      r.game,
      `That doesn't come from one good practice. It comes from the right reps, a little harder every week.`,
    ], cta: ["Watch your drill", reel], alt: ["Build my training plan · $48", ACADEMY] },
    { subject: "A real player's story", lines: [
      `A parent sent me this: "My boy did make AAA. Thanks to the routine I put together based on your videos."`,
      `No secret. They picked drills, did them in order and stuck with it.`,
      `That's what the Academy does for you: the drills in order, starting with ${r.module}, with the reps and rest already planned.`,
    ], cta: ["Build my training plan · $48", ACADEMY] },
    { subject: "What should you practice tomorrow?", lines: [
      `Quick question. What are you practicing tomorrow?`,
      `If the answer is "I'll find something on Instagram," that's the problem. Random drills feel like work, but they don't build on each other.`,
      `For ${r.fix}, you need to know when to make it harder, when to add speed and what comes next. That's the plan I'll build you.`,
    ], cta: ["Build my training plan · $48", ACADEMY] },
    { subject: "Your first week inside the Academy", lines: [
      `Here's what week one looks like.`,
      `You watch the course tour, then open the Workout Builder. Pick your skill level, age and availability, and it lays out your next 1 to 4 weeks.`,
      `Every lesson has my drill video with the reps and rest under it. Do each drill 5 times through, or until it's clean at full speed. You'd start with ${r.module}.`,
      `All you need is your stick, gloves and a few pucks, or a ball.`,
    ], cta: ["Build my training plan · $48", ACADEMY] },
    { subject: "Retake your hockey IQ test", lines: [
      `It's been a week. Retake the test.`,
      `Last time you were ${r.title}. Let's see if that's changed.`,
      `If you want the full four-week plan after, it's right there. $48, pay once, yours to keep.`,
      `Put in the work. Stay consistent.`,
    ], cta: ["Retake the test", lab], alt: ["Build my training plan · $48", ACADEMY] },
  ];
  return E[step];
}

function buyerEmail(step) {
  const coaching = "4 weeks of 1-on-1 with me: a weekly call, I review your video every week, a group call, and you can DM me. $197, 15 spots.";
  const E = [
    null,
    { subject: "Where to start", lines: [
      `You're in. Appreciate it 🤙`,
      `Start here: watch the course tour, then open the Workout Builder. Answer 4 questions (age, level, days, minutes) and it plans your next 4 weeks.`,
      `Then work the modules in order: Hand Speed, Puck Control, Power and Movement, Advanced Handling and Finesse.`,
      `Stay consistent.`,
    ], cta: ["Open the Academy", "https://whop.com/hub"] },
    { subject: "Are you doing it right?", lines: [
      `Easy way to check: film yourself doing one drill. Phone on the floor, from the side.`,
      `Watch it next to my video. Is the puck as close? Are your eyes up as much? Fix one thing at a time.`,
      `If you want me to watch it and tell you what to fix, that's what coaching is. More on that in a couple days.`,
    ], cta: ["Open the Academy", "https://whop.com/hub"] },
    { subject: "At home vs on the ice", lines: [
      `The Academy gives you the drills and the plan. What it can't do is watch you.`,
      `Coaching is ${coaching}`,
      `It's for players who want someone to tell them exactly what to fix each week.`,
    ], cta: ["Add coaching · $197", COACHING] },
    { subject: "Retest, then decide", lines: [
      `Go retake your hockey IQ test.`,
      `Better? Keep going with the Builder. Stuck on the same thing? That's when coaching helps most: ${coaching}`,
      `Either way, stay consistent.`,
    ], cta: ["Retake the test", SITE + "/lab"], alt: ["Add coaching · $197", COACHING] },
  ];
  return E[step];
}

// ---------- unsubscribe ----------
function unsubToken(email, secret) {
  return crypto.createHmac("sha256", secret).update(email).digest("base64url").slice(0, 32);
}
function unsubUrl(email, secret) {
  return `${SITE}/api/unsubscribe?e=${encodeURIComponent(email)}&t=${unsubToken(email, secret)}`;
}

// ---------- render ----------
const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
function render(mail, email, secret) {
  const unsub = unsubUrl(email, secret);
  const text = [...mail.lines, "", `${mail.cta[0]}: ${mail.cta[1]}`, ...(mail.alt ? [`${mail.alt[0]}: ${mail.alt[1]}`] : []),
    "", "Wyatt", "Hockey Lab", "", `Don't want these? ${unsub}`].join("\n\n").replace(/\n{3,}/g, "\n\n");
  const P = "margin:0 0 16px;font:16px/1.6 Helvetica,Arial,sans-serif;color:#eef2ec";
  const btn = ([label, url], main) => `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:4px 0 16px"><tr><td style="background:${main ? "#3478f0" : "transparent"};border:1px solid #3478f0;border-radius:10px"><a href="${esc(url)}" style="display:inline-block;padding:14px 22px;font:900 16px/1 'Arial Black',Impact,Helvetica,sans-serif;text-transform:uppercase;color:#ffffff;text-decoration:none">${esc(label)}</a></td></tr></table>`;
  const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"><title>${esc(mail.subject)}</title></head>
<body style="margin:0;padding:0;background:#0b0c0c"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0b0c0c"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
<tr><td style="padding:0 4px 20px;font:600 13px/1 Helvetica,Arial,sans-serif;letter-spacing:2px;text-transform:uppercase;color:#dcc49a">Hockey Lab &middot; Puck Control Academy</td></tr>
<tr><td style="background:#141615;border:1px solid #262a28;border-top:3px solid #3478f0;border-radius:14px;padding:28px 24px">
${mail.lines.map((l) => `<p style="${P}">${esc(l)}</p>`).join("")}
${btn(mail.cta, true)}${mail.alt ? btn(mail.alt, false) : ""}
<p style="margin:8px 0 0;font:16px/1.5 Helvetica,Arial,sans-serif;color:#eef2ec">Wyatt<br><span style="color:#bcae96">Hockey Lab</span></p>
</td></tr>
<tr><td style="padding:18px 4px 0;font:13px/1.5 Helvetica,Arial,sans-serif;color:#8a8478">You're getting this from puckcontrolacademy.com. <a href="${esc(unsub)}" style="color:#8a8478">Unsubscribe</a></td></tr>
</table></td></tr></table></body></html>`;
  return { subject: mail.subject, text, html, headers: { "List-Unsubscribe": `<${unsub}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" } };
}

// ---------- the rule: what should happen to one contact today (pure, tested in test-funnel.js) ----------
// c: { email, unsubscribed, funnel, result, lead_at, lseq, buyer_at, bseq }  whop: { buyerAt?, coachingAt? }
function decide(c, whop, now) {
  const set = {};
  if (whop.coachingAt && c.funnel !== "coaching") set.pca_funnel = "coaching";
  else if (whop.buyerAt && !["buyer", "coaching"].includes(c.funnel)) set.pca_funnel = "buyer";
  if (whop.buyerAt && !c.buyer_at) set.pca_buyer_at = new Date(whop.buyerAt).toISOString();
  const stage = set.pca_funnel || c.funnel;
  let send = null;
  if (!c.unsubscribed) {
    if (stage === "lead" && c.lead_at) {
      const next = Number(c.lseq || 0) + 1, days = (now - Date.parse(c.lead_at)) / DAY;
      if (next < LEAD_DAYS.length && days >= LEAD_DAYS[next]) { send = { kind: "lead", step: next }; set.pca_lseq = String(next); }
    } else if (stage === "buyer") {
      const since = Date.parse(set.pca_buyer_at || c.buyer_at), next = Number(c.bseq || 0) + 1;
      if (next < BUYER_DAYS.length && (now - since) / DAY >= BUYER_DAYS[next]) { send = { kind: "buyer", step: next }; set.pca_bseq = String(next); }
    } // coaching: nothing more to pitch
  }
  return { set, send };
}

// ---------- API helpers ----------
async function resend(key, path, { method = "GET", body, idem } = {}) {
  const init = { method, headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", ...(idem ? { "Idempotency-Key": idem } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}) };
  for (let i = 0; i < 3; i++) {
    const r = await fetch("https://api.resend.com" + path, init);
    if (r.status !== 429) return r;
    await new Promise((ok) => setTimeout(ok, 1100)); // shared rate limit across all client sites
  }
  throw new Error("resend rate limited " + path);
}
const prop = (p, k) => p?.[k]?.value ?? p?.[k] ?? undefined;
function fromResend(x) {
  const p = x.properties || {};
  return { email: x.email, unsubscribed: !!x.unsubscribed, funnel: prop(p, "pca_funnel"), result: prop(p, "pca_result"),
    lead_at: prop(p, "pca_lead_at"), lseq: prop(p, "pca_lseq"), buyer_at: prop(p, "pca_buyer_at"), bseq: prop(p, "pca_bseq") };
}

// Whop: who bought which plan. Membership email field name to verify on the first live dry run.
async function whopBuyers(key, account) {
  const out = new Map(); // email -> { buyerAt, coachingAt }
  for (const [plans, field] of [[ACADEMY_PLANS, "buyerAt"], [COACHING_PLANS, "coachingAt"]]) {
    for (const plan of plans) {
      let cursor = null;
      do {
        const q = new URLSearchParams({ account_id: account, plan_ids: plan, first: "100", ...(cursor ? { after: cursor } : {}) });
        const r = await fetch("https://api.whop.com/api/v1/memberships?" + q, { headers: { Authorization: `Bearer ${key}` } });
        if (!r.ok) throw new Error(`whop memberships ${r.status} ${(await r.text()).slice(0, 200)}`);
        const d = await r.json();
        for (const m of d.data || []) {
          const email = String(m.user?.email || m.email || "").toLowerCase();
          if (!email || ["canceled", "expired"].includes(m.status) && field === "buyerAt") continue;
          const at = Date.parse(m.created_at) || Date.now();
          const cur = out.get(email) || {};
          if (!cur[field] || at < cur[field]) cur[field] = at;
          out.set(email, cur);
        }
        cursor = d.page_info?.has_next_page ? d.page_info.end_cursor : null;
      } while (cursor);
    }
  }
  return out;
}

module.exports = { SITE, ACADEMY, COACHING, LEAD_DAYS, BUYER_DAYS, RESULT, leadEmail, buyerEmail, render, decide,
  unsubToken, resend, fromResend, whopBuyers };
