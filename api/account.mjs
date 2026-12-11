// Member accounts (v65): My Account page (account.html) and the owner's Members panel.
// Every member call carries `token` (the Supabase access token); the server checks it with Supabase.
//   POST { action:"me", token }                          -> { ok, user, orders:[…live status…], inbox:[…], unread }
//   POST { action:"read", token }                        -> marks the inbox as read
//   POST { action:"send", token, text, ref? }            -> member writes to the store (owner gets a WhatsApp alert)
//   POST { action:"record", token, kind:"book"|"nm", ref, title, total, items? }   -> adds a book / numerology order to the account
//   POST { action:"link", token, ref, phone }            -> adds an earlier GenXMall / Live Demos order (phone must match)
//   POST { action:"profile", token, name, phone }        -> keeps the member list up to date
//   POST { action:"forget", token }                      -> erases the member's inbox, order links and member record (before deleting the account)
//   Owner (key = WISDOM_KEY or STATS_KEY): check · members · thread {uid} · reply {uid, subject?, text}
//          · announce {subject, text} · news-delete {id} · rec-status {ref, status, note}
import { redis, configured, json } from "./_lib.mjs";
import { AK, UID, verifyUser, notify, linkOrder, parse, waAlert } from "./_acct.mjs";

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
const digits = (s) => String(s || "").replace(/\D/g, "");
const inr = (n) => "₹" + Number(n || 0).toLocaleString("en-IN");
const hashObjs = (h) => { const out = []; if (Array.isArray(h)) for (let i = 0; i < h.length; i += 2) { const o = parse(h[i + 1]); if (o) out.push(o); } else if (h && typeof h === "object") for (const k of Object.keys(h)) { const o = parse(h[k]); if (o) out.push(o); } return out; };
const listObjs = (l) => (Array.isArray(l) ? l : []).map(parse).filter(Boolean);
const REFS = { gx: /^GX-[A-Z0-9]{6}$/, ld: /^LD-[A-Z0-9]{6}$/, book: /^BK-[A-Z0-9]{3,20}$/, nm: /^NM-[A-Z0-9]{3,20}$/ };
const REC_STATUS = { received: "Order received", paid: "Payment confirmed", processing: "Being prepared", shipped: "Shipped", delivered: "Delivered", completed: "Completed", cancelled: "Cancelled", refunded: "Refund sent" };
const LD_STATUS = { pending: "Payment being checked", paid: "Advance received — work starts", rejected: "Payment not received" };

// The live state of every order linked to the account.
async function resolveOrders(uid) {
  const [h] = await redis([["HGETALL", AK.orders(uid)]]);
  const links = hashObjs(h);
  const out = [];
  for (const l of links) {
    if (l.kind === "gx") {
      const [id] = await redis([["GET", "vs:gx:ref:" + l.ref]]);
      const [raw] = id ? await redis([["HGET", "vs:gx:orders", id]]) : [null];
      const o = parse(raw); if (!o) continue;
      out.push({ kind: "gx", shop: "GenXMall", ref: o.ref, at: o.at, status: o.status, total: o.total, title: o.items.map(i => `${i.qty} × ${i.title}`).join(", "),
        items: o.items.map(i => ({ title: i.title, qty: i.qty, price: i.price, id: i.id })), tracking: o.tracking || "", history: o.history || [], link: "genxmall.html#track" });
    } else if (l.kind === "ld") {
      const [raw] = l.id ? await redis([["HGET", "vs:demo:orders", l.id]]) : [null];
      const o = parse(raw); if (!o) continue;
      out.push({ kind: "ld", shop: "Live Demos", ref: o.ref, at: o.at, status: o.status, statusText: LD_STATUS[o.status] || o.status, total: o.price || o.amount, paid: o.amount,
        title: "Website: " + (o.demoTitle || o.demo), history: [{ at: o.at, note: "Order placed, advance " + inr(o.amount) + " being checked" }].concat(o.checkedAt ? [{ at: o.checkedAt, note: LD_STATUS[o.status] || o.status }] : []), link: "live-demos.html" });
    } else {
      out.push({ kind: l.kind, shop: l.kind === "book" ? "Bookstore" : l.kind === "nm" ? "Numerology" : "Order", ref: l.ref, at: l.at, status: l.status || "received",
        statusText: REC_STATUS[l.status || "received"], total: l.total || 0, title: l.title || "", items: l.items || [], history: l.history || [], tracking: l.tracking || "",
        link: l.kind === "book" ? "bookstore.html" : "numerology.html" });
    }
  }
  return out.sort((a, b) => b.at - a.at);
}

