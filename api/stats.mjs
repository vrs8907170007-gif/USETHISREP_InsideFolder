// GET /api/stats
//   Public:  /api/stats                      -> site totals for the on-page counters
//   Claude reports: /api/stats?claude=NM-ABC123,NM-XYZ789[&on=YYYY-MM-DD]
//     Counts each report made by Claude once. Without a key, only references of bookings sent
//     from the numerology page are accepted. With ?key=STATS_KEY (Vercel setting) any NM- reference is,
//     and so is CL-<email id> for a report Claude made on a direct request with no booking.
//   Private (needs ?key=STATS_KEY): &date=YYYY-MM-DD[&format=text] -> full report for that day
import { redis, configured, istDate, K, json, STARTING_CLAUDE, REF } from "./_lib.mjs";
import { buildReport } from "./_report.mjs";

const DATE = /^\d{4}-\d{2}-\d{2}$/;

export async function GET(request) {
  if (!configured()) return json({ ok: false, reason: "storage-not-configured" });
  const q = new URL(request.url).searchParams;
  const key = q.get("key");

  const secret = process.env.STATS_KEY || "";
  const keyOk = Boolean(secret && key === secret);

  if (q.get("claude")) {
    const on = DATE.test(q.get("on") || "") ? q.get("on") : istDate();
    let refs = [...new Set(q.get("claude").toUpperCase().split(/[\s,]+/).filter(x => REF.test(x)))].slice(0, 100);
    let notBooked = [];
    if (!keyOk && refs.length) {
      const m = await redis(refs.map(ref => ["SISMEMBER", K.bookings, ref]));
      notBooked = refs.filter((_, i) => Number(m[i]) !== 1);
      refs = refs.filter((_, i) => Number(m[i]) === 1);
    }
    if (!refs.length) return json({ ok: false, reason: "no-booked-references", notBooked }, 400);
    const r = await redis(refs.map(ref => ["SADD", K.claudeReports, ref]));
    const fresh = refs.filter((_, i) => Number(r[i]) === 1);
    if (fresh.length) await redis([["SADD", K.claudeByDay(on), ...fresh], ["EXPIRE", K.claudeByDay(on), 60 * 60 * 24 * 400]]);
    const [total] = await redis([["SCARD", K.claudeReports]]);
    return json({ ok: true, added: fresh, alreadyCounted: refs.filter(x => !fresh.includes(x)), notBooked, claudeReportsTotal: Number(total) + STARTING_CLAUDE });
  }

  if (!key) {
    const r = await redis([["GET", K.visitsTotal], ["GET", K.readingsTotal], ["SCARD", K.claudeReports],
      ["HGET", K.pagesAll, "/numerology.html"], ["HGET", K.pagesAll, "/bookstore.html"], ["GET", K.viewsTotal]]);
    const [visits, readings, c, numerologyViews, bookstoreViews, pageViewsTotal] = r.map(x => Number(x || 0)); const claude = c + STARTING_CLAUDE;
    return json({ ok: true, visits, pageViewsTotal, numerologyViews, bookstoreViews, readings, claudeReports: claude, reports: claude }, 200,
      { "Cache-Control": "public, max-age=0, s-maxage=30" });
  }

  if (!keyOk) return json({ ok: false, reason: "wrong-key" }, 401);

  const d = DATE.test(q.get("date") || "") ? q.get("date") : istDate();
  const rep = await buildReport(d);
  if (q.get("format") === "text") {
    return new Response(rep.text, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
  }
  return json(rep);
}
