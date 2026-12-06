// ShopIndia Top Brands — open monthly bidding for the top 3 paid slots in each category (top-brands.html).
// Rules: bids placed during a month are for the NEXT month (the "bidding period"); the current month's slots ("live period")
// were settled when that month began, so a new bid never changes the current order. Highest total paid ranks first;
// on a tie, whoever reached the amount first ranks higher. Minimum first bid ₹999; raise any time with ₹100 or more.
//   GET  /api/bids?board=1                -> open leaderboard for the bidding period (public fields, all categories)
//   GET  /api/bids?live=1                 -> this month's Top Brands (top 3 per category, hidden ones removed)
//   GET  /api/bids?logo=<id>&p=<YYYY-MM>  -> a bidder's logo (JPEG)
//   POST { action:"place", bid:{category, business, tagline, website, phone, contactName, email}, logo?, payment:{payment_id, order_id} }
//   POST { action:"raise", ref:"BD-…", payment:{payment_id, order_id} }
//   Owner (key = WISDOM_KEY or STATS_KEY): { action:"owner-list", key, period? } · { action:"hide"|"unhide"|"refunded"|"delete", key, period, id }
// Payments are checked directly with Razorpay (amount, status, our reference) and each payment ID can be used once.
import { redis, configured, json } from "./_lib.mjs";

const P = "vs:bids:", H = per => P + per, LOGO = (per, id) => P + "logo:" + per + ":" + id, REFK = ref => P + "ref:" + ref, PAYK = id => P + "pay:" + id;
const CATS = ["cars", "bikes", "electronics", "mobiles", "computers", "furniture", "fashion", "books", "sports", "kids", "collectibles", "other"];
const SLOTS = 3, MIN_BID = 999, MIN_RAISE = 100;
const KEY_ID = process.env.RAZORPAY_KEY_ID || "rzp_live_U7WUXNtGrEkAH1", SECRET = process.env.RAZORPAY_KEY_SECRET || "";
const RZP = process.env.RAZORPAY_API_BASE || "https://api.razorpay.com/v1";

// ---- periods in IST
const ist = (t = Date.now()) => new Date(t + 330 * 60000);
const ym = (d) => d.getUTCFullYear() + "-" + String(d.getUTCMonth() + 1).padStart(2, "0");
const livePeriod = (t) => ym(ist(t));
const biddingPeriod = (t) => { const d = ist(t); return ym(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1))); };
const closesAt = (t) => { const d = ist(t); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1) - 330 * 60000; };   // 00:00 IST on the 1st
const PERIOD = /^\d{4}-\d{2}$/, ID = /^[a-z0-9]{10}$/;

