// POST /api/waitlist {email, source, hp_field}: puts the email on the Puck Control Academy waitlist in Resend and sends
// Wyatt's welcome email. Called by /academy (source "academy") and the Lab Session's last screen (source "lab").
// Env (Vercel):
//   RESEND_API_KEY     required
//   RESEND_FROM        e.g. "Wyatt Beck <wyatt@puckcontrolacademy.com>", on a domain verified in Resend. Without it the
//                      signup is still saved, but no welcome email goes out.
//   RESEND_SEGMENT_ID  optional: the "Puck Control Academy waitlist" segment, so a launch broadcast can target the list.
// Every signup gets the contact property pca_waitlist = "academy" or "lab" (where they joined). That mark is also how a repeat
// signup is spotted: Resend's create-contact quietly updates an existing contact instead of failing, and contacts are shared
// across the whole Resend account (Hard 2 Break, Through His Lens), so "already a contact" doesn't mean "already on this list".
const API = "https://api.resend.com";
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ error: "post_only" });
  if (!sameOrigin(req)) return res.status(403).json({ error: "forbidden" }); // only this site's own pages
  const body = typeof req.body === "string" ? safeJson(req.body) : req.body || {};
  if (body.hp_field) return res.status(200).json({ ok: true }); // honeypot: people never see the field, bots fill it in
  const email = String(body.email || "").trim().toLowerCase();
  if (email.length > 254 || !EMAIL.test(email)) return res.status(400).json({ error: "invalid_email" });
  const source = body.source === "lab" ? "lab" : "academy";

  const key = process.env.RESEND_API_KEY, segment = process.env.RESEND_SEGMENT_ID;
  if (!key) return res.status(503).json({ error: "not_configured" });
  const resend = (path, opts) => call(key, path, opts);
  const contact = `/contacts/${encodeURIComponent(email)}`;
  try {
    const found = await resend(contact);
    if (!found.ok && found.status !== 404) throw new Error(`lookup ${found.status} ${await found.text()}`);
    if (found.ok && (await found.json()).properties?.pca_waitlist?.value) return res.status(200).json({ ok: true, already: true });

    // new contacts go straight into the segment; someone already on another client's list is added to it separately
    const saved = await resend("/contacts", { method: "POST", body: {
      email, properties: { pca_waitlist: source }, ...(segment && !found.ok ? { segments: [{ id: segment }] } : {}) } });
    if (!saved.ok) throw new Error(`save ${saved.status} ${await saved.text()}`);
    if (segment && found.ok) {
      const added = await resend(`${contact}/segments/${segment}`, { method: "POST" });
      if (!added.ok) throw new Error(`segment ${added.status} ${await added.text()}`);
    }
    await welcome(resend, email);
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error("waitlist", String(e.message).slice(0, 300));
    return res.status(502).json({ error: "save_failed" });
  }
};

function sameOrigin(req) {
  try { return new URL(req.headers.origin).host === req.headers.host; } catch { return false; }
}
function safeJson(s) { try { return JSON.parse(s); } catch { return {}; } }

