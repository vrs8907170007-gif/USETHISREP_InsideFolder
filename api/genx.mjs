// GenXMall — dropshipping store. The owner adds products (supplier link + cost price); the public price is
// cost × markup (5x–10x, set per product). Customers pay by UPI QR (UTR + screenshot); the owner then places the
// order with the supplier, who couriers it straight to the customer.
//   GET  ?products=1                -> { ok, products:[public fields only — never cost or supplier] }
//   GET  ?img=<pid>&n=<0-5>         -> the photo (JPEG)
//   POST { action:"order", cart:[{id, qty}], customer:{name, phone, email, address, landmark, city, state, pin, note},
//          upi:{amount, utr, app, paidTo, check}, shot, agree:true, website? }          -> { ok, ref, total }
//   POST { action:"track", ref, phone }                       -> { ok, order:{ref, status, items, total, tracking, history} }
//   POST { action:"received", ref, phone }                    -> customer confirms delivery
//   Owner (key = WISDOM_KEY or STATS_KEY): check · owner-products · product-save · product-delete · owner-orders · shot
//          · status (paid | ordered | shipped | delivered | cancelled | refunded, with supplierOrder / tracking / note)
// Storage: vs:gx:products (id -> JSON), vs:gx:img:<pid> (n -> base64), vs:gx:orders (id -> JSON), vs:gx:shot:<id>,
//          vs:gx:ref:<REF> -> id, vs:gx:utr:<UTR>
import { redis, configured, json, waAlert } from "./_lib.mjs";
import { verifyUser, notify, linkOrder } from "./_acct.mjs";

const P = "vs:gx:", PRODUCTS = P + "products", IMG = (id) => P + "img:" + id, ORDERS = P + "orders";
const SHOT = (id) => P + "shot:" + id, REFK = (r) => P + "ref:" + r, UTRK = (u) => P + "utr:" + u;
const ID = /^[a-z0-9]{10}$/, REF = /^GX-[A-Z0-9]{6}$/;
export const GX_CATEGORIES = ["gadgets", "home-kitchen", "fashion", "tees-jeans", "office-wear", "blazers", "sarees", "kurta-sets", "ethnic-men", "handbags", "watches", "sunglasses", "casual-shirts", "bed-decor", "jewellery-sets", "kids-wear", "beauty", "fitness", "kids-toys", "auto", "spiritual-gifts", "office", "pets"];
const SOURCES = ["indiamart", "alibaba", "other-india", "other-abroad"];
const MIN_MULT = 5, MAX_MULT = 10, MAX_IMAGES = 6, MAX_IMG_CHARS = 450000;
const SITE = "https://vsofficial.vercel.app";
const STATUSES = ["pending", "paid", "ordered", "shipped", "delivered", "received", "cancelled", "refunded"];

const ownerKey = () => process.env.WISDOM_KEY || process.env.STATS_KEY || "";
function keyOk(k) {
  const s = ownerKey(); if (!s || typeof k !== "string" || k.length !== s.length) return false;
  let d = 0; for (let i = 0; i < s.length; i++) d |= s.charCodeAt(i) ^ k.charCodeAt(i);
  return d === 0;
}
const rid = (n = 10, abc = "abcdefghijkmnpqrstuvwxyz23456789") => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => abc[b % abc.length]).join("");
const line = (s, max) => String(s == null ? "" : s).replace(/[\u0000-\u001F\u007F]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
const text = (s, max) => String(s == null ? "" : s).replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, " ").trim().slice(0, max);
const parse = (x) => { try { return JSON.parse(x); } catch (e) { return null; } };
const inr = (n) => "₹" + Number(n || 0).toLocaleString("en-IN");
const digits = (s) => String(s || "").replace(/\D/g, "");
// public price: cost × markup, rounded up to end in 9 (e.g. 1,249)
export const priceOf = (cost, mult) => { const raw = Math.ceil(cost * mult); return Math.ceil((raw + 1) / 10) * 10 - 1; };

