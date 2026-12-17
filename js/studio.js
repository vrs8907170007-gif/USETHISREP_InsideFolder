/* Site Studio dashboard (studio.html, v73): AI assistant, pages, books & prices, Live Demos packages, banner,
   approvals, history with undo, and team logins. All changes go through /api/cms. */
(function(){
  "use strict";
  var API = "/api/cms", $ = function(id){ return document.getElementById(id); };
  var tok = ""; try { tok = localStorage.getItem("vs_cms_tok") || ""; } catch (e) {}
  var me = null, aiOn = false, state = null, catalog = null, packages = null, tray = {};
  var PAGES = [["index.html","Home"],["about.html","About"],["experience.html","Experience & Work"],["accomplishments.html","Accomplishments"],["gallery.html","Certificates"],["library.html","Library"],["forever-fyre.html","Forever FYRE"],["pandora-city.html","Pandora City"],["bookstore.html","Bookstore"],["contribution.html","Contribution"],["records.html","Record Watch"],["numerology.html","Numerology"],["live-demos.html","Live Demos"],["genxmall.html","GenXMall"],["shopindia.html","ShopIndia"],["top-brands.html","Top Brands"],["talk2me.html","Talk2Me"],["contact.html","Contact"],["privacy.html","Privacy Policy"],["terms.html","Terms & Conditions"],["refund-policy.html","Refund Policy"],["shipping-policy.html","Shipping Policy"],["404.html","Page not found"]];
  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return { "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]; }); }
  function inr(n){ return "₹" + Number(n || 0).toLocaleString("en-IN"); }
  function when(t){ return new Date(t).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }); }
  function post(b){ b.tok = tok; return fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) }).then(function(r){ return r.json().then(function(j){ if (!j.ok) { var e = new Error(j.reason || "error"); e.reason = j.reason; throw e; } return j; }); }); }
  var WHY = { "wrong-login": "Wrong username or password.", "slow-down": "Too many tries. Please wait 15 minutes.", "signed-out": "Please sign in again.", "needs-approval": "Only the owner or a publisher can do that.", "owner-only": "Only the owner can manage the team.", "ai-not-configured": "The AI helper is not switched on yet. See Help.", "short-password": "Passwords need at least 8 characters.", "exists": "That username is taken.", "username": "Usernames: 3–40 letters, numbers, dots or dashes.", "no-changes": "Nothing to save.", "not-configured": "Storage is not connected (Upstash).", "image": "That picture is too large or not a JPG/PNG/WebP.", "confirm": "Type RESET in capitals to confirm." };
  function why(e){ return WHY[e && e.reason] || ("Something went wrong (" + ((e && e.reason) || "network") + ")."); }
  function toast(t){ var d = $("stToast"); d.textContent = t; d.hidden = false; clearTimeout(d._t); d._t = setTimeout(function(){ d.hidden = true; }, 4000); }
  var canPub = function(){ return me && (me.role === "owner" || me.role === "publisher"); };

  // ---------- sign in
  function showLogin(msg){ $("stLogin").hidden = false; $("stApp").hidden = true; $("stLoginMsg").textContent = msg || ""; }
  $("stLoginForm").addEventListener("submit", function(e){
    e.preventDefault(); var u = $("stUser").value.trim(), p = $("stPass").value;
    $("stLoginMsg").textContent = "Signing in…";
    post(u ? { action: "login", user: u, pass: p } : { action: "login", key: p }).then(function(j){
      tok = j.tok; try { localStorage.setItem("vs_cms_tok", tok); } catch (er) {} $("stPass").value = "";
      var back = new URLSearchParams(location.search).get("back");   // came from "Sign in" on a page in edit mode
      if (back && /^[a-z0-9][a-z0-9-]{0,60}\.html$/.test(back)) { location.href = back + "?edit=1"; return; }
      boot();
    }).catch(function(er){ $("stLoginMsg").textContent = why(er); });
  });
  $("stLogout").addEventListener("click", function(){ post({ action: "logout" }).catch(function(){}); tok = ""; try { localStorage.removeItem("vs_cms_tok"); } catch (e) {} showLogin("Signed out."); });

  // ---------- tabs
  function tab(name){
    document.querySelectorAll(".st-tabs button").forEach(function(b){ b.setAttribute("aria-selected", b.getAttribute("data-tab") === name); });
    document.querySelectorAll(".st-pane").forEach(function(p){ p.hidden = p.id !== "pane-" + name; });
    if (name === "approvals") loadDrafts(); if (name === "history") loadHistory(); if (name === "team") loadTeam(); if (name === "safety") loadSafety();
    try { history.replaceState(null, "", "#" + name); } catch (e) {}
  }
  document.querySelector(".st-tabs").addEventListener("click", function(e){ var b = e.target.closest("[data-tab]"); if (b) tab(b.getAttribute("data-tab")); });

  // ---------- tray of unpublished changes
  function addOp(k, op){ if (op === null) delete tray[k]; else tray[k] = op; drawTray(); }
  function drawTray(){
    var n = Object.keys(tray).length, t = $("stTray");
    t.hidden = !n;
    t.innerHTML = '<span><b>' + n + ' change' + (n === 1 ? "" : "s") + '</b> not published yet</span><button class="cms-btn" data-x="review">Review</button>' +
      (canPub() ? '<button class="cms-btn go" data-x="publish">Publish</button><button class="cms-btn" data-x="draft">Save draft</button>' : '<button class="cms-btn go" data-x="draft">Send for approval</button>') +
      '<button class="cms-btn" data-x="discard">Discard</button>';
  }
  $("stTray").addEventListener("click", function(e){
    var b = e.target.closest("[data-x]"); if (!b) return; var x = b.getAttribute("data-x"), ops = Object.keys(tray).map(function(k){ return tray[k]; });
    if (x === "discard") { if (!confirm("Discard all unpublished changes?")) return; tray = {}; drawTray(); renderBooks(); renderPkgs(); renderBanner(); return; }
    if (x === "review") { alert(ops.map(function(o){ return "• " + (o.label || o.t); }).join("\n")); return; }
    b.disabled = true;
    var note = x === "draft" ? (prompt("A short note about these changes (optional):") || "") : "";
    post(x === "publish" ? { action: "publish", ops: ops, note: "Site Studio" } : { action: "save-draft", ops: ops, note: note })
      .then(function(){ tray = {}; drawTray(); toast(x === "publish" ? "Published. Visitors see it within a few seconds." : (canPub() ? "Saved as a draft (see Approvals)." : "Sent to the owner for approval.")); return refresh(); })
      .catch(function(er){ toast(why(er)); }).then(function(){ b.disabled = false; });
  });

  // ---------- data
  function refresh(){
    return Promise.all([
      post({ action: "state" }),
      fetch("catalog.json", { cache: "no-cache" }).then(function(r){ return r.json(); }),
      packages ? Promise.resolve(packages) : new Promise(function(res){ var s = document.createElement("script"); s.src = "js/demos-data.js?v=" + Date.now(); s.onload = function(){ res(JSON.parse(JSON.stringify(window.LD_PACKAGES || []))); }; s.onerror = function(){ res([]); }; document.head.appendChild(s); })
    ]).then(function(r){ state = r[0]; catalog = r[1]; packages = r[2]; renderPages(); renderBooks(); renderPkgs(); renderBanner(); renderAIScope(); });
  }
  function eff(book, path){ var p = (state.books[book.id] || {}); if (path in p) return p[path]; return path.split(".").reduce(function(o, k){ return o == null ? undefined : o[k]; }, book); }
  function pkgEff(p, f){ var x = state.pkgs[p.id] || {}; return f in x ? x[f] : p[f]; }

  // ---------- pages
  function renderPages(){
    $("stPages").innerHTML = PAGES.map(function(p){ var n = state.edited[p[0]] || 0;
      return '<div class="st-row"><div><b>' + esc(p[1]) + '</b><small>' + p[0] + (n ? ' · ' + n + ' edit' + (n > 1 ? "s" : "") + ' live' : '') + '</small></div><a class="cms-btn go" href="' + p[0] + '?edit=1" target="_blank" rel="noopener">Edit on page</a><a class="cms-btn" href="' + p[0] + '" target="_blank" rel="noopener">View</a></div>'; }).join("");
  }

  // ---------- books
  var FMT = [["ebook","Kindle / e-book"],["print","Paperback"],["hardcover","Hardcover"]];
  function renderBooks(){
    if (!catalog) return;
    var q = ($("stBookFind").value || "").toLowerCase();
    $("stBooks").innerHTML = catalog.books.filter(function(b){ return !q || (b.title + " " + b.id).toLowerCase().indexOf(q) >= 0; }).map(function(b){
      var st = eff(b, "status"), edited = state.books[b.id] && Object.keys(state.books[b.id]).length;
      return '<details class="st-book"' + (q ? " open" : "") + '><summary><span><b>' + esc(eff(b, "title")) + '</b><small>' + (st === "sale" ? "Out now" : "Coming soon") + (edited ? " · edited in Studio" : "") + '</small></span></summary>' +
        '<div class="st-grid">' +
        fld(b.id, "status", "Status", '<select>' + opt("sale", "Out now", st) + opt("soon", "Coming soon", st) + '</select>') +
        fld(b.id, "title", "Title", '<input value="' + esc(eff(b, "title")) + '">') +
        FMT.filter(function(f){ return b.formats && b.formats[f[0]]; }).map(function(f){
          var s = eff(b, "formats." + f[0] + ".status");
          return '<div class="st-fmt"><b>' + f[1] + '</b>' +
            fld(b.id, "formats." + f[0] + ".status", "Status", '<select>' + opt("available", "Available", s) + opt("preorder", "Pre-order", s) + opt("off", "Not available", s) + '</select>') +
            fld(b.id, "formats." + f[0] + ".price.INR", "India ₹", '<input type="number" min="0" step="1" value="' + esc(eff(b, "formats." + f[0] + ".price.INR")) + '">') +
            fld(b.id, "formats." + f[0] + ".price.USD", "US $ (KDP)", '<input type="number" min="0" step="0.01" value="' + esc(eff(b, "formats." + f[0] + ".price.USD")) + '">') + '</div>';
        }).join("") +
        fld(b.id, "amazon.kindle", "Amazon Kindle link", '<input value="' + esc(eff(b, "amazon.kindle")) + '" placeholder="https://www.amazon.com/dp/…">') +
        fld(b.id, "amazon.paperback", "Amazon paperback link", '<input value="' + esc(eff(b, "amazon.paperback")) + '">') +
        fld(b.id, "amazon.hardcover", "Amazon hardcover link", '<input value="' + esc(eff(b, "amazon.hardcover")) + '">') +
        '<div class="st-f"><span>Cover</span><div class="st-cover">' + (eff(b, "cover") ? '<img src="' + esc(eff(b, "cover")) + '" alt="">' : '<em>No cover yet</em>') + '<button class="cms-btn" data-cover="' + esc(b.id) + '">Upload new cover</button></div></div>' +
        '</div></details>';
    }).join("");
  }
  function opt(v, l, cur){ return '<option value="' + v + '"' + (v === cur ? " selected" : "") + '>' + l + '</option>'; }
  function fld(id, path, label, control){ return '<label class="st-f" data-book="' + esc(id) + '" data-path="' + path + '"><span>' + label + '</span>' + control + '</label>'; }
  $("stBookFind").addEventListener("input", renderBooks);
  $("stBooks").addEventListener("change", function(e){
    var f = e.target.closest("[data-book]"); if (!f) return;
    var id = f.getAttribute("data-book"), path = f.getAttribute("data-path"), v = e.target.value, b = catalog.books.find(function(x){ return x.id === id; });
    if (/price/.test(path)) v = v === "" ? null : Number(v);
    var orig = path.split(".").reduce(function(o, k){ return o == null ? undefined : o[k]; }, b);
    var value = (v === orig || (v === "" && !orig)) ? null : v;   // back to the file's value = remove the edit
    if (value === null && !(state.books[id] && path in state.books[id])) { addOp("book:" + id + ":" + path, null); return; }
    addOp("book:" + id + ":" + path, { t: "book", id: id, field: path, value: value, label: b.title + " · " + path.replace("formats.", "").replace(".price.", " ") + " → " + (value == null ? "original" : value) });
  });
  $("stBooks").addEventListener("click", function(e){
    var b = e.target.closest("[data-cover]"); if (!b) return; e.preventDefault(); var id = b.getAttribute("data-cover");
    pickUpload(function(url){ addOp("book:" + id + ":cover", { t: "book", id: id, field: "cover", value: url, label: "New cover for " + id }); b.previousElementSibling && (b.previousElementSibling.outerHTML = '<img src="' + url + '" alt="">'); });
  });
  function pickUpload(done){
    var inp = document.createElement("input"); inp.type = "file"; inp.accept = "image/*";
    inp.onchange = function(){ var f = inp.files[0]; if (!f) return; toast("Uploading…");
      compress(f).then(function(d){ return post({ action: "upload", data: d }); }).then(function(j){ toast("Uploaded. Publish to make it live."); done(j.url); }).catch(function(er){ toast(why(er)); }); };
    inp.click();
  }
  function compress(file){
    return new Promise(function(res, rej){ var img = new Image(), u = URL.createObjectURL(file);
      img.onload = function(){ var w = img.naturalWidth, h = img.naturalHeight, q = .86, out = ""; if (w > 1600) { h = Math.round(h * 1600 / w); w = 1600; }
        var c = document.createElement("canvas"), x = c.getContext("2d");
        for (var i = 0; i < 8; i++) { c.width = w; c.height = h; x.drawImage(img, 0, 0, w, h); out = c.toDataURL("image/jpeg", q); if (out.length < 640000) break; q -= .08; if (q < .5) { w = Math.round(w * .8); h = Math.round(h * .8); q = .8; } }
        URL.revokeObjectURL(u); out.length < 680000 ? res(out) : rej({ reason: "image" }); };
      img.onerror = function(){ rej({ reason: "image" }); }; img.src = u; });
  }

  // ---------- Live Demos packages
  function renderPkgs(){
    if (!packages) return;
    $("stPkgs").innerHTML = packages.map(function(p){
      var pop = pkgEff(p, "popular") === true || (pkgEff(p, "popular") !== false && p.popular && !Object.keys(state.pkgs).some(function(k){ return state.pkgs[k].popular === true; }));
      return '<details class="st-book"><summary><span><b>Package ' + p.no + ' · ' + esc(pkgEff(p, "name")) + '</b><small>' + inr(pkgEff(p, "price")) + (pop ? " · ★ Most popular" : "") + '</small></span></summary><div class="st-grid">' +
        pf(p.id, "name", "Name", '<input value="' + esc(pkgEff(p, "name")) + '">') +
        pf(p.id, "price", "Price ₹", '<input type="number" min="0" step="1" value="' + esc(pkgEff(p, "price")) + '">') +
        pf(p.id, "delivery", "Delivery", '<input value="' + esc(pkgEff(p, "delivery")) + '">') +
        pf(p.id, "market", "Market rate", '<input value="' + esc(pkgEff(p, "market")) + '">') +
        pf(p.id, "lead", "One-line description", '<input value="' + esc(pkgEff(p, "lead")) + '">') +
        pf(p.id, "features", "Features (one per line)", '<textarea rows="5">' + esc((pkgEff(p, "features") || []).join("\n")) + '</textarea>') +
        '<label class="st-f st-check" data-pkg="' + p.id + '" data-field="popular"><input type="radio" name="stPop"' + (pop ? " checked" : "") + '> <span>Show the “Most popular” badge on this package</span></label>' +
        '</div></details>';
    }).join("");
  }
  function pf(id, f, label, control){ return '<label class="st-f" data-pkg="' + id + '" data-field="' + f + '"><span>' + label + '</span>' + control + '</label>'; }
  $("stPkgs").addEventListener("change", function(e){
    var f = e.target.closest("[data-pkg]"); if (!f) return;
    var id = f.getAttribute("data-pkg"), field = f.getAttribute("data-field"), p = packages.find(function(x){ return x.id === id; }), v = e.target.value;
    if (field === "popular") { packages.forEach(function(x){ addOp("pkg:" + x.id + ":popular", { t: "pkg", id: x.id, field: "popular", value: x.id === id, label: (x.id === id ? "★ Most popular → " : "Not popular: ") + x.name }); }); return; }
    if (field === "price") v = Number(v);
    if (field === "features") v = v.split("\n").map(function(s){ return s.trim(); }).filter(Boolean);
    var same = JSON.stringify(v) === JSON.stringify(p[field]);
    if (same && !(state.pkgs[id] && field in state.pkgs[id])) { addOp("pkg:" + id + ":" + field, null); return; }
    addOp("pkg:" + id + ":" + field, { t: "pkg", id: id, field: field, value: same ? null : v, label: "Package " + p.no + " · " + field + (field === "price" ? " → " + inr(v) : "") });
  });

  // ---------- banner
  function renderBanner(){
    var b = state.banner || { on: false, text: "", link: "", cta: "", style: "gold", until: "" };
    $("bnOn").checked = !!b.on; $("bnText").value = (b.text || "").replace(/<[^>]+>/g, ""); $("bnLink").value = b.link || ""; $("bnCta").value = b.cta || ""; $("bnStyle").value = b.style || "gold"; $("bnUntil").value = b.until || "";
  }
  $("bnForm").addEventListener("input", function(){
    var v = { on: $("bnOn").checked, text: $("bnText").value.trim(), link: $("bnLink").value.trim(), cta: $("bnCta").value.trim(), style: $("bnStyle").value, until: $("bnUntil").value };
    addOp("banner", { t: "banner", value: v.text ? v : null, label: "Banner: " + (v.text ? (v.on ? "on · " : "off · ") + v.text.slice(0, 50) : "removed") });
    if (window.VS_CMS) window.VS_CMS.banner(v.on && v.text ? v : null);
  });

  // ---------- AI assistant
  function renderAIScope(){
    $("aiScope").innerHTML = '<option value="">Books, prices, Live Demos packages and the banner</option>' + PAGES.map(function(p){ return '<option value="' + p[0] + '">Page: ' + esc(p[1]) + '</option>'; }).join("");
  }
  var mic = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!mic) $("aiMic").hidden = true;
  $("aiMic").addEventListener("click", function(){ var r = new mic(), b = this; r.lang = "en-IN"; b.textContent = "🎤 Listening…"; r.onresult = function(e){ $("aiAsk").value += ($("aiAsk").value ? " " : "") + e.results[0][0].transcript; }; r.onend = function(){ b.textContent = "🎤 Speak"; }; r.start(); });
  var proposal = [];
  $("aiGo").addEventListener("click", function(){
    var q = $("aiAsk").value.trim(), out = $("aiOut"), btn = this, pg = $("aiScope").value; if (!q) return;
    if (!aiOn) { out.innerHTML = '<p class="st-note">The AI helper is not switched on yet. See the Help tab (one setting in Vercel).</p>'; return; }
    btn.disabled = true; out.innerHTML = '<p class="st-note">Thinking…</p>';
    var ctx = { banner: state.banner || null,
      books: catalog.books.map(function(b){ var f = {}; Object.keys(b.formats || {}).forEach(function(k){ f[k] = { status: eff(b, "formats." + k + ".status"), INR: eff(b, "formats." + k + ".price.INR"), USD: eff(b, "formats." + k + ".price.USD") }; }); return { id: b.id, title: eff(b, "title"), status: eff(b, "status"), formats: f }; }),
      packages: packages.map(function(p){ return { id: p.id, no: p.no, name: pkgEff(p, "name"), price: pkgEff(p, "price"), delivery: pkgEff(p, "delivery"), market: pkgEff(p, "market"), lead: pkgEff(p, "lead"), features: pkgEff(p, "features"), popular: !!pkgEff(p, "popular") }; }) };
    var pageP = pg ? Promise.all([fetch(pg, { cache: "no-store" }).then(function(r){ return r.text(); }), fetch(API + "?page=" + pg + "&fresh=1").then(function(r){ return r.json(); })]).then(function(r){
      var doc = new DOMParser().parseFromString(r[0], "text/html"), t = (r[1] && r[1].text) || {};
      ctx.page = { file: pg, items: window.VS_CMS.extract(doc).map(function(it){ return { key: it.key, tag: it.el.tagName.toLowerCase(), text: t[it.key] ? t[it.key].replace(/<[^>]+>/g, "") : it.text, html: t[it.key] || it.html }; }).slice(0, 400),
        images: window.VS_CMS.images(doc).map(function(it){ return { src: it.src, alt: it.alt }; }) };
      ctx._lookup = ctx.page.items;
    }) : Promise.resolve();
    pageP.then(function(){ var look = ctx._lookup; delete ctx._lookup; return post({ action: "ai", instruction: q, context: ctx }).then(function(j){ return [j, look]; }); }).then(function(r){
      var j = r[0], look = r[1] || []; proposal = j.ops;
      out.innerHTML = '<p><b>' + esc(j.summary) + '</b></p>' + (j.ops.length ? j.ops.map(function(o, i){
        var before = "", after = "";
        if (o.t === "text") { var it = look.find(function(x){ return x.key === o.key; }); before = it ? it.text : ""; after = String(o.html).replace(/<[^>]+>/g, ""); }
        else if (o.t === "book") { var b = catalog.books.find(function(x){ return x.id === o.id; }); before = b ? eff(b, o.field) : ""; after = o.value; o.label = (b ? b.title : o.id) + " · " + o.field; }
        else if (o.t === "pkg") { var p = packages.find(function(x){ return x.id === o.id; }); before = p ? pkgEff(p, o.field) : ""; after = o.value; o.label = (p ? "Package " + p.no + " " + p.name : o.id) + " · " + o.field; }
        else if (o.t === "banner") { before = state.banner ? state.banner.text : "(no banner)"; after = o.value ? o.value.text + (o.value.cta ? " [" + o.value.cta + " → " + o.value.link + "]" : "") : "(remove banner)"; o.label = "Banner"; }
        else if (o.t === "img") { after = o.url; }
        o.label = o.label || (o.t + " on " + (o.page || ""));
        return '<label class="st-prop"><input type="checkbox" data-i="' + i + '" checked><div><b>' + esc(o.label) + '</b><small>Before: ' + esc(Array.isArray(before) ? before.join(" · ") : before) + '</small><span>After: ' + esc(Array.isArray(after) ? after.join(" · ") : after) + '</span></div></label>';
      }).join("") + '<div class="cms-row"><button class="cms-btn go" id="aiAdd">Add ticked changes</button>' + (pg ? '<a class="cms-btn" href="' + pg + '?edit=1" target="_blank" rel="noopener">Open the page to see it</a>' : '') + '</div>' : '<p class="st-note">No changes proposed.</p>');
      var add = $("aiAdd"); if (add) add.onclick = function(){
        out.querySelectorAll("[data-i]").forEach(function(c){ if (!c.checked) return; var o = proposal[+c.getAttribute("data-i")];
          var k = o.t === "text" ? "text:" + o.page + ":" + o.key : o.t === "img" ? "img:" + o.page + ":" + o.src : o.t === "banner" ? "banner" : o.t + ":" + o.id + ":" + o.field; addOp(k, o); });
        toast("Added. Review and tap Publish below."); out.innerHTML = "";
      };
    }).catch(function(er){ out.innerHTML = '<p class="st-note">' + esc(why(er)) + '</p>'; }).then(function(){ btn.disabled = false; });
  });

  // ---------- approvals
  function opText(o){ return o.label || (o.t === "text" ? "Text on " + o.page : o.t === "img" ? "Picture on " + o.page : o.t === "banner" ? "Banner" : o.t + " " + o.id + " · " + o.field); }
  function loadDrafts(){
    $("stDrafts").innerHTML = '<p class="st-note">Loading…</p>';
    post({ action: "drafts" }).then(function(j){
      var pend = j.items.filter(function(d){ return d.status === "pending"; }).length; $("apCount").textContent = pend ? " (" + pend + ")" : "";
      $("stDrafts").innerHTML = j.items.length ? j.items.map(function(d){
        return '<div class="st-card"><div class="st-head"><b>' + esc(d.note || "Changes") + '</b><span class="st-pill ' + d.status + '">' + ({ pending: "Waiting", published: "Published", rejected: "Rejected" }[d.status] || d.status) + '</span></div><small>By ' + esc(d.by) + ' · ' + when(d.at) + (d.reason ? ' · Reason: ' + esc(d.reason) : '') + '</small>' +
          '<ul>' + d.ops.map(function(o){ return '<li>' + esc(opText(o)) + (o.t === "text" && o.html ? ': <em>' + esc(String(o.html).replace(/<[^>]+>/g, "").slice(0, 160)) + '</em>' : '') + '</li>'; }).join("") + '</ul>' +
          (d.status === "pending" && canPub() ? '<div class="cms-row"><button class="cms-btn go" data-pub="' + d.id + '">Approve &amp; publish</button><button class="cms-btn" data-rej="' + d.id + '">Reject</button></div>' : '') + '</div>';
      }).join("") : '<p class="st-note">No drafts yet.</p>';
    }).catch(function(er){ $("stDrafts").innerHTML = '<p class="st-note">' + esc(why(er)) + '</p>'; });
  }
  $("stDrafts").addEventListener("click", function(e){
    var p = e.target.closest("[data-pub]"), r = e.target.closest("[data-rej]");
    if (p) { p.disabled = true; post({ action: "publish", id: p.getAttribute("data-pub") }).then(function(){ toast("Published."); loadDrafts(); refresh(); }).catch(function(er){ toast(why(er)); p.disabled = false; }); }
    if (r) { var why2 = prompt("Reason (the team member sees it):") || ""; post({ action: "reject", id: r.getAttribute("data-rej"), reason: why2 }).then(loadDrafts).catch(function(er){ toast(why(er)); }); }
  });

  // ---------- history
  function loadHistory(){
    $("stHistory").innerHTML = '<p class="st-note">Loading…</p>';
    post({ action: "history" }).then(function(j){
      $("stHistory").innerHTML = j.items.length ? j.items.map(function(v){
        return '<div class="st-card"><div class="st-head"><b>' + esc(v.note || "Changes") + '</b><small>' + when(v.at) + ' · ' + esc(v.by) + '</small></div><ul>' + v.ops.slice(0, 12).map(function(o){ return '<li>' + esc(opText(o)) + '</li>'; }).join("") + (v.ops.length > 12 ? '<li>… and ' + (v.ops.length - 12) + ' more</li>' : '') + '</ul>' +
          (canPub() ? '<div class="cms-row"><button class="cms-btn" data-undo="' + v.id + '">Undo these changes</button></div>' : '') + '</div>';
      }).join("") : '<p class="st-note">Nothing published from the Studio yet.</p>';
    }).catch(function(er){ $("stHistory").innerHTML = '<p class="st-note">' + esc(why(er)) + '</p>'; });
  }
  $("stHistory").addEventListener("click", function(e){ var u = e.target.closest("[data-undo]"); if (!u || !confirm("Undo these changes? The site goes back to how it was before them.")) return;
    u.disabled = true; post({ action: "undo", id: u.getAttribute("data-undo") }).then(function(){ toast("Undone."); loadHistory(); refresh(); }).catch(function(er){ toast(why(er)); u.disabled = false; }); });

  // ---------- safety: restore points, Factory Reset, error reports
  function loadSafety(){
    $("frBox").hidden = !me || me.role !== "owner";
    post({ action: "snapshots" }).then(function(j){
      var items = j.items.slice().sort(function(a, b){ return (b.pinned - a.pinned) || (b.at - a.at); });
      $("stSnaps").innerHTML = items.length ? items.map(function(m){
        return '<div class="st-snap"><div><b>' + (m.pinned ? '<span class="pin">★</span> ' : '') + esc(m.name) + '</b><small>' + when(m.at) + ' · ' + esc(m.by) + ' · ' + m.edits + ' Studio edit' + (m.edits === 1 ? '' : 's') + ' in this state' + (m.edits === 0 ? ' (same as the website files)' : '') + '</small></div>' +
          (canPub() ? '<button class="cms-btn" data-restore="' + m.id + '">Restore</button>' : '') + (m.pinned && me.role === "owner" ? '<button class="cms-btn" data-unpin="' + m.id + '" title="Delete this restore point">✕</button>' : '') + '</div>';
      }).join("") : '<p class="st-note">No restore points yet. One is saved automatically before your first publish.</p>';
      $("stErrors").innerHTML = j.errors.length ? j.errors.map(function(e){ return '<div class="st-err"><b>' + esc(e.msg) + '</b><small>' + when(e.at) + ' · ' + esc(e.page) + (e.src ? ' · ' + esc(e.src) : '') + ' · Studio version ' + e.v + '</small></div>'; }).join("") : '<p class="st-note">No errors reported. 👍</p>';
    }).catch(function(er){ $("stSnaps").innerHTML = '<p class="st-note">' + esc(why(er)) + '</p>'; });
  }
  $("snSave").addEventListener("click", function(){ var b = this; b.disabled = true;
    post({ action: "snapshot-save", name: $("snName").value }).then(function(){ $("snName").value = ""; toast("Saved as a best working state."); loadSafety(); }).catch(function(er){ toast(why(er)); }).then(function(){ b.disabled = false; }); });
  $("stSnaps").addEventListener("click", function(e){
    var r = e.target.closest("[data-restore]"), u = e.target.closest("[data-unpin]");
    if (r) { if (!confirm("Restore the website to this point? Everything changed in the Studio after it is reverted (you can undo this).")) return;
      r.disabled = true; post({ action: "restore", id: r.getAttribute("data-restore"), reason: prompt("What went wrong? (optional, goes into the email report)") || "" })
        .then(function(j){ toast("Restored: " + j.reverted + " change(s) reverted." + (j.emailed ? " Report emailed." : "")); loadSafety(); refresh(); }).catch(function(er){ toast(why(er)); r.disabled = false; }); }
    if (u && confirm("Delete this restore point?")) post({ action: "snapshot-unpin", id: u.getAttribute("data-unpin") }).then(loadSafety).catch(function(er){ toast(why(er)); });
  });
  $("frConfirm").addEventListener("input", function(){ $("frGo").disabled = this.value.trim() !== "RESET"; });
  $("frGo").addEventListener("click", function(){
    if (!confirm("Factory Reset: remove EVERY Studio change and show the website exactly as its files are?")) return;
    var b = this; b.disabled = true; $("frMsg").textContent = "Resetting…";
    post({ action: "factory-reset", confirm: $("frConfirm").value.trim(), reason: $("frWhy").value }).then(function(j){
      $("frMsg").textContent = "Done. " + j.reverted + " change(s) removed; the website is back to its original state." + (j.emailed ? " A report was emailed to you." : " (The email report could not be sent.)");
      $("frConfirm").value = ""; $("frWhy").value = ""; tray = {}; drawTray(); loadSafety(); refresh();
    }).catch(function(er){ $("frMsg").textContent = why(er); b.disabled = false; });
  });

  // ---------- team
  function loadTeam(){
    if (!me || me.role !== "owner") { $("stTeam").innerHTML = '<p class="st-note">Only the owner manages the team.</p>' + (me && me.u !== "owner" ? '<form id="pwForm" class="st-grid" style="max-width:420px;"><label class="st-f"><span>Change my password</span><input type="password" id="pwNew" minlength="8" autocomplete="new-password"></label><button class="cms-btn go">Save password</button></form>' : ''); var pf2 = $("pwForm"); if (pf2) pf2.onsubmit = function(e){ e.preventDefault(); post({ action: "password", pass: $("pwNew").value }).then(function(){ toast("Password changed."); $("pwNew").value = ""; }).catch(function(er){ toast(why(er)); }); }; return; }
    post({ action: "team-list" }).then(function(j){
      $("stTeamList").innerHTML = j.items.length ? j.items.map(function(u){ return '<div class="st-row"><div><b>' + esc(u.name) + '</b><small>' + esc(u.u) + ' · ' + (u.role === "publisher" ? "Publisher (can publish and approve)" : "Editor (changes need your approval)") + '</small></div><button class="cms-btn" data-pw="' + esc(u.u) + '">New password</button><button class="cms-btn" data-rm="' + esc(u.u) + '">Remove</button></div>'; }).join("") : '<p class="st-note">No team members yet.</p>';
    }).catch(function(er){ $("stTeamList").innerHTML = '<p class="st-note">' + esc(why(er)) + '</p>'; });
  }
  $("tmForm").addEventListener("submit", function(e){ e.preventDefault();
    post({ action: "team-add", user: $("tmUser").value, name: $("tmName").value, role: $("tmRole").value, pass: $("tmPass").value })
      .then(function(){ toast("Team member added. Share the username and password with them privately."); $("tmForm").reset(); loadTeam(); }).catch(function(er){ toast(why(er)); }); });
  $("stTeamList").addEventListener("click", function(e){
    var rm = e.target.closest("[data-rm]"), pw = e.target.closest("[data-pw]");
    if (rm && confirm("Remove " + rm.getAttribute("data-rm") + "? They are signed out at once.")) post({ action: "team-remove", user: rm.getAttribute("data-rm") }).then(loadTeam).catch(function(er){ toast(why(er)); });
    if (pw) { var p = prompt("New password for " + pw.getAttribute("data-pw") + " (at least 8 characters):"); if (p) post({ action: "team-pass", user: pw.getAttribute("data-pw"), pass: p }).then(function(){ toast("Password changed."); }).catch(function(er){ toast(why(er)); }); }
  });

  // ---------- start
  function boot(){
    if (!tok) return showLogin("");
    post({ action: "me" }).then(function(j){
      me = j.me; aiOn = !!j.ai; $("stLogin").hidden = true; $("stApp").hidden = false;
      $("stWho").innerHTML = 'Signed in as <b>' + esc(me.name) + '</b> · ' + ({ owner: "Owner", publisher: "Publisher", editor: "Editor" }[me.role]);
      $("aiState").textContent = aiOn ? "AI helper: on" : "AI helper: off (see Help)";
      document.querySelector('[data-tab="team"]').hidden = false;
      var od = document.querySelector('a[href="admin.html"]'); if (od) od.hidden = me.role !== "owner";
      drawTray();
      return refresh().then(function(){ var h = location.hash.slice(1); tab(/^(ai|pages|books|demos|banner|approvals|history|safety|team|help)$/.test(h) ? h : "ai"); if (canPub()) post({ action: "drafts" }).then(function(d){ var n = d.items.filter(function(x){ return x.status === "pending"; }).length; $("apCount").textContent = n ? " (" + n + ")" : ""; }).catch(function(){}); });
    }).catch(function(er){ tok = ""; try { localStorage.removeItem("vs_cms_tok"); } catch (e) {} showLogin(er.reason === "signed-out" ? "" : why(er)); });
  }
  window.addEventListener("beforeunload", function(e){ if (Object.keys(tray).length) { e.preventDefault(); e.returnValue = ""; } });
  boot();
})();
