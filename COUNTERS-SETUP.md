# Visitor counter, reports counter and daily email (v24)

## What it does
- **Every public page** loads `js/stats.js`. It counts each visit, each page view and the time a visitor actually spends on each page (only while the tab is visible). The footer shows "N visits to this site".
- **Numerology page** shows "N numerology reports generated" under the launch offer: free Moolank readings done on the page, plus full reports made by Claude.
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
