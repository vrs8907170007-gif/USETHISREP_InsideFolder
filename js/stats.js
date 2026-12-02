/* Visitor counter, time on page, and the numerology "reports generated" counter.
   Sends counts only to /api/track on this site: no names, birth dates or IP addresses.
   Shows nothing until the counter storage is switched on (see COUNTERS-SETUP.md). */
(function () {
  if (location.protocol === "file:") return;
  var API = "/api/";
  function rid() { return (Date.now().toString(36) + Math.random().toString(36).slice(2, 10)).slice(0, 16); }
  function store(s, k) { try { var v = s.getItem(k); if (!v) { v = rid(); s.setItem(k, v); return [v, true]; } return [v, false]; } catch (e) { return [rid(), true]; } }
  var vis = store(localStorage, "vs_vid"), ses = store(sessionStorage, "vs_sid");
  var vid = vis[0], sid = ses[0], newVisit = ses[1], view = rid();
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
  function show(t) {
    if (!t || !t.ok) return;
    var foot = document.querySelector(".site-footer");
    if (foot && t.visits) {
      var el = document.getElementById("vsVisits");
      if (!el) { el = document.createElement("div"); el.id = "vsVisits"; el.className = "vs-visits"; foot.appendChild(el); }
      el.innerHTML = '<span class="dot"></span><b>' + fmt(t.visits) + "</b> " + (t.visits === 1 ? "visit" : "visits") + " to this site";
    }
    var nm = document.getElementById("nmCounter");
    if (nm && typeof t.reports === "number" && t.reports > 0) {
      nm.hidden = false;
      nm.innerHTML = "<b>" + fmt(t.reports) + "</b> numerology reports generated" +
        '<span class="sub">' + fmt(t.readings) + " free readings · " + fmt(t.claudeReports) + " full reports</span>";
    }
  }
  var css = document.createElement("style");
  css.textContent = ".vs-visits{display:flex;align-items:center;justify-content:center;gap:8px;padding:10px 16px 18px;font-size:12.5px;color:var(--ivory-dim,#B9B6AC);letter-spacing:.02em}.vs-visits b{color:var(--gold,#D4AF6A);font-weight:700}.vs-visits .dot{width:7px;height:7px;border-radius:50%;background:var(--gold,#D4AF6A);box-shadow:0 0 0 3px rgba(212,175,106,.18)}";
  document.head.appendChild(css);

  function start() {
    post({ t: "pv", p: path, s: sid, v: vid, i: view, n: newVisit ? 1 : 0, r: ref }).then(function (t) {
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