const ownerKey = () => process.env.WISDOM_KEY || process.env.STATS_KEY || "";
function keyOk(k) {
  const s = ownerKey(); if (!s || typeof k !== "string" || k.length !== s.length) return false;
  let d = 0; for (let i = 0; i < s.length; i++) d |= s.charCodeAt(i) ^ k.charCodeAt(i);
  return d === 0;
}
const rid = (n = 10, abc = "abcdefghijkmnpqrstuvwxyz23456789") => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => abc[b % abc.length]).join("");
const line = (s, max) => String(s == null ? "" : s).replace(/[\u0000-\u001F\u007F]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
const parse = (x) => { try { return JSON.parse(x); } catch (e) { return null; } };

async function periodBids(per) {
  const [h] = await redis([["HGETALL", H(per)]]);
  const out = [];
  if (Array.isArray(h)) for (let i = 0; i < h.length; i += 2) { const b = parse(h[i + 1]); if (b) out.push(b); }
  else if (h && typeof h === "object") for (const v of Object.values(h)) { const b = parse(v); if (b) out.push(b); }
  return out;
}
const order = (a, b) => b.total - a.total || a.reachedAt - b.reachedAt;
function ranked(bids, includeHidden) {
  const by = {};
  for (const c of CATS) by[c] = bids.filter(b => b.category === c && (includeHidden || !b.hidden)).sort(order).map((b, i) => ({ ...b, rank: i + 1, winning: i < SLOTS }));
  return by;
}
const pub = ({ email, contactName, payments, ip, ...b }) => ({ ...b, raises: (payments || []).length - 1 });

async function checkPayment(payment, ref) {
  if (!SECRET) return [null, "card-payments-not-configured"];
  const pid = String((payment && payment.payment_id) || "");
  if (!/^pay_\w+$/.test(pid)) return [null, "bad-payment"];
  const r = await fetch(RZP + "/payments/" + pid, { headers: { authorization: "Basic " + btoa(KEY_ID + ":" + SECRET) } });
  const p = await r.json().catch(() => ({}));
  if (!r.ok || !(p.status === "captured" || p.status === "authorized")) return [null, "payment-not-complete"];
  if (p.currency !== "INR" || !p.notes || String(p.notes.ref || "") !== ref) return [null, "payment-mismatch"];
  const [fresh] = await redis([["SET", PAYK(pid), ref, "NX", "EX", 60 * 60 * 24 * 400]]);
  if (fresh !== "OK") return [null, "payment-already-used"];
  return [{ id: pid, amount: Math.round((p.amount || 0) / 100), at: Date.now() }, null];
}

export async function GET(request) {
  if (!configured()) return json({ ok: false, reason: "storage-not-configured" });
  const u = new URL(request.url), now = Date.now();
  try {
    const logo = u.searchParams.get("logo"), per = u.searchParams.get("p") || "";
    if (logo) {
      if (!ID.test(logo) || !PERIOD.test(per)) return new Response("not found", { status: 404 });
      const [b64] = await redis([["GET", LOGO(per, logo)]]);
      if (!b64) return new Response("not found", { status: 404 });
      return new Response(Uint8Array.from(atob(b64), c => c.charCodeAt(0)), { headers: { "content-type": "image/jpeg", "cache-control": "public, max-age=86400" } });
    }
    if (u.searchParams.get("live")) {
      const lp = livePeriod(now), by = ranked(await periodBids(lp), false), top = {};
      for (const c of CATS) top[c] = by[c].slice(0, SLOTS).map(pub);
      return json({ ok: true, period: lp, slots: SLOTS, top }, 200, { "cache-control": "public, s-maxage=60" });
    }
    const bp = biddingPeriod(now), by = ranked(await periodBids(bp), false), board = {};
    for (const c of CATS) board[c] = by[c].map(pub);
    return json({ ok: true, biddingFor: bp, live: livePeriod(now), closesAt: closesAt(now), slots: SLOTS, minBid: MIN_BID, minRaise: MIN_RAISE, board });
  } catch (e) { return json({ ok: false, reason: "storage-error" }, 500); }
}

export async function POST(request) {
  if (!configured()) return json({ ok: false, reason: "storage-not-configured" }, 503);
  let b; try { b = await request.json(); } catch (e) { return json({ ok: false, reason: "bad-json" }, 400); }
  if (!b || typeof b !== "object") return json({ ok: false, reason: "bad-request" }, 400);
  const action = String(b.action || ""), now = Date.now(), bp = biddingPeriod(now);

  if (action === "place") {
    const x = b.bid || {};
    const v = { category: String(x.category || ""), business: line(x.business, 60), tagline: line(x.tagline, 120), website: line(x.website, 200),
      phone: line(x.phone, 20).replace(/[^\d+ -]/g, ""), contactName: line(x.contactName, 60), email: line(x.email, 120) };
    if (!CATS.includes(v.category)) return json({ ok: false, reason: "category" }, 400);
    if (v.business.length < 2) return json({ ok: false, reason: "business" }, 400);
    if (v.website && !/^https?:\/\/[^\s"'<>]+\.[^\s"'<>]+$/.test(v.website)) return json({ ok: false, reason: "website" }, 400);
    if (v.phone.replace(/\D/g, "").length < 10) return json({ ok: false, reason: "phone" }, 400);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email)) return json({ ok: false, reason: "email" }, 400);
    const logo = typeof b.logo === "string" && b.logo ? b.logo : "";
    if (logo && (logo.length > 200000 || !/^[A-Za-z0-9+/=]+$/.test(logo) || !logo.startsWith("/9j/"))) return json({ ok: false, reason: "logo" }, 400);
    const ref = String(b.ref || "").toUpperCase(); if (!/^BD-[A-Z0-9]{6,12}$/.test(ref)) return json({ ok: false, reason: "bad-ref" }, 400);
    const [taken] = await redis([["EXISTS", REFK(ref)]]); if (Number(taken)) return json({ ok: false, reason: "ref-used" }, 409);
    const [pay, err] = await checkPayment(b.payment, ref); if (err) return json({ ok: false, reason: err }, err === "card-payments-not-configured" ? 503 : 400);
    if (pay.amount < MIN_BID) {
      await redis([["HSET", P + "orphans", pay.id, JSON.stringify({ ...pay, ref, business: v.business, email: v.email, phone: v.phone, reason: "below minimum bid" })]]);
      return json({ ok: false, reason: "below-minimum", paid: pay.amount, note: "Payment recorded; it will be refunded." }, 400);
    }
    const id = rid();
    const bid = { id, ref, period: bp, ...v, total: pay.amount, reachedAt: now, createdAt: now, payments: [pay], hidden: false, refunded: false, hasLogo: !!logo };
    if (logo) await redis([["SET", LOGO(bp, id), logo]]);
    await redis([["HSET", H(bp), id, JSON.stringify(bid)], ["SET", REFK(ref), bp + "|" + id]]);
    return json({ ok: true, ref, id, period: bp, total: bid.total });
  }

  if (action === "raise") {
    const ref = String(b.ref || "").toUpperCase(); if (!/^BD-[A-Z0-9]{6,12}$/.test(ref)) return json({ ok: false, reason: "bad-ref" }, 400);
    const [loc] = await redis([["GET", REFK(ref)]]); if (!loc) return json({ ok: false, reason: "no-such-bid" }, 404);
    const [per, id] = String(loc).split("|");
    if (per !== bp) return json({ ok: false, reason: "bidding-closed" }, 409);
    const [pay, err] = await checkPayment(b.payment, ref); if (err) return json({ ok: false, reason: err }, 400);
    const [raw] = await redis([["HGET", H(per), id]]); const bid = parse(raw); if (!bid) return json({ ok: false, reason: "no-such-bid" }, 404);
    bid.payments.push(pay); bid.total += pay.amount; bid.reachedAt = Date.now();
    await redis([["HSET", H(per), id, JSON.stringify(bid)]]);
    return json({ ok: true, ref, total: bid.total });
  }

  if (action === "lookup") {   // a bidder checks their own bid by reference
    const ref = String(b.ref || "").toUpperCase(); if (!/^BD-[A-Z0-9]{6,12}$/.test(ref)) return json({ ok: false, reason: "bad-ref" }, 400);
    const [loc] = await redis([["GET", REFK(ref)]]); if (!loc) return json({ ok: false, reason: "no-such-bid" }, 404);
    const [per, id] = String(loc).split("|"); const by = ranked(await periodBids(per), false);
    for (const c of CATS) { const f = by[c].find(x => x.id === id); if (f) return json({ ok: true, bid: pub(f), open: per === bp }); }
    return json({ ok: false, reason: "no-such-bid" }, 404);
  }

  if (!keyOk(b.key)) return json({ ok: false, reason: "wrong-key" }, 401);
  if (action === "check") return json({ ok: true });
  const per = PERIOD.test(String(b.period || "")) ? b.period : bp;
  if (action === "owner-list") {
    const periods = [...new Set([livePeriod(now), bp, per])];
    const out = {};
    for (const p of periods) { const by = ranked(await periodBids(p), true); out[p] = by; }
    const [oh] = await redis([["HGETALL", P + "orphans"]]); const orphans = [];
    if (Array.isArray(oh)) for (let i = 0; i < oh.length; i += 2) { const o = parse(oh[i + 1]); if (o) orphans.push(o); }
    return json({ ok: true, live: livePeriod(now), biddingFor: bp, slots: SLOTS, periods: out, orphans });
  }
  if (action === "orphan-refunded") { await redis([["HDEL", P + "orphans", String(b.id || "")]]); return json({ ok: true }); }
  const id = String(b.id || ""); if (!ID.test(id)) return json({ ok: false, reason: "bad-id" }, 400);
  if (action === "delete") { const [raw] = await redis([["HGET", H(per), id]]); const bid = parse(raw);
    await redis([["HDEL", H(per), id], ["DEL", LOGO(per, id)]].concat(bid ? [["DEL", REFK(bid.ref)]] : [])); return json({ ok: true }); }
  const [raw] = await redis([["HGET", H(per), id]]); const bid = parse(raw); if (!bid) return json({ ok: false, reason: "not-found" }, 404);
  if (action === "hide") bid.hidden = true; else if (action === "unhide") bid.hidden = false;
  else if (action === "refunded") bid.refunded = !bid.refunded; else return json({ ok: false, reason: "unknown-action" }, 400);
  await redis([["HSET", H(per), id, JSON.stringify(bid)]]);
  return json({ ok: true, bid });
}
