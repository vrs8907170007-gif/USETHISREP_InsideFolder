/* Visitor counter, time on page, and the numerology "reports generated" counter.
   Sends counts only to /api/track on this site: no names, birth dates or IP addresses.
   Shows nothing until the counter storage is switched on (see COUNTERS-SETUP.md). */
(function () {
  if (location.protocol === "file:") return;
  var API = "/api/";
  function rid() { return (Date.now().toString(36) + Math.random().toString(36).slice(2, 10)).slice(0, 16); }
  function store(s, k) { try { var v = s.getItem(k); if (!v) { v = rid(); s.setItem(k, v); return [v, true]; } return [v, false]; } catch (e) { return [rid(), true]; } }
  var vis = store(localStorage, "vs_vid"), ses = store(sessionStorage, "vs_sid");
  var vid = vis[0], sid = ses[0], view = rid();
  // A visit is counted once per browser session, but only after the server has stored it
  // (so a session that started before the counter was switched on still gets counted).
  var newVisit = true; try { newVisit = !sessionStorage.getItem("vs_counted"); } catch (e) {}
  var path = location.pathname || "/";
  var ref = "";
  try { var r = document.referrer ? new URL(document.referrer) : null; if (r && r.host !== location.host) ref = r.host.replace(/^www\./, ""); } catch (e) {}

  function post(body, keep) {
    var data = JSON.stringify(body);
    if (keep && navigator.sendBeacon) { try { if (navigator.sendBeacon(API + "track", new Blob([data], { type: "text/plain" }))) return Promise.resolve(null); } catch (e) {} }
    return fetch(API + "track", { method: "POST", body: data, keepalive: !!keep, headers: { "Content-Type": "text/plain" } })
      .then(function (x) { return x.ok ? x.json() : null; }).catch(function () { return null; });
  }
  function fmt(n) { try { return Number(n).toLocaleString("en-IN"); } catch (e) { return String(n); } }

  /* ---- visible counters ---- */
  var reduce = false; try { reduce = matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  function countUp(el, to) {
    if (reduce || !(to > 0)) { el.textContent = fmt(to); return; }
    var from = Math.max(0, Math.floor(to * 0.82)), t0 = null, dur = 900;
    function step(ts) { if (!t0) t0 = ts; var k = Math.min(1, (ts - t0) / dur); k = 1 - Math.pow(1 - k, 3);
      el.textContent = fmt(Math.round(from + (to - from) * k)); if (k < 1) requestAnimationFrame(step); }
    requestAnimationFrame(step);
  }
  function stat(n, label, cls) { return '<span class="' + (cls || "vs-stat") + '"><b data-n="' + n + '">' + fmt(n) + "</b> " + label + "</span>"; }
  function animate(root) { if (!root) return; var bs = root.querySelectorAll("b[data-n]"); for (var i = 0; i < bs.length; i++) countUp(bs[i], +bs[i].getAttribute("data-n")); }
  var lastPv = 0;

  function show(t) {
    if (!t || !t.ok) return;
    var pv = typeof t.pageViews === "number" ? (lastPv = t.pageViews) : lastPv;
    // 1) footer strip on every page: site visits + views of this page
    var foot = document.querySelector(".site-footer");
    if (foot && (t.visits || pv)) {
      if (!t.visits) t.visits = 1;
      var el = document.getElementById("vsVisits");
      if (!el) { el = document.createElement("div"); el.id = "vsVisits"; el.className = "vs-live"; el.setAttribute("aria-live", "polite"); foot.appendChild(el); }
      el.innerHTML = '<span class="vs-pulse" aria-hidden="true"></span><span class="vs-k">Live</span>' +
        stat(t.visits, t.visits === 1 ? "visit to this site" : "visits to this site") +
        (pv ? '<span class="vs-sep" aria-hidden="true"></span>' + stat(pv, pv === 1 ? "view of this page" : "views of this page") : "") +
        (t.booksSold ? '<span class="vs-sep" aria-hidden="true"></span><a class="vs-books" href="bookstore.html" title="Amazon + direct sales of all published books">' + stat(t.booksSold, "Total worldwide books sold") + "</a>" : "");
      animate(el);
    }
    // 2) numerology hero: reports generated + visits to the numerology page
    var nm = document.getElementById("nmCounter");
    if (nm && (t.reports > 0 || pv)) {
      nm.hidden = false; nm.className = "vs-hero-live";
      nm.innerHTML = (t.reports > 0 ? stat(t.reports, t.reports === 1 ? "numerology report generated" : "numerology reports generated", "vs-hstat") : "") +
        (pv ? stat(pv, pv === 1 ? "visit to this page" : "visits to this page", "vs-hstat") : "") +
        (t.reports > 0 ? '<span class="vs-hsub"><span class="vs-pulse" aria-hidden="true"></span>Personal reports written for clients, updated live</span>' : "");
      animate(nm);
    }
    // 3) bookstore hero: visits to the bookstore
    if (path === "/bookstore.html" && pv) {
      var hero = document.querySelector(".con-hero .shell"), bs = document.getElementById("vsPageLive");
      if (hero) {
        if (!bs) { bs = document.createElement("div"); bs.id = "vsPageLive"; bs.className = "vs-hero-live"; hero.appendChild(bs); }
        bs.innerHTML = stat(pv, pv === 1 ? "visit to the bookstore" : "visits to the bookstore", "vs-hstat") +
          stat(t.visits, t.visits === 1 ? "visit to the website" : "visits to the website", "vs-hstat") +
          (t.booksSold ? stat(t.booksSold, "Total worldwide books sold", "vs-hstat") + '<span class="vs-hsub"><span class="vs-pulse" aria-hidden="true"></span>Amazon + direct sales of all published books</span>' : "");
        animate(bs);
      }
    }
  }
  /* ---- bookstore: copies sold beside each published book (Amazon + direct sales) ---- */
  if (path === "/bookstore.html") {
    var sales = null;
    var applySales = function () {
      if (!sales) return;
      var cards = document.querySelectorAll(".store-card[data-id]:not(.soon)");
      for (var i = 0; i < cards.length; i++) {
        var c = cards[i], b = sales[c.getAttribute("data-id")];
        if (!b || !b.total || c.querySelector(".vs-sold")) continue;
        var d = document.createElement("div"); d.className = "vs-sold";
        d.title = (b.amazon ? fmt(b.amazon) + " on Amazon + " : "") + fmt(b.direct) + " direct";
        d.innerHTML = '<span class="vs-pulse" aria-hidden="true"></span><b>' + fmt(b.total) + "</b> sold worldwide";
        var badge = c.querySelector(".out-badge"); if (badge) badge.insertAdjacentElement("afterend", d); else c.appendChild(d);
      }
    };
    fetch(API + "stats?books=1").then(function (x) { return x.ok ? x.json() : null; }).then(function (j) {
      if (j && j.ok && j.books) { sales = j.books; applySales(); }
    }).catch(function () {});
    var gridEl = document.getElementById("storeGrid");
    if (gridEl && window.MutationObserver) new MutationObserver(applySales).observe(gridEl, { childList: true, subtree: true });
  }

  var css = document.createElement("style");
  css.textContent =
    ".vs-live{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px 12px;margin-top:36px;padding:18px 16px 0;border-top:1px solid var(--line-soft,rgba(245,241,232,.06));font-size:12.5px;color:var(--ivory-dim,#B9B6AC);letter-spacing:.02em}" +
    ".vs-live .vs-k{font-size:10.5px;font-weight:700;letter-spacing:.2em;text-transform:uppercase;color:var(--gold,#D4AF6A)}" +
    ".vs-live b,.vs-hero-live b{color:var(--ivory,#F5F1E8);font-family:'Fraunces',Georgia,serif;font-weight:600;font-variant-numeric:tabular-nums}" +
    ".vs-live b{font-size:14px;color:var(--gold,#D4AF6A)}" +
    ".vs-sep{width:1px;height:14px;background:var(--line,rgba(245,241,232,.12))}" +
    ".vs-pulse{position:relative;width:7px;height:7px;border-radius:50%;background:var(--gold,#D4AF6A);flex:none;display:inline-block}" +
    ".vs-pulse::after{content:'';position:absolute;inset:-4px;border-radius:50%;border:1px solid var(--gold,#D4AF6A);opacity:0;animation:vsPulse 2.4s ease-out infinite}" +
    "@keyframes vsPulse{0%{transform:scale(.6);opacity:.7}100%{transform:scale(1.9);opacity:0}}" +
    "@media (prefers-reduced-motion:reduce){.vs-pulse::after{animation:none}}" +
    ".vs-hero-live{display:flex;flex-wrap:wrap;align-items:flex-end;gap:14px 30px;margin-top:22px}" +
    ".vs-hstat{display:flex;flex-direction:column;gap:2px;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--ivory-dim,#B9B6AC)}" +
    ".vs-hstat b{font-size:30px;line-height:1.05;color:var(--gold,#D4AF6A);letter-spacing:0;text-transform:none}" +
    ".vs-hsub{flex-basis:100%;display:flex;align-items:center;gap:9px;font-size:12.5px;color:var(--ivory-dim,#B9B6AC);opacity:.9}" +
    "@media (max-width:560px){.vs-hero-live{gap:12px 22px}.vs-hstat b{font-size:26px}}" +
    ".vs-books{display:inline-flex;color:inherit;text-decoration:none}.vs-books:hover b{text-decoration:underline}" +
    ".vs-sold{display:inline-flex;align-items:center;gap:8px;align-self:flex-start;margin-top:8px;font-size:12px;letter-spacing:.04em;color:var(--ivory-dim,#B9B6AC)}" +
    ".vs-sold b{font-family:'Fraunces',Georgia,serif;font-size:16px;font-weight:600;color:var(--gold,#D4AF6A);font-variant-numeric:tabular-nums}";
  document.head.appendChild(css);

  function start() {
    post({ t: "pv", p: path, s: sid, v: vid, i: view, n: newVisit ? 1 : 0, r: ref }).then(function (t) {
      if (t && t.ok && newVisit) { try { sessionStorage.setItem("vs_counted", "1"); } catch (e) {} }
      if (document.querySelector(".site-footer")) show(t); else setTimeout(function () { show(t); }, 600);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();

  /* ---- time on page: counts only while the tab is visible ---- */
  var shownAt = document.visibilityState === "visible" ? Date.now() : 0, first = true;
  function flush() {
    if (!shownAt) return;
    var sec = Math.round((Date.now() - shownAt) / 1000); shownAt = 0;
    if (sec < 1) return;
    post({ t: "dur", p: path, s: sid, v: vid, i: view, sec: Math.min(sec, 1800), first: first ? 1 : 0 }, true);
    first = false;
  }
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "hidden") flush(); else shownAt = Date.now();
  });
  window.addEventListener("pagehide", flush);
  setInterval(function () { if (shownAt && Date.now() - shownAt > 1500000) { flush(); shownAt = Date.now(); } }, 60000);

  /* ---- numerology: remember booking references so Claude's reports for them can be counted ---- */
  window.vsStats = { booking: function (ref) { post({ t: "booking", p: path, s: sid, v: vid, ref: ref }); } };

  /* ---- numerology: count each free Moolank reading (once per birth date per visit) ---- */
  var dob = document.getElementById("cDob");
  if (dob) {
    var done = {};
    dob.addEventListener("change", function () {
      var v = dob.value;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || done[v] || +v.slice(0, 4) < 1900) return;
      done[v] = 1;
      post({ t: "reading", p: path, s: sid, v: vid }).then(show);
    });
  }
})();
