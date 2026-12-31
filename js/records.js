/* Record Watch (v69) — Sanatani V's countdown to two book-count records.
   - Pop-up on every page (once a day per visitor, after a few seconds; never on checkout / account / owner pages).
   - records.html: full counters, latest releases, prediction form, approved predictions with the owner's replies, owner panel.
   Books published = books in catalog.json with status "sale", so the counters move by themselves whenever a book goes on sale.
   Sanatani V is not affiliated with or endorsed by India Book of Records or Guinness World Records. */
(function(){
  "use strict";
  if (window.__rwLoaded) return; window.__rwLoaded = 1;

  // ---- the two records (checked 16 Dec 2026; update here if a record changes)
  var REC = {
    ibr: { org: "India Book of Records", title: "Maximum books written and published by an individual",
           holder: "Dr. Sanjeev Kumar, New Delhi", count: 296, confirmed: "confirmed 13 September 2025",
           source: "https://indiabookofrecords.in/maximum-books-written-and-published-by-an-individual/" },
    gwr: { org: "Guinness World Records", title: "Most published works by one author",
           holder: "L. Ron Hubbard (USA)", count: 1084, confirmed: "1934–2006",
           source: "https://guinnessworldrecords.com/world-records/most-published-works-by-one-author" }
  };
  // ---- the poem record (v89, checked 31 Dec 2026). v91: the owner has submitted it, so it shows as a CLAIM with verification in progress. When it is approved, set won to the approval date, e.g. "15 January 2027", and every place changes by itself.
  var POEM = { org: "RecordSetter", title: "Longest poem about nature written in Hinglish", holder: "Shripad Vaidya, Nagpur", count: 3751, confirmed: "certified 22 February 2015",
               source: "https://recordsetter.com/world-record/poem-about-nature-written-hinglish/41905", words: 4414, lines: 516, chapters: 11, won: "" };
  function poemStatus(){ return POEM.won ? "World record · " + POEM.won : "World record claim · verification in progress"; }
  var POP_STYLE = "b";   // pop-up: "a" = poem row above the two book records, "b" = the poem leads
  // ---- books on the way (owner's own figures; update both numbers and the date together). "Published" and "coming soon" come from catalog.json.
  // draft = being drafted and proofread; outline = concept and outline ready, first draft locked
  var PIPE = { draft: 231, outline: 887, asOf: "31 December 2026" };
  function pipeLine(c){ return "<b>" + n(c.count) + "</b> published. <b>" + n(c.ready) + "</b> coming soon. <b>" + n(PIPE.draft + PIPE.outline) + "</b> more in progress. It’s only a matter of time."; }
  var API = "/api/records", LS_KEY = "vs_wisdom_owner";
  var TAB_STYLE = "bc";   // side tab: "bc" = slim "Record attempt" ribbon with LIVE dot, opens out to the "Breaking records" card on hover (also a, b, c)
  var SKIP = /(^|\/)(records|payment-received|studio)\.html$/;
  var file = location.pathname.split("/").pop() || "index.html";
  var onPage = !!document.getElementById("rwPage");

  var store = { get: function(k){ try { return localStorage.getItem(k) || ""; } catch(e){ return ""; } }, set: function(k, v){ try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch(e){} } };
  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return { "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]; }); }
  function n(x){ return Number(x).toLocaleString("en-IN"); }
  function today(){ var d = new Date(Date.now() + 330 * 60000); return d.toISOString().slice(0, 10); }
  var MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  function fmtYM(s){ if (!s) return "—"; var p = s.split("-"); return MONTHS[+p[1] - 1] + " " + p[0]; }

  var catalogP = null;
  function loadCatalog(){
    if (!catalogP) catalogP = (window.SHOP_CATALOG ? Promise.resolve(window.SHOP_CATALOG) : fetch("catalog.json", { cache: "no-cache" }).then(function(r){ return r.json(); }))
      .then(function(c){ return window.VS_CMS ? window.VS_CMS.ready.then(function(){ return window.VS_CMS.mergeCatalog(JSON.parse(JSON.stringify(c))); }) : c; })
      .then(function(c){ var pub = (c.books || []).filter(function(b){ return b.status === "sale"; }); return { count: pub.length, books: pub, ready: (c.books || []).filter(function(b){ return b.status === "soon"; }).length }; })
      .catch(function(){ return { count: 0, books: [] }; });
    return catalogP;
  }
  function stats(count){
    function one(r){ var need = r.count + 1; return { need: need, left: Math.max(0, need - count), pct: Math.min(100, count / need * 100) }; }
    return { ibr: one(REC.ibr), gwr: one(REC.gwr) };
  }

  function pipeline(c){
    var st = [["Published", c.count, "p1"], ["Coming soon", c.ready, "p2"], ["Being drafted and proofread", PIPE.draft, "p3"], ["Concept, outline and first draft locked", PIPE.outline, "p4"]], sum = 0;
    st.forEach(function(x){ sum += x[1]; });
    var a = c.count + c.ready + PIPE.draft, over = function(t, need){ return t >= need ? n(t - need + 1) + " more than the current record" : n(need - t) + " short of the record"; };
    return '<div class="rw-pipe"><h2>' + n(sum) + ' books. ' + n(c.count) + ' are out. The rest are on the way.</h2>' +
      '<div class="rw-pipe-bar" aria-hidden="true">' + st.map(function(x){ return '<i class="' + x[2] + '" style="flex:' + x[1] + ' 1 0"></i>'; }).join("") + '</div>' +
      '<ol class="rw-pipe-st">' + st.map(function(x){ return '<li class="' + x[2] + '"><b>' + n(x[1]) + '</b><span>' + x[0] + '</span></li>'; }).join("") + '</ol>' +
      '<div class="rw-pipe-math"><p><b>' + n(a) + '</b> when the coming-soon books and those now being drafted are out. That is ' + over(a, REC.ibr.count + 1) + ' in India.</p><p><b>' + n(sum) + '</b> when the outlined books are out too. That is ' + over(sum, REC.gwr.count + 1) + ' in the world.</p></div>' +
      '<div class="rw-pipe-act"><p>It’s only a matter of time. When do you think he’ll do it?</p><a class="btn btn-accent" href="records.html#predict">Send your prediction</a></div>' +
      '<p class="rw-pipe-fine">Author’s own figures, ' + PIPE.asOf + '. Only published books count towards a record.</p></div>';
  }

  function poemStrip(){ // on the Record Watch card of the Bookstore and Contribution pages
    return '<a class="rw-poem-s" href="records.html#poem"><img src="assets/thumbs/prakriti-ki-dastaan-poem-cover-240.webp" alt="" width="54" height="86" loading="lazy" decoding="async"><span><small>' + poemStatus() + '</small><b>' + POEM.title + '</b><i>Prakriti ki Dastaan by Sanatani V: ' + n(POEM.words) + ' words. ' + (POEM.won ? 'Previous record: ' : 'The record stands at ') + n(POEM.count) + '.</i></span><em aria-hidden="true">→</em></a>';
  }
  function poemPop(lead){ // in the pop-up
    var chip = '<span class="rw-ver">' + (POEM.won ? "Verified " + POEM.won : "<i></i>Verification in progress") + '</span>', img = '<img src="assets/thumbs/prakriti-ki-dastaan-poem-cover-240.webp" alt="Cover of Prakriti ki Dastaan" width="240" height="384" decoding="async">';
    if (lead) return '<a class="rw-pp lead" href="records.html#poem">' + img + '<span><span class="k">' + (POEM.won ? "World record" : "World record claim") + '</span><strong>' + POEM.title + '</strong><span class="t">Prakriti ki Dastaan by Sanatani V</span><span class="v"><b>' + n(POEM.words) + '</b> words<br>' + (POEM.won ? "previous record " : "current record ") + n(POEM.count) + '</span>' + chip + '</span></a>';
    return '<a class="rw-pp" href="records.html#poem">' + img + '<span><span class="k">' + (POEM.won ? "World record" : "World record claim") + '</span><strong>' + POEM.title + '</strong><span class="t"><b>' + n(POEM.words) + '</b> words, against the current ' + n(POEM.count) + '</span>' + chip + '</span></a>';
  }
  function poemBlock(){ // records.html
    var over = POEM.words - POEM.count, w = (POEM.count / POEM.words * 100).toFixed(1);
    return '<div class="rw-poem"><a class="rw-poem-c" href="book.html?id=prakriti-ki-dastaan-poem"><img src="assets/thumbs/prakriti-ki-dastaan-poem-cover-460.webp" alt="Cover of Prakriti ki Dastaan" width="460" height="736" loading="lazy" decoding="async"></a><div>' +
      '<div class="rw-eyebrow">' + poemStatus() + '</div><h2>' + POEM.title + '</h2>' +
      '<p class="rw-poem-by"><b>Prakriti ki Dastaan</b> by Sanatani V (Vishal R Singh)</p>' +
      '<div class="rw-poem-bars"><div><span>This poem</span><i class="me" style="width:100%"></i><b>' + n(POEM.words) + ' words</b></div><div><span>' + (POEM.won ? 'Previous record' : 'Current record') + '</span><i style="width:' + w + '%"></i><b>' + n(POEM.count) + ' words</b></div></div>' +
      '<p class="rw-poem-t">One poem in ' + POEM.chapters + ' chapters and ' + POEM.lines + ' lines. That is <b>' + n(over) + ' words more</b> than the record on RecordSetter, held by ' + POEM.holder + ' (' + POEM.confirmed + ').</p>' +
      '<div class="rw-poem-a"><a class="btn btn-accent" href="book.html?id=prakriti-ki-dastaan-poem">See the book</a><a class="btn" href="' + POEM.source + '" target="_blank" rel="noopener">See the current record</a></div>' +
      '<p class="rw-pipe-fine">' + (POEM.won ? "" : "The entry has been submitted and is awaiting verification. It becomes official only when it is approved. ") + 'Word count is the author’s own: verse only, without titles or headings. Not affiliated with or endorsed by RecordSetter.</p></div></div>';
  }

  // ---- badges (our own artwork, not the organisations' logos)
  var BADGE = {
    ibr: '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22" fill="none" stroke="#FF9933" stroke-width="2.5"/><circle cx="24" cy="24" r="17.5" fill="none" stroke="#138808" stroke-width="1.5" stroke-dasharray="3 2.4"/><path d="M16 14h16v4a8 8 0 0 1-16 0zM14 15h2v3a3 3 0 0 1-2-3zM34 15h-2v3a3 3 0 0 0 2-3zM22 26h4v5h-4zM18 31h12v3H18z" fill="var(--gold)"/></svg>',
    gwr: '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22" fill="none" stroke="var(--gold)" stroke-width="2.5"/><circle cx="24" cy="24" r="12" fill="none" stroke="var(--ivory)" stroke-width="1.6"/><ellipse cx="24" cy="24" rx="5.5" ry="12" fill="none" stroke="var(--ivory)" stroke-width="1.4"/><path d="M12 24h24M14 18h20M14 30h20" stroke="var(--ivory)" stroke-width="1.2"/><path d="M24 2.5l2 3.6-2 1.4-2-1.4z" fill="var(--gold)"/></svg>'
  };

  var CSS = [
  ".rw-pop{ position:fixed; inset:0; z-index:240; display:flex; align-items:center; justify-content:flex-end; padding:18px; background:rgba(4,5,8,.62); opacity:0; transition:opacity .35s ease; -webkit-backdrop-filter:blur(3px); backdrop-filter:blur(3px); }",
  ".rw-pop.show{ opacity:1; }",
  ".rw-card{ position:relative; width:min(520px,100%); max-height:calc(100vh - 36px); overflow:auto; border-radius:22px; padding:26px 24px 20px; color:var(--ivory); background:radial-gradient(120% 80% at 10% 0%, color-mix(in srgb, var(--gold) 16%, var(--stage-2)), var(--stage-2) 60%); border:1px solid color-mix(in srgb, var(--gold) 45%, transparent); box-shadow:0 30px 90px rgba(0,0,0,.6), 0 0 60px var(--gold-glow); transform:translateX(calc(100% + 40px)); transition:transform .5s cubic-bezier(.2,.8,.2,1); font-family:var(--font-body); }",
  ".rw-pop.show .rw-card{ transform:none; }",
  ".rw-x{ position:absolute; top:12px; right:12px; width:34px; height:34px; border-radius:50%; border:1px solid var(--line); background:transparent; color:var(--ivory); font-size:19px; cursor:pointer; }",
  ".rw-eyebrow{ font:700 11px var(--font-body); letter-spacing:.22em; text-transform:uppercase; color:var(--gold); }",
  ".rw-h{ font-family:var(--font-display); font-size:clamp(24px,4.6vw,31px); line-height:1.12; margin:8px 0 6px; color:var(--ivory); }",
  ".rw-h b{ color:var(--gold); font-weight:700; }",
  ".rw-sub{ color:var(--ivory-dim); font-size:14px; line-height:1.55; margin:0 0 14px; }",
  ".rw-new{ display:inline-block; margin:0 0 12px; padding:6px 12px; border-radius:999px; font-size:12.5px; font-weight:700; background:color-mix(in srgb, var(--emerald) 22%, transparent); color:var(--ivory); border:1px solid color-mix(in srgb, var(--emerald) 60%, transparent); }",
  ".rw-rec{ display:grid; grid-template-columns:48px 1fr; gap:12px; align-items:center; padding:12px 14px; border-radius:14px; border:1px solid var(--line); background:rgba(255,255,255,.035); margin-top:10px; }",
  ".rw-rec svg{ width:48px; height:48px; }",
  ".rw-rec .o{ font-weight:700; font-size:14px; }",
  ".rw-rec .t{ font-size:12px; color:var(--ivory-dim); margin-top:1px; }",
  ".rw-bar{ height:8px; border-radius:99px; background:rgba(255,255,255,.08); margin-top:8px; overflow:hidden; }",
  ".rw-bar i{ display:block; height:100%; border-radius:99px; background:linear-gradient(90deg, var(--gold), var(--flame)); box-shadow:0 0 12px var(--gold-glow); width:0; transition:width 1.4s cubic-bezier(.2,.8,.2,1) .3s; }",
  ".rw-num{ display:flex; justify-content:space-between; gap:8px; font-size:12px; color:var(--ivory-dim); margin-top:6px; }",
  ".rw-num b{ color:var(--ivory); font-size:13px; }",
  ".rw-num .left{ color:var(--gold); font-weight:700; }",
  ".rw-acts{ display:flex; flex-wrap:wrap; gap:10px; margin-top:16px; }",
  ".rw-acts a, .rw-acts button{ flex:1 1 180px; text-align:center; padding:12px 16px; border-radius:999px; font:700 13.5px var(--font-body); cursor:pointer; text-decoration:none; }",
  ".rw-go{ background:var(--gold); color:#0B0D12; border:1px solid var(--gold); }",
  ".rw-ghost{ background:transparent; color:var(--ivory); border:1px solid var(--line); }",
  ".rw-fine{ font-size:10.5px; color:var(--ivory-dim); opacity:.8; margin-top:12px; line-height:1.45; }",
  ".rw-tab{ position:fixed; right:0; top:calc(50% - 70px); transform:translate(6px,-100%); z-index:150; display:flex; flex-direction:column; align-items:center; gap:6px; padding:12px 16px 12px 10px; border:1px solid color-mix(in srgb, var(--gold) 55%, transparent); border-right:none; border-radius:14px 0 0 14px; background:color-mix(in srgb, var(--stage-2) 70%, transparent); color:var(--ivory); cursor:pointer; -webkit-backdrop-filter:blur(8px); backdrop-filter:blur(8px); box-shadow:0 6px 24px rgba(0,0,0,.3), 0 0 18px var(--gold-glow); font-family:var(--font-body); transition:transform .3s ease, opacity .3s ease; }",
  ".rw-tab:hover, .rw-tab:focus-visible{ transform:translate(0,-100%); }",
  ".rw-tab.off{ opacity:0; pointer-events:none; transform:translate(110%,-100%); }",
  ".rw-tab svg{ width:26px; height:26px; }",
  ".rw-tab b{ display:block; font:800 15px/1 var(--font-body); color:var(--gold); text-shadow:0 0 10px var(--gold-glow); animation:rwBlink 1.1s ease-in-out infinite; }",
  ".rw-tab small{ display:block; font:700 8.5px/1.1 var(--font-body); letter-spacing:.12em; text-transform:uppercase; color:var(--ivory-dim); margin-top:3px; }",
  ".rw-tab .g, .rw-tab .i{ text-align:center; }",
  ".rw-tab hr{ width:70%; border:none; border-top:1px solid var(--line); margin:2px 0; }",
  ".rw-tab .lbl{ writing-mode:vertical-rl; transform:rotate(180deg); font:700 9.5px var(--font-body); letter-spacing:.18em; text-transform:uppercase; color:var(--ivory); margin-top:2px; }",
  "@keyframes rwBlink{ 0%,100%{ opacity:1; } 50%{ opacity:.25; } }",
  ".rw-tab .fl{ width:16px; height:12px; flex:none; border-radius:2px; color:var(--ivory-dim); }",
  ".rw-tab.v-a, .rw-tab.v-c{ width:132px; align-items:stretch; gap:7px; padding:12px 16px 12px 12px; }",
  ".rw-tab.v-a .hd{ display:flex; align-items:center; gap:8px; font:800 10.5px/1.15 var(--font-body); letter-spacing:.14em; text-transform:uppercase; color:var(--gold); text-align:left; padding-bottom:7px; border-bottom:1px solid var(--line); }",
  ".rw-tab.v-a .hd svg{ width:24px; height:24px; flex:none; }",
  ".rw-tab.v-a .row{ display:flex; align-items:center; gap:7px; }",
  ".rw-tab.v-a .nm{ flex:1; text-align:left; font:600 11.5px var(--font-body); color:var(--ivory-dim); }",
  ".rw-tab.v-a b, .rw-tab.v-c b{ font-size:16px; }",
  ".rw-tab .ft{ font:600 10.5px var(--font-body); color:var(--ivory-dim); text-align:right; letter-spacing:.04em; }",
  ".rw-tab.v-b{ width:56px; gap:8px; padding:12px 14px 12px 8px; }",
  ".rw-tab.v-b svg:first-child{ width:24px; height:24px; }",
  ".rw-tab.v-b .vt{ writing-mode:vertical-rl; transform:rotate(180deg); display:flex; flex-direction:column; gap:3px; font:800 10px var(--font-body); letter-spacing:.14em; text-transform:uppercase; color:var(--gold); white-space:nowrap; }",
  ".rw-tab.v-b .vt span + span{ color:var(--ivory-dim); font-weight:700; }",
  ".rw-tab.v-b .pill{ display:flex; flex-direction:column; align-items:center; gap:4px; }",
  ".rw-tab.v-b b{ font-size:12.5px; }",
  ".rw-tab.v-b .tg{ font:700 8.5px var(--font-body); letter-spacing:.12em; text-transform:uppercase; color:var(--ivory-dim); }",
  ".rw-tab.v-c .live{ display:flex; align-items:center; gap:6px; font:800 9.5px var(--font-body); letter-spacing:.2em; text-transform:uppercase; color:var(--flame); }",
  ".rw-tab.v-c .live i{ width:7px; height:7px; border-radius:50%; background:var(--flame); box-shadow:0 0 8px var(--flame-glow); animation:rwBlink 1.1s ease-in-out infinite; }",
  ".rw-tab.v-c .hl{ font:700 17px/1.05 var(--font-display); color:var(--ivory); text-align:left; }",
  ".rw-tab.v-c .chip{ display:grid; grid-template-columns:16px 1fr; grid-template-rows:auto auto; column-gap:8px; align-items:center; padding:6px 8px; border-radius:10px; border:1px solid var(--line); background:color-mix(in srgb, var(--stage) 55%, transparent); text-align:left; }",
  ".rw-tab.v-c .chip .fl{ grid-row:span 2; }",
  ".rw-tab.v-c .chip small{ margin:0; }",
  ".rw-tab.v-bc{ width:58px; gap:8px; padding:11px 14px 12px 8px; transition:transform .3s ease, opacity .3s ease, width .35s cubic-bezier(.2,.8,.2,1); }",
  ".rw-tab.v-bc .live{ display:flex; flex-direction:column; align-items:center; gap:4px; font:800 8.5px var(--font-body); letter-spacing:.16em; text-transform:uppercase; color:var(--flame); }",
  ".rw-tab.v-bc .live i{ width:8px; height:8px; border-radius:50%; background:var(--flame); box-shadow:0 0 0 3px color-mix(in srgb, var(--flame) 25%, transparent), 0 0 10px var(--flame-glow); animation:rwBlink 1.1s ease-in-out infinite; }",
  ".rw-tab.v-bc .sl{ display:flex; flex-direction:column; align-items:center; gap:8px; }",
  ".rw-tab.v-bc .sl > svg{ width:24px; height:24px; }",
  ".rw-tab.v-bc .vt{ writing-mode:vertical-rl; transform:rotate(180deg); display:flex; flex-direction:column; gap:3px; font:800 10px var(--font-body); letter-spacing:.14em; text-transform:uppercase; color:var(--gold); white-space:nowrap; }",
  ".rw-tab.v-bc .vt span + span{ color:var(--ivory-dim); font-weight:700; }",
  ".rw-tab.v-bc .pill{ display:flex; flex-direction:column; align-items:center; gap:4px; }",
  ".rw-tab.v-bc .sl b{ font-size:12.5px; }",
  ".rw-tab.v-bc .tg{ font:700 8.5px var(--font-body); letter-spacing:.12em; text-transform:uppercase; color:var(--ivory-dim); }",
  ".rw-tab.v-bc .fu{ display:none; flex-direction:column; align-items:stretch; gap:7px; width:100%; }",
  ".rw-tab.v-bc .hl{ font:700 17px/1.05 var(--font-display); color:var(--ivory); text-align:left; }",
  ".rw-tab.v-bc .chip{ display:grid; grid-template-columns:16px 1fr; column-gap:8px; align-items:center; padding:6px 8px; border-radius:10px; border:1px solid var(--line); background:color-mix(in srgb, var(--stage) 55%, transparent); text-align:left; }",
  ".rw-tab.v-bc .chip .fl{ grid-row:span 2; }",
  ".rw-tab.v-bc .chip b{ font-size:16px; } .rw-tab.v-bc .chip small{ margin:0; }",
  "@media (hover:hover){ .rw-tab.v-bc:hover, .rw-tab.v-bc:focus-visible{ width:140px; align-items:stretch; padding:12px 16px 12px 12px; } .rw-tab.v-bc:hover .live, .rw-tab.v-bc:focus-visible .live{ flex-direction:row; gap:6px; } .rw-tab.v-bc:hover .sl, .rw-tab.v-bc:focus-visible .sl{ display:none; } .rw-tab.v-bc:hover .fu, .rw-tab.v-bc:focus-visible .fu{ display:flex; animation:rwIn .3s ease; } }",
  "@keyframes rwIn{ from{ opacity:0; transform:translateX(8px); } to{ opacity:1; transform:none; } }",
  "@media (max-width:720px){ .rw-tab.v-a, .rw-tab.v-c{ width:126px; padding:9px 14px 9px 9px; } .rw-tab.v-a b, .rw-tab.v-c b{ font-size:13.5px; } .rw-tab.v-c .hl{ font-size:15px; } }",
  "@media (max-width:720px){ .rw-tab{ top:auto; bottom:250px; transform:translateX(4px); padding:9px 12px 9px 7px; } .rw-tab:hover, .rw-tab:focus-visible{ transform:none; } .rw-tab.off{ transform:translateX(110%); } .rw-tab b{ font-size:13px; } .rw-pop{ padding:10px; } }",
  /* v77: premium live card placed on the Bookstore and Contribution pages (<div data-record-card>) */
  ".rw-pc{ position:relative; overflow:hidden; margin-top:26px; border-radius:22px; padding:22px 24px; color:var(--ivory); font-family:var(--font-body); background:radial-gradient(120% 120% at 0% 0%, color-mix(in srgb, var(--gold) 20%, var(--stage-2)), var(--stage-2) 55%), var(--stage-2); border:1px solid color-mix(in srgb, var(--gold) 55%, transparent); box-shadow:0 22px 60px rgba(0,0,0,.45), 0 0 50px var(--gold-glow); }",
  ".rw-pc::before{ content:''; position:absolute; inset:0; background:linear-gradient(115deg, transparent 35%, color-mix(in srgb, var(--gold) 14%, transparent) 50%, transparent 65%); transform:translateX(-100%); animation:rwShine 6s ease-in-out infinite; pointer-events:none; }",
  "@keyframes rwShine{ 0%,55%{ transform:translateX(-100%); } 85%,100%{ transform:translateX(100%); } }",
  ".rw-pc-top{ display:flex; align-items:center; gap:10px; flex-wrap:wrap; }",
  ".rw-pc-top .live{ display:inline-flex; align-items:center; gap:6px; font:800 10.5px var(--font-body); letter-spacing:.16em; text-transform:uppercase; color:#ff5a4e; border:1px solid color-mix(in srgb, #ff5a4e 50%, transparent); border-radius:999px; padding:4px 9px; }",
  ".rw-pc-top .live i{ width:7px; height:7px; border-radius:50%; background:#ff5a4e; animation:rwPulse 1.4s ease-in-out infinite; }",
  "@keyframes rwPulse{ 0%,100%{ opacity:1; box-shadow:0 0 0 0 rgba(255,90,78,.6); } 50%{ opacity:.55; box-shadow:0 0 0 6px rgba(255,90,78,0); } }",
  ".rw-pc-top .ey{ font:700 11px var(--font-body); letter-spacing:.2em; text-transform:uppercase; color:var(--gold); }",
  ".rw-pc h3{ font-family:var(--font-display); font-size:clamp(22px,3vw,30px); line-height:1.15; margin:10px 0 4px; color:var(--ivory); }",
  ".rw-pc h3 b{ color:var(--gold); }",
  ".rw-pc .sub{ color:var(--ivory-dim); font-size:14px; margin:0 0 16px; }",
  ".rw-pc-grid{ display:grid; grid-template-columns:1fr 1fr; gap:14px; }",
  ".rw-pc-rec{ display:grid; grid-template-columns:44px 1fr; gap:12px; align-items:start; padding:14px; border-radius:16px; border:1px solid var(--line); background:color-mix(in srgb, var(--stage) 55%, transparent); }",
  ".rw-pc-rec svg{ width:44px; height:44px; }",
  ".rw-pc-rec .o{ font-weight:700; font-size:14.5px; }",
  ".rw-pc-rec .t{ font-size:12px; color:var(--ivory-dim); margin-top:2px; }",
  ".rw-pc-rec .big{ font:700 clamp(30px,4vw,40px)/1 var(--font-display); color:var(--gold); margin-top:8px; }",
  ".rw-pc-rec .big small{ font:700 11px var(--font-body); letter-spacing:.14em; text-transform:uppercase; color:var(--ivory-dim); margin-left:6px; }",
  ".rw-pc-rec .rw-bar{ margin:10px 0 6px; }",
  ".rw-pc-rec .rw-num{ font-size:12px; }",
  ".rw-pc-act{ display:flex; gap:10px; flex-wrap:wrap; margin-top:16px; align-items:center; }",
  ".rw-pc-act .note{ font-size:11.5px; color:var(--ivory-dim); flex:1 1 260px; }",
  "@media (max-width:720px){ .rw-pc{ padding:18px 16px; } .rw-pc-grid{ grid-template-columns:1fr; } }",
  ".rw-line{ margin:16px 0 0; font-size:15px; line-height:1.55; color:var(--ivory); text-align:left; hyphens:none; } .rw-line b{ color:var(--gold); }",
  ".rw-pipe{ margin-top:34px; padding-top:30px; border-top:1px solid var(--line); }",
  ".rw-pipe h2{ font-size:clamp(26px,3.4vw,40px); line-height:1.15; text-wrap:balance; }",
  ".rw-pipe-bar{ display:flex; gap:3px; height:18px; margin-top:24px; } .rw-pipe-bar i{ display:block; min-width:8px; border-radius:3px; }",
  ".rw-pipe .p1{ --k:var(--emerald); } .rw-pipe .p2{ --k:var(--gold); } .rw-pipe .p3{ --k:var(--flame); } .rw-pipe .p4{ --k:var(--violet); } .rw-pipe-bar i{ background:var(--k); }",
  ".rw-pipe-st{ list-style:none; margin:18px 0 0; padding:0; display:grid; grid-template-columns:repeat(4,1fr); gap:20px; } .rw-pipe-st b{ display:block; font:600 clamp(32px,4.4vw,52px)/1 var(--font-display); color:var(--ivory); font-variant-numeric:tabular-nums; } .rw-pipe-st span{ display:flex; align-items:flex-start; gap:8px; margin-top:8px; font-size:14px; line-height:1.4; text-align:left; color:var(--ivory-dim); } .rw-pipe-st span::before{ content:''; width:10px; height:10px; margin-top:5px; border-radius:3px; background:var(--k); flex:none; }",
  ".rw-pipe-math{ display:grid; grid-template-columns:1fr 1fr; gap:28px; margin-top:28px; } .rw-pipe-math p{ font-size:16px; line-height:1.55; color:var(--ivory-dim); text-align:left; margin:0; } .rw-pipe-math b{ color:var(--gold); font:600 22px var(--font-display); }",
  ".rw-pipe-act{ display:flex; align-items:center; justify-content:space-between; gap:20px; flex-wrap:wrap; margin-top:28px; } .rw-pipe-act p{ font:500 20px/1.4 var(--font-display); color:var(--ivory); margin:0; text-align:left; }",
  ".rw-pipe-fine{ font-size:12.5px; color:var(--ivory-dim); margin-top:16px; }",
  ".rw-pp{ display:grid; grid-template-columns:62px 1fr; gap:14px; align-items:center; margin:0 0 4px; padding:12px 14px; border-radius:14px; border:1px solid var(--emerald); background:color-mix(in srgb, var(--emerald) 18%, transparent); color:var(--ivory); text-decoration:none; } .rw-pp:hover, .rw-pp:focus-visible{ border-color:var(--gold); } .rw-pp img{ width:100%; height:auto; display:block; border-radius:5px; } .rw-pp span{ display:block; }",
  ".rw-pp .k{ font:700 12px var(--font-body); color:var(--gold); } .rw-pp strong{ display:block; font:600 17px/1.25 var(--font-display); margin-top:2px; } .rw-pp .t{ font-size:12.5px; line-height:1.45; color:var(--ivory-dim); margin-top:3px; } .rw-pp .t b{ color:var(--ivory); }",
  ".rw-pp .rw-ver, .rw-ver{ display:inline-flex; align-items:center; gap:7px; margin-top:8px; padding:4px 10px; border-radius:999px; font:600 12px var(--font-body); color:var(--ivory); border:1px solid color-mix(in srgb, var(--gold) 60%, transparent); } .rw-ver i{ width:7px; height:7px; border-radius:50%; background:var(--gold); animation:rwBlink 1.6s ease-in-out infinite; }",
  ".rw-pp.lead{ grid-template-columns:128px 1fr; gap:18px; margin-top:12px; padding:14px; } .rw-pp.lead strong{ font-size:22px; line-height:1.18; } .rw-pp.lead .v{ font-size:13px; line-height:1.5; color:var(--ivory-dim); margin-top:10px; } .rw-pp.lead .v b{ font:600 34px/1 var(--font-display); color:var(--gold); } .rw-h.sm{ font-size:21px; margin-top:18px; }",
  "@media (prefers-reduced-motion: reduce){ .rw-ver i{ animation:none; } }",
  "@media (max-width:420px){ .rw-pp.lead{ grid-template-columns:96px 1fr; gap:14px; } .rw-pp.lead strong{ font-size:18px; } }",
  ".rw-poem-s{ display:grid; grid-template-columns:54px 1fr auto; gap:14px; align-items:center; margin-top:16px; padding:12px 14px; border-radius:16px; border:1px solid color-mix(in srgb, var(--emerald) 60%, transparent); background:color-mix(in srgb, var(--emerald) 14%, transparent); color:var(--ivory); text-decoration:none; position:relative; } .rw-poem-s:hover, .rw-poem-s:focus-visible{ border-color:var(--gold); } .rw-poem-s img{ width:54px; height:auto; border-radius:5px; display:block; }",
  ".rw-poem-s small{ display:block; font:700 11.5px var(--font-body); color:var(--gold); } .rw-poem-s b{ display:block; font:600 18px/1.25 var(--font-display); margin-top:2px; } .rw-poem-s i{ display:block; font-style:normal; font-size:13px; line-height:1.45; color:var(--ivory-dim); margin-top:3px; } .rw-poem-s em{ font-style:normal; font-size:18px; color:var(--gold); }",
  ".rw-poem{ display:grid; grid-template-columns:260px 1fr; gap:44px; align-items:center; } .rw-poem-c img{ width:100%; height:auto; display:block; border-radius:10px; box-shadow:0 24px 60px rgba(0,0,0,.45); } .rw-poem h2{ font-size:clamp(26px,3.4vw,40px); line-height:1.15; margin:8px 0 0; text-wrap:balance; } .rw-poem-by{ margin-top:10px; font-size:16px; color:var(--ivory-dim); } .rw-poem-by b{ color:var(--ivory); }",
  ".rw-poem-bars{ margin-top:24px; display:grid; gap:14px; } .rw-poem-bars > div{ display:grid; grid-template-columns:1fr auto; gap:6px 12px; font-size:14px; } .rw-poem-bars span{ color:var(--ivory-dim); } .rw-poem-bars b{ color:var(--ivory); font-variant-numeric:tabular-nums; } .rw-poem-bars i{ grid-column:1/-1; order:3; height:14px; border-radius:3px; background:var(--violet); } .rw-poem-bars i.me{ background:var(--emerald); }",
  ".rw-poem-t{ margin-top:22px; font-size:16px; line-height:1.6; color:var(--ivory-dim); max-width:62ch; text-align:left; } .rw-poem-t b{ color:var(--gold); } .rw-poem-a{ display:flex; flex-wrap:wrap; gap:10px; margin-top:20px; }",
  "@media (max-width:720px){ .rw-poem{ grid-template-columns:1fr; gap:26px; } .rw-poem-c{ max-width:200px; } }",
  "@media (max-width:720px){ .rw-pipe-st{ grid-template-columns:1fr 1fr; } .rw-pipe-math{ grid-template-columns:1fr; gap:14px; } }",
  "@media (prefers-reduced-motion: reduce){ .rw-pc::before, .rw-pc-top .live i{ animation:none; } }",
  "@media (prefers-reduced-motion: reduce){ .rw-pop, .rw-card, .rw-bar i, .rw-tab{ transition:none; } .rw-tab b, .rw-tab .live i{ animation:none; } }"
  ].join("\n");
  function addCss(){ if (document.getElementById("rwCss")) return; var s = document.createElement("style"); s.id = "rwCss"; s.textContent = CSS; document.head.appendChild(s); }

  function recRow(key, count, st){
    var r = REC[key], s = st[key];
    return '<div class="rw-rec">' + BADGE[key] + '<div><div class="o">' + esc(r.org) + '</div><div class="t">' + esc(r.title) + ' · now ' + n(r.count) + ' (' + esc(r.holder) + ')</div>' +
      '<div class="rw-bar"><i data-w="' + s.pct.toFixed(2) + '"></i></div>' +
      '<div class="rw-num"><span><b>' + n(count) + '</b> of ' + n(s.need) + ' books</span><span class="left">' + n(s.left) + ' to go</span></div></div></div>';
  }
  function grow(root){ setTimeout(function(){ root.querySelectorAll(".rw-bar i").forEach(function(i){ i.style.width = Math.max(1.5, +i.getAttribute("data-w")) + "%"; }); }, 60); }

  // ---------------- pop-up
  function popup(force){
    loadCatalog().then(function(c){
      if (!c.count) return;
      var st = stats(c.count), last = parseInt(store.get("vs_rec_last"), 10) || 0, gained = last && c.count > last ? c.count - last : 0;
      store.set("vs_rec_last", String(c.count)); store.set("vs_rec_seen", today());
      addCss();
      var lead = (window.RW_POP_STYLE || POP_STYLE) === "b";
      var wrap = document.createElement("div"); wrap.className = "rw-pop"; wrap.setAttribute("role", "dialog"); wrap.setAttribute("aria-modal", "true"); wrap.setAttribute("aria-labelledby", "rwPopH");
      wrap.innerHTML = '<div class="rw-card"><button type="button" class="rw-x" aria-label="Close">×</button>' +
        '<div class="rw-eyebrow">Record Watch · Sanatani V</div>' +
        (lead ? poemPop(true) : '') + '<h2 class="rw-h' + (lead ? ' sm' : '') + '" id="rwPopH">Only <b>' + n(st.ibr.left) + '</b> more books to break the India Book of Records</h2>' +
        '<p class="rw-sub">Vishal Singh, writing as <b>Sanatani V</b>, has published <b>' + n(c.count) + '</b> books so far. His goal is to become the author with the highest number of published books under his pen name, first in India, then in the world.</p>' +
        (gained ? '<div class="rw-new">🎉 ' + gained + ' new book' + (gained > 1 ? 's' : '') + ' since your last visit</div>' : '') +
        (lead ? '' : poemPop(false)) + recRow("ibr", c.count, st) + recRow("gwr", c.count, st) +
        '<p class="rw-line">' + pipeLine(c) + '</p>' +
        '<div class="rw-acts"><a class="rw-go" href="records.html#predict">Predict when he’ll break it</a><a class="rw-ghost" href="records.html">Follow the progress</a></div>' +
        '<p class="rw-fine">The counter updates automatically each time a new book is released. Sanatani V is not affiliated with or endorsed by India Book of Records, Guinness World Records or RecordSetter; both book records will be claimed through each organisation’s official process.</p></div>';
      document.body.appendChild(wrap);
      tab(c.count, st, true);
      var prevFocus = document.activeElement;
      function close(){ wrap.classList.remove("show"); setTimeout(function(){ wrap.remove(); tab(c.count, st, false); }, 450); document.removeEventListener("keydown", onKey); if (prevFocus && prevFocus.focus) prevFocus.focus(); }
      function onKey(e){ if (e.key === "Escape") close(); }
      wrap.addEventListener("click", function(e){ if (e.target === wrap) close(); });
      wrap.querySelector(".rw-x").addEventListener("click", close);
      document.addEventListener("keydown", onKey);
      requestAnimationFrame(function(){ wrap.classList.add("show"); grow(wrap); wrap.querySelector(".rw-x").focus(); });
    });
  }
  // left-edge tab: the countdown stays visible after the pop-up is closed; click to slide it open again
  function tab(count, st, hide){
    var t = document.querySelector(".rw-tab");
    if (!t) {
      t = document.createElement("button"); t.type = "button"; t.className = "rw-tab off";
      t.setAttribute("aria-label", "Open Record Watch: books to go for the India and world records");
      t.addEventListener("click", function(){ if (!document.querySelector(".rw-pop")) popup(); });
      document.body.appendChild(t);
    }
    var V = window.RW_TAB_STYLE || TAB_STYLE; t.className = t.className.replace(/\s?v-(bc|a|b|c)\b/g, "") + " v-" + V;
    var IN = '<svg class="fl" viewBox="0 0 18 12" aria-hidden="true"><rect width="18" height="4" fill="#FF9933"/><rect y="4" width="18" height="4" fill="#fff"/><rect y="8" width="18" height="4" fill="#138808"/><circle cx="9" cy="6" r="1.4" fill="none" stroke="#000080" stroke-width=".6"/></svg>';
    var GL = '<svg class="fl" viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="7.6" fill="none" stroke="currentColor" stroke-width="1.3"/><ellipse cx="9" cy="9" rx="3.4" ry="7.6" fill="none" stroke="currentColor" stroke-width="1.1"/><path d="M1.6 9h14.8M3 5.2h12M3 12.8h12" stroke="currentColor" stroke-width="1"/></svg>';
    var LIVE = '<span class="live"><i></i>Live</span>';
    var SLIM = BADGE.ibr + '<span class="vt"><span>Record attempt</span><span>India &amp; World</span></span>' +
      '<span class="pill">' + IN + '<b>' + n(st.ibr.left) + '</b></span><span class="pill">' + GL + '<b>' + n(st.gwr.left) + '</b></span><span class="tg">to go</span>';
    var CARD = '<span class="hl">Breaking<br>records</span>' +
      '<span class="chip">' + IN + '<b>' + n(st.ibr.left) + '</b><small>India</small></span>' +
      '<span class="chip">' + GL + '<b>' + n(st.gwr.left) + '</b><small>World</small></span>' +
      '<span class="ft">books to go · click to open ›</span>';
    if (V === "bc") t.innerHTML = LIVE + '<span class="sl">' + SLIM + '</span><span class="fu">' + CARD + '</span>';
    else if (V === "a") t.innerHTML = '<span class="hd">' + BADGE.ibr + '<span>Record<br>attempt</span></span>' +
      '<span class="row">' + IN + '<span class="nm">India</span><b>' + n(st.ibr.left) + '</b></span>' +
      '<span class="row">' + GL + '<span class="nm">World</span><b>' + n(st.gwr.left) + '</b></span>' +
      '<span class="ft">books to go ›</span>';
    else if (V === "b") t.innerHTML = BADGE.ibr + '<span class="vt"><span>Record attempt</span><span>India &amp; World</span></span>' +
      '<span class="pill">' + IN + '<b>' + n(st.ibr.left) + '</b></span><span class="pill">' + GL + '<b>' + n(st.gwr.left) + '</b></span><span class="tg">to go</span>';
    else t.innerHTML = '<span class="live"><i></i>Live</span><span class="hl">Breaking<br>records</span>' +
      '<span class="chip">' + IN + '<b>' + n(st.ibr.left) + '</b><small>India</small></span>' +
      '<span class="chip">' + GL + '<b>' + n(st.gwr.left) + '</b><small>World</small></span>' +
      '<span class="ft">books to go</span>';
    t.classList.toggle("off", !!hide);
  }
  window.VSRecords = { show: function(){ popup(true); }, records: REC };
  // v70: the panel opens by itself once per visit (the first page a visitor lands on); after that only the tab shows
  var shown = false; try { shown = sessionStorage.getItem("vs_rec_shown") === "1"; sessionStorage.setItem("vs_rec_shown", "1"); } catch (e) {}
  if (!onPage && !SKIP.test("/" + file)) {
    var hidden = false; try { hidden = localStorage.getItem("vs_tuck_records") === "1"; } catch (e) {}   // visitor pushed Record Watch to the edge
    if (!shown && !hidden && !/[?&]edit(=|&|$)/.test(location.search)) popup();
    else loadCatalog().then(function(c){ if (c.count) { addCss(); tab(c.count, stats(c.count), false); } });
  }
  // v77: premium live card on the Bookstore and Contribution pages — same live count as the pop-up
  var pipeSlot = document.getElementById("rwPipe");
  if (pipeSlot) loadCatalog().then(function(c){ pipeSlot.innerHTML = pipeline(c); });
  var poemSlot = document.getElementById("rwPoem");
  if (poemSlot) { poemSlot.innerHTML = poemBlock(); if (location.hash === "#poem") loadCatalog().then(function(){ setTimeout(function(){ document.getElementById("poem").scrollIntoView(); }, 300); }); }
  var cardSlots = document.querySelectorAll("[data-record-card]");
  if (cardSlots.length) loadCatalog().then(function(c){
    if (!c.count) return; addCss(); var st = stats(c.count);
    function rec(key){ var r = REC[key], x = st[key];
      return '<div class="rw-pc-rec">' + BADGE[key] + '<div><div class="o">' + esc(r.org) + '</div><div class="t">' + esc(r.title) + ' · current record ' + n(r.count) + ' (' + esc(r.holder) + ')</div>' +
        '<div class="big">' + n(x.left) + '<small>books to go</small></div>' +
        '<div class="rw-bar"><i data-w="' + x.pct.toFixed(2) + '"></i></div>' +
        '<div class="rw-num"><span><b>' + n(c.count) + '</b> of ' + n(x.need) + ' needed</span><span class="left">' + x.pct.toFixed(1) + '%</span></div></div></div>'; }
    cardSlots.forEach(function(el){
      el.innerHTML = '<div class="rw-pc" role="region" aria-label="Record Watch">' +
        '<div class="rw-pc-top"><span class="live"><i></i>Live</span><span class="ey">Record Watch · Sanatani V</span></div>' +
        '<h3><b>' + n(c.count) + '</b> books published — attempting the India &amp; World records</h3>' +
        '<p class="sub">Every new book on this page moves the counters. Only <b style="color:var(--gold)">' + n(st.ibr.left) + '</b> more to break the India Book of Records.</p>' +
        '<div class="rw-pc-grid">' + rec("ibr") + rec("gwr") + '</div>' +
        '<p class="rw-line">' + pipeLine(c) + '</p>' +
        poemStrip() +
        '<div class="rw-pc-act"><a class="btn btn-accent" href="records.html#predict">Predict when he\'ll break it</a><a class="btn" href="records.html">Follow the progress</a>' +
        '<span class="note">Counts update automatically with each release. Not affiliated with or endorsed by India Book of Records, Guinness World Records or RecordSetter.</span></div></div>';
      grow(el);
    });
  });
  if (!onPage) return;

  // ---------------- records.html
  addCss();
  var $ = function(id){ return document.getElementById(id); };
  function post(body){ return fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).then(function(r){ return r.json().then(function(j){ if (!j.ok) { var e = new Error(j.reason || "error"); e.reason = j.reason; throw e; } return j; }); }); }
  function why(er){ return ({ name: "Please enter your name.", date: "Please pick at least one date.", "slow-down": "You just sent one — please wait a minute.", "not-configured": "Predictions open soon. Please try again later.", "wrong-key": "Wrong owner password." })[er && er.reason] || "Something went wrong. Please try again."; }

  loadCatalog().then(function(c){
    var st = stats(c.count);
    $("rwCount").textContent = n(c.count);
    $("rwLeft").textContent = n(st.ibr.left);
    ["ibr", "gwr"].forEach(function(k){
      var r = REC[k], s = st[k], el = $("rw-" + k);
      el.innerHTML = '<div class="rwp-badge">' + BADGE[k] + '</div><div class="rwp-org">' + esc(r.org) + '</div><div class="rwp-title">' + esc(r.title) + '</div>' +
        '<div class="rwp-big"><b>' + n(s.left) + '</b><span>books to go</span></div>' +
        '<div class="rw-bar big"><i data-w="' + s.pct.toFixed(2) + '"></i></div>' +
        '<div class="rw-num"><span><b>' + n(c.count) + '</b> published</span><span>' + n(s.need) + ' needed to break it</span></div>' +
        '<p class="rwp-holder">Current record: <b>' + n(r.count) + '</b> books by ' + esc(r.holder) + ' (' + esc(r.confirmed) + '). <a href="' + r.source + '" target="_blank" rel="noopener">See the record</a></p>';
    });
    grow(document);
    var latest = c.books.slice().sort(function(a, b){ return ((b.formats && b.formats.ebook && b.formats.ebook.kdpPublished) || "").localeCompare((a.formats && a.formats.ebook && a.formats.ebook.kdpPublished) || ""); }).slice(0, 6);
    $("rwLatest").innerHTML = latest.map(function(b){
      return '<a class="rwp-book" href="bookstore.html#book-' + esc(b.id) + '">' + (b.cover ? '<img src="' + esc(b.cover) + '" alt="' + esc(b.title) + ' cover" loading="lazy">' : '<span class="rwp-nocover">' + esc(b.title) + '</span>') + '<span>' + esc(b.title) + '</span></a>';
    }).join("");
    store.set("vs_rec_last", String(c.count)); store.set("vs_rec_seen", today());
  });

  // prediction form
  var ySel = $("rwGwr"), y0 = new Date().getFullYear();
  for (var y = y0; y <= y0 + 40; y++) { var o = document.createElement("option"); o.value = o.textContent = y; ySel.appendChild(o); }
  $("rwIbr").min = y0 + "-01";
  $("rwForm").addEventListener("submit", function(e){
    e.preventDefault();
    var f = e.target, m = $("rwMsg"), btn = f.querySelector("button[type=submit]");
    btn.disabled = true; m.textContent = "Sending…";
    post({ action: "predict", name: f.name.value, city: f.city.value, ibr: f.ibr.value, gwr: f.gwr.value, message: f.message.value, website: f.website.value })
      .then(function(){ f.reset(); m.textContent = "Thank you! Your prediction will appear here once Sanatani V has read it."; })
      .catch(function(er){ m.textContent = why(er); })
      .then(function(){ btn.disabled = false; });
  });

  function card(p){
    return '<article class="rwp-pred"><div class="rwp-who"><b>' + esc(p.name) + '</b>' + (p.city ? ' · ' + esc(p.city) : '') + '<time>' + new Date(p.at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) + '</time></div>' +
      '<div class="rwp-dates"><span>🇮🇳 India record: <b>' + fmtYM(p.ibr) + '</b></span><span>🌍 World record: <b>' + (p.gwr || "—") + '</b></span></div>' +
      (p.message ? '<p>' + esc(p.message) + '</p>' : '') +
      (p.reply ? '<div class="rwp-reply"><b>Sanatani V replied:</b> ' + esc(p.reply) + '</div>' : '') + '</article>';
  }
  function loadList(){
    fetch(API + "?list=1", { cache: "no-store" }).then(function(r){ return r.json(); }).then(function(j){
      if (!j || !j.ok) { $("rwWall").innerHTML = '<p class="rwp-empty">Predictions open soon.</p>'; return; }
      $("rwTotal").textContent = n(j.total);
      $("rwAvgIbr").textContent = j.avg && j.avg.ibr ? fmtYM(j.avg.ibr) : "—";
      $("rwAvgGwr").textContent = j.avg && j.avg.gwr ? j.avg.gwr : "—";
      $("rwWall").innerHTML = j.items.length ? j.items.map(card).join("") : '<p class="rwp-empty">Be the first to predict!</p>';
    }).catch(function(){ $("rwWall").innerHTML = '<p class="rwp-empty">Predictions open soon.</p>'; });
  }
  loadList();

  // owner panel
  var key = store.get(LS_KEY);
  function thanks(p){ return "Thank you, " + p.name.split(" ")[0] + ", for your support and your prediction! 🙏 Every new book brings us closer — keep watching. — Sanatani V"; }
  function loadOwner(){
    $("rwOwn").hidden = !key; $("rwOwnLink").textContent = key ? "Leave owner mode" : "Owner";
    if (!key) return;
    post({ action: "owner-list", key: key }).then(function(j){
      var pend = j.items.filter(function(p){ return p.status === "pending"; }).length;
      $("rwOwnHead").textContent = pend + " waiting for approval · " + j.items.length + " in all";
      $("rwOwnList").innerHTML = j.items.length ? j.items.map(function(p){
        var st = p.status === "approved" ? "✅ Visible" : p.status === "hidden" ? "🙈 Hidden" : "⏳ Waiting";
        return '<div class="own-order" data-id="' + esc(p.id) + '"><div style="display:flex; justify-content:space-between; gap:10px; flex-wrap:wrap;"><b>' + esc(p.name) + (p.city ? ' · ' + esc(p.city) : '') + '</b><span>' + st + '</span></div>' +
          '<div style="margin-top:4px; color:var(--ivory-dim);">India record: ' + fmtYM(p.ibr) + ' · World record: ' + (p.gwr || "—") + ' · ' + new Date(p.at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) + '</div>' +
          (p.message ? '<div style="margin-top:6px; white-space:pre-wrap;">' + esc(p.message) + '</div>' : '') +
          '<textarea data-reply rows="2" style="width:100%; margin-top:10px; padding:10px 12px; border:1px solid var(--line); background:rgba(255,255,255,.04); border-radius:10px; color:var(--ivory); font:inherit; font-size:13px;">' + esc(p.reply || (p.status === "pending" ? thanks(p) : "")) + '</textarea>' +
          '<div class="ac">' + (p.status !== "approved" ? '<button type="button" data-act="approve">Approve and publish with reply</button>' : '<button type="button" data-act="reply">Save reply</button>') +
          (p.status !== "hidden" ? '<button type="button" data-act="hide">Hide</button>' : '') + '<button type="button" data-act="delete">Delete</button></div></div>';
      }).join("") : '<p style="color:var(--ivory-dim); margin-top:10px;">No predictions yet.</p>';
    }).catch(function(er){ if (er.reason === "wrong-key") { key = ""; store.set(LS_KEY, ""); loadOwner(); } else $("rwOwnList").innerHTML = "<p>" + esc(why(er)) + "</p>"; });
  }
  $("rwOwnList").addEventListener("click", function(e){
    var b = e.target.closest("[data-act]"); if (!b) return;
    var box = b.closest(".own-order"), act = b.getAttribute("data-act");
    if (act === "delete" && !confirm("Delete this prediction for good?")) return;
    b.disabled = true;
    post({ action: act, key: key, id: box.getAttribute("data-id"), reply: box.querySelector("[data-reply]").value })
      .then(function(){ loadOwner(); loadList(); }).catch(function(er){ alert(why(er)); b.disabled = false; });
  });
  $("rwOwnLink").addEventListener("click", function(){ if (key) { key = ""; store.set(LS_KEY, ""); loadOwner(); return; } $("rwOwnLogin").hidden = !$("rwOwnLogin").hidden; if (!$("rwOwnLogin").hidden) $("rwOwnPass").focus(); });
  $("rwOwnLogin").addEventListener("submit", function(e){
    e.preventDefault(); var k = $("rwOwnPass").value.trim(), m = $("rwOwnLoginMsg"); m.textContent = "Checking…";
    post({ action: "check", key: k }).then(function(){ key = k; store.set(LS_KEY, k); $("rwOwnPass").value = ""; $("rwOwnLogin").hidden = true; m.textContent = ""; loadOwner(); }).catch(function(er){ m.textContent = why(er); });
  });
  if (location.hash === "#owner" && !key) $("rwOwnLogin").hidden = false;
  loadOwner();
})();
