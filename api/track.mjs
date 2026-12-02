// POST /api/track — records page views, time on page and free Moolank readings.
// Called by js/stats.js on every public page. Stores counts only: no IP addresses, names or birth dates.
import { redis, configured, istDate, K, DAY_TTL, json, cleanPath, STARTING_CLAUDE, BOOKING_REF, BOOK_CMDS, bookSummary } from "./_lib.mjs";

const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|headless|lighthouse|monitor|curl|wget|python|node-fetch/i;
const ID = /^[a-z0-9]{8,24}$/;

export async function POST(request) {
  if (!configured()) return json({ ok: false, reason: "storage-not-configured" }, 200);
  const ua = request.headers.get("user-agent") || "";
  if (BOT.test(ua)) return json({ ok: true, skipped: "bot" });

  let b;
  try { b = JSON.parse((await request.text()).slice(0, 2000)); } catch { return json({ ok: false }, 400); }
  const path = cleanPath(b.p);
  const sid = String(b.s || ""), vid = String(b.v || ""), view = String(b.i || "");
  if (!path || !ID.test(sid) || !ID.test(vid)) return json({ ok: false }, 400);

  const d = istDate();
  const day = w => K.day(d, w);
  const cmds = [];

  if (b.t === "pv") {
    if (b.n) cmds.push(["INCR", K.visitsTotal], ["INCR", day("visits")]);
    cmds.push(
      ["INCR", K.viewsTotal], ["INCR", day("views")],
      ["PFADD", K.visitorsAll, vid], ["PFADD", day("visitors"), vid],
      ["HINCRBY", day("pv"), path, 1],
      ["HINCRBY", K.pagesAll, path, 1]
    );
    const pageIdx = cmds.length - 1;
    const country = (request.headers.get("x-vercel-ip-country") || "").slice(0, 2).toUpperCase();
    if (country) cmds.push(["HINCRBY", day("country"), country, 1]);
    const ref = String(b.r || "").toLowerCase().replace(/[^a-z0-9.-]/g, "").slice(0, 60);
    if (ref) cmds.push(["HINCRBY", day("ref"), ref, 1]);
    if (ID.test(view)) {
      const entry = { at: Date.now(), p: path, s: sid.slice(0, 6), c: country, r: ref };
      cmds.push(["HSETNX", day("log"), view, JSON.stringify(entry)]);
    }
    for (const w of ["visits", "views", "visitors", "pv", "country", "ref", "log"]) cmds.push(["EXPIRE", day(w), DAY_TTL]);
    cmds.push(...BOOK_CMDS());
    cmds.push(["GET", K.visitsTotal], ["GET", K.readingsTotal], ["SCARD", K.claudeReports]);
    const r = await redis(cmds);
    const [visits, readings, c] = r.slice(-3).map(x => Number(x || 0)); const claude = c + STARTING_CLAUDE;
    const bk = r.slice(-6, -3); const booksSold = bookSummary(bk[0], bk[1], bk[2]).total;
    const pageViews = Number(r[pageIdx] || 0);
    return json({ ok: true, visits, pageViews, page: path, readings, claudeReports: claude, reports: claude, booksSold });
  }

  if (b.t === "dur") {
    const sec = Math.round(Number(b.sec));
    if (!(sec > 0) || sec > 1800) return json({ ok: false }, 400);
    cmds.push(["HINCRBY", day("secs"), path, sec], ["EXPIRE", day("secs"), DAY_TTL]);
    if (b.first) cmds.push(["HINCRBY", day("timed"), path, 1], ["EXPIRE", day("timed"), DAY_TTL]);
    if (ID.test(view)) cmds.push(["HINCRBY", day("logsec"), view, sec], ["EXPIRE", day("logsec"), DAY_TTL]);
    await redis(cmds);
    return json({ ok: true });
  }

  if (b.t === "reading" && path === "/numerology.html") {
    cmds.push(["INCR", K.readingsTotal], ["INCR", day("readings")], ["EXPIRE", day("readings"), DAY_TTL],
      ["GET", K.readingsTotal], ["SCARD", K.claudeReports]);
    const r = await redis(cmds);
    const readings = Number(r[3] || 0), claude = Number(r[4] || 0) + STARTING_CLAUDE;
    return json({ ok: true, readings, claudeReports: claude, reports: claude });
  }

  if (b.t === "booking" && path === "/numerology.html") {
    const ref = String(b.ref || "").toUpperCase();
    if (!BOOKING_REF.test(ref)) return json({ ok: false }, 400);
    const r = await redis([["SADD", K.bookings, ref]]);
    if (Number(r[0]) === 1) await redis([["INCR", day("bookings")], ["EXPIRE", day("bookings"), DAY_TTL]]);
    return json({ ok: true });
  }

  return json({ ok: false }, 400);
}
