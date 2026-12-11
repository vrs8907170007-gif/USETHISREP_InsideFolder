// Shared helpers for the visitor and reports counters.
// Storage: Upstash Redis over its REST API (free plan via Vercel Marketplace).
// Works with the env names Vercel's Upstash integration sets (KV_REST_API_URL / KV_REST_API_TOKEN)
// or Upstash's own (UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN). No npm packages needed.

const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || "";
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || "";

// Reports Claude made before the counter existed (optional Vercel setting), added to the total.
export const STARTING_CLAUDE = Math.max(0, parseInt(process.env.REPORTS_STARTING_COUNT || "0", 10) || 0);
// NM-… = booking reference; CL-… = a report Claude made on a direct request (no booking), keyed by its email id.
export const REF = /^(NM|CL)-[A-Z0-9]{4,24}$/;
export const BOOKING_REF = /^NM-[A-Z0-9]{4,20}$/;

export const configured = () => Boolean(URL_ && TOKEN);

// Run several Redis commands in one round trip. Returns an array of results.
export async function redis(commands) {
  if (!configured()) throw new Error("storage-not-configured");
  const res = await fetch(URL_.replace(/\/$/, "") + "/pipeline", {
    method: "POST",
    headers: { Authorization: "Bearer " + TOKEN, "Content-Type": "application/json" },
    body: JSON.stringify(commands)
  });
  if (!res.ok) throw new Error("storage-error-" + res.status);
  const out = await res.json();
  return out.map(r => (r && "result" in r ? r.result : null));
}

// Dates are kept in India time (IST, UTC+05:30), the owner's time zone.
export function istDate(d = new Date()) {
  return new Date(d.getTime() + 330 * 60000).toISOString().slice(0, 10);
}
export function istTime(ms) {
  return new Date(ms + 330 * 60000).toISOString().slice(11, 16);
}
export function yesterdayIST() {
  return istDate(new Date(Date.now() - 86400000));
}

export const K = {
  visitsTotal: "vs:visits:total",          // every visit (browser session), all time
  viewsTotal: "vs:views:total",            // every page view, all time
  pagesAll: "vs:pv:all",                   // HASH path -> page views, all time (shown as "views of this page")
  visitorsAll: "vs:visitors:all",          // HyperLogLog of unique visitors, all time
  readingsTotal: "vs:nm:readings:total",   // free Moolank readings on numerology.html, all time
  claudeReports: "vs:nm:claude:refs",      // SET of references (NM-… or CL-…) of reports made by Claude
  claudeByDay: d => "vs:nm:claude:d:" + d, // SET of NM- references registered on day d
  bookings: "vs:nm:bookings",             // SET of NM- references of bookings sent from numerology.html
  day: (d, what) => "vs:d:" + d + ":" + what
};
// what: visits, views, visitors (HLL), pv (hash path->views), secs (hash path->seconds),
//       timed (hash path->views with a time), log (hash of page views), logsec, readings, bookings, ref (hash), country (hash)

export const DAY_TTL = 60 * 60 * 24 * 400; // keep daily detail ~13 months

export function json(data, status = 200, extra = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...extra }
  });
}

// Pages that are counted. Anything else is ignored, so nobody can fill the report with junk.
export const PAGES = {
  "/": "Home", "/index.html": "Home", "/about.html": "About Me", "/accomplishments.html": "Accomplishments",
  "/experience.html": "Experience & Work", "/pandora-city.html": "Pandora City", "/forever-fyre.html": "Forever FYRE",
  "/numerology.html": "Numerology", "/bookstore.html": "Bookstore", "/checkout.html": "Bookstore checkout",
  "/order.html": "Book order status", "/contribution.html": "Contribution", "/gallery.html": "Certificates",
  "/library.html": "Library", "/talk2me.html": "Talk2Me", "/contact.html": "Contact", "/privacy.html": "Privacy policy",
  "/terms.html": "Terms", "/refund-policy.html": "Refund policy", "/shipping-policy.html": "Shipping policy",
  "/shopindia.html": "ShopIndia", "/shopindia-item.html": "ShopIndia item", "/top-brands.html": "Top Brands (bidding)", "/genxmall.html": "GenXMall", "/live-demos.html": "Live Demos", "/account.html": "My Account"
};
export function cleanPath(p) {
  p = String(p || "").split("?")[0].split("#")[0].toLowerCase();
  if (p === "/index.html") p = "/";
  if (!p.endsWith(".html") && p !== "/") p = p.replace(/\/$/, "") + ".html"; // clean URLs
  return PAGES[p] ? p : null;
}

