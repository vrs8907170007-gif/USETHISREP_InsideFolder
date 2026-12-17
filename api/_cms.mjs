// Shared Site Studio helpers: storage keys and the merge of owner edits into catalog.json.
// Used by api/cms.mjs (the Studio) and api/pay.mjs (so checkout charges the edited book prices).
import { redis, configured } from "./_lib.mjs";

export const CK = {
  text: (p) => "vs:cms:text:" + p,      // hash  key -> html          (text edits on a page)
  img: (p) => "vs:cms:img:" + p,        // hash  original src -> new url
  books: "vs:cms:books",                // hash  book id -> JSON patch
  pkgs: "vs:cms:pkgs",                  // hash  package id -> JSON patch (Live Demos)
  banner: "vs:cms:banner",              // JSON  site-wide announcement banner
  image: (id) => "vs:cms:image:" + id,  // dataURL of an uploaded picture
  drafts: "vs:cms:drafts",              // hash  draft id -> JSON
  versions: "vs:cms:versions",          // list  newest first, published change sets (for undo)
  users: "vs:cms:users",                // hash  username -> JSON {name, role, salt, hash}
  sess: (t) => "vs:cms:sess:" + t,      // JSON  session, expires
  ver: "vs:cms:ver"                     // counter, bumps on every publish
};

const parse = (x) => { try { return JSON.parse(x); } catch (e) { return null; } };
export function hashToObj(h) {
  const o = {};
  if (Array.isArray(h)) for (let i = 0; i < h.length; i += 2) o[h[i]] = h[i + 1];
  else if (h && typeof h === "object") Object.assign(o, h);
  return o;
}
// Book patch fields that may be edited
export const BOOK_FIELDS = /^(status|title|subtitle|blurb|cover|amazon\.(kindle|paperback|hardcover)|formats\.(ebook|print|hardcover)\.(status|price\.INR|price\.USD))$/;
export const PKG_FIELDS = /^(name|price|delivery|market|lead|features|popular)$/;

export function setPath(obj, path, value) {
  const k = path.split("."); let o = obj;
  for (let i = 0; i < k.length - 1; i++) { if (!o[k[i]] || typeof o[k[i]] !== "object") o[k[i]] = {}; o = o[k[i]]; }
  o[k[k.length - 1]] = value;
}
export function getPath(obj, path) { return path.split(".").reduce((o, k) => (o == null ? undefined : o[k]), obj); }

// patch = { "formats.print.price.INR": 1599, status: "sale", ... }
export function mergeCatalog(cat, patches) {
  if (!cat || !cat.books || !patches) return cat;
  for (const b of cat.books) {
    const p = patches[b.id]; if (!p) continue;
    for (const [k, v] of Object.entries(p)) if (BOOK_FIELDS.test(k)) setPath(b, k, v);
  }
  return cat;
}
export async function bookPatches() {
  if (!configured()) return {};
  try { const [h] = await redis([["HGETALL", CK.books]]); const o = hashToObj(h); for (const k of Object.keys(o)) o[k] = parse(o[k]) || {}; return o; }
  catch (e) { return {}; }
}
