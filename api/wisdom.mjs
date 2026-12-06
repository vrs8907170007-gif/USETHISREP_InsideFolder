// Daily Wisdom — the owner's daily notes with a public discussion under each.
//   GET  /api/wisdom                 -> { ok, posts: [ { id, date, title, text, image, links, at, comments: [...] } ] } (newest first, 30 max)
//   POST /api/wisdom  { action: "comment", post, name, text, parent?, website? }   -> anyone (rate-limited, no account)
//   Owner actions (body.key must equal the Vercel setting WISDOM_KEY, or STATS_KEY when WISDOM_KEY is not set):
//     { action: "check", key }
//     { action: "post", key, id?, date?, title, text, image?, links? }   -> create, or update when id is given
//     { action: "reply", key, post, parent?, text }                     -> comment shown as "Vishal · Author"
//     { action: "delete-comment", key, post, id }                       -> also removes replies to it
//     { action: "delete-post", key, id }                                -> removes the note and its discussion
// Storage: Upstash Redis (same database as the site counters). The key is sent in the request body, never in a URL.
import { redis, configured, istDate, json } from "./_lib.mjs";

const P = "vs:wisdom:";
const KP = { posts: P + "posts", order: P + "order", c: id => P + "c:" + id };
const ID = /^[a-z0-9-]{4,40}$/;
const MAX_POSTS = 30, MAX_COMMENTS = 400;