export function fmtSecs(s) {
  s = Math.round(s || 0);
  if (s < 60) return s + "s";
  const m = Math.floor(s / 60), r = s % 60;
  if (m < 60) return m + "m " + String(r).padStart(2, "0") + "s";
  return Math.floor(m / 60) + "h " + String(m % 60).padStart(2, "0") + "m";
}

// ---- Book sales (Amazon KDP + direct sales) -------------------------------------------------
// Direct sales: Vishal personally sold 50 copies of each published book before moving all sales
// to Amazon and this website (his statement, 3 Dec 2026). Applies to the books listed as "Out now".
export const DIRECT_SALES = Object.fromEntries([
  "divine-code", "numerology-vol-1", "numerology-vol-2", "numerology-vol-3", "numerology-vol-4", "numerology-vol-5",
  "divine-code-graphic", "road-to-billions", "i-am-god", "autobiography-of-god-vol-2", "tsunami", "the-cage-keepers",
  "ai-unlocked", "road-to-billions-extended",
  "siddhi-kosh-vol-1", "siddhi-kosh-vol-2", "siddhi-kosh-vol-3", "siddhi-kosh-vol-4"   // live on KDP 26 Nov and 1 Dec 2026
].map(id => [id, 50]));
// Amazon KDP lifetime units (processed orders, all formats), read from KDP Reports on 3 Dec 2026.
// Used until the weekly KDP update stores newer numbers in Redis (vs:books:amazon).
export const AMAZON_SEED = {
  "numerology-vol-1": 1, "numerology-vol-2": 2, "numerology-vol-3": 1, "numerology-vol-4": 1, "numerology-vol-5": 1,
  "ai-unlocked": 1
};
export const AMAZON_UNLISTED_SEED = 2; // KDP titles not listed on the site (e.g. the all-in-one Complete Science of Numerology)
K.bookAmazon = "vs:books:amazon";           // HASH book id -> Amazon units, all time
K.bookAmazonUnlisted = "vs:books:amazon:unlisted";
K.bookUpdated = "vs:books:updated";
export function bookSummary(hashArr, unlisted, updated) {
  const stored = {}; if (Array.isArray(hashArr)) for (let i = 0; i < hashArr.length; i += 2) stored[hashArr[i]] = Number(hashArr[i + 1] || 0);
  const useStored = Object.keys(stored).length > 0;
  const amazon = useStored ? stored : AMAZON_SEED;
  const other = useStored ? Number(unlisted || 0) : AMAZON_UNLISTED_SEED;
  const ids = new Set([...Object.keys(DIRECT_SALES), ...Object.keys(amazon)]);
  const books = {}; let total = other, amazonTotal = other, directTotal = 0;
  for (const id of ids) {
    const a = Number(amazon[id] || 0), d = Number(DIRECT_SALES[id] || 0);
    books[id] = { amazon: a, direct: d, total: a + d };
    total += a + d; amazonTotal += a; directTotal += d;
  }
  return { books, total, amazonTotal, directTotal, updated: updated || "2026-12-03" };
}
export const BOOK_CMDS = () => [["HGETALL", K.bookAmazon], ["GET", K.bookAmazonUnlisted], ["GET", K.bookUpdated]];

// WhatsApp alert to the owner via CallMeBot (free). Needs CALLMEBOT_KEY in Vercel; OWNER_WHATSAPP defaults to 919136540798.
// Never throws and never blocks the visitor for long: a failed alert is ignored (the email report still goes out).
export async function waAlert(text) {
  const key = process.env.CALLMEBOT_KEY, phone = (process.env.OWNER_WHATSAPP || "919136540798").replace(/\D/g, "");
  if (!key) return false;
  try {
    const u = "https://api.callmebot.com/whatsapp.php?phone=" + phone + "&text=" + encodeURIComponent(String(text).slice(0, 900)) + "&apikey=" + encodeURIComponent(key);
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 4000);
    const r = await fetch(u, { signal: ctl.signal }); clearTimeout(t); return r.ok;
  } catch (e) { return false; }
}
