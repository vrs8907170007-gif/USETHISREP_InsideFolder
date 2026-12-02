# Visitor counter, reports counter and daily email (v24, updated v25)

## What it does
- **Every public page** loads `js/stats.js`. It counts each visit, each page view and the time a visitor actually spends on each page (only while the tab is visible). The footer shows a live strip: "N visits to this site · M views of this page".
- **Bookstore page** shows visits to the bookstore and to the whole website under its heading.
- **Numerology page** shows "N numerology reports generated" and "M visits to this page" under the launch offer. Reports = full personal reports only (including the 19 emailed before the counter existed). Free Moolank checks are counted separately and appear only in the daily email.
- **Daily email** at about 7 am India time with yesterday's numbers: visits, unique visitors, every page with views and time spent, each visit's path through the site, where visitors came from, reports generated and bookings.
- Nothing personal is stored: no names, birth dates or IP addresses. Search-engine bots are ignored.

## Files
- `js/stats.js` — browser side (added before `</body>` on every public page).
- `api/track.mjs` — records views, time on page, free readings, bookings.
- `api/stats.mjs` — totals for the counters; counts Claude's reports; private day report.
- `api/daily-report.mjs` — builds and emails the daily report (through FormSubmit, like the site's forms).
- `api/_lib.mjs`, `api/_report.mjs` — shared code. No npm packages are needed.
- `vercel.json` — `schedules.daily-website-report` runs the email at 07:00 Asia/Kolkata.

## Switching it on (once)
Done on 3 Dec 2026: `STATS_KEY`, `REPORTS_STARTING_COUNT` (19) and `REPORT_EMAIL` are set in Vercel. Still needed: step 1 (storage), then step 3 (redeploy).

Until step 1 is done the site works exactly as before and the counters stay hidden.
1. **Storage (free):** Vercel → this project → **Storage** → **Create Database** → **Upstash for Redis** → **Free** plan → connect it to this project. This adds `KV_REST_API_URL` and `KV_REST_API_TOKEN` by itself.
2. **Settings → Environment Variables:**
   - `STATS_KEY` — a long random text. Claude uses it to count reports made on direct requests (no booking) and you use it to open any day's report.
   - `REPORT_EMAIL` *(optional)* — where the daily email goes. Default: vsnonchalant@gmail.com. A new address must click FormSubmit's one-time **Activate** email first.
   - `REPORTS_STARTING_COUNT` *(optional)* — reports made before the counter existed that should still be counted.
3. **Redeploy** the latest deployment so the settings take effect.

## Counting Claude's reports
After the report agent emails "Report ready — NM-… — …", it opens
`https://vsofficial.vercel.app/api/stats?claude=NM-XXXXXXX` (one or more references, comma-separated).
Bookings made on the numerology page are recorded automatically, so their references count without a key.
Reports on direct requests with no booking use `CL-<Gmail message id>` and need `&key=STATS_KEY`.
Each reference counts once, however often it is sent.

## Useful links (replace KEY)
- Any day's report as text: `/api/stats?key=KEY&date=2026-12-03&format=text`
- Resend a day's email: `/api/daily-report?key=KEY&date=2026-12-03&force=1`
- Public totals: `/api/stats`

## Letting Claude's cloud sessions count reports
Claude's cloud sessions (the report agent, other chats) can only reach websites on the allowed list. Add `vsofficial.vercel.app` once in Claude → Settings → Capabilities → allowed domains. The report agent then counts each report automatically (PLAYBOOK step 7).

## Reports made in any chat
A scheduled task, "Count reports on website", runs every evening: it finds every "Report ready" email sent since 3 Dec 2026 and registers any that are not counted yet, so reports made in any Claude chat are included.

## Books sold worldwide (v28)
- Shown beside each published book on the Bookstore, in the Bookstore heading and in every footer ("Total worldwide books sold").
- Number = Amazon KDP lifetime units (all formats) + 50 direct sales per published book (`DIRECT_SALES` in `api/_lib.mjs`). Titles on KDP that the site does not list still count in the total.
- Updating Amazon numbers: `/api/stats?setsales=<book-id>:<units>,…&unlisted=<units>&key=STATS_KEY` (send every listed book, zeros included). Public read: `/api/stats?books=1`.
- A scheduled task, "Update book sales from KDP", reads KDP Reports → Orders → Lifetime → Compare books in Vishal's Chrome and sends the numbers.