async function inboxOf(uid) {
  const [mine, news, readAt] = await redis([["LRANGE", AK.inbox(uid), 0, 199], ["LRANGE", AK.news, 0, 49], ["GET", AK.read(uid)]]);
  const msgs = listObjs(mine).concat(listObjs(news).map(n => ({ ...n, from: "store", news: true }))).sort((a, b) => b.at - a.at);
  const r = Number(readAt || 0);
  return { inbox: msgs, readAt: r, unread: msgs.filter(m => m.from === "store" && m.at > r).length };
}

export async function POST(request) {
  if (!configured()) return json({ ok: false, reason: "not-configured" }, 503);
  let b; try { b = await request.json(); } catch (e) { return json({ ok: false, reason: "bad-json" }, 400); }
  const action = b && b.action;

  // ---------------- owner
  if (b && b.key !== undefined) {
    if (!keyOk(b.key)) return json({ ok: false, reason: "wrong-key" }, 401);
    if (action === "check") return json({ ok: true });
    if (action === "members") {
      const [h, open, news] = await redis([["HGETALL", AK.users], ["ZRANGE", AK.open, 0, -1, "WITHSCORES"], ["LRANGE", AK.news, 0, 49]]);
      const users = hashObjs(h), waiting = {};
      if (Array.isArray(open)) for (let i = 0; i < open.length; i += 2) waiting[open[i]] = Number(open[i + 1]);
      const counts = users.length ? await redis(users.map(u => ["HLEN", AK.orders(u.uid)])) : [];
      users.forEach((u, i) => { u.orders = Number(counts[i] || 0); u.waiting = waiting[u.uid] || 0; });
      users.sort((a, b) => (b.waiting - a.waiting) || (b.last - a.last));
      // recorded book / numerology orders waiting for an update
      const [rec] = await redis([["HGETALL", AK.rec]]);
      const recs = [];
      if (Array.isArray(rec)) for (let i = 0; i < rec.length; i += 2) recs.push([rec[i], rec[i + 1]]);
      const recOrders = [];
      for (const [ref, uid] of recs.slice(-100)) { const [raw] = await redis([["HGET", AK.orders(uid), ref]]); const o = parse(raw); if (o) recOrders.push({ ...o, uid, email: (users.find(u => u.uid === uid) || {}).email || "" }); }
      recOrders.sort((a, b) => b.at - a.at);
      return json({ ok: true, members: users, news: listObjs(news), recorded: recOrders });
    }
    const uid = String(b.uid || "");
    if (action === "thread") {
      if (!UID.test(uid)) return json({ ok: false, reason: "uid" }, 400);
      const [u] = await redis([["HGET", AK.users, uid]]);
      const box = await inboxOf(uid);
      return json({ ok: true, user: parse(u), inbox: box.inbox.filter(m => !m.news), orders: await resolveOrders(uid) });
    }
    if (action === "reply") {
      if (!UID.test(uid)) return json({ ok: false, reason: "uid" }, 400);
      const t = text(b.text, 3000); if (t.length < 1) return json({ ok: false, reason: "text" }, 400);
      await notify(uid, line(b.subject, 140) || "Reply from Vishal Singh", t, line(b.ref, 24));
      await redis([["ZREM", AK.open, uid]]);
      return json({ ok: true });
    }
    if (action === "announce") {
      const s = line(b.subject, 140), t = text(b.text, 3000); if (s.length < 3 || t.length < 3) return json({ ok: false, reason: "text" }, 400);
      await redis([["LPUSH", AK.news, JSON.stringify({ id: rid(), at: Date.now(), subject: s, body: t })], ["LTRIM", AK.news, 0, 49]]);
      return json({ ok: true });
    }
    if (action === "news-delete") {
      const [l] = await redis([["LRANGE", AK.news, 0, 49]]);
      const keep = listObjs(l).filter(n => n.id !== b.id);
      await redis([["DEL", AK.news]].concat(keep.length ? [["RPUSH", AK.news, ...keep.map(n => JSON.stringify(n))]] : []));
      return json({ ok: true });
    }
    if (action === "rec-status") {
      const ref = line(b.ref, 24).toUpperCase(), st = String(b.status || "");
      if (!REC_STATUS[st]) return json({ ok: false, reason: "status" }, 400);
      const [owner] = await redis([["HGET", AK.rec, ref]]);
      if (!owner) return json({ ok: false, reason: "not-found" }, 404);
      const [raw] = await redis([["HGET", AK.orders(owner), ref]]); const o = parse(raw);
      if (!o) return json({ ok: false, reason: "not-found" }, 404);
      const note = line(b.note, 200) || REC_STATUS[st];
      o.status = st; o.history = (o.history || []).concat({ at: Date.now(), status: st, note });
      if (b.tracking != null) o.tracking = line(b.tracking, 300);
      await redis([["HSET", AK.orders(owner), ref, JSON.stringify(o)]]);
      await notify(owner, `${ref}: ${REC_STATUS[st]}`, note + (o.tracking ? `\nTracking: ${o.tracking}` : ""), ref);
      return json({ ok: true });
    }
    return json({ ok: false, reason: "bad-action" }, 400);
  }

  // ---------------- member
  const me = await verifyUser(b && b.token);
  if (!me) return json({ ok: false, reason: "signed-out" }, 401);
  const uid = me.uid;

  if (action === "me" || action === "profile") {
    const [raw] = await redis([["HGET", AK.users, uid]]);
    const old = parse(raw), now = Date.now();
    const u = { uid, email: me.email, name: line(action === "profile" ? b.name : (old && old.name) || me.name, 60), phone: digits(action === "profile" ? b.phone : (old && old.phone) || me.phone).slice(-12), at: old ? old.at : now, last: now };
    await redis([["HSET", AK.users, uid, JSON.stringify(u)]]);
    if (!old) {
      await notify(uid, "Welcome to vsofficial ✨", `Hi${u.name ? " " + u.name.split(" ")[0] : ""}, your account is ready.\n\nEverything you order on this website — GenXMall products, signed books, numerology readings and websites from Live Demos — now shows up under My Orders with live status, and every update from us lands here in your inbox.\n\nQuestions? Write to us from this inbox and Vishal will reply here.`);
      await waAlert(`👤 New member on vsofficial: ${u.name || "(no name)"} · ${u.email}`);
    }
    if (action === "profile") return json({ ok: true, user: u });
    const box = await inboxOf(uid);
    return json({ ok: true, user: u, orders: await resolveOrders(uid), ...box });
  }
  if (action === "forget") {   // member deletes their account: erase their inbox, links and member record (shop order records stay for accounts / warranty)
    const [rec] = await redis([["HGETALL", AK.rec]]);
    const mine = []; if (Array.isArray(rec)) for (let i = 0; i < rec.length; i += 2) if (rec[i + 1] === uid) mine.push(rec[i]);
    await redis([["HDEL", AK.users, uid], ["DEL", AK.inbox(uid)], ["DEL", AK.orders(uid)], ["DEL", AK.read(uid)], ["ZREM", AK.open, uid]].concat(mine.length ? [["HDEL", AK.rec, ...mine]] : []));
    return json({ ok: true });
  }
  if (action === "badge") { const box = await inboxOf(uid); return json({ ok: true, unread: box.unread }); }
  if (action === "read") { await redis([["SET", AK.read(uid), String(Date.now())]]); return json({ ok: true }); }
  if (action === "send") {
    const t = text(b.text, 2000); if (t.length < 2) return json({ ok: false, reason: "text" }, 400);
    const [recent] = await redis([["LRANGE", AK.inbox(uid), 0, 19]]);
    const lastHour = listObjs(recent).filter(m => m.from === "me" && m.at > Date.now() - 3600000).length;
    if (lastHour >= 10) return json({ ok: false, reason: "too-many" }, 429);
    const m = { id: rid(), at: Date.now(), from: "me", subject: "", body: t, ref: line(b.ref, 24) };
    await redis([["LPUSH", AK.inbox(uid), JSON.stringify(m)], ["LTRIM", AK.inbox(uid), 0, 299], ["ZADD", AK.open, String(m.at), uid]]);
    await waAlert(`✉️ Member message from ${me.email}${m.ref ? " about " + m.ref : ""}:\n${t.slice(0, 400)}\nReply: ${SITE}/account.html#owner`);
    return json({ ok: true, message: m });
  }
  if (action === "record") {
    const kind = b.kind, ref = line(b.ref, 24).toUpperCase();
    if (!(kind === "book" || kind === "nm") || !REFS[kind].test(ref)) return json({ ok: false, reason: "ref" }, 400);
    const [owner] = await redis([["HGET", AK.rec, ref]]);
    if (owner && owner !== uid) return json({ ok: false, reason: "ref" }, 409);
    const items = (Array.isArray(b.items) ? b.items : []).slice(0, 20).map(i => ({ title: line(i && i.title, 120), qty: Math.max(1, Math.min(99, parseInt(i && i.qty, 10) || 1)), price: Math.round(Number(i && i.price)) || 0 }));
    const o = { kind, ref, at: Date.now(), title: line(b.title, 200), total: Math.max(0, Math.round(Number(b.total)) || 0), items, status: "received",
      history: [{ at: Date.now(), status: "received", note: "Order received — payment being verified" }] };
    await linkOrder(uid, o);
    await redis([["HSET", AK.rec, ref, uid]]);
    await notify(uid, `${ref}: order received`, `Thank you! We have your ${kind === "book" ? "book order" : "numerology booking"} ${ref} (${inr(o.total)}). Once the payment is verified you will see every update here.`, ref);
    return json({ ok: true });
  }
  if (action === "link") {
    const ref = line(b.ref, 12).toUpperCase(), phone = digits(b.phone).slice(-10);
    if (phone.length !== 10) return json({ ok: false, reason: "not-found" }, 404);
    if (REFS.gx.test(ref)) {
      const [id] = await redis([["GET", "vs:gx:ref:" + ref]]);
      const [raw] = id ? await redis([["HGET", "vs:gx:orders", id]]) : [null]; const o = parse(raw);
      if (!o || o.customer.phone.slice(-10) !== phone) return json({ ok: false, reason: "not-found" }, 404);
      if (o.uid && o.uid !== uid) return json({ ok: false, reason: "not-found" }, 404);
      if (!o.uid) { o.uid = uid; await redis([["HSET", "vs:gx:orders", id, JSON.stringify(o)]]); }
      await linkOrder(uid, { kind: "gx", ref, at: o.at });
      return json({ ok: true });
    }
    if (REFS.ld.test(ref)) {
      const [h] = await redis([["HGETALL", "vs:demo:orders"]]);
      const o = hashObjs(h).find(x => x.ref === ref);
      if (!o || digits(o.phone).slice(-10) !== phone || (o.uid && o.uid !== uid)) return json({ ok: false, reason: "not-found" }, 404);
      if (!o.uid) { o.uid = uid; await redis([["HSET", "vs:demo:orders", o.id, JSON.stringify(o)]]); }
      await linkOrder(uid, { kind: "ld", ref, id: o.id, at: o.at });
      return json({ ok: true });
    }
    return json({ ok: false, reason: "not-found" }, 404);
  }
  return json({ ok: false, reason: "bad-action" }, 400);
}
