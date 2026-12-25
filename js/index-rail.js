/* v79 — Home page "The Index": the room cards become an auto-scrolling premium rail.
   Hover (or touch / keyboard focus) pauses it. First click flips a card to show its brief;
   a second click opens the page. Works on the existing .card-grid markup, so Site Studio
   text edits still apply. Off in Studio edit mode (?edit=1).
   v83 (owner decision): scrolls for every visitor, also when the device has animations switched off;
   the pause button between the arrows stops it, and that choice is remembered on the device. */
(function(){
  "use strict";
  var grid = document.querySelector(".card-grid");
  if (!grid || /[?&]edit(=|&|$)/.test(location.search)) return;
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  var CSS = [
  ".ir-wrap{ position:relative; margin:0 calc(-1 * var(--ir-bleed, 0px)); }",
  ".ir-rail{ display:flex; gap:22px; overflow-x:auto; overflow-y:visible; padding:18px 4px 30px; scrollbar-width:none; -webkit-mask-image:linear-gradient(90deg, transparent, #000 6%, #000 94%, transparent); mask-image:linear-gradient(90deg, transparent, #000 6%, #000 94%, transparent); }",
  ".ir-rail::-webkit-scrollbar{ display:none; }",
  ".ir-rail .ocard{ flex:0 0 300px; height:400px; padding:0; overflow:visible; background:none; border:0; box-shadow:none; perspective:1400px; cursor:pointer; opacity:1 !important; transform:none !important; }",
  ".ir-in{ position:relative; width:100%; height:100%; transform-style:preserve-3d; transition:transform .75s cubic-bezier(.2,.8,.2,1); }",
  ".ir-rail .ocard.flip .ir-in{ transform:rotateY(180deg); }",
  ".ir-face{ position:absolute; inset:0; border-radius:20px; overflow:hidden; -webkit-backface-visibility:hidden; backface-visibility:hidden; border:1px solid color-mix(in srgb, var(--gold) 38%, var(--line)); background:var(--stage-2); box-shadow:0 18px 48px rgba(0,0,0,.42); transition:box-shadow .3s ease, border-color .3s ease, transform .3s ease; }",
  ".ir-rail .ocard:hover .ir-face, .ir-rail .ocard:focus-within .ir-face{ border-color:var(--gold); box-shadow:0 22px 60px rgba(0,0,0,.5), 0 0 40px var(--gold-glow); }",
  ".ir-rail .ocard.emerald .ir-face{ border-color:color-mix(in srgb, var(--emerald) 45%, var(--line)); }",
  ".ir-rail .ocard.flame .ir-face{ border-color:color-mix(in srgb, var(--flame) 45%, var(--line)); }",
  ".ir-rail .ocard.violet .ir-face{ border-color:color-mix(in srgb, var(--violet) 45%, var(--line)); }",
  /* front: the picture, full height, title over a dark fade */
  ".ir-front .ocard-video{ position:absolute; inset:0; height:auto; aspect-ratio:auto; border-radius:0; }",
  ".ir-front .ocard-video::after{ background:linear-gradient(180deg, rgba(11,13,18,.05) 30%, rgba(11,13,18,.92) 82%); }",
  ".ir-front .ocard-video .clip-label{ display:none; }",
  ".ir-front .ocard-glyph{ font-size:64px; bottom:90px; }",
  ".ir-cap{ position:absolute; left:0; right:0; bottom:0; z-index:3; padding:20px 22px 20px; pointer-events:none; }",
  ".ir-cap .eyebrow{ margin:0; }",
  ".ir-cap h3{ font-size:26px; margin:8px 0 10px; color:var(--ivory); }",
  ".ir-hint{ display:inline-flex; align-items:center; gap:6px; font:700 10.5px var(--font-body); letter-spacing:.16em; text-transform:uppercase; color:var(--gold); border:1px solid color-mix(in srgb, var(--gold) 45%, transparent); border-radius:999px; padding:5px 10px; background:rgba(11,13,18,.45); }",
  ".ir-num{ position:absolute; top:14px; right:16px; z-index:3; font:700 13px var(--font-display); color:var(--gold); background:rgba(11,13,18,.55); border:1px solid color-mix(in srgb, var(--gold) 40%, transparent); border-radius:999px; padding:4px 10px; }",
  /* back: the brief and the way in */
  ".ir-back{ transform:rotateY(180deg); display:flex; flex-direction:column; padding:26px 24px 22px; background:radial-gradient(120% 90% at 0% 0%, color-mix(in srgb, var(--gold) 16%, var(--stage-2)), var(--stage-2) 62%); }",
  ".ir-back .ocard-body{ padding:0; display:flex; flex-direction:column; flex:1; }",
  ".ir-back .ocard-body h3{ font-size:26px; margin-top:10px; }",
  ".ir-back .ocard-body p{ font-size:15px; line-height:1.6; margin-top:12px; color:var(--ivory); opacity:.86; }",
  ".ir-back .ocard-body .go{ margin-top:auto; align-self:flex-start; padding:11px 18px; border-radius:999px; background:var(--gold); color:var(--stage); font-size:13px; }",
  ".ir-back .ir-again{ margin-top:12px; font-size:13px; font-weight:600; color:var(--gold); }",
  ".ir-ctl{ display:flex; justify-content:center; gap:10px; margin-top:4px; }",
  ".ir-ctl button{ width:42px; height:42px; border-radius:50%; border:1px solid var(--line); background:transparent; color:var(--ivory); font-size:18px; cursor:pointer; }",
  ".ir-ctl button:hover{ border-color:var(--gold); color:var(--gold); }",
  "@media (max-width:620px){ .ir-rail .ocard{ flex-basis:78vw; height:390px; } .ir-rail{ gap:16px; } }"
  ].join("\n");

  function start(){
    var cards = [].slice.call(grid.querySelectorAll(":scope > article.ocard"));
    if (cards.length < 3) return;
    var st = document.createElement("style"); st.id = "irCss"; st.textContent = CSS; document.head.appendChild(st);

    cards.forEach(function(a, i){
      var video = a.querySelector(".ocard-video"), body = a.querySelector(".ocard-body");
      if (!video || !body) return;
      var eb = body.querySelector(".eyebrow"), h3 = body.querySelector("h3");
      var link = body.querySelector("a.go") || video;
      a.setAttribute("data-href", link.getAttribute("href")); if (link.getAttribute("target") === "_blank") a.setAttribute("data-ext", "1");
      var inner = document.createElement("div"); inner.className = "ir-in";
      var front = document.createElement("div"); front.className = "ir-face ir-front";
      var back = document.createElement("div"); back.className = "ir-face ir-back";
      front.appendChild(video);
      var cap = document.createElement("div"); cap.className = "ir-cap";
      cap.innerHTML = '<div class="eyebrow"></div><h3></h3><span class="ir-hint">Click for the brief ↻</span>';
      cap.querySelector(".eyebrow").textContent = eb ? eb.textContent : "";
      cap.querySelector("h3").textContent = h3 ? h3.textContent : "";
      front.appendChild(cap);
      var num = document.createElement("span"); num.className = "ir-num"; num.textContent = String(i + 1).padStart(2, "0"); front.appendChild(num);
      back.appendChild(body);
      var again = document.createElement("div"); again.className = "ir-again"; again.textContent = "Click again for details"; body.appendChild(again);
      inner.appendChild(front); inner.appendChild(back); a.appendChild(inner);
      a.setAttribute("tabindex", "0"); a.setAttribute("role", "button");
      a.setAttribute("aria-label", (h3 ? h3.textContent : "Page") + ": flip for a brief, then open");
      a.classList.remove("reveal");
    });

    // the rail, plus one copy of the cards so it loops without a gap
    var wrap = document.createElement("div"); wrap.className = "ir-wrap";
    grid.parentNode.insertBefore(wrap, grid); wrap.appendChild(grid);
    grid.classList.add("ir-rail"); grid.setAttribute("aria-label", "Pages on this site");
    cards.forEach(function(a){
      var c = a.cloneNode(true); c.setAttribute("aria-hidden", "true"); c.setAttribute("tabindex", "-1"); c.classList.add("ir-clone");
      c.querySelectorAll("a").forEach(function(l){ l.setAttribute("tabindex", "-1"); });
      grid.appendChild(c);
    });
    var ctl = document.createElement("div"); ctl.className = "ir-ctl";
    ctl.innerHTML = '<button type="button" data-step="-1" aria-label="Previous pages">‹</button><button type="button" data-pause aria-label="Pause the moving row"></button><button type="button" data-step="1" aria-label="Next pages">›</button>';
    wrap.appendChild(ctl);

    // flip, then open
    function unflip(except){ grid.querySelectorAll(".ocard.flip").forEach(function(c){ if (c !== except) c.classList.remove("flip"); }); }
    function activate(card, e){
      if (!card.classList.contains("flip")) {
        if (e) e.preventDefault();
        unflip(card); card.classList.add("flip"); paused.flip = true;
        var r = grid.getBoundingClientRect(), b = card.getBoundingClientRect(), pad = Math.min(70, r.width * .06);   // only a card cut off at the edge moves, so the second click lands on the same card
        var mx = e && e.detail && e.clientX;                                       // keep the card under the mouse while it slides in
        var L = r.left + pad, R = r.right - pad; if (mx) { L = Math.min(L, mx - 14); R = Math.max(R, mx + 14); }
        var by = b.left < L ? b.left - L : b.right > R ? b.right - R : 0;
        if (by) grid.scrollBy({ left: by, behavior: reduce ? "auto" : "smooth" });
        setTimeout(function(){ pos = grid.scrollLeft; }, 650);
      } else {
        var href = card.getAttribute("data-href");
        if (e && e.target.closest("a")) return;           // a real link was clicked: let it go
        if (e) e.preventDefault();
        if (href) { if (card.getAttribute("data-ext")) window.open(href, "_blank", "noopener"); else location.href = href; }
      }
    }
    grid.addEventListener("click", function(e){ var c = e.target.closest(".ocard"); if (c) activate(c, e); });
    grid.addEventListener("keydown", function(e){
      if ((e.key === "Enter" || e.key === " ") && e.target.classList.contains("ocard")) activate(e.target, e);
      if (e.key === "Escape") { unflip(); paused.flip = false; }
    });
    document.addEventListener("click", function(e){ if (!e.target.closest(".ir-rail")) { unflip(); paused.flip = false; } });

    // auto-scroll: pauses on hover, keyboard focus, touch and while a card is flipped
    var paused = { hover:false, focus:false, touch:false, flip:false, user:false };
    var pb = ctl.querySelector("[data-pause]");
    try { paused.user = localStorage.getItem("vs_rail_paused") === "1"; } catch (e) {}
    function keep(){ try { localStorage.setItem("vs_rail_paused", paused.user ? "1" : "0"); } catch (e) {} }
    function paint(){ pb.innerHTML = paused.user ? '<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 1.5v11l9-5.5z" fill="currentColor"/></svg>' : '<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 2h3v10H3zM8 2h3v10H8z" fill="currentColor"/></svg>'; pb.setAttribute("aria-label", paused.user ? "Start the moving row" : "Pause the moving row"); pb.title = paused.user ? "Start" : "Pause"; }
    paint();
    var pos = 0, last = 0, SPEED = 38;   // px per second
    function setW(){ return grid.scrollWidth / 2; }
    grid.addEventListener("pointerenter", function(e){ if (e.pointerType === "mouse") paused.hover = true; });
    grid.addEventListener("pointerleave", function(e){ if (e.pointerType !== "mouse") return; paused.hover = false; unflip(); paused.flip = false; pos = grid.scrollLeft; });
    grid.addEventListener("focusin", function(e){ paused.focus = e.target.matches(":focus-visible"); });   // keyboard only: a mouse click must not hold the row
    grid.addEventListener("focusout", function(){ paused.focus = false; });
    var tt; grid.addEventListener("touchstart", function(){ paused.touch = true; clearTimeout(tt); }, { passive:true });
    grid.addEventListener("touchend", function(){ clearTimeout(tt); tt = setTimeout(function(){ paused.touch = false; pos = grid.scrollLeft; }, 3500); }, { passive:true });
    grid.addEventListener("scroll", function(){ if (paused.hover || paused.touch || paused.focus) pos = grid.scrollLeft; }, { passive:true });
    ctl.addEventListener("click", function(e){
      var b = e.target.closest("button"); if (!b) return;
      if (b === pb) { paused.user = !paused.user; pos = grid.scrollLeft; keep(); paint(); return; }
      var step = (cards[0].getBoundingClientRect().width + 22) * Number(b.getAttribute("data-step"));
      if (grid.scrollLeft + step < 0) { grid.scrollLeft += setW(); }
      grid.scrollBy({ left: step, behavior: "smooth" }); setTimeout(function(){ pos = grid.scrollLeft; }, 600);
    });
    var visible = true;
    if ("IntersectionObserver" in window) new IntersectionObserver(function(en){ visible = en[0].isIntersecting; }).observe(grid);
    function tick(t){
      var dt = last ? Math.min(250, t - last) : 0; last = t;
      var w = setW();
      if (visible && !document.hidden && !paused.user && !paused.hover && !paused.focus && !paused.touch && !paused.flip) {
        pos += SPEED * dt / 1000;
        if (pos >= w) pos -= w;
        grid.scrollLeft = pos;
      } else if (grid.scrollLeft >= w) { grid.scrollLeft -= w; pos = grid.scrollLeft; }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  if (window.VS_CMS && window.VS_CMS.ready) window.VS_CMS.ready.then(start, start);
  else if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