async function hall(key) {
  const [h] = await redis([["HGETALL", key]]); const out = [];
  if (Array.isArray(h)) for (let i = 0; i < h.length; i += 2) { const o = parse(h[i + 1]); if (o) out.push(o); }
  else if (h && typeof h === "object") for (const k of Object.keys(h)) { const o = parse(h[k]); if (o) out.push(o); }
  return out;
}
const pubOpts = (o) => o && o.choices && o.choices.length ? { label: o.label, choices: o.choices.map(c => ({ name: c.name, price: c.price })) } : null;
const pub = (p) => ({ id: p.id, title: p.title, category: p.category, description: p.description, highlights: p.highlights, price: p.price, options: pubOpts(p.options),
  images: p.images, origin: p.origin, deliveryDays: p.deliveryDays, abroad: p.source === "alibaba" || p.source === "other-abroad", stock: p.stock !== false, at: p.at });
const tl = (o) => ({ ref: o.ref, status: o.status, at: o.at, items: o.items.map(i => ({ title: i.title, qty: i.qty, price: i.price })), total: o.total,
  tracking: o.tracking || "", history: o.history || [], city: o.customer.city });

export async function GET(request) {
  if (!configured()) return json({ ok: false, reason: "not-configured", products: [] }, 503);
  const u = new URL(request.url);
  const img = u.searchParams.get("img");
  if (img) {
    const n = String(Math.max(0, Math.min(MAX_IMAGES - 1, parseInt(u.searchParams.get("n") || "0", 10) || 0)));
    if (!ID.test(img)) return new Response("not found", { status: 404 });
    const [b64] = await redis([["HGET", IMG(img), n]]);
    if (!b64) return new Response("not found", { status: 404 });
    const bin = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
    return new Response(bin, { headers: { "content-type": "image/jpeg", "cache-control": "public, max-age=86400" } });
  }
  if (u.searchParams.has("products")) {
    const list = (await hall(PRODUCTS)).filter(p => p.active).sort((a, b) => b.at - a.at).map(pub);
    return json({ ok: true, products: list }, 200, { "Cache-Control": "no-store" });
  }
  return json({ ok: false, reason: "bad-request" }, 400);
}