// One retry on 429: the account's rate limit is shared with the other clients' sites.
async function call(key, path, { method = "GET", body, idem } = {}) {
  const init = { method, headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", ...(idem ? { "Idempotency-Key": idem } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}) };
  const r = await fetch(API + path, init);
  if (r.status !== 429) return r;
  await new Promise((ok) => setTimeout(ok, 1100));
  return fetch(API + path, init);
}

// The welcome goes to new signups only. A failed send is logged but never blocks the signup.
async function welcome(resend, to) {
  const from = process.env.RESEND_FROM;
  if (!from) return console.error("welcome skipped: RESEND_FROM not set");
  const r = await resend("/emails", { method: "POST", idem: `pca-welcome-${to}`, body: { from, to: [to], subject: SUBJECT, text: TEXT, html: HTML } });
  if (!r.ok) console.error("welcome", r.status, (await r.text()).slice(0, 300));
}

// ---- Welcome email, in Wyatt's words (needs his OK, agreement §4). Facts only from /academy, /warmup and course.json.
// No price (not revealed yet) and no launch date. The bonus comes with the purchase, not with the signup.
const LAB = "https://www.puckcontrolacademy.com/lab";
const MODULES = [
  ["Start Here", "The course tour. I show you how the program works."],
  ["Module 1: Hand Speed", "Quicker hands and soft touches at game pace."],
  ["Module 2: Puck Control", "Full control in tight spaces."],
  ["Module 3: Power And Movement", "Move the puck with purpose and power."],
  ["Module 4: Advanced Handling And Finesse", "Creativity, deception and precision."],
];
const SUBJECT = "You're on the Puck Control Academy waitlist";
const TEXT = `Hey, Wyatt here from Hockey Lab.

You're on the Puck Control Academy waitlist. When it opens, I'll email you the link.

Here's what's inside:

${MODULES.map(([t, d]) => `${t}. ${d}`).join("\n")}

15 drill videos, all at real speed. Everything runs at home, off the ice. Your stick, a few pucks, something to go around like a cone, and a smooth surface.

Plus the Workout Builder. Answer a few questions and it plans your week of at-home stickhandling.

Waitlist bonus: my Warm-up Routine, the 11 moves I do before every workout and every game. It's yours free when you buy the Academy at launch.

Want to start now? Run a free Lab Session: 3 drills, about 10 minutes, at home.
${LAB}

Put in the work. Stay consistent.
Wyatt
Hockey Lab

You're getting this because you joined the waitlist at puckcontrolacademy.com.`;

const P = "margin:0 0 16px;font:16px/1.6 Helvetica,Arial,sans-serif;color:#eef2ec";
const HTML = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"><meta name="supported-color-schemes" content="dark"><title>${SUBJECT}</title></head>
<body style="margin:0;padding:0;background:#0b0c0c">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0b0c0c"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
<tr><td style="padding:0 4px 20px;font:600 13px/1 Helvetica,Arial,sans-serif;letter-spacing:2px;text-transform:uppercase;color:#dcc49a">Hockey Lab &middot; Puck Control Academy</td></tr>
<tr><td style="background:#141615;border:1px solid #262a28;border-top:3px solid #3478f0;border-radius:14px;padding:28px 24px">
<h1 style="margin:0 0 20px;font:900 28px/1.1 'Arial Black',Impact,Helvetica,sans-serif;text-transform:uppercase;color:#eef2ec">You're on <span style="color:#3478f0">the list.</span></h1>
<p style="${P}">Hey, Wyatt here from Hockey Lab.</p>
<p style="${P}">You're on the Puck Control Academy waitlist. When it opens, I'll email you the link.</p>
<p style="margin:24px 0 10px;font:600 13px/1 Helvetica,Arial,sans-serif;letter-spacing:2px;text-transform:uppercase;color:#dcc49a">What's inside</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 20px">${MODULES.map(([t, d]) =>
  `<tr><td style="padding:10px 0;border-bottom:1px solid #262a28;font:16px/1.45 Helvetica,Arial,sans-serif;color:#eef2ec"><b style="color:#3478f0">${t}</b><br><span style="color:#bcae96">${d}</span></td></tr>`).join("")}</table>
<p style="${P}">15 drill videos, all at real speed. Everything runs at home, off the ice. Your stick, a few pucks, something to go around like a cone, and a smooth surface.</p>
<p style="${P}">Plus the <b>Workout Builder</b>. Answer a few questions and it plans your week of at-home stickhandling.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 20px"><tr><td style="border:1px dashed #3478f0;border-radius:10px;padding:16px;font:16px/1.5 Helvetica,Arial,sans-serif;color:#eef2ec"><span style="font:600 12px/1 Helvetica,Arial,sans-serif;letter-spacing:2px;text-transform:uppercase;color:#5a95f5">Waitlist bonus</span><br><b style="display:inline-block;margin-top:6px;font:900 18px/1.2 'Arial Black',Impact,Helvetica,sans-serif;text-transform:uppercase;color:#eef2ec">My Warm-up Routine</b><br><span style="color:#bcae96">The 11 moves I do before every workout and every game. It's yours free when you buy the Academy at launch.</span></td></tr></table>
<p style="${P}">Want to start now? Run a free Lab Session: 3 drills, about 10 minutes, at home.</p>
<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 24px"><tr><td style="background:#3478f0;border-radius:10px"><a href="${LAB}" style="display:inline-block;padding:14px 22px;font:900 16px/1 'Arial Black',Impact,Helvetica,sans-serif;text-transform:uppercase;color:#ffffff;text-decoration:none">Start the free Lab Session</a></td></tr></table>
<p style="margin:0;font:900 18px/1.3 'Arial Black',Impact,Helvetica,sans-serif;text-transform:uppercase;color:#dcc49a">Put in the work. Stay consistent.</p>
<p style="margin:8px 0 0;font:16px/1.5 Helvetica,Arial,sans-serif;color:#eef2ec">Wyatt<br><span style="color:#bcae96">Hockey Lab</span></p>
</td></tr>
<tr><td style="padding:18px 4px 0;font:13px/1.5 Helvetica,Arial,sans-serif;color:#8a8478">You're getting this because you joined the waitlist at puckcontrolacademy.com.</td></tr>
</table></td></tr></table></body></html>`;

module.exports.email = { SUBJECT, TEXT, HTML }; // for test-waitlist.js and previews
