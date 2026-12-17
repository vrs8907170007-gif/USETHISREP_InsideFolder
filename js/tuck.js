/* Tuck-away floating items (v75). Visitors can hide a floating tab or button that covers the page:
   - push (drag or swipe) it toward the screen edge, or tap its small "hide" chevron, and it slides off-screen;
   - a slim glowing grip stays on that edge; tap it (or pull it out) to bring the item back.
   The choice is remembered on that device (localStorage vs_tuck_<name>) until the visitor restores it.
   Colours come from the theme variables, so it follows the visitor's chosen theme. */
(function(){
  "use strict";
  if (window.VSTuck) return;
  var ITEMS = [
    { sel: ".rw-tab", name: "records", side: "right", label: "Record Watch", btn: "above" },
    { sel: ".vst-tab", name: "themes", side: "right", label: "Themes", btn: "left" },
    { sel: ".venture-dock", name: "dock", side: "right", label: "shortcuts", btn: "above" },
    { sel: ".ld-float", name: "livechat", side: "left", label: "Live chat", btn: "above" },
    { sel: ".gx-cartbtn", name: "cart", side: "left", label: "cart", btn: "above" }
  ];
  var store = { get: function(k){ try { return localStorage.getItem(k); } catch (e) { return null; } }, set: function(k, v){ try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch (e) {} } };
  var CSS = [
    ".vs-tucked{ translate:calc(100% + 40px) 0 !important; opacity:0 !important; pointer-events:none !important; transition:translate .4s cubic-bezier(.2,.8,.2,1), opacity .3s ease !important; }",
    ".vs-tucked.vs-left{ translate:calc(-100% - 40px) 0 !important; }",
    ".vs-dragging{ transition:none !important; cursor:grabbing !important; }",
    ".vs-hide{ position:fixed; z-index:160; width:24px; height:24px; border-radius:50%; border:1px solid color-mix(in srgb, var(--gold) 60%, transparent); background:color-mix(in srgb, var(--stage-2) 88%, transparent); color:var(--gold); font:800 14px/1 var(--font-body); display:flex; align-items:center; justify-content:center; cursor:pointer; padding:0; opacity:0; transition:opacity .2s ease; box-shadow:0 4px 14px rgba(0,0,0,.35); -webkit-backdrop-filter:blur(6px); backdrop-filter:blur(6px); }",
    ".vs-hide.show, .vs-hide:hover, .vs-hide:focus-visible{ opacity:1; }",
    "@media (hover:none){ .vs-hide{ opacity:.85; } }",
    ".vs-grip{ position:fixed; z-index:160; width:30px; height:78px; padding:0; border:none; background:transparent; cursor:pointer; display:flex; align-items:center; transform:translateY(-50%); }",
    ".vs-grip.r{ right:0; justify-content:flex-end; } .vs-grip.l{ left:0; justify-content:flex-start; }",
    ".vs-grip i{ display:flex; flex-direction:column; align-items:center; justify-content:center; gap:4px; width:12px; height:100%; background:linear-gradient(180deg, color-mix(in srgb, var(--gold) 85%, var(--stage-2)), color-mix(in srgb, var(--flame) 70%, var(--stage-2))); box-shadow:0 0 14px var(--gold-glow); transition:width .2s ease; animation:vsGripIn .5s ease; }",
    ".vs-grip.r i{ border-radius:10px 0 0 10px; } .vs-grip.l i{ border-radius:0 10px 10px 0; }",
    ".vs-grip i b{ width:3px; height:3px; border-radius:50%; background:#0B0D12; opacity:.75; }",
    ".vs-grip:hover i, .vs-grip:focus-visible i{ width:18px; }",
    ".vs-grip .tip{ position:absolute; top:50%; transform:translateY(-50%); white-space:nowrap; padding:6px 10px; border-radius:8px; background:var(--stage-2); border:1px solid var(--line); color:var(--ivory); font:600 12px var(--font-body); opacity:0; pointer-events:none; transition:opacity .2s; }",
    ".vs-grip.r .tip{ right:24px; } .vs-grip.l .tip{ left:24px; }",
    ".vs-grip:hover .tip, .vs-grip:focus-visible .tip{ opacity:1; }",
    "@keyframes vsGripIn{ from{ opacity:0; } to{ opacity:1; } }",
    "@media (prefers-reduced-motion: reduce){ .vs-tucked{ transition:none !important; } .vs-grip i{ animation:none; } }"
  ].join("\n");

  function setup(item, el){
    if (el.__tuck) return; el.__tuck = 1;
    if (!document.getElementById("vsTuckCss")) { var st = document.createElement("style"); st.id = "vsTuckCss"; st.textContent = CSS; document.head.appendChild(st); }
    var key = "vs_tuck_" + item.name, right = item.side === "right", grip = null, hideBtn = null, gripY = null;
    if (!right) el.classList.add("vs-left");
    el.style.touchAction = "pan-y";
    el.addEventListener("dragstart", function(e){ e.preventDefault(); });   // links and pictures: no browser drag-and-drop while pushing

    function visible(){ var r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).display !== "none" && !el.classList.contains("off") && !el.classList.contains("vs-tucked"); }
    function centerY(){ var r = el.getBoundingClientRect(); return r.top + r.height / 2; }

    // the small "hide" chevron next to the item
    hideBtn = document.createElement("button"); hideBtn.type = "button"; hideBtn.className = "vs-hide";
    hideBtn.textContent = right ? "›" : "‹"; hideBtn.title = "Hide " + item.label + " (or push it to the edge)"; hideBtn.setAttribute("aria-label", "Hide " + item.label);
    hideBtn.addEventListener("click", function(e){ e.preventDefault(); e.stopPropagation(); tuck(true); });
    document.body.appendChild(hideBtn);
    function place(){
      if (!visible()) { hideBtn.style.display = "none"; return; }
      if (el.matches(":hover")) return;   // the Record Watch tab widens on hover; keep the chevron where it was
      var r = el.getBoundingClientRect(); hideBtn.style.display = "flex";
      if (item.btn === "left") { hideBtn.style.top = (r.top + 6) + "px"; hideBtn.style.left = (r.left - 30) + "px"; }
      else { hideBtn.style.top = (r.top - 30) + "px"; hideBtn.style.left = (right ? r.right - 32 : r.left + 6) + "px"; }
    }
    el.addEventListener("mouseenter", function(){ hideBtn.classList.add("show"); });
    el.addEventListener("mouseleave", function(){ setTimeout(function(){ if (!hideBtn.matches(":hover")) hideBtn.classList.remove("show"); }, 600); });
    hideBtn.addEventListener("mouseleave", function(){ hideBtn.classList.remove("show"); });
    if (window.ResizeObserver) new ResizeObserver(place).observe(el);
    window.addEventListener("resize", place); el.addEventListener("transitionend", place);
    new MutationObserver(place).observe(el, { attributes: true, attributeFilter: ["class", "style"] });
    setTimeout(place, 50); setInterval(place, 1500);

    function tuck(animate){
      gripY = Math.max(60, Math.min(innerHeight - 60, centerY()));
      if (!animate) el.style.transition = "none";
      el.classList.add("vs-tucked"); el.setAttribute("aria-hidden", "true"); el.style.translate = "";
      if (!animate) setTimeout(function(){ el.style.transition = ""; }, 50);
      store.set(key, "1"); place(); showGrip();
    }
    function restore(){
      el.classList.remove("vs-tucked"); el.removeAttribute("aria-hidden");
      store.set(key, null); if (grip) { grip.remove(); grip = null; } setTimeout(place, 450);
    }
    function showGrip(){
      if (grip) grip.remove();
      grip = document.createElement("button"); grip.type = "button"; grip.className = "vs-grip " + (right ? "r" : "l");
      grip.style.top = (gripY / innerHeight * 100) + "vh";
      grip.setAttribute("aria-label", "Show " + item.label);
      grip.innerHTML = '<i><b></b><b></b><b></b></i><span class="tip">Show ' + item.label + '</span>';
      grip.addEventListener("click", function(e){ e.preventDefault(); restore(); });
      // pull the grip away from the edge to bring the item back
      var gx = null;
      grip.addEventListener("pointerdown", function(e){ gx = e.clientX; });
      grip.addEventListener("pointermove", function(e){ if (gx != null && Math.abs(e.clientX - gx) > 24 && ((right && e.clientX < gx) || (!right && e.clientX > gx))) { gx = null; restore(); } });
      grip.addEventListener("pointerup", function(){ gx = null; });
      document.body.appendChild(grip);
    }

    // push to the edge: drag or swipe the item toward its side
    var sx = 0, sy = 0, dx = 0, drag = false, down = false, pid = null, moved = false;
    el.addEventListener("pointerdown", function(e){ if (e.button > 0) return; down = true; drag = false; moved = false; sx = e.clientX; sy = e.clientY; dx = 0; pid = e.pointerId; });
    el.addEventListener("pointermove", function(e){
      if (!down || e.pointerId !== pid) return;
      var mx = e.clientX - sx, my = e.clientY - sy;
      if (!drag) { if (Math.abs(mx) < 10 || Math.abs(mx) < Math.abs(my) * 1.3) return; if ((right && mx < 0) || (!right && mx > 0)) return; drag = true; moved = true; try { el.setPointerCapture(pid); } catch (x) {} el.classList.add("vs-dragging"); }
      dx = right ? Math.max(0, mx) : Math.min(0, mx);
      el.style.translate = dx + "px 0";
    });
    function end(){
      if (!down) return; down = false;
      if (!drag) return; drag = false; el.classList.remove("vs-dragging");
      if (Math.abs(dx) > Math.min(60, el.getBoundingClientRect().width * 0.35)) tuck(true); else el.style.translate = "";
    }
    el.addEventListener("pointerup", end); el.addEventListener("pointercancel", end);
    // a drag must not also count as a click
    el.addEventListener("click", function(e){ if (moved) { e.preventDefault(); e.stopImmediatePropagation(); moved = false; } }, true);

    if (store.get(key) === "1") tuck(false);
  }

  function scan(){ ITEMS.forEach(function(it){ var el = document.querySelector(it.sel); if (el) setup(it, el); }); }
  window.VSTuck = { scan: scan, isTucked: function(name){ return store.get("vs_tuck_" + name) === "1"; } };
  function start(){ scan(); new MutationObserver(scan).observe(document.body, { childList: true }); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
