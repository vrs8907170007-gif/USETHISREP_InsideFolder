// Live Demos: website orders paid by UPI QR (UTR + screenshot), with a public order counter.
//   GET  ?counts=1            -> { ok, total, byDemo:{id:n} }   (every order that is not rejected or deleted)
//   POST { action:"order", order:{demo, demoTitle, amount, price, name, phone, email, details}, upi:{amount, utr, app, paidTo, check}, shot, website? }
//        -> { ok, ref }   saved as "pending"; the owner checks the money and marks it paid (or rejects it)
//   Owner (key = WISDOM_KEY or STATS_KEY): check · owner-list · shot · paid · reject · delete
import { redis, configured, json, waAlert } from "./_lib.mjs";
import { verifyUser, notify, linkOrder } from "./_acct.mjs";

const P = "vs:demo:", ORDERS = P + "orders", SHOT = (id) => P + "shot:" + id, UTRK = (u) => P + "utr:" + u;
const DEMO = /^[a-z0-9-]{2,40}$/, ID = /^[a-z0-9]{10}$/;
const SITE = "https://vsofficial.vercel.app";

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
const FLAGW = { green: "🟢 GREEN", orange: "🟠 ORANGE", red: "🔴 RED" };

async function all() {
  const [h] = await redis([["HGETALL", ORDERS]]);
  const out = [];
  if (Array.isArray(h)) for (let i = 0; i < h.length; i += 2) { const o = parse(h[i + 1]); if (o) out.push(o); }
  else if (h && typeof h === "object") for (const k of Object.keys(h)) { const o = parse(h[k]); if (o) out.push(o); }
  return out.sort((a, b) => b.at - a.at);
}
const save = (o) => redis([["HSET", ORDERS, o.id, JSON.stringify(o)]]);

export async function GET(request) {
  if (!configured()) return json({ ok: false, reason: "not-configured", total: 0, byDemo: {} }, 503);
  const u = new URL(request.url);
  if (u.searchParams.has("counts")) {
    const list = (await all()).filter(o => o.status !== "rejected");
    const byDemo = {};
    for (const o of list) byDemo[o.demo] = (byDemo[o.demo] || 0) + 1;
    return json({ ok: true, total: list.length, byDemo }, 200, { "Cache-Control": "no-store" });
  }
  return json({ ok: false, reason: "bad-request" }, 400);
}

export async function POST(request) {
  if (!configured()) return json({ ok: false, reason: "not-configured" }, 503);
  let b; try { b = await request.json(); } catch (e) { return json({ ok: false, reason: "bad-json" }, 400); }
  const action = b && b.action;

  if (action === "order") {
    if (b.website) return json({ ok: true, ref: "LD-" + rid(6).toUpperCase() });   // bot trap
    const o = b.order || {}, upi = b.upi || {};
    const demo = line(o.demo, 40);
    if (!DEMO.test(demo)) return json({ ok: false, reason: "demo" }, 400);
    const name = line(o.name, 60), phone = line(o.phone, 20).replace(/[^\d+ -]/g, ""), email = line(o.email, 120);
    if (name.length < 2) return json({ ok: false, reason: "name" }, 400);
    if (phone.replace(/\D/g, "").length < 10) return json({ ok: false, reason: "phone" }, 400);
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ ok: false, reason: "email" }, 400);
    const amount = Math.round(Number(upi.amount));
    if (!(amount >= 1 && amount <= 10000000)) return json({ ok: false, reason: "amount" }, 400);
    const utr = line(upi.utr, 30).toUpperCase();
    if (!/^[A-Z0-9]{10,30}$/.test(utr)) return json({ ok: false, reason: "utr" }, 400);
    const shot = typeof b.shot === "string" ? b.shot : "";
    if (!shot || shot.length > 1400000 || !/^[A-Za-z0-9+/=]+$/.test(shot)) return json({ ok: false, reason: "shot" }, 400);
    const [nx] = await redis([["SET", UTRK(utr), "1", "NX"]]);
    if (nx !== "OK") return json({ ok: false, reason: "utr-used" }, 409);
    const member = b.token ? await verifyUser(b.token) : null;   // v65
    const id = rid(), ref = "LD-" + rid(6).toUpperCase();
    const flag = ["green", "orange", "red"].includes((upi.check || {}).flag) ? upi.check.flag : "orange";
    const order = {
      id, ref, at: Date.now(), status: "pending", demo, demoTitle: line(o.demoTitle, 80),
      price: Math.round(Number(o.price)) || 0, amount, name, phone, email, details: text(o.details, 2000),
      upi: { utr, app: line(upi.app, 30), paidTo: line(upi.paidTo, 60), check: { flag, note: line((upi.check || {}).note, 200) } },
    };
    if (member) order.uid = member.uid;
    await redis([["SET", SHOT(id), shot], ["HSET", ORDERS, id, JSON.stringify(order)]]);
    if (member) { await linkOrder(member.uid, { kind: "ld", ref, id, at: order.at }); await notify(member.uid, `${ref}: website order received`, `Thank you! We received your order for "${order.demoTitle || demo}" and the ${inr(amount)} advance is being checked. We will WhatsApp you on ${phone} to get started, and every update will also appear here.`, ref); }
    await waAlert(`🌐 Live Demos: NEW ORDER needs your check\n${order.demoTitle || demo} · ${name} · ${phone}\nPaid: ${inr(amount)} (UPI, UTR …${utr.slice(-4)})\nCheck: ${FLAGW[flag]}${order.upi.check.note ? " – " + order.upi.check.note : ""}\nRef ${ref} · Open: ${SITE}/live-demos.html#owner`);
    return json({ ok: true, ref });
  }

  // ---------------- owner
  if (!keyOk(b && b.key)) return json({ ok: false, reason: "wrong-key" }, 401);
  if (action === "check") return json({ ok: true });
  if (action === "owner-list") return json({ ok: true, orders: await all() });
  const id = line(b.id, 10);
  if (!ID.test(id)) return json({ ok: false, reason: "id" }, 400);
  const [raw] = await redis([["HGET", ORDERS, id]]);
  const o = parse(raw);
  if (!o) return json({ ok: false, reason: "not-found" }, 404);
  if (action === "shot") { const [s] = await redis([["GET", SHOT(id)]]); return json({ ok: true, shot: s || "" }); }
  if (action === "paid" || action === "reject") {
    o.status = action === "paid" ? "paid" : "rejected"; o.checkedAt = Date.now();
    if (action === "reject") await redis([["DEL", UTRK(o.upi.utr)]]);   // the UTR can be used again for a corrected order
    await save(o);
    if (o.uid) await notify(o.uid, `${o.ref}: ${action === "paid" ? "advance received" : "payment not received"}`, action === "paid" ? `Your ${inr(o.amount)} advance is confirmed. Work on your website starts now — we will share the free mockup on WhatsApp.` : "We could not find your payment. Please check the UPI transaction ID and write to us here or on WhatsApp.", o.ref);
    return json({ ok: true, order: o });
  }
  if (action === "delete") {
    await redis([["HDEL", ORDERS, id], ["DEL", SHOT(id)], ["DEL", UTRK(o.upi.utr)]]);
    return json({ ok: true });
  }
  return json({ ok: false, reason: "bad-action" }, 400);
}
