// Member accounts — shared helpers (v65).
// Sign-up / sign-in run on Supabase Auth (free). The browser sends the member's Supabase access token;
// the server checks it with Supabase and gets the member's id + email. Orders and the inbox live in Upstash
// (same store as the shop), keyed by the Supabase user id, so the owner panels can write to a member's inbox.
//   vs:acct:users           HASH uid -> {uid, email, name, phone, at, last}
//   vs:acct:orders:<uid>    HASH ref -> {kind, ref, id?, at, title?, total?, status?, history?}
//   vs:acct:inbox:<uid>     LIST newest first: {id, at, from:"store"|"me", subject, body, ref?}
//   vs:acct:read:<uid>      last time the member opened the inbox (ms)
//   vs:acct:news            LIST of announcements to every member
//   vs:acct:open            ZSET uid -> time of the member's last unanswered message (owner to-do)
//   vs:acct:rec             HASH ref -> uid  (book / numerology orders a member recorded)
import { redis, waAlert } from "./_lib.mjs";

// Public project values (the anon key is meant to be public; row security protects the data).
export const SUPABASE_URL = process.env.SUPABASE_URL || "https://sguwndiqbclmvwlqfpuw.supabase.co";
export const SUPABASE_ANON = process.env.SUPABASE_ANON_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNndXduZGlxYmNsbXZ3bHFmcHV3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY5OTgxMzgsImV4cCI6MjExMjU3NDEzOH0.GrWjiy9edVJhPmjLuno78Wyu5IN02rI6IRJA9Z3q5yQ";

export const AK = {
  users: "vs:acct:users", orders: (u) => "vs:acct:orders:" + u, inbox: (u) => "vs:acct:inbox:" + u,
  read: (u) => "vs:acct:read:" + u, news: "vs:acct:news", open: "vs:acct:open", rec: "vs:acct:rec"
};
export const UID = /^[0-9a-f-]{36}$/;
const rid = (n = 10, abc = "abcdefghijkmnpqrstuvwxyz23456789") => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => abc[b % abc.length]).join("");
export const parse = (x) => { try { return JSON.parse(x); } catch (e) { return null; } };

// Returns {uid, email, name, phone} for a valid, current Supabase session token, or null.
export async function verifyUser(token) {
  if (!token || typeof token !== "string" || token.length > 4000 || SUPABASE_URL.startsWith("__")) return null;
  try {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 5000);
    const r = await fetch(SUPABASE_URL.replace(/\/$/, "") + "/auth/v1/user", { headers: { apikey: SUPABASE_ANON, Authorization: "Bearer " + token }, signal: ctl.signal });
    clearTimeout(t);
    if (!r.ok) return null;
    const u = await r.json();
    if (!u || !UID.test(u.id || "")) return null;
    const md = u.user_metadata || {};
    return { uid: u.id, email: String(u.email || "").slice(0, 120), name: String(md.full_name || md.name || "").slice(0, 60), phone: String(md.phone || "").replace(/\D/g, "").slice(-12) };
  } catch (e) { return null; }
}

// Put a message in a member's inbox (never throws).
export async function notify(uid, subject, body, ref) {
  if (!UID.test(uid || "")) return false;
  const m = { id: rid(), at: Date.now(), from: "store", subject: String(subject || "").slice(0, 140), body: String(body || "").slice(0, 3000), ref: ref || "" };
  try { await redis([["LPUSH", AK.inbox(uid), JSON.stringify(m)], ["LTRIM", AK.inbox(uid), 0, 299]]); return true; } catch (e) { return false; }
}

// Link an order to a member's account. kind: gx (GenXMall) · ld (Live Demos) · book · nm (numerology) · bid (Top Brands)
export async function linkOrder(uid, o) {
  if (!UID.test(uid || "") || !o || !o.ref) return false;
  try { await redis([["HSET", AK.orders(uid), o.ref, JSON.stringify({ at: Date.now(), ...o })]]); return true; } catch (e) { return false; }
}

export { waAlert };
