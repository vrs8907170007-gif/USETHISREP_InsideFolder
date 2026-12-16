/* Look & Feel panel (v68) — visitor-chosen colour theme and font style.
   - Loaded in <head> of every page so a saved look applies before the page paints.
   - Every theme keeps the site's dark "stage" layout: only the CSS variables in css/base.css change.
   - "Original" removes everything and restores the owner's default look.
   Saved per visitor in localStorage: vs_theme, vs_font. */
(function(){
  "use strict";
  var KEY_T = "vs_theme", KEY_F = "vs_font";
  // [id, name, group, stage, stage2, stage3, ivory, ivory-dim, gold, violet, emerald, flame]
  var THEMES = [
["cosmic-navy", "Cosmic Navy", "Midnight & Cosmic", "#0b1020", "#131826", "#1d202e", "#f5ecd7", "#aaa69c", "#d4af37", "#7d6bff", "#3fb68b", "#e9744a"],
["starlight", "Starlight", "Midnight & Cosmic", "#0a0e1a", "#121622", "#1b1f2b", "#eef2ff", "#a5a9b6", "#c9d6ff", "#8f7bff", "#4cc9a6", "#ff8a65"],
["nebula", "Nebula", "Midnight & Cosmic", "#120c22", "#1a142a", "#231d33", "#f3eaff", "#aba3b8", "#e6b8ff", "#9d6bff", "#45c4b0", "#ff7aa8"],
["aurora", "Aurora", "Midnight & Cosmic", "#07141a", "#0f1c22", "#18252b", "#e8fbf6", "#a0b1b0", "#7ef0c8", "#8c7bff", "#2fd3a0", "#ffb36b"],
["galaxy-plum", "Galaxy Plum", "Midnight & Cosmic", "#150a1c", "#1d1224", "#261b2c", "#f7ecf5", "#afa4b0", "#f0b45a", "#b37bff", "#4fbf9a", "#ff6f61"],
["moonlit", "Moonlit Silver", "Midnight & Cosmic", "#0d0f14", "#15171c", "#1e2025", "#f1f3f6", "#a8aaae", "#c0c8d4", "#8a93ff", "#5fbfa3", "#e3896a"],
["deep-space", "Deep Space", "Midnight & Cosmic", "#05060a", "#0d0e12", "#16171b", "#ecedf2", "#a2a3a8", "#ffd166", "#7b61ff", "#06d6a0", "#ef476f"],
["twilight", "Twilight Indigo", "Midnight & Cosmic", "#100e24", "#18162c", "#211e34", "#efeaff", "#a8a4b9", "#ffc46b", "#9a8cff", "#56c7a8", "#ff8c6b"],
["royal-sapphire", "Royal Sapphire", "Royal & Jewel", "#081226", "#101a2d", "#1a2336", "#f2f5fb", "#a7acb7", "#e0b35a", "#6f8bff", "#34b38a", "#e8664a"],
["emerald-palace", "Emerald Palace", "Royal & Jewel", "#06150f", "#0e1d17", "#182620", "#f0f7f2", "#a5afa9", "#e2c36b", "#8f7cff", "#3cc48f", "#f07a55"],
["ruby-court", "Ruby Court", "Royal & Jewel", "#1a070c", "#220f14", "#2b181d", "#fbeef0", "#b3a4a7", "#f2c46d", "#b07bff", "#4fbf96", "#ff5c6c"],
["amethyst", "Amethyst", "Royal & Jewel", "#140a20", "#1c1228", "#251b30", "#f5eefc", "#ada5b6", "#d8b4fe", "#a78bfa", "#4ade80", "#fb7185"],
["topaz", "Imperial Topaz", "Royal & Jewel", "#140f08", "#1c1710", "#252019", "#faf3e6", "#b0aa9f", "#f5b942", "#a58bff", "#4fb98d", "#f07a4a"],
["onyx-gold", "Onyx & Gold", "Royal & Jewel", "#0a0a0a", "#121212", "#1c1b1a", "#f6f1e4", "#aaa79e", "#e6c068", "#9b83ff", "#47b58c", "#e8704a"],
["peacock", "Peacock", "Royal & Jewel", "#04161a", "#0c1e22", "#15272b", "#eaf8f7", "#a0b0b0", "#e9c46a", "#7f8cff", "#2ec4b6", "#f4845f"],
["garnet", "Garnet Velvet", "Royal & Jewel", "#17080d", "#1f1015", "#28191e", "#f8edf0", "#b0a4a7", "#e7b96a", "#c08bff", "#5ac2a0", "#ff6b81"],
["forest", "Deep Forest", "Earth & Forest", "#0a140d", "#121c15", "#1b251e", "#eef5ec", "#a5ada5", "#d9c27a", "#a08cff", "#6fcf8a", "#e98a5a"],
["moss", "Moss & Stone", "Earth & Forest", "#10130e", "#181b16", "#21241e", "#eff1e8", "#a8aaa2", "#c9c27a", "#9d93ff", "#8bc56a", "#e0905e"],
["sandalwood", "Sandalwood", "Earth & Forest", "#16100b", "#1e1813", "#27211b", "#f8efe3", "#b0a89e", "#e0a96d", "#b39cff", "#7fbf8f", "#e8784f"],
["coffee", "Coffee House", "Earth & Forest", "#140e0a", "#1c1611", "#251f1a", "#f5ebdf", "#ada49b", "#d8a36a", "#a996ff", "#79b98c", "#e38058"],
["terracotta", "Terracotta Night", "Earth & Forest", "#170c08", "#1f1410", "#281d18", "#f9ece3", "#b1a49d", "#f0a868", "#a79bff", "#76c095", "#ff7b54"],
["olive", "Olive Grove", "Earth & Forest", "#11120a", "#191a12", "#22231a", "#f2f1e4", "#aaaa9e", "#d6c768", "#a79cff", "#9cc46a", "#e9915d"],
["cedar", "Cedar", "Earth & Forest", "#120f0c", "#1a1714", "#23201c", "#f3ede6", "#aba6a0", "#cfa978", "#9f97ff", "#74b896", "#df8562"],
["jungle", "Monsoon Jungle", "Earth & Forest", "#06120c", "#0e1a14", "#17231d", "#e9f6ee", "#a0ada6", "#f2d16b", "#8f8bff", "#3ddc84", "#ff8f5a"],
["ocean", "Deep Ocean", "Ocean & Sky", "#061420", "#0e1c28", "#172530", "#eaf4fb", "#a1acb5", "#f0c674", "#7c8cff", "#2ec4a6", "#ff8a6b"],
["arctic", "Arctic Night", "Ocean & Sky", "#0a121a", "#121a22", "#1b232b", "#eef6fb", "#a5adb3", "#9fd8ff", "#8b9bff", "#5fd1b5", "#ff9a76"],
["lagoon", "Blue Lagoon", "Ocean & Sky", "#041719", "#0c1f21", "#15282a", "#e6f8f7", "#9eb0b0", "#5fe0d4", "#8a8dff", "#3cc98f", "#ffad6b"],
["navy-brass", "Navy & Brass", "Ocean & Sky", "#0a1222", "#121a29", "#1b2331", "#f3f1ea", "#a8aaaa", "#d6b16a", "#8090ff", "#45b392", "#e47a56"],
["midnight-teal", "Midnight Teal", "Ocean & Sky", "#071518", "#0f1d20", "#182629", "#ebf6f5", "#a2aeae", "#e6c070", "#8d8cff", "#2fb8a8", "#f28466"],
["storm", "Storm Grey", "Ocean & Sky", "#0e1216", "#161a1e", "#1f2327", "#eef1f4", "#a6aaad", "#d8c08a", "#94a0ff", "#6bbfa6", "#e59072"],
["cobalt", "Cobalt", "Ocean & Sky", "#060e24", "#0e162c", "#171f34", "#edf1fb", "#a3a8b6", "#ffd27a", "#6d8dff", "#3ec7a2", "#ff7d66"],
["sky-dusk", "Sky at Dusk", "Ocean & Sky", "#0d1020", "#151828", "#1e2130", "#f2f0fb", "#a9a8b5", "#ffb88a", "#a08eff", "#58c4ad", "#ff7a8a"],
["ember", "Ember", "Warm & Fire", "#160b07", "#1e130f", "#271c18", "#fbeee6", "#b2a59f", "#ffb35c", "#b38bff", "#5fc29a", "#ff6a3d"],
["saffron", "Saffron Night", "Warm & Fire", "#150d05", "#1d150d", "#261e16", "#fbf1e2", "#b1a89b", "#ffaa33", "#b29aff", "#6bc49a", "#ff6f4a"],
["sunset", "Sunset", "Warm & Fire", "#170a10", "#1f1218", "#281b21", "#fbecef", "#b2a4a8", "#ffb86b", "#c58cff", "#5fc4a5", "#ff5f7a"],
["copper", "Copper", "Warm & Fire", "#130d0a", "#1b1512", "#241e1a", "#f6ece4", "#ada59e", "#e39a64", "#aa97ff", "#6cbb96", "#ff7652"],
["marigold", "Marigold", "Warm & Fire", "#141005", "#1c180d", "#252115", "#fbf4df", "#b1ab99", "#ffc93c", "#a99cff", "#6dc58f", "#ff7a3d"],
["lava", "Lava", "Warm & Fire", "#140606", "#1c0e0e", "#251717", "#fbeceb", "#b1a2a2", "#ffb24d", "#c08cff", "#55c49a", "#ff4d3d"],
["rose-gold", "Rose Gold", "Warm & Fire", "#160c0e", "#1e1416", "#271d1f", "#fbeff0", "#b2a6a8", "#f0b49a", "#c49bff", "#6cc2a3", "#ff7a8c"],
["amber", "Amber Lamp", "Warm & Fire", "#120d06", "#1a150e", "#231e16", "#f8f0e0", "#aea79a", "#f5b748", "#a59aff", "#68bf95", "#f08049"],
["noir", "Classic Noir", "Noir & Mono", "#0a0a0b", "#121213", "#1b1b1c", "#f2f2f2", "#a8a8a8", "#d9d9d9", "#a3a3ff", "#7fd1b1", "#ff8c7a"],
["charcoal", "Charcoal Gold", "Noir & Mono", "#121212", "#1a1a1a", "#232322", "#f1efe9", "#aaa8a4", "#cfae6c", "#9c94ff", "#69b896", "#e48160"],
["graphite", "Graphite Blue", "Noir & Mono", "#0f1114", "#17191c", "#202225", "#eceff3", "#a5a8ac", "#9ec1ff", "#a09cff", "#6cc6a8", "#ff9479"],
["ink", "Ink & Paper", "Noir & Mono", "#0c0c0e", "#141416", "#1d1d1e", "#f4f0e6", "#aaa7a1", "#e8dcc0", "#a99fff", "#7cc2a2", "#e88c6c"],
["slate", "Slate", "Noir & Mono", "#10131a", "#181b22", "#20232a", "#e9edf3", "#a4a7ae", "#b8c3d6", "#919dff", "#68bca6", "#e08a70"],
["obsidian-red", "Obsidian Red", "Noir & Mono", "#0b0909", "#131111", "#1c1a1a", "#f3eeee", "#a9a5a5", "#e8e2e2", "#b19bff", "#6dc4a4", "#ff4f5e"],
["smoke", "Smoke & Mirrors", "Noir & Mono", "#131315", "#1b1b1d", "#232325", "#ededf0", "#a7a7aa", "#c7b8a3", "#a59cff", "#75bea3", "#e48d76"],
["diwali", "Diwali Lights", "Festive & Sacred", "#140a05", "#1c120d", "#261b15", "#fff1df", "#b4a799", "#ffc247", "#c08bff", "#5fc98f", "#ff6a3a"],
["holi", "Holi", "Festive & Sacred", "#120b1c", "#1a1324", "#231c2d", "#fbefff", "#b0a6b6", "#ffd23f", "#d36bff", "#3ed6a0", "#ff5c8a"],
["temple", "Temple Gold", "Festive & Sacred", "#120c06", "#1a140d", "#231d16", "#f8efdc", "#aea698", "#e9c46a", "#a88cff", "#58b892", "#e76f51"],
["kesari", "Kesari", "Festive & Sacred", "#160b04", "#1e130c", "#271c15", "#fdf0e2", "#b3a79b", "#ff9f1c", "#b49aff", "#6ccf9a", "#ff6b35"],
["lotus", "Lotus Pink", "Festive & Sacred", "#150a12", "#1d121a", "#261b23", "#fbeef6", "#b1a5ad", "#f4a6c6", "#c39bff", "#6cc8a7", "#ff7a90"],
["vedic", "Vedic Dawn", "Festive & Sacred", "#100c14", "#18141b", "#211d24", "#f8f0e6", "#aea7a3", "#f2b866", "#b39bff", "#62c39b", "#ff8059"],
["tulsi", "Tulsi Green", "Festive & Sacred", "#08130b", "#101b13", "#19241c", "#eef7ec", "#a4aea4", "#e8c96a", "#a596ff", "#56d08a", "#f0874f"]
  ];
  // [id, name, display family, body family, google families]
  var FONTS = [
    ["original","Original · Fraunces & Inter","'Fraunces', serif","'Inter', sans-serif",""],
    ["lora","Lora & Montserrat","'Lora', serif","'Montserrat', sans-serif","family=Lora:ital,wght@0,400;0,600;0,700;1,400&family=Montserrat:wght@400;500;600;700;800"],
    ["playfair","Playfair & Source Sans","'Playfair Display', serif","'Source Sans 3', sans-serif","family=Playfair+Display:ital,wght@0,500;0,600;0,700;1,500&family=Source+Sans+3:wght@400;600;700;800"],
    ["cormorant","Cormorant & Lato","'Cormorant Garamond', serif","'Lato', sans-serif","family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500&family=Lato:wght@400;700;900"],
    ["cinzel","Cinzel & Raleway","'Cinzel', serif","'Raleway', sans-serif","family=Cinzel:wght@500;600;700&family=Raleway:wght@400;500;600;700;800"],
    ["dmserif","DM Serif & DM Sans","'DM Serif Display', serif","'DM Sans', sans-serif","family=DM+Serif+Display:ital@0;1&family=DM+Sans:wght@400;500;600;700;800"],
    ["baskerville","Baskerville & Nunito","'Libre Baskerville', serif","'Nunito Sans', sans-serif","family=Libre+Baskerville:ital,wght@0,400;0,700;1,400&family=Nunito+Sans:wght@400;600;700;800"],
    ["marcellus","Marcellus & Mulish","'Marcellus', serif","'Mulish', sans-serif","family=Marcellus&family=Mulish:wght@400;600;700;800"],
    ["merriweather","Merriweather & Work Sans","'Merriweather', serif","'Work Sans', sans-serif","family=Merriweather:ital,wght@0,400;0,700;1,400&family=Work+Sans:wght@400;500;600;700;800"],
    ["yeseva","Yeseva & Josefin","'Yeseva One', serif","'Josefin Sans', sans-serif","family=Yeseva+One&family=Josefin+Sans:wght@400;600;700"],
    ["rozha","Rozha & Hind","'Rozha One', serif","'Hind', sans-serif","family=Rozha+One&family=Hind:wght@400;500;600;700"],
    ["philosopher","Philosopher & Open Sans","'Philosopher', sans-serif","'Open Sans', sans-serif","family=Philosopher:ital,wght@0,400;0,700;1,400&family=Open+Sans:wght@400;600;700;800"],
    ["poppins","Poppins (modern)","'Poppins', sans-serif","'Poppins', sans-serif","family=Poppins:wght@400;500;600;700;800"],
    ["outfit","Outfit (clean)","'Outfit', sans-serif","'Outfit', sans-serif","family=Outfit:wght@400;500;600;700;800"],
    ["spacegrotesk","Space Grotesk (tech)","'Space Grotesk', sans-serif","'Space Grotesk', sans-serif","family=Space+Grotesk:wght@400;500;600;700"],
    ["sora","Sora & Inter","'Sora', sans-serif","'Inter', sans-serif","family=Sora:wght@400;600;700;800"]
  ];
  var root = document.documentElement;
  function ls(k, v){ try{ if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); }catch(e){ return null; } }
  function rgba(hex, a){ var h = hex.replace("#",""); return "rgba(" + parseInt(h.substr(0,2),16) + "," + parseInt(h.substr(2,2),16) + "," + parseInt(h.substr(4,2),16) + "," + a + ")"; }
  function findT(id){ for (var i=0;i<THEMES.length;i++) if (THEMES[i][0]===id) return THEMES[i]; return null; }
  function findF(id){ for (var i=0;i<FONTS.length;i++) if (FONTS[i][0]===id) return FONTS[i]; return null; }
  var VARS = ["--stage","--stage-2","--stage-3","--ivory","--ivory-dim","--line","--line-soft","--gold","--gold-glow","--violet","--violet-glow","--emerald","--emerald-glow","--flame","--flame-glow"];

  function applyTheme(id){
    var t = findT(id);
    if (!t){ VARS.forEach(function(v){ root.style.removeProperty(v); }); root.removeAttribute("data-vs-theme"); return; }
    var s = root.style;
    s.setProperty("--stage", t[3]); s.setProperty("--stage-2", t[4]); s.setProperty("--stage-3", t[5]);
    s.setProperty("--ivory", t[6]); s.setProperty("--ivory-dim", t[7]);
    s.setProperty("--line", rgba(t[6], .10)); s.setProperty("--line-soft", rgba(t[6], .06));
    s.setProperty("--gold", t[8]); s.setProperty("--gold-glow", rgba(t[8], .35));
    s.setProperty("--violet", t[9]); s.setProperty("--violet-glow", rgba(t[9], .38));
    s.setProperty("--emerald", t[10]); s.setProperty("--emerald-glow", rgba(t[10], .38));
    s.setProperty("--flame", t[11]); s.setProperty("--flame-glow", rgba(t[11], .4));
    root.setAttribute("data-vs-theme", id);
  }
  var loadedFonts = {};
  function loadFont(f){ if (!f || !f[4] || loadedFonts[f[0]]) return; loadedFonts[f[0]] = 1;
    var l = document.createElement("link"); l.rel = "stylesheet"; l.href = "https://fonts.googleapis.com/css2?" + f[4] + "&display=swap"; document.head.appendChild(l); }
  function applyFont(id){
    var f = findF(id);
    if (!f || id === "original"){ root.style.removeProperty("--font-display"); root.style.removeProperty("--font-body"); root.removeAttribute("data-vs-font"); return; }
    loadFont(f); root.style.setProperty("--font-display", f[2]); root.style.setProperty("--font-body", f[3]); root.setAttribute("data-vs-font", id);
  }
  // apply saved look immediately (script sits in <head>)
  applyTheme(ls(KEY_T)); applyFont(ls(KEY_F));
  window.VSTheme = { themes: THEMES, fonts: FONTS, set: function(id){ applyTheme(id); ls(KEY_T, id ? id : null); mark(); }, font: function(id){ applyFont(id); ls(KEY_F, id && id!=="original" ? id : null); mark(); }, reset: function(){ applyTheme(null); applyFont(null); ls(KEY_T, null); ls(KEY_F, null); mark(); } };

  var CSS = [
  "html[data-vs-theme] .site-header{ background: color-mix(in srgb, var(--stage) 74%, transparent); }",
  "html[data-vs-theme] body.shop{ --shop: var(--flame); --accent: var(--flame); }",
  "html[data-vs-theme] body{ background: var(--stage); }",
  ".vst-tab{ position:fixed; right:0; top:50%; transform:translate(6px,-50%); z-index:150; display:flex; flex-direction:column; align-items:center; gap:8px; padding:14px 9px 14px 8px; border:1px solid rgba(255,255,255,.22); border-right:none; border-radius:14px 0 0 14px; background:rgba(255,255,255,.10); color:var(--ivory); cursor:pointer; -webkit-backdrop-filter:blur(8px); backdrop-filter:blur(8px); box-shadow:0 6px 24px rgba(0,0,0,.25); transition:transform .3s ease, background .3s ease; font:700 10.5px/1 var(--font-body); letter-spacing:.18em; text-transform:uppercase; }",
  ".vst-tab:hover, .vst-tab:focus-visible{ transform:translate(0,-50%); background:rgba(255,255,255,.18); }",
  ".vst-tab .vst-dots{ display:grid; grid-template-columns:1fr 1fr; gap:3px; }",
  ".vst-tab .vst-dots i{ width:8px; height:8px; border-radius:50%; display:block; }",
  ".vst-tab span{ writing-mode:vertical-rl; transform:rotate(180deg); }",
  "body.vst-open .vst-tab{ transform:translate(110%,-50%); }",
  ".vst-scrim{ position:fixed; inset:0; z-index:160; background:rgba(0,0,0,.12); opacity:0; pointer-events:none; transition:opacity .3s ease; }",
  "body.vst-open .vst-scrim{ opacity:1; pointer-events:auto; }",
  ".vst-panel{ position:fixed; top:0; right:0; bottom:0; width:min(400px, 92vw); z-index:170; transform:translateX(105%); transition:transform .38s cubic-bezier(.2,.8,.2,1); background:color-mix(in srgb, var(--stage) 86%, transparent); -webkit-backdrop-filter:blur(18px) saturate(1.2); backdrop-filter:blur(18px) saturate(1.2); border-left:1px solid var(--line); box-shadow:-20px 0 60px rgba(0,0,0,.45); display:flex; flex-direction:column; color:var(--ivory); font-family:var(--font-body); }",
  "body.vst-open .vst-panel{ transform:translateX(0); }",
  ".vst-head{ padding:20px 20px 14px; border-bottom:1px solid var(--line); }",
  ".vst-head h2{ font-family:var(--font-display); font-size:24px; margin:0 0 4px; }",
  ".vst-head p{ margin:0; color:var(--ivory-dim); font-size:13px; line-height:1.5; }",
  ".vst-x{ position:absolute; top:14px; right:14px; width:36px; height:36px; border-radius:50%; border:1px solid var(--line); background:transparent; color:var(--ivory); font-size:20px; cursor:pointer; line-height:1; }",
  ".vst-default{ margin-top:14px; width:100%; display:flex; align-items:center; gap:12px; padding:12px 14px; border-radius:12px; border:1px solid var(--line); background:var(--stage-2); color:var(--ivory); cursor:pointer; font:600 14px var(--font-body); text-align:left; }",
  ".vst-default .sw{ width:44px; height:30px; border-radius:7px; background:#0B0D12; border:1px solid rgba(245,241,232,.15); display:flex; align-items:center; justify-content:center; gap:3px; flex:none; }",
  ".vst-default .sw i{ width:7px; height:7px; border-radius:50%; }",
  ".vst-default small{ display:block; color:var(--ivory-dim); font-weight:500; font-size:12px; }",
  ".vst-default.on{ border-color:var(--gold); box-shadow:0 0 0 1px var(--gold) inset; }",
  ".vst-tabs{ display:flex; gap:6px; padding:12px 20px 0; }",
  ".vst-tabs button{ flex:1; padding:9px 6px; border-radius:999px; border:1px solid var(--line); background:transparent; color:var(--ivory-dim); font:700 12px var(--font-body); letter-spacing:.06em; text-transform:uppercase; cursor:pointer; }",
  ".vst-tabs button[aria-selected=true]{ background:var(--gold); color:#0B0D12; border-color:var(--gold); }",
  ".vst-body{ flex:1; overflow-y:auto; padding:6px 20px 24px; overscroll-behavior:contain; }",
  ".vst-group{ margin:16px 0 8px; font:700 11px var(--font-body); letter-spacing:.2em; text-transform:uppercase; color:var(--ivory-dim); }",
  ".vst-grid{ display:grid; grid-template-columns:repeat(3, 1fr); gap:10px; }",
  ".vst-sw{ border:1px solid var(--line); border-radius:12px; padding:0; overflow:hidden; cursor:pointer; background:transparent; color:var(--ivory); text-align:left; transition:transform .15s ease, border-color .15s ease; }",
  ".vst-sw:hover{ transform:translateY(-2px); }",
  ".vst-sw.on{ border-color:var(--gold); box-shadow:0 0 0 2px var(--gold); }",
  ".vst-sw .pv{ height:58px; padding:8px; display:flex; flex-direction:column; justify-content:space-between; }",
  ".vst-sw .pv b{ font:600 15px/1 var(--font-display); }",
  ".vst-sw .pv .bar{ height:3px; width:60%; border-radius:2px; opacity:.55; }",
  ".vst-sw .pv .dots{ display:flex; gap:4px; }",
  ".vst-sw .pv .dots i{ width:9px; height:9px; border-radius:50%; }",
  ".vst-sw .nm{ display:block; padding:6px 8px 7px; font:600 11px/1.25 var(--font-body); background:var(--stage-2); color:var(--ivory-dim); }",
  ".vst-fonts{ display:flex; flex-direction:column; gap:8px; margin-top:14px; }",
  ".vst-fo{ border:1px solid var(--line); border-radius:12px; padding:12px 14px; background:var(--stage-2); color:var(--ivory); cursor:pointer; text-align:left; }",
  ".vst-fo.on{ border-color:var(--gold); box-shadow:0 0 0 1px var(--gold) inset; }",
  ".vst-fo .t{ display:block; font-size:21px; font-weight:600; line-height:1.15; }",
  ".vst-fo .b{ display:block; font-size:13px; color:var(--ivory-dim); margin-top:3px; }",
  ".vst-foot{ padding:12px 20px 18px; border-top:1px solid var(--line); display:flex; gap:10px; }",
  ".vst-foot button{ flex:1; padding:11px; border-radius:999px; font:700 12.5px var(--font-body); letter-spacing:.04em; cursor:pointer; }",
  ".vst-reset{ background:transparent; color:var(--ivory); border:1px solid var(--line); }",
  ".vst-done{ background:var(--gold); color:#0B0D12; border:1px solid var(--gold); }",
  "@media (max-width:720px){ .vst-tab{ top:auto; bottom:96px; transform:translate(4px,0); padding:11px 7px; } .vst-tab:hover{ transform:none; } body.vst-open .vst-tab{ transform:translateX(110%); } .vst-grid{ grid-template-columns:repeat(2,1fr); } }",
  "@media (prefers-reduced-motion: reduce){ .vst-panel, .vst-tab, .vst-scrim{ transition:none; } }"
  ].join("\n");

  var panel, tabBtn;
  function el(tag, cls, html){ var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;"}[c]; }); }
  function mark(){
    if (!panel) return;
    var t = ls(KEY_T) || "", f = ls(KEY_F) || "original";
    panel.querySelectorAll(".vst-sw").forEach(function(b){ var on = b.getAttribute("data-id") === t; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
    panel.querySelectorAll(".vst-fo").forEach(function(b){ var on = b.getAttribute("data-id") === f; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
    var d = panel.querySelector(".vst-default"); d.classList.toggle("on", !t && f === "original");
  }
  function open(){ document.body.classList.add("vst-open"); tabBtn.setAttribute("aria-expanded","true");
    FONTS.forEach(loadFont); setTimeout(function(){ var x = panel.querySelector(".vst-x"); x && x.focus(); }, 60); }
  function close(){ document.body.classList.remove("vst-open"); tabBtn.setAttribute("aria-expanded","false"); }
  function build(){
    if (document.querySelector(".vst-tab")) return;
    var st = el("style"); st.textContent = CSS; document.head.appendChild(st);
    tabBtn = el("button", "vst-tab", '<span class="vst-dots"><i style="background:var(--gold)"></i><i style="background:var(--violet)"></i><i style="background:var(--emerald)"></i><i style="background:var(--flame)"></i></span><span>Themes</span>');
    tabBtn.type = "button"; tabBtn.setAttribute("aria-label","Change colour theme and font"); tabBtn.setAttribute("aria-expanded","false"); tabBtn.setAttribute("aria-controls","vstPanel");
    var scrim = el("div", "vst-scrim");
    panel = el("aside", "vst-panel"); panel.id = "vstPanel"; panel.setAttribute("role","dialog"); panel.setAttribute("aria-label","Look and feel");
    var groups = {}, order = [];
    THEMES.forEach(function(t){ if (!groups[t[2]]){ groups[t[2]] = []; order.push(t[2]); } groups[t[2]].push(t); });
    var themesHtml = order.map(function(g){
      return '<div class="vst-group">' + esc(g) + '</div><div class="vst-grid">' + groups[g].map(function(t){
        return '<button type="button" class="vst-sw" data-id="' + t[0] + '" title="' + esc(t[1]) + '"><span class="pv" style="background:linear-gradient(160deg,' + t[3] + ' 55%,' + t[5] + ')"><b style="color:' + t[6] + '">Aa</b><span class="bar" style="background:' + t[7] + '"></span><span class="dots"><i style="background:' + t[8] + '"></i><i style="background:' + t[9] + '"></i><i style="background:' + t[10] + '"></i><i style="background:' + t[11] + '"></i></span></span><span class="nm">' + esc(t[1]) + '</span></button>';
      }).join("") + '</div>';
    }).join("");
    var fontsHtml = '<div class="vst-fonts">' + FONTS.map(function(f){
      return '<button type="button" class="vst-fo" data-id="' + f[0] + '"><span class="t" style="font-family:' + f[2].replace(/"/g,"") + '">Vishal Singh</span><span class="b" style="font-family:' + f[3] + '">' + esc(f[1]) + '</span></button>';
    }).join("") + '</div>';
    panel.innerHTML =
      '<div class="vst-head"><button type="button" class="vst-x" aria-label="Close">×</button><h2>Choose your look</h2><p>' + THEMES.length + ' colour themes and ' + FONTS.length + ' font styles. Your choice is saved on this device only.</p>' +
      '<button type="button" class="vst-default"><span class="sw"><i style="background:#D4AF6A"></i><i style="background:#7A4FE0"></i><i style="background:#2E8B6E"></i><i style="background:#E0562F"></i></span><span>Original look<small>The site as designed — best appearance</small></span></button></div>' +
      '<div class="vst-tabs" role="tablist"><button type="button" role="tab" aria-selected="true" data-pane="c">Colours</button><button type="button" role="tab" aria-selected="false" data-pane="f">Fonts</button></div>' +
      '<div class="vst-body"><div data-p="c">' + themesHtml + '</div><div data-p="f" hidden>' + fontsHtml + '</div></div>' +
      '<div class="vst-foot"><button type="button" class="vst-reset">Restore original</button><button type="button" class="vst-done">Done</button></div>';
    document.body.appendChild(tabBtn); document.body.appendChild(scrim); document.body.appendChild(panel);
    tabBtn.addEventListener("click", open);
    scrim.addEventListener("click", close);
    panel.querySelector(".vst-x").addEventListener("click", close);
    panel.querySelector(".vst-done").addEventListener("click", close);
    panel.querySelector(".vst-reset").addEventListener("click", function(){ window.VSTheme.reset(); });
    panel.querySelector(".vst-default").addEventListener("click", function(){ window.VSTheme.reset(); });
    panel.querySelectorAll(".vst-tabs button").forEach(function(b){ b.addEventListener("click", function(){
      panel.querySelectorAll(".vst-tabs button").forEach(function(x){ x.setAttribute("aria-selected", x === b); });
      panel.querySelectorAll("[data-p]").forEach(function(p){ p.hidden = p.getAttribute("data-p") !== b.getAttribute("data-pane"); });
    }); });
    panel.addEventListener("click", function(e){
      var s = e.target.closest(".vst-sw"); if (s){ window.VSTheme.set(s.getAttribute("data-id")); return; }
      var f = e.target.closest(".vst-fo"); if (f){ window.VSTheme.font(f.getAttribute("data-id")); }
    });
    document.addEventListener("keydown", function(e){ if (e.key === "Escape" && document.body.classList.contains("vst-open")) { close(); tabBtn.focus(); } });
    mark();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build); else build();
})();