const ownerKey = () => process.env.WISDOM_KEY || process.env.STATS_KEY || "";
function keyOk(k) {
  const s = ownerKey(); if (!s || typeof k !== "string" || k.length !== s.length) return false;
  let d = 0; for (let i = 0; i < s.length; i++) d |= s.charCodeAt(i) ^ k.charCodeAt(i);
  return d === 0;
}
const rid = (n = 10) => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => "abcdefghijkmnpqrstuvwxyz23456789"[b % 32]).join("");
const clean = (s, max) => String(s == null ? "" : s).replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").replace(/\n{3,}/g, "\n\n").trim().slice(0, max);
const urlOk = u => !u || /^(https:\/\/[^\s"'<>]{4,400}|assets\/[A-Za-z0-9._/-]{3,200})$/.test(u);
const LINK_KEYS = ["instagram", "facebook", "youtube", "x", "linkedin", "threads"];

async function ipHash(request) {
  const ip = (request.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "0";
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("vs-wisdom|" + ip));
  return Array.from(new Uint8Array(d).slice(0, 8), b => b.toString(16).padStart(2, "0")).join("");
}

async function listPosts() {
  const [ids] = await redis([["ZREVRANGE", KP.order, 0, MAX_POSTS - 1]]);
  if (!ids || !ids.length) return [];
  const r = await redis([["HMGET", KP.posts, ...ids], ...ids.map(id => ["HVALS", KP.c(id)])]);
  const raw = r[0] || [];
  return ids.map((id, i) => {
    let p; try { p = JSON.parse(raw[i] || "null"); } catch (e) { p = null; }
    if (!p) return null;
    const comments = (r[i + 1] || []).map(x => { try { return JSON.parse(x); } catch (e) { return null; } })
      .filter(Boolean).map(({ ip, ...c }) => c).sort((a, b) => a.at - b.at);
    return { ...p, comments };
  }).filter(Boolean);
}

export async function GET() {
  if (!configured()) return json({ ok: false, reason: "storage-not-configured", posts: [] });
  try { return json({ ok: true, posts: await listPosts() }); }
  catch (e) { return json({ ok: false, reason: "storage-error", posts: [] }, 500); }
}

export async function POST(request) {
  if (!configured()) return json({ ok: false, reason: "storage-not-configured" }, 503);
  let b; try { b = await request.json(); } catch (e) { return json({ ok: false, reason: "bad-json" }, 400); }
  if (!b || typeof b !== "object") return json({ ok: false, reason: "bad-request" }, 400);
  const action = String(b.action || "");
  const owner = keyOk(b.key);

  if (action === "check") return owner ? json({ ok: true }) : json({ ok: false, reason: "wrong-key" }, 401);

  if (action === "comment" || action === "reply") {
    const isOwner = action === "reply";
    if (isOwner && !owner) return json({ ok: false, reason: "wrong-key" }, 401);
    if (b.website) return json({ ok: true, skipped: true }); // honeypot: bots fill the hidden field
    const post = String(b.post || ""); if (!ID.test(post)) return json({ ok: false, reason: "bad-post" }, 400);
    const text = clean(b.text, 1000); if (text.length < 2) return json({ ok: false, reason: "empty" }, 400);
    const name = isOwner ? "Vishal Singh" : clean(b.name, 50).replace(/\n/g, " ");
    if (!isOwner && name.length < 2) return json({ ok: false, reason: "name" }, 400);
    if (!isOwner && ((text.match(/https?:\/\/|www\./gi) || []).length > 1)) return json({ ok: false, reason: "too-many-links" }, 400);
    const parent = String(b.parent || ""); if (parent && !/^[a-z0-9]{6,16}$/.test(parent)) return json({ ok: false, reason: "bad-parent" }, 400);
    const ip = await ipHash(request);
    const [exists, count, par, m, d] = await redis([["HEXISTS", KP.posts, post], ["HLEN", KP.c(post)], parent ? ["HEXISTS", KP.c(post), parent] : ["PING"],
      ["INCR", P + "rl:m:" + ip], ["INCR", P + "rl:d:" + ip + ":" + istDate()]]);
    await redis([["EXPIRE", P + "rl:m:" + ip, 120], ["EXPIRE", P + "rl:d:" + ip + ":" + istDate(), 90000]]);
    if (Number(exists) !== 1) return json({ ok: false, reason: "no-such-post" }, 404);
    if (parent && Number(par) !== 1) return json({ ok: false, reason: "no-such-comment" }, 404);
    if (!isOwner && (Number(m) > 6 || Number(d) > 60)) return json({ ok: false, reason: "slow-down" }, 429);
    if (Number(count) >= MAX_COMMENTS) return json({ ok: false, reason: "thread-full" }, 409);
    const c = { id: rid(), name, text, parent, at: Date.now(), owner: isOwner, ip };
    await redis([["HSET", KP.c(post), c.id, JSON.stringify(c)]]);
    const { ip: _ip, ...pub } = c;
    return json({ ok: true, comment: pub });
  }

  if (!owner) return json({ ok: false, reason: "wrong-key" }, 401);

  if (action === "post") {
    const title = clean(b.title, 140).replace(/\n/g, " "), text = clean(b.text, 4000);
    if (!title || text.length < 2) return json({ ok: false, reason: "title-and-text-needed" }, 400);
    const image = clean(b.image, 400); if (!urlOk(image)) return json({ ok: false, reason: "bad-image-url" }, 400);
    const date = /^\d{4}-\d{2}-\d{2}$/.test(b.date || "") ? b.date : istDate();
    const links = {}; for (const k of LINK_KEYS) { const u = clean(b.links && b.links[k], 400); if (u && /^https:\/\/\S+$/.test(u)) links[k] = u; }
    let id = String(b.id || ""), at = Date.now();
    if (id) {
      if (!ID.test(id)) return json({ ok: false, reason: "bad-id" }, 400);
      const [old] = await redis([["HGET", KP.posts, id]]); if (!old) return json({ ok: false, reason: "no-such-post" }, 404);
      try { at = JSON.parse(old).at || at; } catch (e) {}
    } else id = date + "-" + rid(4);
    const p = { id, date, title, text, image, links, at };
    const score = Date.parse(date + "T12:00:00Z") + (at % 86400000) / 1000;
    await redis([["HSET", KP.posts, id, JSON.stringify(p)], ["ZADD", KP.order, score, id]]);
    return json({ ok: true, post: p });
  }

  if (action === "delete-post") {
    const id = String(b.id || ""); if (!ID.test(id)) return json({ ok: false, reason: "bad-id" }, 400);
    const r = await redis([["HDEL", KP.posts, id], ["ZREM", KP.order, id], ["DEL", KP.c(id)]]);
    return json({ ok: true, deleted: Number(r[0]) === 1 });
  }

  if (action === "delete-comment") {
    const post = String(b.post || ""), id = String(b.id || "");
    if (!ID.test(post) || !/^[a-z0-9]{6,16}$/.test(id)) return json({ ok: false, reason: "bad-id" }, 400);
    const [all] = await redis([["HVALS", KP.c(post)]]);
    const kids = (all || []).map(x => { try { return JSON.parse(x); } catch (e) { return null; } }).filter(c => c && c.parent === id).map(c => c.id);
    const r = await redis([["HDEL", KP.c(post), id, ...kids]]);
    return json({ ok: true, deleted: Number(r[0]) });
  }

  return json({ ok: false, reason: "unknown-action" }, 400);
}
