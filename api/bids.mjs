// ShopIndia Top Brands — open monthly bidding for the paid spots #2–#10 in each category (top-brands.html); #1 is Sanatani V.
// Rules (v53, "outbid instantly"): bids are for the CURRENT calendar month and the Top 10 is live — the moment a payment is
// confirmed, the order changes, so anyone can outbid others and take a higher spot at once. Only CONFIRMED payments count:
// highest confirmed total ranks first; on a tie, whoever's confirmed payment came first ranks higher.
// Minimum first bid ₹999; raise any time with ₹100 or more. Each month starts fresh at 00:00 IST on the 1st.
// Two ways to pay:
//   • Razorpay (card / UPI / netbanking) — checked with Razorpay at once and confirmed automatically.
//   • UPI QR + UTR + screenshot — saved as "pending" until the owner approves it in owner mode (the page reads the
//     screenshot and shows green / orange / red to help, but only the owner's approval confirms the money).
//   GET  /api/bids?board=1 · ?live=1 · ?feed=1 · ?logo=<id>&p=<YYYY-MM>
//   POST { action:"place", ref, bid:{…}, logo?, payment:{payment_id} }                 (Razorpay)
//   POST { action:"place-upi", ref, bid:{…}, logo?, upi:{amount, utr, app, paidTo, check}, shot }
//   POST { action:"raise", ref, payment:{payment_id} }  ·  { action:"raise-upi", ref, upi:{…}, shot }
//   POST { action:"lookup", ref }
//   Owner (key = WISDOM_KEY or STATS_KEY): owner-list · shot · approve-pay · reject-pay · hide · unhide · refunded · delete · orphan-refunded
import { redis, configured, json , waAlert } from "./_lib.mjs";

const P = "vs:bids:", H = per => P + per, LOGO = (per, id) => P + "logo:" + per + ":" + id, SHOT = (per, id, pid) => P + "shot:" + per + ":" + id + ":" + pid;
const REFK = ref => P + "ref:" + ref, PAYK = id => P + "pay:" + id, UTRK = utr => P + "utr:" + utr, FEED = P + "feed";
const CATS = ["top-books", "publishers", "restaurants", "family-dining", "tandoor", "satvik-food", "cafes", "sweets", "catering", "tiffin", "clubs", "venues", "events", "weddings", "music", "photography", "rudraksh", "satvik-life", "pooja", "astrology", "yoga", "ayurveda", "vastu", "pilgrimage", "hotels", "homestays", "travel", "cabs", "gyms", "salons", "clinics", "real-estate", "interiors", "home-services", "packers", "education", "finance", "legal", "digital", "printing", "cars", "bikes", "electronics", "mobiles", "computers", "furniture", "fashion", "books", "sports", "kids", "collectibles", "other", "jewellery"];   // keep in step with BID_GROUPS in js/shop-data.js
// Showcase of 10 per category: position #1 is the house brand (Sanatani V, ShopIndia's own), #2–#10 are the 9 paid spots.
const HOUSE_SPOTS = 1, SLOTS = 9, MIN_BID = 999, MIN_RAISE = 100;
const KEY_ID = process.env.RAZORPAY_KEY_ID || "rzp_live_U7WUXNtGrEkAH1", SECRET = process.env.RAZORPAY_KEY_SECRET || "";
const RZP = process.env.RAZORPAY_API_BASE || "https://api.razorpay.com/v1";

// ---- periods in IST
const ist = (t = Date.now()) => new Date(t + 330 * 60000);
const ym = (d) => d.getUTCFullYear() + "-" + String(d.getUTCMonth() + 1).padStart(2, "0");
const livePeriod = (t) => ym(ist(t));
const biddingPeriod = (t) => livePeriod(t);   // v53: bids count in the current month, instantly
const closesAt = (t) => { const d = ist(t); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1) - 330 * 60000; };   // 00:00 IST on the 1st
const PERIOD = /^\d{4}-\d{2}$/, ID = /^[a-z0-9]{10}$/, REFRE = /^BD-[A-Z0-9]{6,12}$/;

