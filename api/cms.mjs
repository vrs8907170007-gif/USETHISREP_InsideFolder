// Site Studio (v73): owners and team members change the website's content from studio.html or on the page itself.
// Edits live in Upstash Redis (not in the files), so a new zip upload never undoes them; js/cms.js applies them on every page.
//   GET  ?page=<file>.html[&fresh=1]  -> { ok, v, text:{key:html}, img:{src:url}, banner, books:{id:patch}, pkgs:{id:patch} }
//   GET  ?img=<id>                    -> an uploaded picture
//   POST { action, tok?, ... }        -> login · me · logout · password · state · save-draft · drafts · publish · reject ·
//                                        history · undo · upload · ai · team-list · team-add · team-remove · team-pass ·
//                                        snapshots · snapshot-save · snapshot-unpin · restore · factory-reset · errors · error-report (public)
// Safety (v74): a restore point is saved automatically before every publish/undo/restore; the owner can pin "best working"
// states; Factory Reset removes every Studio edit (the site shows exactly its files). Visitors' browsers report errors on
// pages that carry Studio edits; each new error is emailed to the owner (REPORT_EMAIL or the daily-report address).
// Roles: owner (WISDOM_KEY / STATS_KEY password; everything), publisher (publish + approve), editor (drafts only, owner approves).
import crypto from "node:crypto";
import { redis, configured, json, waAlert } from "./_lib.mjs";
import { CK, hashToObj, BOOK_FIELDS, PKG_FIELDS, getPath } from "./_cms.mjs";
import { DEFAULT_TO } from "./daily-report.mjs";
// Record Watch predictions share this function (Vercel Hobby allows 12 functions); /api/records is rewritten here in vercel.json
import { GET as recordsGET, POST as recordsPOST } from "./_records.mjs";
const isRecords = (request) => { const u = new URL(request.url); return u.searchParams.get("_fn") === "records" || /\/api\/records\/?$/.test(u.pathname); };   // the owner address the daily report already uses

const SITE = "https://vsofficial.vercel.app";
const PAGE = /^[a-z0-9][a-z0-9-]{0,60}\.html$/;
const ID = /^[a-z0-9]{8,24}$/;
const SESS_TTL = 60 * 60 * 24 * 30;
const parse = (x) => { try { return JSON.parse(x); } catch (e) { return null; } };
const rid = (n = 12) => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => "abcdefghijkmnpqrstuvwxyz23456789"[b % 32]).join("");
const line = (s, max) => String(s == null ? "" : s).replace(/[\u0000-\u001F\u007F]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
const ownerKey = () => process.env.WISDOM_KEY || process.env.STATS_KEY || "";
function same(a, b) { a = String(a || ""); b = String(b || ""); if (!a || a.length !== b.length) return false; return crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b)); }
const keyHash = () => crypto.createHash("sha256").update("cms:" + ownerKey()).digest("hex").slice(0, 16);
const hashPass = (pass, salt) => crypto.scryptSync(String(pass), salt, 32).toString("hex");