export async function POST(request) {
  if (!configured()) return json({ ok: false, reason: "not-configured" }, 503);
  let b; try { b = await request.json(); } catch (e) { return json({ ok: false, reason: "bad-json" }, 400); }
  const action = b && b.action;

  // ---------------- customer: place an order
  if (action === "order") {
    if (b.website) return json({ ok: true, ref: "GX-" + rid(6).toUpperCase(), total: 0 });   // bot trap
    if (b.agree !== true) return json({ ok: false, reason: "agree" }, 400);
    const c = b.customer || {}, upi = b.upi || {};
    const cust = { name: line(c.name, 60), phone: digits(c.phone).slice(-12), email: line(c.email, 120), address: text(c.address, 300),
      landmark: line(c.landmark, 100), city: line(c.city, 60), state: line(c.state, 40), pin: digits(c.pin).slice(0, 6), note: text(c.note, 300) };
    if (cust.name.length < 2) return json({ ok: false, reason: "name" }, 400);
    if (cust.phone.length < 10) return json({ ok: false, reason: "phone" }, 400);
    if (cust.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cust.email)) return json({ ok: false, reason: "email" }, 400);
    if (cust.address.length < 8 || !cust.city || !cust.state) return json({ ok: false, reason: "address" }, 400);
    if (!/^[1-9]\d{5}$/.test(cust.pin)) return json({ ok: false, reason: "pin" }, 400);
    // price the cart on the server from the stored products — the browser's prices are never trusted
    const cart = Array.isArray(b.cart) ? b.cart.slice(0, 30) : [];
    if (!cart.length) return json({ ok: false, reason: "cart" }, 400);
    const all = new Map((await hall(PRODUCTS)).map(p => [p.id, p]));
    const items = [];
    for (const l of cart) {
      const p = all.get(String(l && l.id)), qty = Math.max(1, Math.min(10, parseInt(l && l.qty, 10) || 1));
      if (!p || !p.active || p.stock === false) return json({ ok: false, reason: "item-gone", id: l && l.id }, 409);
      let price = p.price, cost = p.cost, title = p.title, opt = "";
      if (p.options && p.options.choices && p.options.choices.length) {
        const ch = p.options.choices.find(c => c.name === String(l.opt || ""));
        if (!ch) return json({ ok: false, reason: "item-gone", id: p.id }, 409);
        price = ch.price; cost = ch.cost; opt = ch.name; title = `${p.title} — ${p.options.label}: ${ch.name}`;
      }
      items.push({ id: p.id, title, opt, qty, price, cost, supplier: p.supplier, supplierUrl: p.supplierUrl, source: p.source, deliveryDays: p.deliveryDays });
    }
    const total = items.reduce((t, i) => t + i.price * i.qty, 0);
    const paid = Math.round(Number(upi.amount));
    if (paid !== total) return json({ ok: false, reason: "amount", total }, 409);
    const utr = line(upi.utr, 30).toUpperCase();
    if (!/^[A-Z0-9]{10,30}$/.test(utr)) return json({ ok: false, reason: "utr" }, 400);
    const shot = typeof b.shot === "string" ? b.shot : "";
    if (!shot || shot.length > 1400000 || !/^[A-Za-z0-9+/=]+$/.test(shot)) return json({ ok: false, reason: "shot" }, 400);
    const [nx] = await redis([["SET", UTRK(utr), "1", "NX"]]);
    if (nx !== "OK") return json({ ok: false, reason: "utr-used" }, 409);
    const member = b.token ? await verifyUser(b.token) : null;   // v65: signed-in member -> order goes to My Account
    const id = rid(), ref = "GX-" + rid(6).toUpperCase();
    const flag = ["green", "orange", "red"].includes((upi.check || {}).flag) ? upi.check.flag : "orange";
    const order = { id, ref, at: Date.now(), status: "pending", items, total, cost: items.reduce((t, i) => t + i.cost * i.qty, 0), customer: cust,
      upi: { amount: paid, utr, app: line(upi.app, 30), paidTo: line(upi.paidTo, 60), check: { flag, note: line((upi.check || {}).note, 200) } },
      history: [{ at: Date.now(), status: "pending", note: "Order placed, payment being checked" }] };
    if (member) order.uid = member.uid;
    await redis([["SET", SHOT(id), shot], ["SET", REFK(ref), id], ["HSET", ORDERS, id, JSON.stringify(order)]]);
    const FL = { green: "🟢", orange: "🟠", red: "🔴" }[flag];
    await waAlert(`🛍️ GenXMall ORDER ${ref} · ${inr(total)} (cost ${inr(order.cost)})\n${items.map(i => `${i.qty}× ${i.title} → ${i.supplierUrl}`).join("\n")}\nShip to: ${cust.name}, ${cust.phone}, ${cust.address}, ${cust.landmark ? cust.landmark + ", " : ""}${cust.city}, ${cust.state} ${cust.pin}\nUPI ${FL} UTR …${utr.slice(-4)}\nOpen: ${SITE}/genxmall.html#owner`);
    if (member) {
      await linkOrder(member.uid, { kind: "gx", ref, at: order.at });
      await notify(member.uid, `${ref}: order placed`, `Thank you for shopping at GenXMall!\n\n${items.map(i => `${i.qty} × ${i.title} — ${inr(i.price * i.qty)}`).join("\n")}\nTotal ${inr(total)} (free delivery)\n\nWe are checking your UPI payment now. You will get a message here at every step: payment confirmed, placed with supplier, shipped (with tracking) and delivered.`, ref);
    }
    return json({ ok: true, ref, total, linked: !!member });
  }

  // ---------------- customer: track / confirm delivery
  if (action === "track" || action === "received") {
    const ref = line(b.ref, 12).toUpperCase(), phone = digits(b.phone).slice(-10);
    if (!REF.test(ref) || phone.length !== 10) return json({ ok: false, reason: "not-found" }, 404);
    const [id] = await redis([["GET", REFK(ref)]]);
    const [raw] = id ? await redis([["HGET", ORDERS, id]]) : [null];
    const o = parse(raw);
    if (!o || o.customer.phone.slice(-10) !== phone) return json({ ok: false, reason: "not-found" }, 404);
    if (action === "received") {
      if (o.status !== "shipped" && o.status !== "delivered") return json({ ok: false, reason: "not-shipped" }, 409);
      o.status = "received"; o.history.push({ at: Date.now(), status: "received", note: "Customer confirmed the parcel arrived" });
      await redis([["HSET", ORDERS, o.id, JSON.stringify(o)]]);
      await waAlert(`✅ GenXMall ${o.ref}: ${o.customer.name} confirmed delivery. You can settle with the supplier now.`);
    }
    return json({ ok: true, order: tl(o) });
  }

  // ---------------- owner
  if (!keyOk(b && b.key)) return json({ ok: false, reason: "wrong-key" }, 401);
  if (action === "check") return json({ ok: true });
  if (action === "owner-products") return json({ ok: true, products: (await hall(PRODUCTS)).sort((a, b) => b.at - a.at) });
  if (action === "owner-orders") return json({ ok: true, orders: (await hall(ORDERS)).sort((a, b) => b.at - a.at) });

  if (action === "product-save") {
    const v = b.product || {};
    const id = ID.test(v.id || "") ? v.id : rid();
    const [oldRaw] = await redis([["HGET", PRODUCTS, id]]); const old = parse(oldRaw);
    let cost = Math.round(Number(v.cost));
    const fixed = v.price != null && v.price !== "" ? Math.round(Number(v.price)) : 0;   // v61: fixed customer price (no markup)
    const mult = fixed ? 0 : Math.round(Number(v.mult) * 10) / 10;
    // v61: options (e.g. ring size), each with its own price and cost
    let options = null;
    if (v.options && Array.isArray(v.options.choices) && v.options.choices.length) {
      const choices = v.options.choices.slice(0, 30).map(c => ({ name: line(c && c.name, 40), price: Math.round(Number(c && c.price)), cost: Math.round(Number(c && c.cost)) }));
      if (choices.some(c => !c.name || !(c.cost >= 1) || !(c.price >= c.cost))) return json({ ok: false, reason: "options" }, 400);
      options = { label: line(v.options.label, 30) || "Option", choices };
    }
    const p = {
      id, at: old ? old.at : Date.now(), updated: Date.now(),
      title: line(v.title, 90), category: GX_CATEGORIES.includes(v.category) ? v.category : "", description: text(v.description, 2000),
      highlights: (Array.isArray(v.highlights) ? v.highlights : []).map(h => line(h, 120)).filter(Boolean).slice(0, 6),
      cost, mult, price: 0, options, source: SOURCES.includes(v.source) ? v.source : "", supplier: line(v.supplier, 80), supplierUrl: line(v.supplierUrl, 400),
      origin: line(v.origin, 40), deliveryDays: line(v.deliveryDays, 20), active: v.active !== false, stock: v.stock !== false,
      images: old ? old.images : 0,
    };
    if (p.title.length < 3) return json({ ok: false, reason: "title" }, 400);
    if (!p.category) return json({ ok: false, reason: "category" }, 400);
    if (options) { const lo = options.choices.reduce((a, c) => c.price < a.price ? c : a); p.cost = cost = lo.cost; }
    if (!(cost >= 1 && cost <= 1000000)) return json({ ok: false, reason: "cost" }, 400);
    if (!options && fixed && !(fixed >= cost)) return json({ ok: false, reason: "price" }, 400);
    if (!options && !fixed && !(mult >= MIN_MULT && mult <= MAX_MULT)) return json({ ok: false, reason: "mult" }, 400);
    if (!p.source) return json({ ok: false, reason: "source" }, 400);
    if (!/^https?:\/\/\S+$/.test(p.supplierUrl)) return json({ ok: false, reason: "supplierUrl" }, 400);
    if (!p.origin) return json({ ok: false, reason: "origin" }, 400);
    if (!p.deliveryDays) p.deliveryDays = (p.source === "alibaba" || p.source === "other-abroad") ? "15–30 days" : "3–7 days";
    p.price = options ? Math.min(...options.choices.map(c => c.price)) : fixed ? fixed : priceOf(cost, mult);
    // photos: replace all when new ones are sent
    let imgs = Array.isArray(b.images) ? b.images.slice(0, MAX_IMAGES) : null;
    // v61: photos by link (e.g. the supplier's listing photos): the server downloads them; JPEG only
    if (!imgs && Array.isArray(b.imageUrls) && b.imageUrls.length) {
      imgs = [];
      for (const u of b.imageUrls.slice(0, MAX_IMAGES)) {
        if (!/^https:\/\/\S+$/.test(String(u))) return json({ ok: false, reason: "image" }, 400);
        let buf; try { const r = await fetch(u, { headers: { "user-agent": "Mozilla/5.0" } }); if (!r.ok) throw 0; buf = new Uint8Array(await r.arrayBuffer()); } catch (e) { return json({ ok: false, reason: "image", url: u }, 400); }
        if (buf[0] !== 0xFF || buf[1] !== 0xD8) return json({ ok: false, reason: "image", url: u }, 400);
        let bin = ""; for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
        imgs.push(btoa(bin));
      }
    }
    if (imgs) {
      for (const x of imgs) if (typeof x !== "string" || x.length > MAX_IMG_CHARS || !x.startsWith("/9j/") || !/^[A-Za-z0-9+/=]+$/.test(x)) return json({ ok: false, reason: "image" }, 400);
      if (imgs.length) { await redis([["DEL", IMG(id)]]); for (let n = 0; n < imgs.length; n++) await redis([["HSET", IMG(id), String(n), imgs[n]]]); p.images = imgs.length; }
    }
    if (!p.images) return json({ ok: false, reason: "photo" }, 400);
    await redis([["HSET", PRODUCTS, id, JSON.stringify(p)]]);
    return json({ ok: true, product: p });
  }
  if (action === "product-delete") {
    const id = line(b.id, 10); if (!ID.test(id)) return json({ ok: false, reason: "id" }, 400);
    await redis([["HDEL", PRODUCTS, id], ["DEL", IMG(id)]]); return json({ ok: true });
  }

  const id = line(b.id, 10);
  if (!ID.test(id)) return json({ ok: false, reason: "id" }, 400);
  const [raw] = await redis([["HGET", ORDERS, id]]); const o = parse(raw);
  if (!o) return json({ ok: false, reason: "not-found" }, 404);
  if (action === "shot") { const [s] = await redis([["GET", SHOT(id)]]); return json({ ok: true, shot: s || "" }); }
  if (action === "status") {
    const st = String(b.status || "");
    if (!STATUSES.includes(st) || st === "pending" || st === "received") return json({ ok: false, reason: "status" }, 400);
    o.status = st;
    if (b.supplierOrder != null) o.supplierOrder = line(b.supplierOrder, 80);
    if (b.tracking != null) o.tracking = line(b.tracking, 300);
    const NOTES = { paid: "Payment confirmed", ordered: "Order placed with our supplier", shipped: "Shipped — on its way to you", delivered: "Delivered", cancelled: "Order cancelled", refunded: "Refund sent" };
    o.history.push({ at: Date.now(), status: st, note: line(b.note, 160) || NOTES[st] });
    if (st === "cancelled" || st === "refunded") await redis([["DEL", UTRK(o.upi.utr)]]);
    await redis([["HSET", ORDERS, id, JSON.stringify(o)]]);
    if (o.uid) {   // v65: tell the member in their inbox
      const MSG = { paid: "Your payment is confirmed. We are placing your order now.", ordered: "Your order has been placed with our supplier and is being packed.",
        shipped: "Your parcel is on its way!" + (o.tracking ? "\nCourier tracking: " + o.tracking : ""), delivered: "Your parcel has been delivered. Enjoy! If anything is damaged or wrong, write to us here within 7 days for a replacement.",
        cancelled: "Your order has been cancelled. If you paid, your refund will be sent by UPI.", refunded: "Your refund has been sent by UPI. Please allow a few hours for it to show." };
      await notify(o.uid, `${o.ref}: ${NOTES[st]}`, (line(b.note, 160) ? line(b.note, 160) + "\n\n" : "") + MSG[st], o.ref);
    }
    return json({ ok: true, order: o });
  }
  return json({ ok: false, reason: "bad-action" }, 400);
}
