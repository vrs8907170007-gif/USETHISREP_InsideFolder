// GET /api/daily-report — emails yesterday's website report (India time).
// Run every morning at 7 am India time by the Vercel schedule in vercel.json.
// Manual run or resend: /api/daily-report?key=STATS_KEY&date=YYYY-MM-DD&force=1
// Email goes through FormSubmit, the same free service the site's forms already use,
// to REPORT_EMAIL (Vercel setting) or the site owner's address below.
import { redis, configured, yesterdayIST, json } from "./_lib.mjs";
import { buildReport } from "./_report.mjs";

export const DEFAULT_TO = "vsnonchalant@gmail.com";
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export async function GET(request) {
  const u = new URL(request.url), q = u.searchParams;
  const cron = process.env.CRON_SECRET, statsKey = process.env.STATS_KEY;
  // The once-a-day send needs no secret: it only ever emails yesterday's report to the owner, once.
  // Choosing another date or resending needs ?key=STATS_KEY (optional Vercel setting).
  const byKey = Boolean(statsKey && q.get("key") === statsKey);
  if (cron && !byKey && request.headers.get("authorization") !== "Bearer " + cron) return json({ ok: false, reason: "unauthorized" }, 401);
  if (!configured()) return json({ ok: false, reason: "storage-not-configured" }, 500);

  const d = byKey && DATE.test(q.get("date") || "") ? q.get("date") : yesterdayIST();
  const force = byKey && q.get("force") === "1";
  // Send each day's report once, even if the schedule fires twice.
  if (!force) {
    const [claimed] = await redis([["SET", "vs:report:sent:" + d, String(Date.now()), "NX", "EX", 60 * 60 * 24 * 40]]);
    if (claimed !== "OK") return json({ ok: true, skipped: "already-sent", date: d });
  }

  const rep = await buildReport(d);
  const to = (process.env.REPORT_EMAIL || DEFAULT_TO).trim();
  const site = process.env.SITE_URL || ("https://" + (request.headers.get("x-forwarded-host") || u.host));
  const sections = rep.text.split("\n\n");
  const fields = {
    _subject: `Website report — ${rep.dateLabel}: ${rep.visits} visits, ${rep.reports.total} reports`,
    _template: "box",
    _captcha: "false",
    "Summary": sections.slice(0, 3).join("\n\n"),
    "Reports generated": sections.find(s => s.startsWith("REPORTS GENERATED")) || "",
    "Pages visited": sections.find(s => s.startsWith("PAGES VISITED")) || "",
    "Each visit": sections.find(s => s.startsWith("EACH VISIT")) || "No visits recorded.",
    "Where visitors came from": sections.find(s => s.startsWith("Countries") || s.startsWith("Came from")) || "Not known",
    "All time": sections.find(s => s.startsWith("ALL TIME")) || ""
  };

  const res = await fetch("https://formsubmit.co/ajax/" + encodeURIComponent(to), {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json", Origin: site, Referer: site + "/numerology.html" },
    body: JSON.stringify(fields)
  });
  let body = null; try { body = await res.json(); } catch {}
  const sent = res.ok && body && String(body.success) === "true";
  if (!sent && !force) await redis([["DEL", "vs:report:sent:" + d]]); // let a manual run retry
  return json({ ok: sent, date: d, to, formsubmit: body || res.status }, sent ? 200 : 502);
}