const ownerKey = () => process.env.WISDOM_KEY || process.env.STATS_KEY || "";
function keyOk(k) {
  const s = ownerKey(); if (!s || typeof k !== "string" || k.length !== s.length) return false;
  let d = 0; for (let i = 0; i < s.length; i++) d |= s.charCodeAt(i) ^ k.charCodeAt(i);
  return d === 0;
}
const rid = (n = 10, abc = "abcdefghijkmnpqrstuvwxyz23456789") => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => abc[b % abc.length]).join("");
const line = (s, max) => String(s == null ? "" : s).replace(/[\u0000-\u001F\u007F]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
const parse = (x) => { try { return JSON.parse(x); } catch (e) { return null; } };
const hgetall = (h) => { const out = []; if (Array.isArray(h)) for (let i = 0; i < h.length; i += 2) { const b = parse(h[i + 1]); if (b) out.push(b); } else if (h && typeof h === "object") for (const v of Object.values(h)) { const b = parse(v); if (b) out.push(b); } return out; };

// totals come only from confirmed payments; reachedAt = when the confirmed total was reached (time of the latest confirmed payment)
function settle(bid) {
  const ok = (bid.payments || []).filter(p => (p.status || "approved") === "approved");
  bid.total = ok.reduce((s, p) => s + p.amount, 0);
  bid.pendingTotal = (bid.payments || []).filter(p => p.status === "pending").reduce((s, p) => s + p.amount, 0);
  bid.reachedAt = ok.length ? Math.max(...ok.map(p => p.at)) : 0;
  return bid;
}
async function periodBids(per) { const [h] = await redis([["HGETALL", H(per)]]); return hgetall(h).map(settle); }
const order = (a, b) => b.total - a.total || a.reachedAt - b.reachedAt;
function ranked(bids, includeHidden) {
  const by = {};
  for (const c of CATS) {
    const L = bids.filter(b => b.category === c && (includeHidden || !b.hidden));
    const conf = L.filter(b => b.total > 0).sort(order).map((b, i) => ({ ...b, rank: i + 1, pos: i + 1 + HOUSE_SPOTS, winning: i < SLOTS }));
    const wait = L.filter(b => b.total === 0 && (includeHidden || b.pendingTotal > 0)).sort((a, b) => b.pendingTotal - a.pendingTotal).map(b => ({ ...b, rank: null, pos: null, winning: false }));
    by[c] = conf.concat(wait);
  }
  return by;
}
const pub = ({ email, contactName, payments, ip, ...b }) => ({ ...b, raises: Math.max(0, (payments || []).filter(p => (p.status || "approved") === "approved").length - 1) });
const ownerView = (b) => ({ ...b, payments: (b.payments || []).map(({ ...p }) => p) });

const SITE = "https://vsofficial.vercel.app";
const inr = (n) => "₹" + Number(n || 0).toLocaleString("en-IN");
const FLAGW = { green: "🟢 GREEN", orange: "🟠 ORANGE", red: "🔴 RED" };
function alertPending(kind, bid, pay) {
  return waAlert(`🔔 Top Brands: ${kind} needs your approval\n${bid.business} · ${bid.category}\nAmount: ${inr(pay.amount)} (UPI, UTR …${String(pay.utr || "").slice(-4)})\nCheck: ${FLAGW[(pay.check || {}).flag] || "🟠 ORANGE"}${pay.check && pay.check.note ? " – " + pay.check.note : ""}\nApprove or reject: ${SITE}/top-brands.html#owner`);
}
async function feed(entry) { await redis([["LPUSH", FEED, JSON.stringify({ at: Date.now(), ...entry })], ["LTRIM", FEED, 0, 49]]); }
// who a confirmed payment moved past: compare the category's order before and after
async function catOrder(per, cat) { return ranked(await periodBids(per), false)[cat].filter(x => x.rank).map(x => ({ id: x.id, business: x.business, pos: x.pos })); }
async function announce(per, bid, type, amount, before) {
  const after = await catOrder(per, bid.category), me = after.find(x => x.id === bid.id), was = before.find(x => x.id === bid.id);
  const passed = me ? before.filter(x => x.id !== bid.id && x.pos <= ((was && was.pos) || 99) && x.pos >= me.pos).map(x => x.business).slice(0, 3) : [];
  await feed({ type, business: bid.business, category: bid.category, amount, total: bid.total, period: per, rank: me ? me.pos : null, from: was ? was.pos : null, passed });
}
async function rankOf(per, id) { const by = ranked(await periodBids(per), false); for (const c of CATS) { const f = by[c].find(x => x.id === id); if (f) return f.pos; } return null; }   // showcase position (#2–#10 are paid)

async function checkRazorpay(payment, ref) {
  if (!SECRET) return [null, "card-payments-not-configured"];
  const pid = String((payment && payment.payment_id) || "");
  if (!/^pay_\w+$/.test(pid)) return [null, "bad-payment"];
  const r = await fetch(RZP + "/payments/" + pid, { headers: { authorization: "Basic " + btoa(KEY_ID + ":" + SECRET) } });
  const p = await r.json().catch(() => ({}));
  if (!r.ok || !(p.status === "captured" || p.status === "authorized")) return [null, "payment-not-complete"];
  if (p.currency !== "INR" || !p.notes || String(p.notes.ref || "") !== ref) return [null, "payment-mismatch"];
  const [fresh] = await redis([["SET", PAYK(pid), ref, "NX", "EX", 60 * 60 * 24 * 400]]);
  if (fresh !== "OK") return [null, "payment-already-used"];
  return [{ id: pid, method: "razorpay", status: "approved", amount: Math.round((p.amount || 0) / 100), at: Date.now() }, null];
}
async function checkUpi(upi, shot, ref, min) {
  const u = upi || {}, amount = Math.round(Number(u.amount));
  if (!Number.isFinite(amount) || amount < min || amount > 10000000) return [null, min === MIN_BID ? "below-minimum" : "below-raise"];
  const utr = line(u.utr, 30).replace(/\s/g, "").toUpperCase();
  if (!/^[A-Z0-9]{10,30}$/.test(utr)) return [null, "utr"];
  if (typeof shot !== "string" || shot.length < 2000 || shot.length > 900000 || !/^[A-Za-z0-9+/=]+$/.test(shot) || !shot.startsWith("/9j/")) return [null, "screenshot"];
  const [fresh] = await redis([["SET", UTRK(utr), ref, "NX", "EX", 60 * 60 * 24 * 400]]);
  if (fresh !== "OK") return [null, "utr-already-used"];
  const c = u.check || {};
  const check = { flag: ["green", "orange", "red"].includes(c.flag) ? c.flag : "orange", note: line(c.note, 200), foundUtr: line(c.foundUtr, 40), foundAmount: Number(c.foundAmount) || null };
  return [{ id: "upi_" + rid(8), method: "upi", status: "pending", amount, utr, app: line(u.app, 40), paidTo: line(u.paidTo, 60), at: Date.now(), check }, null];
}
function validBid(x) {
  x = x || {};
  const v = { category: String(x.category || ""), business: line(x.business, 60), tagline: line(x.tagline, 120), website: line(x.website, 200),
    phone: line(x.phone, 20).replace(/[^\d+ -]/g, ""), contactName: line(x.contactName, 60), email: line(x.email, 120) };
  if (!CATS.includes(v.category)) return [null, "category"];
  if (v.business.length < 2) return [null, "business"];
  if (v.website && !/^https?:\/\/[^\s"'<>]+\.[^\s"'<>]+$/.test(v.website)) return [null, "website"];
  if (v.phone.replace(/\D/g, "").length < 10) return [null, "phone"];
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email)) return [null, "email"];
  return [v, null];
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
    if (u.searchParams.get("feed")) {
      const [L] = await redis([["LRANGE", FEED, 0, 19]]);
      return json({ ok: true, feed: (L || []).map(parse).filter(Boolean) });
    }
    if (u.searchParams.get("live")) {
      const lp = livePeriod(now), by = ranked(await periodBids(lp), false), top = {};
      for (const c of CATS) top[c] = by[c].filter(b => b.rank).slice(0, SLOTS).map(pub);
      return json({ ok: true, period: lp, slots: SLOTS, houseSpots: HOUSE_SPOTS, top }, 200, { "cache-control": "public, s-maxage=60" });
    }
    const bp = biddingPeriod(now), by = ranked(await periodBids(bp), false), board = {};
    for (const c of CATS) board[c] = by[c].map(pub);
    return json({ ok: true, biddingFor: bp, live: livePeriod(now), closesAt: closesAt(now), slots: SLOTS, houseSpots: HOUSE_SPOTS, minBid: MIN_BID, minRaise: MIN_RAISE, cardPay: Boolean(SECRET), board });
  } catch (e) { return json({ ok: false, reason: "storage-error" }, 500); }
}