// ---- keep edited text safe: only simple formatting and links survive
export function cleanHtml(h) {
  let s = String(h == null ? "" : h).slice(0, 6000);
  s = s.replace(/<(script|style|iframe|object|embed|svg|math|template)[\s\S]*?<\/\1>/gi, "").replace(/<!--[\s\S]*?-->/g, "");
  s = s.replace(/<\/?([a-z0-9]+)([^>]*)>/gi, (m, tag, attrs) => {
    tag = tag.toLowerCase(); const close = m[1] === "/";
    if (!/^(b|strong|i|em|u|br|a|span|small|sup|sub|mark)$/.test(tag)) return "";
    if (close) return tag === "br" ? "" : `</${tag}>`;
    if (tag !== "a") return `<${tag}>`;
    const href = (attrs.match(/href\s*=\s*"([^"]*)"|href\s*=\s*'([^']*)'/i) || []).slice(1).find(Boolean) || "";
    const ok = /^(https?:\/\/|mailto:|tel:|\/|#|[a-z0-9-]+\.html)/i.test(href.trim()) ? href.trim().replace(/"/g, "&quot;") : "";
    const ext = /^https?:/i.test(ok) ? ' target="_blank" rel="noopener"' : "";
    return ok ? `<a href="${ok}"${ext}>` : "<a>";
  });
  return s.trim();
}
const cleanUrl = (u) => { u = line(u, 600); return /^(https?:\/\/|\/api\/cms\?img=|assets\/|\/assets\/)/i.test(u) ? u : ""; };

// ---- sessions
async function session(tok) {
  if (!/^[a-z0-9]{32}$/.test(String(tok || ""))) return null;
  const [s] = await redis([["GET", CK.sess(tok)]]);
  const o = parse(s);
  if (!o) return null;
  if (o.u === "owner" && o.kh !== keyHash()) return null;   // owner password changed in Vercel: sign in again
  if (o.u !== "owner") { const [u] = await redis([["HGET", CK.users, o.u]]); const uo = parse(u); if (!uo) return null; o.role = uo.role; o.name = uo.name; }
  return o;
}
const canPublish = (s) => s && (s.role === "owner" || s.role === "publisher");

// ---- validate one change
function cleanOp(op) {
  if (!op || typeof op !== "object") return null;
  const t = op.t;
  if (t === "text") {
    const page = line(op.page, 70), key = line(op.key, 60);
    if (!PAGE.test(page) || !/^[a-z0-9]{1,10}-[a-z0-9]{1,12}(-\d{1,3})?$/.test(key)) return null;
    return { t, page, key, html: op.html == null ? null : cleanHtml(op.html), label: line(op.label, 120) };
  }
  if (t === "img") {
    const page = line(op.page, 70), src = line(op.src, 600);
    if (!PAGE.test(page) || !src) return null;
    const url = op.url == null ? null : cleanUrl(op.url); if (op.url != null && !url) return null;
    return { t, page, src, url, label: line(op.label, 120) };
  }
  if (t === "book") {
    const id = line(op.id, 80), field = line(op.field, 60);
    if (!/^[a-z0-9-]{2,80}$/.test(id) || !BOOK_FIELDS.test(field)) return null;
    let v = op.value;
    if (v === null) return { t, id, field, value: null };
    if (/price\.(INR|USD)$/.test(field)) { v = Number(v); if (!isFinite(v) || v < 0 || v > 1e6) return null; v = field.endsWith("INR") ? Math.round(v) : Math.round(v * 100) / 100; }
    else if (field === "status") { if (!["sale", "soon"].includes(v)) return null; }
    else if (/\.status$/.test(field)) { if (!["available", "preorder", "off"].includes(v)) return null; }
    else if (/^amazon\.|^cover$/.test(field)) { v = cleanUrl(v); if (!v) return null; }
    else v = field === "blurb" ? cleanHtml(v) : line(v, 300);
    return { t, id, field, value: v };
  }
  if (t === "pkg") {
    const id = line(op.id, 60), field = line(op.field, 20);
    if (!/^[a-z0-9-]{2,60}$/.test(id) || !PKG_FIELDS.test(field)) return null;
    let v = op.value;
    if (v === null) return { t, id, field, value: null };
    if (field === "price") { v = Math.round(Number(v)); if (!isFinite(v) || v < 0 || v > 1e8) return null; }
    else if (field === "popular") v = !!v;
    else if (field === "features") { if (!Array.isArray(v)) v = String(v).split("\n"); v = v.map(x => line(x, 240)).filter(Boolean).slice(0, 20); }
    else v = line(v, 300);
    return { t, id, field, value: v };
  }
  if (t === "banner") {
    if (op.value == null) return { t, value: null };
    const b = op.value;
    return { t, value: { on: !!b.on, text: cleanHtml(b.text).slice(0, 400), link: cleanUrl(b.link) || (PAGE.test(String(b.link || "")) ? b.link : ""), cta: line(b.cta, 40), style: ["gold", "flame", "emerald", "violet"].includes(b.style) ? b.style : "gold", until: /^\d{4}-\d{2}-\d{2}$/.test(String(b.until || "")) ? b.until : "" } };
  }
  return null;
}
const cleanOps = (ops) => (Array.isArray(ops) ? ops.slice(0, 120).map(cleanOp).filter(Boolean) : []);

// ---- publish: read current values (for undo), write new ones
async function apply(ops, by, note, noSnap) {
  if (!noSnap) await saveSnapshot(by, "Before: " + (line(note, 90) || ops.length + " change(s)"), false);   // automatic restore point
  const books = {}, pkgs = {}; let banner;
  const [bh, ph, bn] = await redis([["HGETALL", CK.books], ["HGETALL", CK.pkgs], ["GET", CK.banner]]);
  Object.entries(hashToObj(bh)).forEach(([k, v]) => books[k] = parse(v) || {});
  Object.entries(hashToObj(ph)).forEach(([k, v]) => pkgs[k] = parse(v) || {});
  banner = parse(bn);
  const reads = [];
  ops.forEach(o => { if (o.t === "text") reads.push(["HGET", CK.text(o.page), o.key]); else if (o.t === "img") reads.push(["HGET", CK.img(o.page), o.src]); else reads.push(["PING"]); });
  const cur = reads.length ? await redis(reads) : [];
  const cmds = [], done = [];
  ops.forEach((o, i) => {
    if (o.t === "text") { done.push({ ...o, before: cur[i] == null ? null : cur[i] }); cmds.push(o.html == null ? ["HDEL", CK.text(o.page), o.key] : ["HSET", CK.text(o.page), o.key, o.html]); cmds.push(["SADD", "vs:cms:pages", o.page]); }
    else if (o.t === "img") { done.push({ ...o, before: cur[i] == null ? null : cur[i] }); cmds.push(o.url == null ? ["HDEL", CK.img(o.page), o.src] : ["HSET", CK.img(o.page), o.src, o.url]); cmds.push(["SADD", "vs:cms:pages", o.page]); }
    else if (o.t === "book") { const p = books[o.id] || (books[o.id] = {}); done.push({ ...o, before: o.field in p ? p[o.field] : null }); if (o.value == null) delete p[o.field]; else p[o.field] = o.value; }
    else if (o.t === "pkg") { const p = pkgs[o.id] || (pkgs[o.id] = {}); done.push({ ...o, before: o.field in p ? p[o.field] : null }); if (o.value == null) delete p[o.field]; else p[o.field] = o.value; }
    else if (o.t === "banner") { done.push({ ...o, before: banner || null }); banner = o.value; }
  });
  for (const id of new Set(done.filter(o => o.t === "book").map(o => o.id))) cmds.push(Object.keys(books[id]).length ? ["HSET", CK.books, id, JSON.stringify(books[id])] : ["HDEL", CK.books, id]);
  for (const id of new Set(done.filter(o => o.t === "pkg").map(o => o.id))) cmds.push(Object.keys(pkgs[id]).length ? ["HSET", CK.pkgs, id, JSON.stringify(pkgs[id])] : ["HDEL", CK.pkgs, id]);
  if (done.some(o => o.t === "banner")) cmds.push(banner ? ["SET", CK.banner, JSON.stringify(banner)] : ["DEL", CK.banner]);
  const ver = { id: rid(), at: Date.now(), by, note: line(note, 200), ops: done };
  cmds.push(["LPUSH", CK.versions, JSON.stringify(ver)], ["LTRIM", CK.versions, 0, 299], ["INCR", CK.ver]);
  await redis(cmds);
  return ver;
}

// ---- safety: restore points
const SNAPS = "vs:cms:snaps", SNAP = (id) => "vs:cms:snap:" + id, ERRS = "vs:cms:errors";
async function snapshotData() {
  const [pages, bk, pk, bn] = await redis([["SMEMBERS", "vs:cms:pages"], ["HGETALL", CK.books], ["HGETALL", CK.pkgs], ["GET", CK.banner]]);
  const pl = Array.isArray(pages) ? pages : [];
  const r = pl.length ? await redis(pl.flatMap(p => [["HGETALL", CK.text(p)], ["HGETALL", CK.img(p)]])) : [];
  const out = { pages: {}, books: {}, pkgs: {}, banner: parse(bn) };
  pl.forEach((p, i) => { const t = hashToObj(r[2 * i]), im = hashToObj(r[2 * i + 1]); if (Object.keys(t).length || Object.keys(im).length) out.pages[p] = { text: t, img: im }; });
  Object.entries(hashToObj(bk)).forEach(([k, v]) => out.books[k] = parse(v) || {});
  Object.entries(hashToObj(pk)).forEach(([k, v]) => out.pkgs[k] = parse(v) || {});
  return out;
}
const countEdits = (d) => Object.values(d.pages).reduce((n, p) => n + Object.keys(p.text).length + Object.keys(p.img).length, 0) + Object.values(d.books).reduce((n, b) => n + Object.keys(b).length, 0) + Object.values(d.pkgs).reduce((n, b) => n + Object.keys(b).length, 0) + (d.banner ? 1 : 0);
async function saveSnapshot(by, name, pinned) {
  const data = await snapshotData();
  const meta = { id: rid(), at: Date.now(), by, name: line(name, 120), pinned: !!pinned, edits: countEdits(data) };
  await redis([["SET", SNAP(meta.id), JSON.stringify(data)], ["LPUSH", SNAPS, JSON.stringify(meta)]]);
  // keep every pinned point and the newest 40 automatic ones
  const [l] = await redis([["LRANGE", SNAPS, 0, 299]]); const all = (l || []).map(parse).filter(Boolean);
  let autos = 0; const drop = all.filter(m => !m.pinned && ++autos > 40);
  if (drop.length) await redis(drop.flatMap(m => [["LREM", SNAPS, 1, JSON.stringify(m)], ["DEL", SNAP(m.id)]]));
  return meta;
}
// the changes that turn the current state into `target` (a snapshot's data; EMPTY_STATE = the website's files)
function diffOps(cur, target) {
  const ops = [];
  for (const p of new Set([...Object.keys(cur.pages), ...Object.keys(target.pages)])) {
    const a = cur.pages[p] || { text: {}, img: {} }, b = target.pages[p] || { text: {}, img: {} };
    for (const k of new Set([...Object.keys(a.text), ...Object.keys(b.text)])) if (a.text[k] !== b.text[k]) ops.push({ t: "text", page: p, key: k, html: k in b.text ? b.text[k] : null, label: "Text on " + p });
    for (const k of new Set([...Object.keys(a.img), ...Object.keys(b.img)])) if (a.img[k] !== b.img[k]) ops.push({ t: "img", page: p, src: k, url: k in b.img ? b.img[k] : null, label: "Picture on " + p });
  }
  for (const [kind, t] of [["books", "book"], ["pkgs", "pkg"]]) for (const id of new Set([...Object.keys(cur[kind]), ...Object.keys(target[kind])])) {
    const a = cur[kind][id] || {}, b = target[kind][id] || {};
    for (const f of new Set([...Object.keys(a), ...Object.keys(b)])) if (JSON.stringify(a[f]) !== JSON.stringify(b[f])) ops.push({ t, id, field: f, value: f in b ? b[f] : null, label: (t === "book" ? "Book " : "Package ") + id + " · " + f });
  }
  if (JSON.stringify(cur.banner || null) !== JSON.stringify(target.banner || null)) ops.push({ t: "banner", value: target.banner || null, label: "Banner" });
  return ops;
}
const EMPTY_STATE = { pages: {}, books: {}, pkgs: {}, banner: null };

// ---- email to the owner through FormSubmit, like the daily report
const OWNER_TO = () => (process.env.REPORT_EMAIL || DEFAULT_TO || "").trim();
const ist = (t) => new Date(t + 330 * 60000).toISOString().slice(0, 16).replace("T", " ") + " IST";
async function mail(subject, fields) {
  if (!OWNER_TO()) return false;
  try {
    const r = await fetch("https://formsubmit.co/ajax/" + encodeURIComponent(OWNER_TO()), {
      method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json", Origin: SITE, Referer: SITE + "/studio.html" },
      body: JSON.stringify({ _subject: subject, _template: "box", _captcha: "false", ...fields })
    });
    const j = await r.json().catch(() => null); return !!(r.ok && j && String(j.success) === "true");
  } catch (e) { return false; }
}
const opName = (o) => o.label || (o.t === "text" ? "Text " + o.key + " on " + o.page : o.t === "img" ? "Picture on " + o.page : o.t === "book" ? "Book " + o.id + " · " + o.field : o.t === "pkg" ? "Package " + o.id + " · " + o.field : "Banner");
const opLine = (o) => "• " + opName(o) + (o.t === "text" && o.html ? ": " + String(o.html).replace(/<[^>]+>/g, "").slice(0, 140) : (o.t === "book" || o.t === "pkg") ? " → " + JSON.stringify(o.value) : "");
async function recentChanges(n) {
  const [l] = await redis([["LRANGE", CK.versions, 0, n - 1]]);
  return (l || []).map(parse).filter(Boolean).map(v => `${ist(v.at)} · ${v.by} · ${v.note || "changes"}\n` + v.ops.slice(0, 15).map(opLine).join("\n")).join("\n\n") || "None.";
}

// ---- AI: turn an instruction into proposed changes (the owner previews and approves them)
async function aiDraft(request, instruction, ctx) {
  const tokn = process.env.AI_GATEWAY_API_KEY || request.headers.get("x-vercel-oidc-token") || process.env.VERCEL_OIDC_TOKEN || "";
  if (!tokn) return { error: "ai-not-configured" };
  const model = process.env.CMS_AI_MODEL || "anthropic/claude-sonnet-5";
  const sys = `You are the content assistant for Vishal Singh's website (pen name Sanatani V). The owner describes a change in plain words (English or Hindi). You propose the exact edits as JSON, which the owner previews before publishing.
You may ONLY use these operation types, on items that exist in the context:
- {"t":"text","page":"<page>","key":"<key from context.page.items>","html":"<new text; simple <b>,<i>,<a href> allowed>","label":"<short what/where>"}
- {"t":"img","page":"<page>","src":"<src from context.page.images>","url":"<an image url the owner gave>","label":"..."}
- {"t":"book","id":"<book id>","field":"status|title|subtitle|blurb|cover|amazon.kindle|amazon.paperback|amazon.hardcover|formats.ebook.status|formats.print.status|formats.hardcover.status|formats.<fmt>.price.INR|formats.<fmt>.price.USD","value":...}
  (book status: "sale" or "soon"; format status: "available","preorder","off"; prices are numbers)
- {"t":"pkg","id":"<package id>","field":"name|price|delivery|market|lead|features|popular","value":...}  (features = array of strings; popular = true/false; only one package should be popular)
- {"t":"banner","value":{"on":true,"text":"...","link":"page.html or https url","cta":"button words","style":"gold|flame|emerald|violet","until":"YYYY-MM-DD or empty"}}  (a site-wide announcement strip at the top of every page)
Rules: keep the site's tone (warm, confident, spiritual-modern); never invent prices, reviews, numbers, awards or claims the owner did not give; keep text about the same length unless asked; do not change things the owner did not ask about. If the request needs something you cannot do with these operations (new pages, new sections, layout changes), say so in "summary" and return the closest safe ops or none.
Reply with ONLY a JSON object: {"summary":"one or two sentences for the owner","ops":[...]}`;
  const r = await fetch("https://ai-gateway.vercel.sh/v1/chat/completions", {
    method: "POST", headers: { Authorization: "Bearer " + tokn, "Content-Type": "application/json" },
    body: JSON.stringify({ model, max_tokens: 4000, temperature: 0.3, messages: [{ role: "system", content: sys }, { role: "user", content: "CONTEXT:\n" + JSON.stringify(ctx).slice(0, 120000) + "\n\nOWNER'S REQUEST:\n" + instruction }] })
  });
  if (!r.ok) return { error: "ai-error-" + r.status };
  const j = await r.json();
  const txt = (j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content) || "";
  const m = txt.match(/\{[\s\S]*\}/); const out = m ? parse(m[0]) : null;
  if (!out) return { error: "ai-bad-reply" };
  // keep only ops that point at things in the context
  const keys = new Set(((ctx.page && ctx.page.items) || []).map(i => i.key)), srcs = new Set(((ctx.page && ctx.page.images) || []).map(i => i.src));
  const bookIds = new Set((ctx.books || []).map(b => b.id)), pkgIds = new Set((ctx.packages || []).map(p => p.id));
  const ops = cleanOps(out.ops).filter(o => (o.t === "text" && keys.has(o.key) && o.page === (ctx.page && ctx.page.file)) || (o.t === "img" && srcs.has(o.src)) || (o.t === "book" && bookIds.has(o.id)) || (o.t === "pkg" && pkgIds.has(o.id)) || o.t === "banner");
  return { summary: line(out.summary, 600), ops };
}

export async function GET(request) {
  if (isRecords(request)) return recordsGET(request);
  const u = new URL(request.url);
  if (!configured()) return json({ ok: false, reason: "not-configured" }, 503);
  const img = u.searchParams.get("img");
  if (img) {
    if (!ID.test(img)) return new Response("not found", { status: 404 });
    const [d] = await redis([["GET", CK.image(img)]]);
    const m = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(d || "");
    if (!m) return new Response("not found", { status: 404 });
    return new Response(Buffer.from(m[2], "base64"), { headers: { "content-type": m[1], "cache-control": "public, max-age=31536000, immutable" } });
  }
  const page = u.searchParams.get("page") || "index.html";
  if (!PAGE.test(page)) return json({ ok: false, reason: "page" }, 400);
  const [v, t, im, bn, bk, pk] = await redis([["GET", CK.ver], ["HGETALL", CK.text(page)], ["HGETALL", CK.img(page)], ["GET", CK.banner], ["HGETALL", CK.books], ["HGETALL", CK.pkgs]]);
  const books = hashToObj(bk), pkgs = hashToObj(pk);
  for (const k of Object.keys(books)) books[k] = parse(books[k]) || {};
  for (const k of Object.keys(pkgs)) pkgs[k] = parse(pkgs[k]) || {};
  const fresh = u.searchParams.has("fresh");
  return json({ ok: true, v: Number(v) || 0, text: hashToObj(t), img: hashToObj(im), banner: parse(bn), books, pkgs }, 200,
    { "Cache-Control": fresh ? "no-store" : "public, max-age=0, s-maxage=10, stale-while-revalidate=60" });
}

export async function POST(request) {
  if (isRecords(request)) return recordsPOST(request);
  if (!configured()) return json({ ok: false, reason: "not-configured" }, 503);
  let b; try { b = await request.json(); } catch (e) { return json({ ok: false, reason: "bad-json" }, 400); }
  const action = b && b.action;

  if (action === "login") {
    const ip = (request.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "x";
    const [n] = await redis([["INCR", "vs:cms:rl:" + ip], ["EXPIRE", "vs:cms:rl:" + ip, 900]]);
    if (n > 12) return json({ ok: false, reason: "slow-down" }, 429);
    let s = null;
    if (b.key != null && !b.user) { if (same(b.key, ownerKey())) s = { u: "owner", name: "Vishal (owner)", role: "owner", kh: keyHash() }; }
    else {
      const user = line(b.user, 40).toLowerCase(); const [raw] = await redis([["HGET", CK.users, user]]); const uo = parse(raw);
      if (uo && same(hashPass(b.pass, uo.salt), uo.hash)) s = { u: user, name: uo.name, role: uo.role };
    }
    if (!s) return json({ ok: false, reason: "wrong-login" }, 401);
    const tok = rid(32); s.at = Date.now();
    await redis([["SET", CK.sess(tok), JSON.stringify(s), "EX", SESS_TTL]]);
    return json({ ok: true, tok, me: { u: s.u, name: s.name, role: s.role } });
  }

  if (action === "error-report") {   // sent by visitors' browsers from pages that carry Studio edits
    const ip = (request.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "x";
    const [n] = await redis([["INCR", "vs:cms:erl:" + ip], ["EXPIRE", "vs:cms:erl:" + ip, 3600]]);
    if (n > 20) return json({ ok: true });
    const page = PAGE.test(String(b.page || "")) ? b.page : "unknown";
    const msg = line(b.msg, 300), src = line(b.src, 200), kind = line(b.kind, 30) || "error", v = Number(b.v) || 0;
    if (!msg) return json({ ok: true });
    const sig = crypto.createHash("sha1").update(page + "|" + msg + "|" + v).digest("hex").slice(0, 16);
    const [seen] = await redis([["INCR", "vs:cms:esig:" + sig], ["EXPIRE", "vs:cms:esig:" + sig, 6 * 3600]]);
    if (seen !== 1) return json({ ok: true });   // the same error is reported once per 6 hours
    const e = { at: Date.now(), sig, page, msg, src, kind, v, ua: line(b.ua, 160), edits: line(b.edits, 400) };
    const day = "vs:cms:emails:" + new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);
    const [, mailsToday] = await redis([["LPUSH", ERRS, JSON.stringify(e)], ["INCR", day], ["EXPIRE", day, 172800], ["LTRIM", ERRS, 0, 199]]);
    if (mailsToday <= 12) {
      const [t] = await redis([["HGETALL", CK.text(page)]]); const pe = hashToObj(t);
      await mail(`Site Studio error on ${page}: ${msg.slice(0, 80)}`, {
        "Error": `${msg}${src ? "\nWhere: " + src : ""}\nPage: ${SITE}/${page}\nType: ${kind}\nBrowser: ${e.ua}\nStudio version live: ${v}`,
        "Studio edits on this page": Object.keys(pe).length ? Object.entries(pe).slice(0, 15).map(([k, h]) => `• ${k}: ${String(h).replace(/<[^>]+>/g, "").slice(0, 140)}`).join("\n") : "None (it may come from a book, package or banner edit, or from the website itself).",
        "Other Studio edits live": e.edits || "—",
        "Latest published changes (newest first)": await recentChanges(3),
        "What to do": "If this started after a recent change: Site Studio → Safety → restore the point before it (or History → Undo). Factory Reset removes every Studio edit. Forward this email to Claude so the system can be repaired and upgraded."
      });
    }
    return json({ ok: true });
  }

  const me = await session(b && b.tok);
  if (!me) return json({ ok: false, reason: "signed-out" }, 401);
  const by = me.name + (me.u === "owner" ? "" : " (" + me.u + ")");

  if (action === "me") return json({ ok: true, me: { u: me.u, name: me.name, role: me.role }, ai: !!(process.env.AI_GATEWAY_API_KEY || request.headers.get("x-vercel-oidc-token") || process.env.VERCEL_OIDC_TOKEN) });
  if (action === "logout") { await redis([["DEL", CK.sess(b.tok)]]); return json({ ok: true }); }
  if (action === "password") {
    if (me.u === "owner") return json({ ok: false, reason: "owner-password-in-vercel" }, 400);
    if (String(b.pass || "").length < 8) return json({ ok: false, reason: "short-password" }, 400);
    const [raw] = await redis([["HGET", CK.users, me.u]]); const uo = parse(raw); const salt = rid(16);
    uo.salt = salt; uo.hash = hashPass(b.pass, salt); await redis([["HSET", CK.users, me.u, JSON.stringify(uo)]]);
    return json({ ok: true });
  }
  if (action === "state") {
    const [bk, pk, bn, v, pages] = await redis([["HGETALL", CK.books], ["HGETALL", CK.pkgs], ["GET", CK.banner], ["GET", CK.ver], ["SMEMBERS", "vs:cms:pages"]]);
    const books = hashToObj(bk), pkgs = hashToObj(pk);
    for (const k of Object.keys(books)) books[k] = parse(books[k]) || {};
    for (const k of Object.keys(pkgs)) pkgs[k] = parse(pkgs[k]) || {};
    const pl = Array.isArray(pages) ? pages : [];
    const counts = pl.length ? await redis(pl.flatMap(p => [["HLEN", CK.text(p)], ["HLEN", CK.img(p)]])) : [];
    const edited = {}; pl.forEach((p, i) => { const c = (counts[2 * i] || 0) + (counts[2 * i + 1] || 0); if (c) edited[p] = c; });
    return json({ ok: true, books, pkgs, banner: parse(bn), v: Number(v) || 0, edited });
  }
  if (action === "save-draft") {
    const ops = cleanOps(b.ops); if (!ops.length) return json({ ok: false, reason: "no-changes" }, 400);
    const d = { id: rid(), at: Date.now(), by, u: me.u, status: "pending", note: line(b.note, 300), ai: line(b.ai, 600), ops };
    await redis([["HSET", CK.drafts, d.id, JSON.stringify(d)]]);
    if (!canPublish(me)) await waAlert(`📝 Site Studio: ${by} sent ${ops.length} change(s) for your approval${d.note ? ": " + d.note : ""}\nReview: ${SITE}/studio.html#approvals`);
    return json({ ok: true, draft: d });
  }
  if (action === "drafts") {
    const [h] = await redis([["HGETALL", CK.drafts]]);
    const all = Object.values(hashToObj(h)).map(parse).filter(Boolean).sort((x, y) => y.at - x.at).slice(0, 100);
    return json({ ok: true, items: canPublish(me) ? all : all.filter(d => d.u === me.u) });
  }
  if (action === "publish") {
    if (!canPublish(me)) return json({ ok: false, reason: "needs-approval" }, 403);
    let ops, d = null;
    if (b.id) { if (!ID.test(b.id)) return json({ ok: false, reason: "id" }, 400); const [raw] = await redis([["HGET", CK.drafts, b.id]]); d = parse(raw); if (!d || d.status !== "pending") return json({ ok: false, reason: "not-found" }, 404); ops = cleanOps(b.ops || d.ops); }
    else ops = cleanOps(b.ops);
    if (!ops.length) return json({ ok: false, reason: "no-changes" }, 400);
    const ver = await apply(ops, by, b.note || (d && (d.note || "Draft by " + d.by)) || "");
    if (d) { d.status = "published"; d.publishedBy = by; d.publishedAt = Date.now(); d.version = ver.id; await redis([["HSET", CK.drafts, d.id, JSON.stringify(d)]]); }
    return json({ ok: true, version: { id: ver.id, at: ver.at, count: ver.ops.length } });
  }
  if (action === "reject") {
    if (!canPublish(me)) return json({ ok: false, reason: "needs-approval" }, 403);
    const [raw] = await redis([["HGET", CK.drafts, String(b.id || "")]]); const d = parse(raw); if (!d) return json({ ok: false, reason: "not-found" }, 404);
    d.status = "rejected"; d.reason = line(b.reason, 300); d.rejectedBy = by; await redis([["HSET", CK.drafts, d.id, JSON.stringify(d)]]);
    return json({ ok: true });
  }
  if (action === "history") {
    const [l] = await redis([["LRANGE", CK.versions, 0, 79]]);
    return json({ ok: true, items: (l || []).map(parse).filter(Boolean) });
  }
  if (action === "undo") {
    if (!canPublish(me)) return json({ ok: false, reason: "needs-approval" }, 403);
    const [l] = await redis([["LRANGE", CK.versions, 0, 299]]); const v = (l || []).map(parse).find(x => x && x.id === b.id);
    if (!v) return json({ ok: false, reason: "not-found" }, 404);
    const back = v.ops.slice().reverse().map(o => o.t === "text" ? { ...o, html: o.before } : o.t === "img" ? { ...o, url: o.before } : o.t === "banner" ? { t: "banner", value: o.before } : { ...o, value: o.before });
    const ver = await apply(back, by, "Undo: " + (v.note || v.ops.length + " change(s) of " + new Date(v.at + 330 * 60000).toISOString().slice(0, 16).replace("T", " ")));
    return json({ ok: true, version: { id: ver.id } });
  }
  if (action === "upload") {
    const d = String(b.data || "");
    if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(d) || d.length > 700000) return json({ ok: false, reason: "image" }, 400);
    const id = rid(16); await redis([["SET", CK.image(id), d]]);
    return json({ ok: true, id, url: "/api/cms?img=" + id });
  }
  if (action === "ai") {
    const instruction = String(b.instruction || "").trim().slice(0, 2000);
    if (instruction.length < 3) return json({ ok: false, reason: "instruction" }, 400);
    const out = await aiDraft(request, instruction, b.context || {});
    if (out.error) return json({ ok: false, reason: out.error }, 502);
    return json({ ok: true, summary: out.summary, ops: out.ops });
  }
  // ---- safety
  if (action === "snapshots") {
    const [l, el] = await redis([["LRANGE", SNAPS, 0, 299], ["LRANGE", ERRS, 0, 49]]);
    return json({ ok: true, items: (l || []).map(parse).filter(Boolean), errors: (el || []).map(parse).filter(Boolean) });
  }
  if (action === "snapshot-save") {
    if (!canPublish(me)) return json({ ok: false, reason: "needs-approval" }, 403);
    return json({ ok: true, snapshot: await saveSnapshot(by, line(b.name, 120) || "Best working state", true) });
  }
  if (action === "snapshot-unpin") {
    if (me.role !== "owner") return json({ ok: false, reason: "owner-only" }, 403);
    const [l] = await redis([["LRANGE", SNAPS, 0, 299]]); const m = (l || []).map(parse).find(x => x && x.id === b.id);
    if (!m) return json({ ok: false, reason: "not-found" }, 404);
    await redis([["LREM", SNAPS, 1, JSON.stringify(m)], ["DEL", SNAP(m.id)]]); return json({ ok: true });
  }
  if (action === "restore" || action === "factory-reset") {
    const reset = action === "factory-reset";
    if (reset ? me.role !== "owner" : !canPublish(me)) return json({ ok: false, reason: reset ? "owner-only" : "needs-approval" }, 403);
    if (reset && String(b.confirm || "") !== "RESET") return json({ ok: false, reason: "confirm" }, 400);
    let target = EMPTY_STATE, name = "Factory Reset";
    if (!reset) {
      const [l] = await redis([["LRANGE", SNAPS, 0, 299]]); const m = (l || []).map(parse).find(x => x && x.id === b.id);
      if (!m) return json({ ok: false, reason: "not-found" }, 404);
      const [d] = await redis([["GET", SNAP(m.id)]]); target = parse(d); if (!target) return json({ ok: false, reason: "not-found" }, 404);
      name = "Restore to “" + m.name + "” (" + ist(m.at) + ")";
    }
    const ops = diffOps(await snapshotData(), target);
    const recent = await recentChanges(5);
    const [el] = await redis([["LRANGE", ERRS, 0, 9]]);
    const errs = (el || []).map(parse).filter(Boolean).map(e => `${ist(e.at)} · ${e.page} · ${e.msg}`).join("\n") || "No errors reported.";
    const backup = await saveSnapshot(by, "Before " + (reset ? "Factory Reset" : "restore"), true);
    const ver = ops.length ? await apply(ops, by, name, true) : null;
    const emailed = await mail(`Site Studio: ${reset ? "FACTORY RESET" : "Rollback"} by ${by} – ${ops.length} change(s) reverted`, {
      "What happened": `${name}\nDone by ${by}. ${ops.length} Studio change(s) were reverted.${reset ? " The website now shows exactly its files, as if the Studio had never been used." : ""}`,
      "Reason given": line(b.reason, 500) || "(none)",
      "Changes that were live before this (newest first)": recent,
      "Recent error reports": errs,
      "Undo this": `The state just before this was kept as the pinned restore point “${backup.name}” (Site Studio → Safety → Restore).`
    });
    return json({ ok: true, reverted: ops.length, version: ver && ver.id, backup: backup.id, emailed });
  }
  if (action === "errors") { const [el] = await redis([["LRANGE", ERRS, 0, 99]]); return json({ ok: true, items: (el || []).map(parse).filter(Boolean) }); }

  // ---- team (owner only)
  if (action && action.startsWith("team-")) {
    if (me.role !== "owner") return json({ ok: false, reason: "owner-only" }, 403);
    if (action === "team-list") { const [h] = await redis([["HGETALL", CK.users]]); return json({ ok: true, items: Object.entries(hashToObj(h)).map(([u, v]) => { const o = parse(v) || {}; return { u, name: o.name, role: o.role, at: o.at }; }) }); }
    const user = line(b.user, 40).toLowerCase();
    if (!/^[a-z0-9._-]{3,40}$/.test(user)) return json({ ok: false, reason: "username" }, 400);
    if (action === "team-add" || action === "team-pass") {
      if (String(b.pass || "").length < 8) return json({ ok: false, reason: "short-password" }, 400);
      const [raw] = await redis([["HGET", CK.users, user]]); const old = parse(raw);
      if (action === "team-add" && old) return json({ ok: false, reason: "exists" }, 409);
      if (action === "team-pass" && !old) return json({ ok: false, reason: "not-found" }, 404);
      const salt = rid(16), o = old || { name: line(b.name, 60) || user, role: b.role === "publisher" ? "publisher" : "editor", at: Date.now() };
      o.salt = salt; o.hash = hashPass(b.pass, salt);
      await redis([["HSET", CK.users, user, JSON.stringify(o)]]);
      return json({ ok: true });
    }
    if (action === "team-remove") { await redis([["HDEL", CK.users, user]]); return json({ ok: true }); }
  }
  return json({ ok: false, reason: "bad-action" }, 400);
}
