// /api/pay — card / UPI / netbanking payments through Razorpay Checkout.
//   GET  /api/pay                       → { enabled, key }  (the "Pay by card" button shows only when enabled)
//   POST /api/pay  {action:"order", …}  → creates a Razorpay order for the price computed HERE (never trusts the browser's amount)
//   POST /api/pay  {action:"verify", …} → checks Razorpay's signature and payment status
// Needs two Vercel environment variables (Production): RAZORPAY_KEY_ID (rzp_live_…) and RAZORPAY_KEY_SECRET.
// The secret never leaves the server and is never written into the repository.
import crypto from "node:crypto";
import { mergeCatalog, bookPatches } from "./_cms.mjs";   // v73: Site Studio price edits apply at checkout too

const KEY_ID = process.env.RAZORPAY_KEY_ID || "rzp_live_U7WUXNtGrEkAH1";
const SECRET = process.env.RAZORPAY_KEY_SECRET || "";
const API = process.env.RAZORPAY_API_BASE || "https://api.razorpay.com/v1"; // override only for local tests
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json", "cache-control": "no-store" } });
const auth = () => "Basic " + Buffer.from(KEY_ID + ":" + SECRET).toString("base64");

/* ---- Numerology prices: keep in step with PKGS / ADDONS / OFFER in numerology.html ---- */
const OFFER = 0; // listed prices already include the 20% launch discount — no further deduction
const PKGS = {
  snapshot: { name: "Number Snapshot", price: 499 },
  life: { name: "Complete Life Report", price: 1499 },
  name: { name: "Name Correction", price: 2499 },
  consult: { name: "1:1 Consultation", price: 3100 },
  business: { name: "Business & Brand", price: 5100 },
  blueprint: { name: "Life Blueprint", price: 6999, noOffer: true, includes: ["mobile", "house", "couple"] },
};
const ADDONS = { mobile: 299, house: 499, couple: 1999, baby: 1999 };
function numerologyTotal(pkg, addons) {
  const p = PKGS[pkg] || null;
  const incl = (p && p.includes) || [];
  const ads = [...new Set((addons || []).map(String))].filter(a => ADDONS[a] && !incl.includes(a));
  if (!p && !ads.length) return null;
  const adSum = ads.reduce((s, a) => s + ADDONS[a], 0);
  const base = (p ? p.price : 0) + adSum;
  const eligible = (p && !p.noOffer ? p.price : 0) + adSum;
  const total = base - Math.round(eligible * OFFER);
  return { total, label: (p ? p.name : "Add-ons") + (ads.length ? " + " + ads.join(", ") : "") };
}

/* ---- Books: price = Amazon INR price minus the direct-order discount, from catalog.json ---- */
async function booksTotal(origin, lines) {
  if (!Array.isArray(lines) || !lines.length || lines.length > 20) return null;
  const cat = mergeCatalog(await (await fetch(new URL("/catalog.json", origin))).json(), await bookPatches());
  const disc = (cat.directOffer && cat.directOffer.discount) || 0.4;
  let total = 0; const parts = [];
  for (const l of lines) {
    const b = cat.books.find(x => x.id === l.id && x.status === "sale");
    const fmt = l.fmt === "hardcover" ? "hardcover" : l.fmt === "print" ? "print" : null; // print copies only
    const qty = Math.max(1, Math.min(5, parseInt(l.qty, 10) || 1));
    const f = b && fmt && b.formats[fmt];
    if (!f || f.status === "off" || !f.price || !f.price.INR) return null;
    total += Math.round(f.price.INR * (1 - disc)) * qty;
    parts.push(`${b.id}:${fmt}x${qty}`);
  }
  return { total, label: parts.join(" ") };
}

const clean = (s, n = 80) => String(s || "").replace(/[\r\n<>]/g, " ").trim().slice(0, n);
const REFOK = /^(NM|BK|BD)-[A-Z0-9-]{4,24}$/;
/* ---- ShopIndia Top Brands bids (top-brands.html): the bidder chooses the amount; api/bids.mjs checks the minimum and records it ---- */
function bidTotal(amount) {
  const a = Math.round(Number(amount));
  if (!Number.isFinite(a) || a < 100 || a > 10000000) return null;
  return { total: a, label: "ShopIndia Top Brands bid" };
}

export async function GET() {
  return json({ enabled: Boolean(SECRET), key: KEY_ID });
}

export async function POST(request) {
  if (!SECRET) return json({ ok: false, error: "card-payments-not-configured" }, 503);
  let b; try { b = JSON.parse((await request.text()).slice(0, 8000)); } catch { return json({ ok: false, error: "bad-json" }, 400); }

  if (b.action === "order") {
    const ref = String(b.ref || "").toUpperCase();
    if (!REFOK.test(ref)) return json({ ok: false, error: "bad-ref" }, 400);
    const origin = new URL(request.url).origin;
    const t = b.kind === "books" ? await booksTotal(origin, b.lines) : b.kind === "numerology" ? numerologyTotal(b.pkg, b.addons) : b.kind === "bid" && ref.startsWith("BD-") ? bidTotal(b.amount) : null;
    if (!t || !(t.total >= 1)) return json({ ok: false, error: "bad-items" }, 400);
    if (b.expect && Number(b.expect) !== t.total) return json({ ok: false, error: "price-changed", amount: t.total }, 409);
    const r = await fetch(API + "/orders", {
      method: "POST", headers: { authorization: auth(), "content-type": "application/json" },
      body: JSON.stringify({ amount: t.total * 100, currency: "INR", receipt: ref.slice(0, 40),
        notes: { ref, kind: b.kind, items: clean(t.label, 250), name: clean(b.name), phone: clean(b.phone, 20), email: clean(b.email, 80) } }),
    });
    const o = await r.json();
    if (!r.ok) return json({ ok: false, error: "razorpay", detail: (o.error && o.error.description) || r.status }, 502);
    return json({ ok: true, order_id: o.id, amount: t.total, currency: "INR", key: KEY_ID });
  }

  if (b.action === "verify") {
    const { order_id, payment_id, signature } = b;
    if (!/^order_\w+$/.test(order_id || "") || !/^pay_\w+$/.test(payment_id || "") || !/^[a-f0-9]{64}$/.test(signature || ""))
      return json({ ok: false, error: "bad-fields" }, 400);
    const expected = crypto.createHmac("sha256", SECRET).update(order_id + "|" + payment_id).digest("hex");
    const good = crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
    if (!good) return json({ ok: false, error: "signature-mismatch" }, 400);
    const p = await (await fetch(API + "/payments/" + payment_id, { headers: { authorization: auth() } })).json();
    const okStatus = p.status === "captured" || p.status === "authorized";
    return json({ ok: okStatus && p.order_id === order_id, status: p.status, method: p.method, amount: (p.amount || 0) / 100,
      international: Boolean(p.international), card_network: p.card && p.card.network, payment_id, order_id });
  }
  return json({ ok: false, error: "unknown-action" }, 400);
}
