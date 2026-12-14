# Hockey Lab: Puck Control Academy site

Wyatt Beck's Hockey Lab ([@whockeylab](https://www.instagram.com/whockeylab/)), built by Truepoint Digital. `/` redirects to the sales page.

| Path | What |
|---|---|
| `/academy` | Landing page, now a **waitlist**: offer → VSL → email sign-up → value stack → info → FAQ → sign-up (Knewave + Barlow, Wyatt blue) |
| `/lab` | Free Lab Session; its last screen has the same waitlist sign-up |
| `/api/waitlist` | Saves the email in Resend (contact property `pca_waitlist` = academy/lab, plus `RESEND_SEGMENT_ID` if set) and sends Wyatt's welcome email to new signups. Env: `RESEND_API_KEY`, `RESEND_FROM`, optional `RESEND_SEGMENT_ID` |
| `/builder` | **AI Workout Builder**, embedded in Whop as a private app on the Academy (same lab green as the sales page) |

## AI Workout Builder
Questions (level, age, where you train, focus, days, session length, optional 30-second touch test) → a 6-week plan in three 2-week phases: an At-home stickhandling / Gym switch, week tabs, session cards, Wyatt's demo clips, a calendar export and saved answers.

- **Stickhandling**: every drill, amount and cue is read off the captions of 9 of Wyatt's reels, and every clip in `builder/clips/` is cut from that reel (`plan.js` links each workout's post). Amounts scale to 15/20/30-minute sessions.
- **Gym**: standard hockey strength work written for the tool (not from Wyatt's videos), with lighter versions for 13-15 and bodyweight only for 12 and under. Wyatt needs to approve it.
- Rule-based: the same answers give the same plan. No model, no network, no accounts.
- `/builder` may be framed by `*.whop.com` only; everything else is `frame-ancestors 'none'`.

```
npm test                 # every answer combination through builder/plan.js (8,640)
python3 serve.py 4310    # local preview: /academy/ and /builder.html (byte ranges for video)
node test-waitlist.js     # the waitlist API against a fake Resend (also run by npm test)
```

## Waitlist mode (now)
- No price anywhere on `/academy`, `/lab` or the welcome email: the price isn't revealed yet. The value stack lists what's inside plus the waitlist bonus (Wyatt's Warm-up Routine, free when they buy at launch).
- The VSL is the waitlist cut: `academy/media/promo-waitlist.mp4?v=1` + `promo-waitlist-poster.jpg?v=1`. **The buy-page VSL `promo.mp4?v=3` + `promo-poster.jpg?v=2` is kept untouched**: switch the `<video>` in `academy/index.html` back to it when the buy page returns (along with the Whop checkout buttons, `plan_yQmjWHWCYmrJB`, and the value-stack prices from git history).

## Before launch
- Whop checkout link on every `.cta` / `.sticky` in `academy/index.html` (now `#`), Wyatt's VSL in the empty `.frame`.
- Paste `https://hockey-lab-workout-creator.vercel.app/builder` into the AI Workout Builder app in Whop (dashboard only).
- Wyatt approves the copy, the gym workouts and the "AI" name (§4).
