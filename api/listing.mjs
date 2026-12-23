// ShopIndia listings — public questions & comments under a listing, with the buyer's phone / email kept private.
//   GET  /api/listing?id=<listing>     -> { ok, comments: [ { id, name, text, parent, at, owner } ] }   (no phone / email)
//   POST { action: "comment", listing, name, text, phone?, email?, parent?, website? }   -> anyone (rate-limited)
//   Owner (body.key = Vercel setting WISDOM_KEY, or STATS_KEY when WISDOM_KEY is not set):
//     { action: "check", key }
//     { action: "owner-list", key, listing }      -> comments including phone / email
//     { action: "reply", key, listing, parent?, text }
//     { action: "delete-comment", key, listing, id }   (replies to it go too)
import { redis, configured, istDate, json } from "./_lib.mjs";

const P = "vs:listing:";
const STATIC_IDS = new Set(["skoda-superb-2nd-gen-mumbai", "benelli-tnt-600i-2015", "bose-321-gs-series-2",
  "demo-vsofficial", "demo-shopindia", "demo-top-brands", "demo-numerology", "demo-bookstore",
  "demo-coffumez", "demo-moneybazaar", "demo-foreverfyre"]);   // + Live Demos comment threads (js/demos-data.js)   // sponsored items in js/shop-data.js
// visitor/owner items from the marketplace (api/market.mjs) get a thread once approved
async function listingExists(id) {
  if (STATIC_IDS.has(id)) return true;
  if (!/^[a-z0-9]{10}$/.test(id)) return false;
  const [raw] = await redis([["HGET", "vs:mkt:items", id]]);
  try { const it = JSON.parse(raw || "null"); return !!it && (it.status === "approved" || it.status === "sold"); } catch (e) { return false; }
}
const CID = /^[a-z0-9]{6,16}$/;
const MAX_COMMENTS = 600;

const ownerKey = () => process.env.WISDOM_KEY || process.env.STATS_KEY || "";
function keyOk(k) {
  const s = ownerKey(); if (!s || typeof k !== "string" || k.length !== s.length) return false;
  let d = 0; for (let i = 0; i < s.length; i++) d |= s.charCodeAt(i) ^ k.charCodeAt(i);
  return d === 0;
}
const rid = (n = 10) => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => "abcdefghijkmnpqrstuvwxyz23456789"[b % 32]).join("");
const clean = (s, max) => String(s == null ? "" : s).replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").replace(/\n{3,}/g, "\n\n").trim().slice(0, max);
async function ipHash(request) {
  const ip = (request.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "0";
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("vs-listing|" + ip));
  return Array.from(new Uint8Array(d).slice(0, 8), b => b.toString(16).padStart(2, "0")).join("");
}
async function all(listing) {
  const [vals] = await redis([["HVALS", P + "c:" + listing]]);
  return (vals || []).map(x => { try { return JSON.parse(x); } catch (e) { return null; } }).filter(Boolean).sort((a, b) => a.at - b.at);
}
const pub = ({ ip, phone, email, ...c }) => c;

export async function GET(request) {
  if (!configured()) return json({ ok: false, reason: "storage-not-configured", comments: [] });
  const id = new URL(request.url).searchParams.get("id") || "";
  if (!(await listingExists(id))) return json({ ok: false, reason: "no-such-listing", comments: [] }, 404);
  try { return json({ ok: true, comments: (await all(id)).map(pub) }); }
  catch (e) { return json({ ok: false, reason: "storage-error", comments: [] }, 500); }
}

export async function POST(request) {
  if (!configured()) return json({ ok: false, reason: "storage-not-configured" }, 503);
  let b; try { b = await request.json(); } catch (e) { return json({ ok: false, reason: "bad-json" }, 400); }
  if (!b || typeof b !== "object") return json({ ok: false, reason: "bad-request" }, 400);
  const action = String(b.action || ""), owner = keyOk(b.key);
  if (action === "check") return owner ? json({ ok: true }) : json({ ok: false, reason: "wrong-key" }, 401);
  const listing = String(b.listing || "");
  if (!(await listingExists(listing))) return json({ ok: false, reason: "no-such-listing" }, 404);
  const H = P + "c:" + listing;

  if (action === "comment" || action === "reply") {
    const isOwner = action === "reply";
    if (isOwner && !owner) return json({ ok: false, reason: "wrong-key" }, 401);
    if (b.website) return json({ ok: true, skipped: true });
    const text = clean(b.text, 1000); if (text.length < 2) return json({ ok: false, reason: "empty" }, 400);
    const name = isOwner ? "Vishal Singh" : clean(b.name, 50).replace(/\n/g, " ");
    if (!isOwner && name.length < 2) return json({ ok: false, reason: "name" }, 400);
    const phone = isOwner ? "" : clean(b.phone, 20).replace(/[^\d+ -]/g, "");
    if (phone && phone.replace(/\D/g, "").length < 10) return json({ ok: false, reason: "phone" }, 400);
    const email = isOwner ? "" : clean(b.email, 120);
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return json({ ok: false, reason: "email" }, 400);
    if (!isOwner && (text.match(/https?:\/\/|www\./gi) || []).length > 1) return json({ ok: false, reason: "too-many-links" }, 400);
    const parent = String(b.parent || ""); if (parent && !CID.test(parent)) return json({ ok: false, reason: "bad-parent" }, 400);
    const ip = await ipHash(request);
    const [count, par, m, d] = await redis([["HLEN", H], parent ? ["HEXISTS", H, parent] : ["PING"],
      ["INCR", P + "rl:m:" + ip], ["INCR", P + "rl:d:" + ip + ":" + istDate()]]);
    await redis([["EXPIRE", P + "rl:m:" + ip, 120], ["EXPIRE", P + "rl:d:" + ip + ":" + istDate(), 90000]]);
    if (parent && Number(par) !== 1) return json({ ok: false, reason: "no-such-comment" }, 404);
    if (!isOwner && (Number(m) > 6 || Number(d) > 40)) return json({ ok: false, reason: "slow-down" }, 429);
    if (Number(count) >= MAX_COMMENTS) return json({ ok: false, reason: "thread-full" }, 409);
    const c = { id: rid(), name, text, parent, at: Date.now(), owner: isOwner, phone, email, ip };
    await redis([["HSET", H, c.id, JSON.stringify(c)]]);
    return json({ ok: true, comment: pub(c) });
  }

  if (!owner) return json({ ok: false, reason: "wrong-key" }, 401);
  if (action === "owner-list") return json({ ok: true, comments: (await all(listing)).map(({ ip, ...c }) => c) });
  if (action === "delete-comment") {
    const id = String(b.id || ""); if (!CID.test(id)) return json({ ok: false, reason: "bad-id" }, 400);
    const kids = (await all(listing)).filter(c => c.parent === id).map(c => c.id);
    const r = await redis([["HDEL", H, id, ...kids]]);
    return json({ ok: true, deleted: Number(r[0]) });
  }
  return json({ ok: false, reason: "unknown-action" }, 400);
}
