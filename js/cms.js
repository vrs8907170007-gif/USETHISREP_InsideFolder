/* Site Studio (v73): applies the owner's published edits on every page, and opens on-page editing for signed-in owners.
   Loaded in the <head> of every page. Edits come from /api/cms (Upstash), never from the files, so zip uploads keep them.
   - Text: headings, paragraphs, list items, buttons… are matched by a fingerprint of their original wording.
   - Pictures: matched by their original src.
   - Books (catalog.json) and Live Demos packages: field-level patches.
   - Banner: an optional announcement strip at the top of every page. */
(function(){
  "use strict";
  if (window.VS_CMS) return;
  var file = (location.pathname.split("/").pop() || "index.html").toLowerCase();
  if (!/\.html$/.test(file)) file = file ? file + ".html" : "index.html";
  var editing = /[?&]edit(=|&|$)/.test(location.search);
  var EMPTY = { text: {}, img: {}, banner: null, books: {}, pkgs: {}, v: 0 };

  var SEL = "h1,h2,h3,h4,h5,p,li,blockquote,figcaption,summary,dt,dd,th,td,label,.eyebrow,a.btn,button.btn";
  var SKIP = "header,footer,nav,script,style,noscript,template,form select,[data-cms-skip],.rw-pop,.rw-tab,.vst-panel,.vst-tab,.vst-scrim,.vs-banner,.cms-ui";
  function norm(h){ return String(h || "").replace(/\s+/g, " ").trim(); }
  function hash(s){ var h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return h.toString(36); }
  var TAG = { H1:"h1", H2:"h2", H3:"h3", H4:"h4", H5:"h5", P:"p", LI:"li", BLOCKQUOTE:"bq", FIGCAPTION:"fc", SUMMARY:"sm", DT:"dt", DD:"dd", TH:"th", TD:"td", LABEL:"lb", A:"a", BUTTON:"bt", DIV:"dv", SPAN:"sp" };

  // Find the editable text blocks in a document (the live page or its HTML source); returns [{el, key, html, text}]
  function extract(doc){
    var body = doc.body; if (!body) return [];
    var all = Array.prototype.slice.call(body.querySelectorAll(SEL));
    var c = all.filter(function(el){
      if (el.closest(SKIP)) return false;
      if (el.id) return false;                                   // ids are hooks for page scripts
      var t = norm(el.textContent); if (t.length < 2 || /^[…\.\-–—]+$/.test(t)) return false;
      return true;
    });
    var set = new Set(c);
    c = c.filter(function(el){ var inner = el.querySelectorAll(SEL); for (var i = 0; i < inner.length; i++) if (set.has(inner[i])) return false; return true; });
    var seen = {};
    return c.map(function(el){
      var html = norm(el.innerHTML), base = (TAG[el.tagName] || "x") + "-" + hash(html);
      seen[base] = (seen[base] || 0) + 1;
      return { el: el, key: seen[base] > 1 ? base + "-" + (seen[base] - 1) : base, html: html, text: norm(el.textContent).slice(0, 400) };
    });
  }
  function images(doc){
    return Array.prototype.slice.call(doc.body ? doc.body.querySelectorAll("img") : []).filter(function(im){
      var s = im.getAttribute("src") || ""; return s && !/^data:/.test(s) && !im.closest(SKIP) && !/\/api\/cms\?img=/.test(s);
    }).map(function(im){ return { el: im, src: im.getAttribute("data-cms-src") || im.getAttribute("src"), alt: im.getAttribute("alt") || "" }; });
  }

  // ---- error reports (v74): errors are noted from the start; they are sent only when Studio edits are live,
  // so the owner learns which change may have caused them. Same error is sent at most once per visit.
  var errBuf = [], errSent = {}, edited = null;
  function hasEdits(){ var d = data; return !!(d && (Object.keys(d.text || {}).length || Object.keys(d.img || {}).length || Object.keys(d.books || {}).length || Object.keys(d.pkgs || {}).length || d.banner)); }
  function summary(){ var d = data; return "page text " + Object.keys(d.text || {}).length + ", pictures " + Object.keys(d.img || {}).length + ", books " + Object.keys(d.books || {}).join(" ") + ", packages " + Object.keys(d.pkgs || {}).join(" ") + (d.banner ? ", banner on" : ""); }
  function sendErr(e){
    var k = e.kind + "|" + e.msg; if (errSent[k]) return; errSent[k] = 1;
    var body = JSON.stringify({ action: "error-report", page: file, kind: e.kind, msg: e.msg, src: e.src, v: data.v || 0, ua: navigator.userAgent, edits: summary() });
    try { if (navigator.sendBeacon) navigator.sendBeacon("/api/cms", new Blob([body], { type: "application/json" })); else fetch("/api/cms", { method: "POST", headers: { "Content-Type": "application/json" }, body: body, keepalive: true }); } catch (x) {}
  }
  function noteErr(kind, msg, src){
    msg = String(msg || "").slice(0, 300); if (!msg || /^Script error\.?$/.test(msg) || /extension:\/\//.test(src || "")) return;
    var e = { kind: kind, msg: msg, src: String(src || "").slice(0, 200) };
    if (edited === null) errBuf.push(e); else if (edited) sendErr(e);
  }
  window.addEventListener("error", function(ev){ if (ev && ev.message) noteErr("script", ev.message, (ev.filename || "").split("/").pop() + ":" + (ev.lineno || 0)); else if (ev && ev.target && ev.target.tagName === "IMG" && /\/api\/cms\?img=/.test(ev.target.src || "")) noteErr("picture", "A Studio picture did not load", ev.target.src); }, true);
  window.addEventListener("unhandledrejection", function(ev){ var r = ev && ev.reason; noteErr("promise", (r && (r.message || r)) || "Unhandled promise rejection", r && r.stack ? String(r.stack).split("\n")[1] : ""); });

  // ---- data
  var data = EMPTY;
  var ready = new Promise(function(res){
    var done = false, t = setTimeout(function(){ if (!done) { done = true; res(EMPTY); } }, 2500);
    try {
      fetch("/api/cms?page=" + encodeURIComponent(file) + (editing ? "&fresh=1" : ""), { cache: editing ? "no-store" : "default" })
        .then(function(r){ return r.ok ? r.json() : EMPTY; })
        .then(function(j){ if (done) return; done = true; clearTimeout(t); data = (j && j.ok) ? j : EMPTY; res(data); })
        .catch(function(){ if (!done) { done = true; clearTimeout(t); res(EMPTY); } });
    } catch (e) { done = true; clearTimeout(t); res(EMPTY); }
  });

  function setPath(o, path, v){ var k = path.split("."); for (var i = 0; i < k.length - 1; i++) { if (!o[k[i]] || typeof o[k[i]] !== "object") o[k[i]] = {}; o = o[k[i]]; } o[k[k.length - 1]] = v; }
  function mergeCatalog(cat){
    if (!cat || !cat.books) return cat;
    var p = data.books || {};
    cat.books.forEach(function(b){ var x = p[b.id]; if (x) Object.keys(x).forEach(function(k){ setPath(b, k, x[k]); }); });
    return cat;
  }
  function patchPackages(list){
    var p = data.pkgs || {};
    if (!Array.isArray(list)) return list;
    var anyPopular = Object.keys(p).some(function(id){ return p[id].popular === true; });
    list.forEach(function(pk){
      var x = p[pk.id];
      if (anyPopular && !(x && x.popular === true)) pk.popular = false;
      if (x) Object.keys(x).forEach(function(k){ pk[k] = x[k]; });
    });
    return list;
  }

  // ---- apply text, pictures and banner to the live page
  function applyPage(){
    var t = data.text || {}, im = data.img || {};
    extract(document).forEach(function(it){
      it.el.setAttribute("data-cms-key", it.key);
      if (it.el.hasAttribute("data-cms-done")) return;
      if (Object.prototype.hasOwnProperty.call(t, it.key)) { it.el.setAttribute("data-cms-orig", it.html); it.el.innerHTML = t[it.key]; it.el.setAttribute("data-cms-done", ""); }
    });
    images(document).forEach(function(it){
      if (!it.el.hasAttribute("data-cms-src")) it.el.setAttribute("data-cms-src", it.src);
      if (im[it.src]) { it.el.src = im[it.src]; it.el.removeAttribute("srcset"); }
    });
    banner(data.banner);
  }
  function banner(b){
    var old = document.querySelector(".vs-banner"); if (old) old.remove();
    if (!b || !b.on || !b.text) return;
    var today = new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);
    if (b.until && b.until < today) return;
    try { if (sessionStorage.getItem("vs_banner_x") === hash(b.text)) return; } catch (e) {}
    var c = { gold: "var(--gold)", flame: "var(--flame)", emerald: "var(--emerald)", violet: "var(--violet)" }[b.style] || "var(--gold)";
    if (!document.getElementById("vsBannerCss")) {
      var st = document.createElement("style"); st.id = "vsBannerCss";
      st.textContent = ".vs-banner{ position:relative; z-index:60; display:flex; align-items:center; justify-content:center; gap:14px; flex-wrap:wrap; padding:10px 46px; font:600 14px/1.4 var(--font-body); color:var(--ivory); text-align:center; border-bottom:1px solid var(--line); }" +
        ".vs-banner a.cta{ padding:6px 14px; border-radius:999px; font-weight:800; font-size:12.5px; text-decoration:none; color:#0B0D12; }" +
        ".vs-banner button{ position:absolute; right:12px; top:50%; transform:translateY(-50%); width:28px; height:28px; border-radius:50%; border:1px solid var(--line); background:transparent; color:var(--ivory); cursor:pointer; }";
      document.head.appendChild(st);
    }
    var d = document.createElement("div"); d.className = "vs-banner"; d.setAttribute("role", "region"); d.setAttribute("aria-label", "Announcement");
    d.style.background = "linear-gradient(90deg, color-mix(in srgb, " + c + " 26%, var(--stage-2)), var(--stage-2))";
    d.innerHTML = "<span>" + b.text + "</span>" + (b.link ? '<a class="cta" style="background:' + c + '" href="' + String(b.link).replace(/"/g, "&quot;") + '">' + (b.cta || "See more") + "</a>" : "") + '<button type="button" aria-label="Close announcement">×</button>';
    d.querySelector("button").addEventListener("click", function(){ try { sessionStorage.setItem("vs_banner_x", hash(b.text)); } catch (e) {} d.remove(); });
    document.body.insertBefore(d, document.body.firstChild);
  }

  window.VS_CMS = { page: file, ready: ready, data: function(){ return data; }, extract: extract, images: images, hash: hash, norm: norm,
    mergeCatalog: mergeCatalog, patchPackages: patchPackages, applyPage: applyPage, banner: banner, editing: editing };

  function boot(){
    ready.then(function(){
      edited = hasEdits(); if (edited) errBuf.forEach(sendErr); errBuf = [];
      try { applyPage(); } catch (er) { noteErr("apply", "Applying Studio edits failed: " + (er && er.message || er), "js/cms.js"); }
      var tok = ""; try { tok = localStorage.getItem("vs_cms_tok") || ""; } catch (e) {}
      if (editing && !document.getElementById("cmsEditJs")) { var s = document.createElement("script"); s.id = "cmsEditJs"; s.src = "js/cms-edit.js?v=73"; document.body.appendChild(s); }
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
