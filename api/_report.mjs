// Builds the daily website report (used by /api/stats and /api/daily-report).
import { redis, K, PAGES, fmtSecs, istTime, STARTING_CLAUDE } from "./_lib.mjs";

const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export function niceDate(d) {
  const [y, m, dd] = d.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, dd));
  return DOW[dt.getUTCDay()] + " " + dd + " " + MON[m - 1] + " " + y;
}
const toObj = arr => { const o = {}; if (Array.isArray(arr)) for (let i = 0; i < arr.length; i += 2) o[arr[i]] = arr[i + 1]; return o; };

const views = n => n + (n === 1 ? " view" : " views");
export async function buildReport(d) {
  const day = w => K.day(d, w);
  const r = await redis([
    ["GET", day("visits")], ["GET", day("views")], ["PFCOUNT", day("visitors")],
    ["HGETALL", day("pv")], ["HGETALL", day("secs")], ["HGETALL", day("timed")],
    ["HGETALL", day("log")], ["HGETALL", day("logsec")],
    ["HGETALL", day("country")], ["HGETALL", day("ref")],
    ["GET", day("readings")], ["SMEMBERS", K.claudeByDay(d)],
    ["GET", K.visitsTotal], ["PFCOUNT", K.visitorsAll], ["GET", K.readingsTotal], ["SCARD", K.claudeReports],
    ["GET", day("bookings")],
    ["HGET", K.pagesAll, "/numerology.html"], ["HGET", K.pagesAll, "/bookstore.html"], ["GET", K.viewsTotal]
  ]);
  const n = x => Number(x || 0);
  const pv = toObj(r[3]), secs = toObj(r[4]), timed = toObj(r[5]);
  const pages = Object.keys(pv).map(p => {
    const views = n(pv[p]), total = n(secs[p]), withTime = n(timed[p]) || views;
    return { path: p, page: PAGES[p] || p, views, totalSecs: total, avgSecs: withTime ? Math.round(total / withTime) : 0 };
  }).sort((a, b) => b.views - a.views || b.totalSecs - a.totalSecs);

  // Individual visits: the pages each visitor opened, in order, with time on each.
  const log = toObj(r[6]), logsec = toObj(r[7]);
  const visitsMap = {};
  for (const [id, raw] of Object.entries(log)) {
    let e; try { e = JSON.parse(raw); } catch { continue; }
    (visitsMap[e.s] ||= { start: e.at, country: e.c, from: e.r, pages: [] });
    const v = visitsMap[e.s];
    v.start = Math.min(v.start, e.at); if (!v.from && e.r) v.from = e.r;
    v.pages.push({ at: e.at, page: PAGES[e.p] || e.p, secs: n(logsec[id]) });
  }
  const visits = Object.values(visitsMap).map(v => {
    v.pages.sort((a, b) => a.at - b.at);
    return { time: istTime(v.start), country: v.country || "", from: v.from || "", totalSecs: v.pages.reduce((s, p) => s + p.secs, 0),
      pages: v.pages.map(p => ({ page: p.page, secs: p.secs })) };
  }).sort((a, b) => (a.time < b.time ? -1 : 1));

  const top = o => Object.entries(o).map(([k, v]) => [k, n(v)]).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const claudeToday = (r[11] || []).slice().sort();
  const rep = {
    date: d, dateLabel: niceDate(d),
    visits: n(r[0]), pageViews: n(r[1]), uniqueVisitors: n(r[2]),
    pages, visitLog: visits,
    countries: top(toObj(r[8])), referrers: top(toObj(r[9])),
    bookings: n(r[16]),
    reports: { freeReadings: n(r[10]), claudeReports: claudeToday.length, claudeRefs: claudeToday, total: claudeToday.length },
    allTime: { pageViews: n(r[19]), numerologyViews: n(r[17]), bookstoreViews: n(r[18]), visits: n(r[12]), uniqueVisitors: n(r[13]), freeReadings: n(r[14]), claudeReports: n(r[15]) + STARTING_CLAUDE, reports: n(r[15]) + STARTING_CLAUDE }
  };
  rep.text = toText(rep);
  return rep;
}

export function toText(rep) {
  const L = [];
  const pg = p => rep.pages.find(x => x.page === p);
  const line = p => { const x = pg(p); return x ? `${views(x.views)}, ${fmtSecs(x.avgSecs)} average, ${fmtSecs(x.totalSecs)} in total` : "no visits"; };
  L.push(`Website report for ${rep.dateLabel} (India time)`, "");
  L.push(`Visits: ${rep.visits}`, `Unique visitors: ${rep.uniqueVisitors}`, `Page views: ${rep.pageViews}`, "");
  L.push(`Numerology page: ${line("Numerology")}`, `Bookstore: ${line("Bookstore")}`, "");
  L.push(`REPORTS GENERATED`, `Full reports generated: ${rep.reports.claudeReports}${rep.reports.claudeRefs.length ? " (" + rep.reports.claudeRefs.map(x => x.startsWith("CL-") ? "direct request" : x).join(", ") + ")" : ""}`,
    `Free Moolank checks on the site (not counted as reports): ${rep.reports.freeReadings}`, `Numerology bookings sent from the site: ${rep.bookings}`, "");
  L.push(`PAGES VISITED (views, average time, total time)`);
  if (!rep.pages.length) L.push("No visits recorded.");
  for (const p of rep.pages) L.push(`• ${p.page}: ${views(p.views)}, ${fmtSecs(p.avgSecs)} average, ${fmtSecs(p.totalSecs)} total`);
  L.push("");
  if (rep.visitLog.length) {
    L.push(`EACH VISIT (time, where from, pages in order with time on each)`);
    for (const v of rep.visitLog.slice(0, 150)) {
      const where = [v.country, v.from ? "from " + v.from : ""].filter(Boolean).join(", ");
      L.push(`• ${v.time}${where ? " · " + where : ""}: ` + v.pages.map(p => `${p.page} ${fmtSecs(p.secs)}`).join(" → "));
    }
    if (rep.visitLog.length > 150) L.push(`…and ${rep.visitLog.length - 150} more visits.`);
    L.push("");
  }
  if (rep.countries.length) L.push(`Countries (page views): ` + rep.countries.map(([k, v]) => `${k} ${v}`).join(", "));
  if (rep.referrers.length) L.push(`Came from (page views): ` + rep.referrers.map(([k, v]) => `${k} ${v}`).join(", "));
  if (rep.countries.length || rep.referrers.length) L.push("");
  const a = rep.allTime;
  L.push(`ALL TIME`, `Visits: ${a.visits} · Unique visitors: ${a.uniqueVisitors} · Page views: ${a.pageViews}`,
    `Numerology page views: ${a.numerologyViews} · Bookstore page views: ${a.bookstoreViews}`,
    `Full reports generated: ${a.reports} · Free Moolank checks: ${a.freeReadings}`);
  return L.join("\n");
}
