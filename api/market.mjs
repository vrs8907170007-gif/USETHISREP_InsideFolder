// ShopIndia marketplace — visitor listings that the owner approves.
//   GET  /api/market?list=1          -> { ok, items: [...] }  approved (and sold) items, newest first, not expired
//   GET  /api/market?id=<id>         -> { ok, item }          one approved/sold item
//   GET  /api/market?img=<id>&n=<0-4> -> the photo (JPEG)
//   POST { action:"submit", item:{title, category, price, condition, city, description, name, phone, email?, showPhone}, images:[base64 jpeg...], agree:true, website? }
//        -> { ok, id }  saved as "pending"; nothing is public until the owner approves it
//   Owner (body.key = WISDOM_KEY, or STATS_KEY when WISDOM_KEY is not set):
//     { action:"owner-list", key }                       -> every item with private fields
//     { action:"approve"|"reject"|"sold"|"unsold"|"renew"|"delete", key, id }
//     { action:"owner-post", key, item, images }         -> the owner's own item, approved and Sponsored at once
// Storage: Upstash Redis — vs:mkt:items (hash id -> JSON), vs:mkt:img:<id> (hash n -> base64 JPEG).
import { redis, configured, istDate, json , waAlert } from "./_lib.mjs";

const P = "vs:mkt:", ITEMS = P + "items", IMG = id => P + "img:" + id;
const CATS = ["cars", "bikes", "electronics", "mobiles", "computers", "furniture", "fashion", "books", "sports", "kids", "collectibles", "other"];
const CONDS = ["New", "Like new", "Good", "Fair", "For parts"];
const LIVE_DAYS = 60, MAX_IMAGES = 5, MAX_IMG_CHARS = 450000;   // ~330 KB per photo after compression in the browser
const ID = /^[a-z0-9]{10}$/;

const ownerKey = () => process.env.WISDOM_KEY || process.env.STATS_KEY || "";
function keyOk(k) {
  const s = ownerKey(); if (!s || typeof k !== "string" || k.length !== s.length) return false;
  let d = 0; for (let i = 0; i < s.length; i++) d |= s.charCodeAt(i) ^ k.charCodeAt(i);
  return d === 0;
}
const rid = (n = 10) => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => "abcdefghijkmnpqrstuvwxyz23456789"[b % 32]).join("");
const clean = (s, max) => String(s == null ? "" : s).replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").replace(/\n{3,}/g, "\n\n").trim().slice(0, max);
const line = (s, max) => clean(s, max).replace(/\n/g, " ");
async function ipHash(request) {
  const ip = (request.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "0";
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("vs-market|" + ip));
  return Array.from(new Uint8Array(d).slice(0, 8), b => b.toString(16).padStart(2, "0")).join("");
}
const parse = (x) => { try { return JSON.parse(x); } catch (e) { return null; } };
async function allItems() {
  const [h] = await redis([["HGETALL", ITEMS]]);
  const out = [];
  if (Array.isArray(h)) for (let i = 0; i < h.length; i += 2) { const it = parse(h[i + 1]); if (it) out.push(it); }
  else if (h && typeof h === "object") for (const v of Object.values(h)) { const it = parse(v); if (it) out.push(it); }
  return out;
}
const expired = (it) => it.status === "approved" && it.approvedAt && Date.now() - it.approvedAt > LIVE_DAYS * 864e5;
const isPublic = (it) => (it.status === "approved" && !expired(it)) || (it.status === "sold" && Date.now() - (it.soldAt || 0) < 14 * 864e5);
function pub(it) {
  const { phone, email, ip, ...rest } = it;
  return { ...rest, phone: it.showPhone ? phone : "", expiresAt: it.approvedAt ? it.approvedAt + LIVE_DAYS * 864e5 : null };
}

function validate(raw, images) {
  const it = raw && typeof raw === "object" ? raw : {};
  const v = {
    title: line(it.title, 80), category: String(it.category || ""), price: Math.round(Number(it.price)),
    condition: String(it.condition || ""), city: line(it.city, 40), description: clean(it.description, 3000),
    name: line(it.name, 50), phone: line(it.phone, 20).replace(/[^\d+ -]/g, ""), email: line(it.email, 120), showPhone: it.showPhone !== false,
  };
  if (v.title.length < 4) return [null, "title"];
  if (!CATS.includes(v.category)) return [null, "category"];
  if (!Number.isFinite(v.price) || v.price < 0 || v.price > 1e9) return [null, "price"];
  if (!CONDS.includes(v.condition)) return [null, "condition"];
  if (v.city.length < 2) return [null, "city"];
  if (v.description.length < 15) return [null, "description"];
  if (v.name.length < 2) return [null, "name"];
  if (v.phone.replace(/\D/g, "").length < 10) return [null, "phone"];
  if (v.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email)) return [null, "email"];
  if ((v.description.match(/https?:\/\/|www\./gi) || []).length > 2) return [null, "too-many-links"];
  const imgs = Array.isArray(images) ? images.slice(0, MAX_IMAGES) : [];
  for (const b of imgs) if (typeof b !== "string" || b.length > MAX_IMG_CHARS || !/^[A-Za-z0-9+/=]+$/.test(b) || !b.startsWith("/9j/")) return [null, "image"];
  return [{ ...v, imgs }, null];
}
async function save(v, extra) {
  const id = rid();
  const it = { id, title: v.title, category: v.category, price: v.price, condition: v.condition, city: v.city, description: v.description,
    name: v.name, phone: v.phone, email: v.email, showPhone: v.showPhone, images: v.imgs.length, postedAt: Date.now(), ...extra };
  for (let n = 0; n < v.imgs.length; n++) await redis([["HSET", IMG(id), String(n), v.imgs[n]]]);   // one photo per request (Upstash request-size limit)
  await redis([["HSET", ITEMS, id, JSON.stringify(it)]]);
  return it;
}

