// Record Watch (v69; served through api/cms.mjs since v76, because Vercel Hobby allows 12 functions): visitors predict when Sanatani V will break the India Book of Records and Guinness World Records
// book-count records. Predictions stay hidden until the owner approves them; the owner can add a thank-you reply.
//   GET  ?list=1   -> { ok, items:[approved, newest first], total, avg:{ ibr:"YYYY-MM", gwr:"YYYY" } }
//   POST { action:"predict", name, city, ibr:"YYYY-MM", gwr:"YYYY", message, website? } -> { ok }  saved as "pending"
//   Owner (key = WISDOM_KEY or STATS_KEY): check · owner-list · approve {id, reply} · reply {id, reply} · hide {id} · delete {id}
import { redis, configured, json, waAlert } from "./_lib.mjs";

const P = "vs:rec:", ITEMS = P + "items", RL = (ip) => P + "rl:" + ip;
const ID = /^[a-z0-9]{10}$/, SITE = "https://vsofficial.vercel.app";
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
const ym = (s) => /^20[2-9]\d-(0[1-9]|1[0-2])$/.test(s) ? s : "";
const yr = (s) => /^2(0[2-9]\d|1\d\d)$/.test(s) ? s : "";
const pub = (o) => ({ id: o.id, at: o.at, name: o.name, city: o.city, ibr: o.ibr, gwr: o.gwr, message: o.message, reply: o.reply || "", repliedAt: o.repliedAt || 0 });

async function all() {
  const [h] = await redis([["HGETALL", ITEMS]]);
  const out = [];
  if (Array.isArray(h)) for (let i = 0; i < h.length; i += 2) { const o = parse(h[i + 1]); if (o) out.push(o); }
  else if (h && typeof h === "object") for (const k of Object.keys(h)) { const o = parse(h[k]); if (o) out.push(o); }
  return out.sort((a, b) => b.at - a.at);
}
const save = (o) => redis([["HSET", ITEMS, o.id, JSON.stringify(o)]]);

function averages(list) {
  const m = list.map(o => o.ibr).filter(Boolean).map(s => { const [y, mo] = s.split("-").map(Number); return y * 12 + mo - 1; });
  const g = list.map(o => Number(o.gwr)).filter(Boolean);
  const mid = (a) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return s[Math.floor((s.length - 1) / 2)]; };   // median: one wild guess can't drag it
  const mi = mid(m), gi = mid(g);
  return { ibr: mi == null ? "" : Math.floor(mi / 12) + "-" + String(mi % 12 + 1).padStart(2, "0"), gwr: gi == null ? "" : String(gi) };
}

export async function GET(request) {
  if (!configured()) return json({ ok: false, reason: "not-configured", items: [], total: 0, avg: {} }, 503);
  const u = new URL(request.url);
  if (u.searchParams.has("list")) {
    const ok = (await all()).filter(o => o.status === "approved");
    return json({ ok: true, items: ok.slice(0, 200).map(pub), total: ok.length, avg: averages(ok) });
  }
  return json({ ok: false, reason: "bad-request" }, 400);
}

export async function POST(request) {
  if (!configured()) return json({ ok: false, reason: "not-configured" }, 503);
  let b; try { b = await request.json(); } catch (e) { return json({ ok: false, reason: "bad-json" }, 400); }
  const action = b && b.action;

  if (action === "predict") {
    if (b.website) return json({ ok: true });   // bot trap
    const name = line(b.name, 50), city = line(b.city, 40), ibr = ym(line(b.ibr, 7)), gwr = yr(line(b.gwr, 4)), message = text(b.message, 400);
    if (name.length < 2) return json({ ok: false, reason: "name" }, 400);
    if (!ibr && !gwr) return json({ ok: false, reason: "date" }, 400);
    const ip = (request.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "x";
    const [nx] = await redis([["SET", RL(ip), "1", "NX", "EX", "45"]]);
    if (nx !== "OK") return json({ ok: false, reason: "slow-down" }, 429);
    const o = { id: rid(), at: Date.now(), status: "pending", name, city, ibr, gwr, message };
    await save(o);
    await waAlert(`🏆 Record Watch: new prediction to approve\n${name}${city ? " (" + city + ")" : ""}\nIndia record: ${ibr || "—"} · World record: ${gwr || "—"}${message ? "\n“" + message.slice(0, 200) + "”" : ""}\nApprove: ${SITE}/records.html#owner`);
    return json({ ok: true });
  }

  // ---------------- owner
  if (!keyOk(b && b.key)) return json({ ok: false, reason: "wrong-key" }, 401);
  if (action === "check") return json({ ok: true });
  if (action === "owner-list") return json({ ok: true, items: await all() });
  const id = line(b.id, 10);
  if (!ID.test(id)) return json({ ok: false, reason: "id" }, 400);
  const [raw] = await redis([["HGET", ITEMS, id]]);
  const o = parse(raw);
  if (!o) return json({ ok: false, reason: "not-found" }, 404);
  if (action === "approve" || action === "reply") {
    const reply = text(b.reply, 500);
    if (action === "approve") { o.status = "approved"; o.approvedAt = Date.now(); }
    if (reply !== (o.reply || "")) { o.reply = reply; o.repliedAt = reply ? Date.now() : 0; }
    await save(o); return json({ ok: true, item: o });
  }
  if (action === "hide") { o.status = "hidden"; await save(o); return json({ ok: true, item: o }); }
  if (action === "delete") { await redis([["HDEL", ITEMS, id]]); return json({ ok: true }); }
  return json({ ok: false, reason: "bad-action" }, 400);
}
