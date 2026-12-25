/* book-rails.js (v82) — Contribution page, "Browse by category".
   Each category row scrolls by itself and stops while the mouse is over it (or a card is flipped, touched or has keyboard focus).
   First click flips the cover to the brief; the brief is a link to book.html?id=…, so the second click opens the buy page.
   Owner decision (25 Dec 2026): rows scroll for every visitor, also when the device has animations switched off.
   The cards are plain HTML written by netlify/build_books.py. Off in Site Studio edit mode (?edit=1). */
(function () {
  "use strict";
  if (/[?&]edit(=|&|$)/.test(location.search)) return;
  var SPEED = 32; // pixels per second
  var calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var rows = [];

  function flip(card, on) {
    card.classList.toggle("flip", on);
    card.querySelector(".br-front").setAttribute("aria-expanded", on ? "true" : "false");
    var clone = card.classList.contains("br-clone");
    card.querySelector(".br-back").tabIndex = on && !clone ? 0 : -1;
    card.querySelector(".br-front").tabIndex = on || clone ? -1 : 0;
  }
  function unflip(root, except) { root.querySelectorAll(".br-card.flip").forEach(function (c) { if (c !== except) flip(c, false); }); }

  document.querySelectorAll(".br-view").forEach(function (view, n) {
    var track = view.querySelector(".br-track"), cards = [].slice.call(track.children);
    var r = { view: view, pos: 0, set: 0, hover: false, touch: false, seen: true, dir: 1 };
    rows.push(r);

    cards.forEach(function (c) { // one copy of the row, so it loops without a gap
      var k = c.cloneNode(true); k.classList.add("br-clone"); k.setAttribute("aria-hidden", "true");
      k.querySelectorAll("button,a").forEach(function (x) { x.tabIndex = -1; }); track.appendChild(k);
    });
    function size() { // short rows get wider gaps, so a book is never fully visible twice
      var w = cards[0].offsetWidth, gap = Math.max(20, Math.ceil((view.clientWidth + w) / cards.length - w));
      track.style.gap = gap + "px"; r.set = cards.length * (w + gap); r.pos = view.scrollLeft;
    }
    size(); addEventListener("resize", size);

    track.addEventListener("click", function (e) {
      var f = e.target.closest(".br-front"); if (!f) return;
      var c = f.closest(".br-card"); unflip(document); flip(c, true);
      var v = view.getBoundingClientRect(), k = c.getBoundingClientRect(); // a card cut off at the edge slides fully into view
      var by = k.left < v.left ? k.left - v.left : k.right > v.right ? Math.min(k.right - v.right, k.left - v.left) : 0;
      if (by) view.scrollBy({ left: by, behavior: calm ? "auto" : "smooth" });
      if (e.detail === 0 && !c.classList.contains("br-clone")) c.querySelector(".br-back").focus({ preventScroll: true }); // opened from the keyboard
    });
    view.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") r.hover = true; });
    view.addEventListener("pointerleave", function (e) { if (e.pointerType !== "mouse") return; r.hover = false; unflip(view); r.pos = view.scrollLeft; });
    var t;
    view.addEventListener("touchstart", function () { r.touch = true; clearTimeout(t); }, { passive: true });
    ["touchend", "touchcancel"].forEach(function (ev) { view.addEventListener(ev, function () { clearTimeout(t); t = setTimeout(function () { r.touch = false; }, 2500); }, { passive: true }); });
    view.addEventListener("keydown", function (e) { if (e.key === "Escape") { var c = view.querySelector(".flip"); if (c) { flip(c, false); c.querySelector(".br-front").focus(); } } });
    if ("IntersectionObserver" in window) { r.seen = false; new IntersectionObserver(function (en) { r.seen = en[en.length - 1].isIntersecting; }).observe(view); }
  });
  document.addEventListener("click", function (e) { if (!e.target.closest(".br-card")) unflip(document); });

  var off = false, btn = document.getElementById("brPause");
  try { off = localStorage.getItem("vs_rail_paused") === "1"; } catch (e) {}
  function paint() { if (btn) btn.textContent = off ? "Start the rows" : "Pause the rows"; }
  if (btn) btn.addEventListener("click", function () { off = !off; try { localStorage.setItem("vs_rail_paused", off ? "1" : "0"); } catch (e) {} paint(); });
  paint();
  var last = 0;
  requestAnimationFrame(function tick(now) {
    var dt = last ? Math.min(250, now - last) : 0; last = now;
    rows.forEach(function (r) {
      if (!r.seen || document.hidden) return;
      var stop = off || r.hover || r.touch || r.view.querySelector(".flip") || r.view.querySelector(":focus-visible");
      if (stop) { r.pos = r.view.scrollLeft; }
      else {
        r.pos += SPEED * dt / 1000;
        if (Math.abs(r.pos - r.view.scrollLeft) > 3) r.pos = r.view.scrollLeft; // the visitor swiped or used the wheel
      }
      if (r.pos >= r.set) r.pos -= r.set;
      if (!stop || r.view.scrollLeft >= r.set) r.view.scrollLeft = r.pos;
    });
    requestAnimationFrame(tick);
  });
})();