export async function GET(request) {
  if (!configured()) return json({ ok: false, reason: "storage-not-configured", items: [] });
  const u = new URL(request.url);
  try {
    const img = u.searchParams.get("img");
    if (img) {
      const n = String(Math.max(0, Math.min(MAX_IMAGES - 1, parseInt(u.searchParams.get("n") || "0", 10) || 0)));
      if (!ID.test(img)) return new Response("not found", { status: 404 });
      const [b64] = await redis([["HGET", IMG(img), n]]);
      if (!b64) return new Response("not found", { status: 404 });
      const bin = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
      return new Response(bin, { headers: { "content-type": "image/jpeg", "cache-control": "public, max-age=86400" } });
    }
    const id = u.searchParams.get("id");
    if (id) {
      if (!ID.test(id)) return json({ ok: false, reason: "not-found" }, 404);
      const [raw] = await redis([["HGET", ITEMS, id]]); const it = parse(raw);
      if (!it || !isPublic(it)) return json({ ok: false, reason: "not-found" }, 404);
      return json({ ok: true, item: pub(it) });
    }
    const items = (await allItems()).filter(isPublic).sort((a, b) => (b.approvedAt || 0) - (a.approvedAt || 0)).map(pub);
    return json({ ok: true, items }, 200, { "cache-control": "public, s-maxage=30, stale-while-revalidate=120" });
  } catch (e) { return json({ ok: false, reason: "storage-error", items: [] }, 500); }
}

export async function POST(request) {
  if (!configured()) return json({ ok: false, reason: "storage-not-configured" }, 503);
  let b; try { b = await request.json(); } catch (e) { return json({ ok: false, reason: "bad-json" }, 400); }
  if (!b || typeof b !== "object") return json({ ok: false, reason: "bad-request" }, 400);
  const action = String(b.action || ""), owner = keyOk(b.key);

  if (action === "submit") {
    if (b.website) return json({ ok: true, id: "skipped" });
    if (b.agree !== true) return json({ ok: false, reason: "agree" }, 400);
    const [v, err] = validate(b.item, b.images); if (err) return json({ ok: false, reason: err }, 400);
    const ip = await ipHash(request), day = P + "rl:" + ip + ":" + istDate();
    const [n] = await redis([["INCR", day]]); await redis([["EXPIRE", day, 90000]]);
    if (Number(n) > 5) return json({ ok: false, reason: "slow-down" }, 429);
    const it = await save(v, { status: "pending", sponsored: false, ip });
    await waAlert(`🛒 ShopIndia: new listing waiting for approval\n${v.title} · ₹${Number(v.price || 0).toLocaleString("en-IN")} · ${v.city || ""}\nApprove: https://vsofficial.vercel.app/shopindia.html#owner`);
    return json({ ok: true, id: it.id });
  }

  if (!owner) return json({ ok: false, reason: "wrong-key" }, 401);
  if (action === "check") return json({ ok: true });
  if (action === "owner-list") {
    const items = (await allItems()).map(({ ip, ...it }) => ({ ...it, expired: expired(it) })).sort((a, c) => c.postedAt - a.postedAt);
    return json({ ok: true, items });
  }
  if (action === "owner-post") {
    const [v, err] = validate(b.item, b.images); if (err) return json({ ok: false, reason: err }, 400);
    const it = await save(v, { status: "approved", approvedAt: Date.now(), sponsored: true });
    return json({ ok: true, id: it.id });
  }
  const id = String(b.id || ""); if (!ID.test(id)) return json({ ok: false, reason: "bad-id" }, 400);
  if (action === "delete" || action === "reject") { await redis([["HDEL", ITEMS, id], ["DEL", IMG(id)]]); return json({ ok: true }); }
  const [raw] = await redis([["HGET", ITEMS, id]]); const it = parse(raw);
  if (!it) return json({ ok: false, reason: "not-found" }, 404);
  if (action === "approve" || action === "renew") { it.status = "approved"; it.approvedAt = Date.now(); delete it.soldAt; }
  else if (action === "sold") { it.status = "sold"; it.soldAt = Date.now(); }
  else if (action === "unsold") { it.status = "approved"; delete it.soldAt; }
  else if (action === "sponsor" || action === "unsponsor") { it.sponsored = action === "sponsor"; }
  else return json({ ok: false, reason: "unknown-action" }, 400);
  await redis([["HSET", ITEMS, id, JSON.stringify(it)]]);
  return json({ ok: true, item: it });
}