export async function POST(request) {
  if (!configured()) return json({ ok: false, reason: "storage-not-configured" }, 503);
  let b; try { b = await request.json(); } catch (e) { return json({ ok: false, reason: "bad-json" }, 400); }
  if (!b || typeof b !== "object") return json({ ok: false, reason: "bad-request" }, 400);
  const action = String(b.action || ""), now = Date.now(), bp = biddingPeriod(now);

  if (action === "place" || action === "place-upi") {
    const [v, verr] = validBid(b.bid); if (verr) return json({ ok: false, reason: verr }, 400);
    const logo = typeof b.logo === "string" && b.logo ? b.logo : "";
    if (logo && (logo.length > 200000 || !/^[A-Za-z0-9+/=]+$/.test(logo) || !logo.startsWith("/9j/"))) return json({ ok: false, reason: "logo" }, 400);
    const ref = String(b.ref || "").toUpperCase(); if (!REFRE.test(ref)) return json({ ok: false, reason: "bad-ref" }, 400);
    const [taken] = await redis([["EXISTS", REFK(ref)]]); if (Number(taken)) return json({ ok: false, reason: "ref-used" }, 409);
    let pay, err;
    if (action === "place") {
      [pay, err] = await checkRazorpay(b.payment, ref); if (err) return json({ ok: false, reason: err }, err === "card-payments-not-configured" ? 503 : 400);
      if (pay.amount < MIN_BID) {
        await redis([["HSET", P + "orphans", pay.id, JSON.stringify({ ...pay, ref, business: v.business, email: v.email, phone: v.phone, reason: "below minimum bid" })]]);
        return json({ ok: false, reason: "below-minimum", paid: pay.amount }, 400);
      }
    } else { [pay, err] = await checkUpi(b.upi, b.shot, ref, MIN_BID); if (err) return json({ ok: false, reason: err }, 400); }
    const id = rid(), before = await catOrder(bp, v.category);
    const bid = settle({ id, ref, period: bp, ...v, createdAt: now, payments: [pay], hidden: false, refunded: false, hasLogo: !!logo });
    if (logo) await redis([["SET", LOGO(bp, id), logo]]);
    if (pay.method === "upi") await redis([["SET", SHOT(bp, id, pay.id), b.shot]]);
    await redis([["HSET", H(bp), id, JSON.stringify(bid)], ["SET", REFK(ref), bp + "|" + id]]);
    if (pay.status === "approved") await announce(bp, bid, "new", pay.amount, before);
    if (pay.status === "pending") await alertPending("NEW BID", bid, pay);
    else await waAlert(`✅ Top Brands: new card bid ${inr(pay.amount)} from ${bid.business} (${bid.category}). Confirmed automatically.`);
    return json({ ok: true, ref, id, period: bp, total: bid.total, pending: bid.pendingTotal, status: pay.status });
  }

  if (action === "raise" || action === "raise-upi") {
    const ref = String(b.ref || "").toUpperCase(); if (!REFRE.test(ref)) return json({ ok: false, reason: "bad-ref" }, 400);
    const [loc] = await redis([["GET", REFK(ref)]]); if (!loc) return json({ ok: false, reason: "no-such-bid" }, 404);
    const [per, id] = String(loc).split("|");
    if (per !== bp) return json({ ok: false, reason: "bidding-closed" }, 409);
    const [pay, err] = action === "raise" ? await checkRazorpay(b.payment, ref) : await checkUpi(b.upi, b.shot, ref, MIN_RAISE);
    if (err) return json({ ok: false, reason: err }, 400);
    const [raw] = await redis([["HGET", H(per), id]]); const bid = parse(raw); if (!bid) return json({ ok: false, reason: "no-such-bid" }, 404);
    const before = await catOrder(per, bid.category); bid.payments.push(pay); settle(bid);
    if (pay.method === "upi") await redis([["SET", SHOT(per, id, pay.id), b.shot]]);
    await redis([["HSET", H(per), id, JSON.stringify(bid)]]);
    if (pay.status === "approved") await announce(per, bid, "raise", pay.amount, before);
    if (pay.status === "pending") await alertPending("RAISE", bid, pay);
    else await waAlert(`✅ Top Brands: ${bid.business} raised by ${inr(pay.amount)} by card (${bid.category}). Confirmed automatically.`);
    return json({ ok: true, ref, total: bid.total, pending: bid.pendingTotal, status: pay.status });
  }

  if (action === "lookup") {
    const ref = String(b.ref || "").toUpperCase(); if (!REFRE.test(ref)) return json({ ok: false, reason: "bad-ref" }, 400);
    const [loc] = await redis([["GET", REFK(ref)]]); if (!loc) return json({ ok: false, reason: "no-such-bid" }, 404);
    const [per, id] = String(loc).split("|"); const by = ranked(await periodBids(per), false);
    for (const c of CATS) { const f = by[c].find(x => x.id === id); if (f) return json({ ok: true, bid: pub(f), open: per === bp }); }
    return json({ ok: false, reason: "no-such-bid" }, 404);
  }

  // ---------------- owner
  if (!keyOk(b.key)) return json({ ok: false, reason: "wrong-key" }, 401);
  if (action === "check") return json({ ok: true });
  const per = PERIOD.test(String(b.period || "")) ? b.period : bp;
  if (action === "owner-list") {
    const d0 = ist(now), prev = ym(new Date(Date.UTC(d0.getUTCFullYear(), d0.getUTCMonth() - 1, 1)));   // last month, for refunds
    const periods = [...new Set([prev, livePeriod(now), bp, per])], out = {};
    for (const p of periods) { const by = ranked(await periodBids(p), true); for (const c of CATS) by[c] = by[c].map(ownerView); out[p] = by; }
    const [oh] = await redis([["HGETALL", P + "orphans"]]);
    return json({ ok: true, live: livePeriod(now), biddingFor: bp, slots: SLOTS, periods: out, orphans: hgetall(oh) });
  }
  if (action === "orphan-refunded") { await redis([["HDEL", P + "orphans", String(b.id || "")]]); return json({ ok: true }); }
  const id = String(b.id || ""); if (!ID.test(id)) return json({ ok: false, reason: "bad-id" }, 400);
  if (action === "shot") {
    const pid = String(b.payId || ""); if (!/^upi_[a-z0-9]{8}$/.test(pid)) return json({ ok: false, reason: "bad-id" }, 400);
    const [s] = await redis([["GET", SHOT(per, id, pid)]]); return s ? json({ ok: true, shot: s }) : json({ ok: false, reason: "not-found" }, 404);
  }
  const [raw] = await redis([["HGET", H(per), id]]); const bid = parse(raw);
  if (action === "delete") {
    const dels = [["HDEL", H(per), id], ["DEL", LOGO(per, id)]];
    if (bid) { dels.push(["DEL", REFK(bid.ref)]); for (const p of bid.payments || []) if (p.method === "upi") dels.push(["DEL", SHOT(per, id, p.id)]); }
    await redis(dels); return json({ ok: true });
  }
  if (!bid) return json({ ok: false, reason: "not-found" }, 404);
  if (action === "approve-pay" || action === "reject-pay") {
    const p = (bid.payments || []).find(x => x.id === String(b.payId || "")); if (!p) return json({ ok: false, reason: "not-found" }, 404);
    const was = p.status, before = await catOrder(per, bid.category); p.status = action === "approve-pay" ? "approved" : "rejected"; p.reviewedAt = now;
    if (p.status === "rejected" && p.utr) await redis([["DEL", UTRK(p.utr)]]);   // a rejected UTR can be submitted again after correction
    settle(bid); await redis([["HSET", H(per), id, JSON.stringify(bid)]]);
    if (p.status === "approved" && was !== "approved") {
      const first = bid.payments.filter(x => x.status === "approved").length === 1;
      await announce(per, bid, first ? "new" : "raise", p.amount, before);
    }
    return json({ ok: true, bid: ownerView(bid) });
  }
  if (action === "hide") bid.hidden = true; else if (action === "unhide") bid.hidden = false;
  else if (action === "refunded") bid.refunded = !bid.refunded; else return json({ ok: false, reason: "unknown-action" }, 400);
  await redis([["HSET", H(per), id, JSON.stringify(bid)]]);
  return json({ ok: true, bid: ownerView(bid) });
}
