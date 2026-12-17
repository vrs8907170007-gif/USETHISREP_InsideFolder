/* Site Studio on-page editor (v73). Loaded by js/cms.js when a signed-in owner opens any page with ?edit=1.
   Click a heading, paragraph, button or picture to change it; or ask the AI. Changes stay private until published
   (editors' changes go to the owner for approval). Works with mouse or touch. */
(function(){
  "use strict";
  var C = window.VS_CMS; if (!C || window.__cmsEdit) return; window.__cmsEdit = 1;
  var API = "/api/cms", tok = ""; try { tok = localStorage.getItem("vs_cms_tok") || ""; } catch (e) {}
  var page = C.page, me = null, aiOn = false, pending = {}, staticKeys = new Set(), staticSrcs = new Set(), current = null;
  function post(b){ b.tok = tok; return fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) }).then(function(r){ return r.json().then(function(j){ if (!j.ok) { var e = new Error(j.reason || "error"); e.reason = j.reason; throw e; } return j; }); }); }
  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return { "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]; }); }
  var WHY = { "signed-out": "Your Studio sign-in has expired. Please sign in again in Site Studio.", "needs-approval": "Your changes need the owner's approval.", "ai-not-configured": "The AI helper is not switched on yet (see Site Studio → Help).", "image": "That picture is too large or not a JPG/PNG/WebP.", "no-changes": "There are no changes to save." };
  function why(e){ return WHY[e && e.reason] || "Something went wrong (" + ((e && e.reason) || "network") + "). Please try again."; }

  var css = [
    ".cms-ui{ font-family:var(--font-body); color:var(--ivory); }",
    "body.cms-on [data-cms-ok]{ outline:1.5px dashed color-mix(in srgb, var(--gold) 55%, transparent); outline-offset:3px; cursor:text; border-radius:3px; }",
    "body.cms-on [data-cms-ok]:hover{ outline:2px solid var(--gold); background:color-mix(in srgb, var(--gold) 7%, transparent); }",
    "body.cms-on [data-cms-changed]{ outline:2px solid var(--emerald) !important; box-shadow:0 0 0 5px color-mix(in srgb, var(--emerald) 18%, transparent); }",
    "body.cms-on [data-cms-editing]{ outline:2px solid var(--gold) !important; background:color-mix(in srgb, var(--stage-2) 70%, transparent); cursor:text; }",
    "body.cms-on img[data-cms-ok]{ cursor:pointer; }",
    "body.cms-on{ padding-bottom:84px; }",
    ".cms-bar{ position:fixed; left:12px; right:12px; bottom:12px; z-index:400; display:flex; align-items:center; gap:10px; flex-wrap:wrap; padding:10px 12px; border-radius:16px; border:1px solid color-mix(in srgb, var(--gold) 50%, transparent); background:color-mix(in srgb, var(--stage-2) 92%, transparent); -webkit-backdrop-filter:blur(12px); backdrop-filter:blur(12px); box-shadow:0 18px 50px rgba(0,0,0,.5); }",
    ".cms-bar .who{ font-size:12.5px; color:var(--ivory-dim); flex:1 1 180px; }",
    ".cms-bar .who b{ color:var(--gold); }",
    ".cms-btn{ padding:9px 14px; border-radius:999px; border:1px solid var(--line); background:rgba(255,255,255,.05); color:var(--ivory); font:700 12.5px var(--font-body); cursor:pointer; white-space:nowrap; }",
    ".cms-btn.go{ background:var(--gold); color:#0B0D12; border-color:var(--gold); }",
    ".cms-btn.ai{ background:linear-gradient(135deg, var(--violet), var(--flame)); color:#fff; border:none; }",
    ".cms-btn:disabled{ opacity:.45; cursor:default; }",
    ".cms-tools{ position:absolute; z-index:410; display:flex; gap:4px; padding:5px; border-radius:12px; background:var(--stage-2); border:1px solid var(--gold); box-shadow:0 10px 30px rgba(0,0,0,.5); }",
    ".cms-tools button{ min-width:34px; height:32px; padding:0 9px; border-radius:8px; border:1px solid var(--line); background:transparent; color:var(--ivory); font:700 13px var(--font-body); cursor:pointer; }",
    ".cms-tools button.go{ background:var(--gold); color:#0B0D12; border-color:var(--gold); }",
    ".cms-sheet{ position:fixed; z-index:420; right:12px; bottom:84px; width:min(440px, calc(100vw - 24px)); max-height:min(72vh, 640px); overflow:auto; padding:18px; border-radius:18px; border:1px solid var(--line); background:color-mix(in srgb, var(--stage-2) 96%, transparent); -webkit-backdrop-filter:blur(14px); backdrop-filter:blur(14px); box-shadow:0 24px 70px rgba(0,0,0,.6); }",
    ".cms-sheet h3{ font-family:var(--font-display); font-size:20px; margin:0 0 6px; }",
    ".cms-sheet p{ font-size:13px; color:var(--ivory-dim); margin:0 0 10px; }",
    ".cms-sheet textarea, .cms-sheet input{ width:100%; padding:11px 12px; border-radius:10px; border:1px solid var(--line); background:rgba(255,255,255,.04); color:var(--ivory); font:14px var(--font-body); }",
    ".cms-sheet textarea{ min-height:96px; resize:vertical; }",
    ".cms-row{ display:flex; gap:8px; align-items:center; flex-wrap:wrap; margin-top:10px; }",
    ".cms-chg{ display:flex; gap:10px; align-items:flex-start; padding:9px 0; border-bottom:1px solid var(--line); font-size:13px; }",
    ".cms-chg div{ flex:1; } .cms-chg small{ display:block; color:var(--ivory-dim); }",
    ".cms-chg button{ border:none; background:none; color:var(--ivory-dim); cursor:pointer; font-size:16px; }",
    ".cms-toast{ position:fixed; left:50%; top:18px; transform:translateX(-50%); z-index:430; padding:10px 16px; border-radius:12px; background:var(--stage-2); border:1px solid var(--gold); font:600 13.5px var(--font-body); color:var(--ivory); box-shadow:0 12px 40px rgba(0,0,0,.5); }",
    "@media (max-width:640px){ .cms-bar .who{ flex-basis:100%; } .cms-btn{ padding:9px 12px; } }"
  ].join("\n");
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  function toast(t){ var d = document.createElement("div"); d.className = "cms-toast cms-ui"; d.textContent = t; document.body.appendChild(d); setTimeout(function(){ d.remove(); }, 3600); }
  var bar = document.createElement("div"); bar.className = "cms-bar cms-ui";
  document.body.appendChild(bar); document.body.classList.add("cms-on");

  function count(){ return Object.keys(pending).length; }
  function drawBar(){
    var n = count(), pub = me && (me.role === "owner" || me.role === "publisher");
    bar.innerHTML = '<div class="who">✏️ Editing <b>' + esc(page) + '</b> · ' + (me ? esc(me.name) : "") + ' · ' + (n ? '<b>' + n + ' change' + (n > 1 ? "s" : "") + '</b> not published yet' : 'tap any outlined text or picture') + '</div>' +
      '<button class="cms-btn ai" data-a="ai">✨ Ask AI</button>' +
      '<button class="cms-btn" data-a="list"' + (n ? '' : ' disabled') + '>Review (' + n + ')</button>' +
      (pub ? '<button class="cms-btn go" data-a="publish"' + (n ? '' : ' disabled') + '>Publish</button><button class="cms-btn" data-a="draft"' + (n ? '' : ' disabled') + '>Save draft</button>'
           : '<button class="cms-btn go" data-a="draft"' + (n ? '' : ' disabled') + '>Send for approval</button>') +
      '<button class="cms-btn" data-a="exit">Exit</button>';
  }
  bar.addEventListener("click", function(e){
    var a = e.target.closest("[data-a]"); if (!a || a.disabled) return;
    var act = a.getAttribute("data-a");
    if (act === "ai") return sheetAI();
    if (act === "list") return sheetList();
    if (act === "exit") { if (count() && !confirm("Leave without publishing your " + count() + " change(s)?")) return; location.href = location.pathname + location.hash; return; }
    if (act === "publish" || act === "draft") return send(act);
  });

  // ---- which blocks may be edited: only those in the page's own HTML (not ones drawn by scripts)
  function scan(){
    return fetch(location.pathname, { cache: "no-store" }).then(function(r){ return r.text(); }).then(function(html){
      var doc = new DOMParser().parseFromString(html, "text/html");
      C.extract(doc).forEach(function(it){ staticKeys.add(it.key); });
      C.images(doc).forEach(function(it){ staticSrcs.add(it.src); });
    }).catch(function(){}).then(function(){
      document.querySelectorAll("[data-cms-key]").forEach(function(el){ if (staticKeys.has(el.getAttribute("data-cms-key"))) el.setAttribute("data-cms-ok", ""); });
      C.images(document).forEach(function(it){ if (staticSrcs.has(it.src)) it.el.setAttribute("data-cms-ok", ""); });
    });
  }
  function orig(el){ return el.getAttribute("data-cms-orig") || C.norm(el.innerHTML); }
  function labelOf(el){ return (el.getAttribute("data-cms-label") || C.norm(el.textContent)).slice(0, 70); }

  // ---- text editing
  var tools = null;
  function closeTools(save){
    if (!current) return;
    var el = current; current = null;
    el.removeAttribute("contenteditable"); el.removeAttribute("data-cms-editing");
    if (tools) { tools.remove(); tools = null; }
    if (save) record(el);
  }
  function record(el){
    var key = el.getAttribute("data-cms-key"), html = C.norm(el.innerHTML), was = el.getAttribute("data-cms-start");
    if (html === was) return;
    if (!el.hasAttribute("data-cms-label")) el.setAttribute("data-cms-label", labelOf(el));
    pending["text:" + key] = { t: "text", page: page, key: key, html: html, label: el.getAttribute("data-cms-label") };
    el.setAttribute("data-cms-changed", ""); drawBar();
  }
  function openTools(el, x, y){
    closeTools(true);
    current = el; el.setAttribute("data-cms-start", C.norm(el.innerHTML));
    if (!el.hasAttribute("data-cms-label")) el.setAttribute("data-cms-label", labelOf(el));
    el.setAttribute("contenteditable", "true"); el.setAttribute("data-cms-editing", ""); el.focus();
    try {   // put the cursor where the owner tapped
      var r0 = document.caretRangeFromPoint ? document.caretRangeFromPoint(x, y) : null;
      if (!r0 && document.caretPositionFromPoint) { var cp = document.caretPositionFromPoint(x, y); if (cp) { r0 = document.createRange(); r0.setStart(cp.offsetNode, cp.offset); } }
      if (r0 && el.contains(r0.startContainer)) { var sel = getSelection(); sel.removeAllRanges(); sel.addRange(r0); }
    } catch (e) {}
    tools = document.createElement("div"); tools.className = "cms-tools cms-ui";
    tools.innerHTML = '<button data-t="b" title="Bold"><b>B</b></button><button data-t="i" title="Italic"><i>I</i></button><button data-t="a" title="Link">🔗</button><button data-t="r" title="Back to the original wording">↺</button><button data-t="x" title="Cancel">✕</button><button class="go" data-t="ok">Done</button>';
    document.body.appendChild(tools);
    var r = el.getBoundingClientRect();
    tools.style.top = Math.max(8, r.top + scrollY - 46) + "px"; tools.style.left = Math.max(8, Math.min(r.left + scrollX, scrollX + innerWidth - 290)) + "px";
    tools.addEventListener("mousedown", function(e){ e.preventDefault(); });
    tools.addEventListener("click", function(e){
      var b = e.target.closest("[data-t]"); if (!b) return; var t = b.getAttribute("data-t");
      if (t === "b") document.execCommand("bold"); else if (t === "i") document.execCommand("italic");
      else if (t === "a") { var u = prompt("Link address (for example bookstore.html or https://…)"); if (u) document.execCommand("createLink", false, u); }
      else if (t === "r") { el.innerHTML = orig(el); pending["text:" + el.getAttribute("data-cms-key")] = { t: "text", page: page, key: el.getAttribute("data-cms-key"), html: null, label: labelOf(el) + " (back to original)" }; el.setAttribute("data-cms-changed", ""); closeTools(false); drawBar(); }
      else if (t === "x") { el.innerHTML = el.getAttribute("data-cms-start"); closeTools(false); }
      else closeTools(true);
    });
  }
  document.addEventListener("click", function(e){
    if (e.target.closest(".cms-ui")) return;
    var el = e.target.closest("[data-cms-ok]");
    if (current && (!el || el !== current)) closeTools(true);
    if (!el) return;
    e.preventDefault(); e.stopPropagation();
    if (el.tagName === "IMG") return pickImage(el);
    if (el !== current) openTools(el, e.clientX, e.clientY);
  }, true);
  document.addEventListener("keydown", function(e){ if (current && e.key === "Escape") { current.innerHTML = current.getAttribute("data-cms-start"); closeTools(false); } if (current && e.key === "Enter" && !e.shiftKey && /^(H\d|A|BUTTON|LABEL|SUMMARY|TH|TD|DT)$/.test(current.tagName)) { e.preventDefault(); closeTools(true); } });

  // ---- pictures
  function compress(file){
    return new Promise(function(res, rej){
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function(){
        var w = img.naturalWidth, h = img.naturalHeight, max = 1600, q = 0.86, out = "";
        if (w > max) { h = Math.round(h * max / w); w = max; }
        var c = document.createElement("canvas"), x = c.getContext("2d");
        for (var i = 0; i < 8; i++) { c.width = w; c.height = h; x.drawImage(img, 0, 0, w, h); out = c.toDataURL("image/jpeg", q); if (out.length < 640000) break; q -= 0.08; if (q < 0.5) { w = Math.round(w * 0.8); h = Math.round(h * 0.8); q = 0.8; } }
        URL.revokeObjectURL(url); out.length < 680000 ? res(out) : rej(new Error("image"));
      };
      img.onerror = function(){ rej(new Error("image")); }; img.src = url;
    });
  }
  function pickImage(el){
    var inp = document.createElement("input"); inp.type = "file"; inp.accept = "image/*";
    inp.onchange = function(){
      var f = inp.files && inp.files[0]; if (!f) return; toast("Uploading picture…");
      compress(f).then(function(d){ return post({ action: "upload", data: d }); }).then(function(j){
        var src = el.getAttribute("data-cms-src") || el.getAttribute("src"); el.src = j.url; el.removeAttribute("srcset"); el.setAttribute("data-cms-changed", "");
        pending["img:" + src] = { t: "img", page: page, src: src, url: j.url, label: "Picture: " + (el.getAttribute("alt") || src.split("/").pop()) };
        drawBar(); toast("Picture ready. Publish to make it live.");
      }).catch(function(er){ toast(why(er)); });
    };
    inp.click();
  }

  // ---- AI helper
  var sheet = null;
  function closeSheet(){ if (sheet) { sheet.remove(); sheet = null; } }
  function sheetAI(){
    closeSheet(); closeTools(true);
    sheet = document.createElement("div"); sheet.className = "cms-sheet cms-ui";
    var mic = !!(window.SpeechRecognition || window.webkitSpeechRecognition);
    sheet.innerHTML = '<h3>✨ Ask the AI</h3><p>Say what to change on this page, in English or Hindi. For example: “make the heading more exciting”, “change the Diwali offer to 30% off”, or “add a banner: new book out now, link to the bookstore”. You will see the changes before anything is published.</p>' +
      '<textarea id="cmsAsk" placeholder="What should change?"></textarea><div class="cms-row"><button class="cms-btn ai" id="cmsGo">Draft the changes</button>' + (mic ? '<button class="cms-btn" id="cmsMic">🎤 Speak</button>' : '') + '<button class="cms-btn" id="cmsClose">Close</button></div><div id="cmsOut" style="margin-top:12px;"></div>';
    document.body.appendChild(sheet);
    if (!aiOn) sheet.querySelector("#cmsOut").innerHTML = '<p>The AI helper is not switched on yet. You can still edit by tapping the text. (Site Studio → Help explains how to switch it on.)</p>';
    sheet.querySelector("#cmsClose").onclick = closeSheet;
    if (mic) sheet.querySelector("#cmsMic").onclick = function(){
      var R = window.SpeechRecognition || window.webkitSpeechRecognition, r = new R(); r.lang = "en-IN"; r.interimResults = false;
      var b = this; b.textContent = "🎤 Listening…"; r.onresult = function(ev){ sheet.querySelector("#cmsAsk").value += (sheet.querySelector("#cmsAsk").value ? " " : "") + ev.results[0][0].transcript; };
      r.onend = function(){ b.textContent = "🎤 Speak"; }; r.start();
    };
    sheet.querySelector("#cmsGo").onclick = function(){
      var q = sheet.querySelector("#cmsAsk").value.trim(), out = sheet.querySelector("#cmsOut"), btn = this; if (!q) return;
      btn.disabled = true; out.innerHTML = "<p>Thinking…</p>";
      context().then(function(ctx){ return post({ action: "ai", instruction: q, context: ctx }); }).then(function(j){
        var n = 0;
        j.ops.forEach(function(o){
          if (o.t === "text") { var el = document.querySelector('[data-cms-key="' + o.key + '"]'); if (!el) return; if (!el.hasAttribute("data-cms-label")) el.setAttribute("data-cms-label", labelOf(el)); el.innerHTML = o.html; el.setAttribute("data-cms-changed", ""); o.label = o.label || el.getAttribute("data-cms-label"); pending["text:" + o.key] = o; n++; }
          else if (o.t === "book") { pending["book:" + o.id + ":" + o.field] = Object.assign({ label: "Book " + o.id + " · " + o.field + " → " + o.value }, o); n++; }
          else if (o.t === "pkg") { pending["pkg:" + o.id + ":" + o.field] = Object.assign({ label: "Package " + o.id + " · " + o.field + " → " + (Array.isArray(o.value) ? o.value.length + " lines" : o.value) }, o); n++; }
          else if (o.t === "banner") { pending["banner"] = Object.assign({ label: "Banner: " + (o.value ? C.norm(o.value.text).replace(/<[^>]+>/g, "").slice(0, 60) : "removed") }, o); C.banner(o.value); n++; }
          else if (o.t === "img") { pending["img:" + o.src] = o; n++; }
        });
        drawBar();
        out.innerHTML = '<p><b>' + esc(j.summary || "") + '</b></p><p>' + (n ? n + " change(s) are shown on the page with a green outline. Check them, then tap Publish (or Review to remove any)." : "No changes were made.") + "</p>";
      }).catch(function(er){ out.innerHTML = "<p>" + esc(why(er)) + "</p>"; }).then(function(){ btn.disabled = false; });
    };
  }
  function context(){
    var items = []; document.querySelectorAll("[data-cms-ok]").forEach(function(el){ if (el.tagName !== "IMG") items.push({ key: el.getAttribute("data-cms-key"), tag: el.tagName.toLowerCase(), text: C.norm(el.textContent).slice(0, 300) }); });
    var imgs = C.images(document).filter(function(it){ return it.el.hasAttribute("data-cms-ok"); }).map(function(it){ return { src: it.src, alt: it.alt }; });
    var ctx = { page: { file: page, title: document.title, items: items.slice(0, 400), images: imgs.slice(0, 60) }, banner: C.data().banner || null };
    if (window.LD_PACKAGES) ctx.packages = window.LD_PACKAGES.map(function(p){ return { id: p.id, name: p.name, price: p.price, delivery: p.delivery, market: p.market, lead: p.lead, features: p.features, popular: !!p.popular }; });
    return fetch("catalog.json", { cache: "no-cache" }).then(function(r){ return r.json(); }).then(function(cat){
      C.mergeCatalog(cat);
      ctx.books = cat.books.map(function(b){ var f = {}; Object.keys(b.formats || {}).forEach(function(k){ f[k] = { status: b.formats[k].status, INR: b.formats[k].price && b.formats[k].price.INR, USD: b.formats[k].price && b.formats[k].price.USD }; }); return { id: b.id, title: b.title, status: b.status, formats: f }; });
      return ctx;
    }).catch(function(){ return ctx; });
  }

  // ---- review list
  function sheetList(){
    closeSheet(); closeTools(true);
    sheet = document.createElement("div"); sheet.className = "cms-sheet cms-ui";
    var keys = Object.keys(pending);
    sheet.innerHTML = '<h3>Changes not published yet</h3>' + (keys.length ? keys.map(function(k){ var o = pending[k];
      var what = o.t === "text" ? (o.html == null ? "Back to the original wording" : C.norm(String(o.html).replace(/<[^>]+>/g, "")).slice(0, 140)) : o.t === "img" ? "New picture" : "";
      return '<div class="cms-chg"><div><b>' + esc(o.label || k) + '</b><small>' + esc(what) + '</small></div><button data-k="' + esc(k) + '" title="Remove this change">✕</button></div>'; }).join("") : "<p>No changes.</p>") +
      '<div class="cms-row"><button class="cms-btn" id="cmsClose">Close</button></div>';
    document.body.appendChild(sheet);
    sheet.querySelector("#cmsClose").onclick = closeSheet;
    sheet.addEventListener("click", function(e){
      var b = e.target.closest("[data-k]"); if (!b) return; var k = b.getAttribute("data-k"), o = pending[k]; delete pending[k];
      if (o.t === "text") { var el = document.querySelector('[data-cms-key="' + o.key + '"]'); if (el) { var t = (C.data().text || {})[o.key]; el.innerHTML = t != null ? t : orig(el); el.removeAttribute("data-cms-changed"); } }
      if (o.t === "banner") C.banner(C.data().banner);
      drawBar(); sheetList();
    });
  }

  function send(act){
    closeTools(true);
    var ops = Object.keys(pending).map(function(k){ return pending[k]; });
    var note = act === "draft" ? (prompt("A short note about these changes (optional):") || "") : "";
    post(act === "publish" ? { action: "publish", ops: ops, note: "Edited on " + page } : { action: "save-draft", ops: ops, note: note || ("Edits on " + page) })
      .then(function(){ pending = {}; toast(act === "publish" ? "Published! Visitors see it within a few seconds." : (me.role === "editor" ? "Sent to the owner for approval." : "Saved as a draft in Site Studio.")); setTimeout(function(){ location.reload(); }, 1400); })
      .catch(function(er){ toast(why(er)); });
  }
  window.addEventListener("beforeunload", function(e){ if (count()) { e.preventDefault(); e.returnValue = ""; } });

  post({ action: "me" }).then(function(j){ me = j.me; aiOn = !!j.ai; drawBar(); return scan(); })
    .catch(function(er){ bar.innerHTML = '<div class="who">' + (er && er.reason === "signed-out" ? "Sign in to edit this page (any phone or computer works)." : esc(why(er))) + '</div><a class="cms-btn go" href="studio.html?back=' + encodeURIComponent(page) + '">Sign in</a><a class="cms-btn" href="' + location.pathname + '">Close</a>'; });
})();
