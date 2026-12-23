# Hockey Lab: Puck Control Academy site

Wyatt Beck's Hockey Lab ([@whockeylab](https://www.instagram.com/whockeylab/)), built by Truepoint Digital. www.puckcontrolacademy.com; `/` redirects to the sales page.

| Path | What |
|---|---|
| `/lab` | The free confidence test (5 questions → result, fix, drill → offer). `launch/lab-open.html` + `lab/quiz.js` |
| `/academy` | Sales page: VSL → $48 Whop checkout (`plan_PNlGI8SbMx54v`, Academy + Warm-up, first 30). `launch/academy-open.html` |
| `/early` | Same offer for the waitlist (linked from the launch email, `noindex`) |
| `/builder`, `/warmup` | Academy tools, framed inside Whop (`*.whop.com` only) |
| `/terms`, `/privacy` | Terms of Use and Privacy Policy |
| `/api/lead` | The test's email form: Resend contact + result email. Needs `consent: true`; 5/hour per network, 3/hour per email |
| `/api/t`, `/api/events` | First-party funnel events (Upstash Redis, one list per UTC day, 400 days) and the read API for the Analytics app (`ANALYTICS_SECRET`) |
| `/api/spots`, `/api/unsubscribe` | Spots left on the Whop plan; one-click unsubscribe (signed with `FUNNEL_SECRET`) |

`/academy` and `/lab` are served by `api/launch.js` (no-store) so changes go live at once.

## Tracking
- `/t.js` on `/lab`, `/academy`, `/early`: views, test steps and answers, video progress, checkout clicks, scroll, exit. No IP, email only hashed.
  Needs the Upstash store (Vercel Marketplace, `KV_REST_API_URL` / `KV_REST_API_TOKEN`); without it events only go to the function log.
- `/whop-pixel.js` (Whop company `biz_1q5mDCYm5uTfvo`): `page`, `view_content`, `lead`, `initiate_checkout`. CSP allows `https://t.whop.tw`.

## Accessibility
WCAG 2.2 AA (axe-core clean on every page and test screen). White text sits on `--lab-fill` (#3172e4, 4.5:1), blue text stays `--lab`.
The VSL has English captions (`academy/media/promo.en.vtt`), off by default; browsers with captions turned on in system settings show them.

```
npm test                 # API checks (fake Resend/Upstash) + every Workout Builder answer combination
PORT=4381 python3 preview.py   # local preview: /lab, /academy, /early.html, /builder.html
```

`api/_funnel.js` holds the lead/buyer email sequence drafts (not sent yet: the daily job and Wyatt's OK on the copy are still to come).
