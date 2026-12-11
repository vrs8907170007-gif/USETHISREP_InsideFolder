/* book-order.js — "Buy a signed copy" on the Bookstore (India only, prepaid by UPI).
   A guided 4-step pop-up: 1 Books · 2 Delivery · 3 Pay (UPI QR, exact amount) · 4 Proof (UTR + screenshot) → Review → Send.
   Vishal receives two emails: "BOOKSALE-WEBSITE — BK-… — ₹… — Name — PIN" (order) and "BOOKSALE-WEBSITE payment proof BK-…"
   (screenshot attached). He verifies the payment and couriers the signed books from his stock.
   Needs: js/config.js (formEndpoint, numerologyUpi), js/backend.js (VS), js/shop.js (SHOP), catalog. */
(function () {
  const C = window.SITE_CONFIG || {}, VS = window.VS, SHOP = window.SHOP;
  if (!VS || !SHOP) return;
  const UPI = C.bookUpi || C.numerologyUpi || [];
  const esc = VS.esc, inr = (n) => "₹" + Number(n || 0).toLocaleString("en-IN");
  const MAXQ = 5, DELIVERY_DAYS = 7;
  const FMT = { print: "Paperback", hardcover: "Hardcover", ebook: "eBook" };
  const PRINT = ["print", "hardcover"];
  let DISC = 0.4; // 40% off the Amazon price — direct, prepaid orders only (catalog.directOffer.discount)
  const today = () => new Date().toISOString().slice(0, 10);
  /* eBook: Amazon only for the first 90 days after KDP publishing; after that direct too, but only once the
     title has left KDP Select (Amazon exclusivity) — catalog formats.ebook.kdpSelect must be false. */
  let EBOOK_ON = false; // catalog.directOffer.ebookDirect — off: eBooks are sold on Amazon Kindle only (KDP Select)
  const ebookDirect = (b) => { if (!EBOOK_ON) return false; const e = b.formats && b.formats.ebook; return !!(e && e.status !== "off" && e.directFrom && today() >= e.directFrom && e.kdpSelect === false); };
  const fmtsOf = (b) => PRINT.filter((k) => b.formats[k] && b.formats[k].status !== "off").concat(ebookDirect(b) ? ["ebook"] : []);
  const isPrint = (l) => l.fmt !== "ebook";
  let cat = null, books = [], order = null, step = 1, root = null;

  /* ---------------- styles (match the site) ---------------- */
  const css = document.createElement("style");
  css.textContent = `
  .bo-ov{position:fixed;inset:0;z-index:1000;background:rgba(5,5,10,.72);backdrop-filter:blur(4px);display:flex;align-items:flex-start;justify-content:center;padding:28px 14px;overflow-y:auto}
  .bo-ov[hidden]{display:none}
  .bo{position:relative;width:100%;max-width:680px;background:var(--stage-2,#12121a);border:1px solid var(--line,rgba(245,241,232,.12));border-radius:18px;box-shadow:0 30px 80px rgba(0,0,0,.55);color:var(--ivory,#F5F1E8)}
  .bo-head{padding:22px 24px 14px;border-bottom:1px solid var(--line-soft,rgba(245,241,232,.06))}
  .bo-kick{font-size:11px;font-weight:800;letter-spacing:.16em;text-transform:uppercase;color:var(--gold,#D4AF6A)}
  .bo-title{font-family:'Fraunces',Georgia,serif;font-size:26px;font-weight:600;margin:6px 0 12px}
  .bo-x{position:absolute;top:14px;right:14px;width:36px;height:36px;border-radius:50%;border:1px solid var(--line,rgba(245,241,232,.12));background:none;color:var(--ivory-dim,#B9B6AC);font-size:20px;cursor:pointer;line-height:1}
  .bo-x:hover{color:var(--ivory,#fff);border-color:var(--ivory,#fff)}
  .bo-steps{display:flex;gap:6px}
  .bo-steps span{flex:1;font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:var(--ivory-dim,#B9B6AC);padding-top:8px;border-top:2px solid var(--line,rgba(245,241,232,.12))}
  .bo-steps span.on{color:var(--gold,#D4AF6A);border-color:var(--gold,#D4AF6A)}
  .bo-steps span.done{color:var(--ivory,#F5F1E8);border-color:rgba(212,175,106,.55)}
  .bo-body{padding:20px 24px}
  .bo-foot{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:16px 24px 22px;border-top:1px solid var(--line-soft,rgba(245,241,232,.06))}
  .bo-total{font-size:13px;color:var(--ivory-dim,#B9B6AC)} .bo-total b{display:block;font-family:'Fraunces',Georgia,serif;font-size:24px;color:var(--gold,#D4AF6A);font-weight:600}
  .bo-perks{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:16px}
  .bo-perks span{font-size:12px;border:1px solid rgba(212,175,106,.4);color:var(--gold,#D4AF6A);border-radius:999px;padding:5px 12px}
  .bo-line{display:grid;grid-template-columns:54px 1fr auto;gap:14px;align-items:center;padding:12px 0;border-bottom:1px solid var(--line-soft,rgba(245,241,232,.06))}
  .bo-line img,.bo-line .bo-ph{width:54px;height:84px;object-fit:cover;border-radius:6px;background:#222}
  .bo-line h4{margin:0 0 8px;font-size:15px;font-family:'Fraunces',Georgia,serif;font-weight:600;line-height:1.25}
  .bo-fmt{display:flex;gap:6px;flex-wrap:wrap}
  .bo-fmt label{font-size:12.5px;border:1px solid var(--line,rgba(245,241,232,.12));border-radius:8px;padding:6px 10px;cursor:pointer;color:var(--ivory-dim,#B9B6AC)}
  .bo-fmt label.sel{border-color:var(--gold,#D4AF6A);color:var(--ivory,#fff)}
  .bo-fmt input{position:absolute;opacity:0;pointer-events:none}
  .bo-qty{display:flex;align-items:center;gap:6px}
  .bo-qty button{width:30px;height:30px;border-radius:8px;border:1px solid var(--line,rgba(245,241,232,.12));background:none;color:var(--ivory,#fff);cursor:pointer;font-size:16px}
  .bo-qty b{min-width:18px;text-align:center}
  .bo-rm{display:block;margin-top:8px;background:none;border:0;color:var(--ivory-dim,#B9B6AC);font-size:12px;cursor:pointer;text-decoration:underline;padding:0}
  .bo-add{display:flex;gap:8px;margin:14px 0 4px}
  .bo-add select{flex:1}
  .bo label.f{display:block;font-size:12px;font-weight:700;letter-spacing:.04em;color:var(--ivory-dim,#B9B6AC);margin:12px 0 6px}
  .bo input.i,.bo select.i,.bo textarea.i{width:100%;box-sizing:border-box;background:var(--stage-3,#1a1a24);border:1px solid var(--line,rgba(245,241,232,.12));border-radius:10px;color:var(--ivory,#fff);padding:11px 12px;font:inherit;font-size:15px}
  .bo .i.bad{border-color:#e0562f}
  .bo .row2{display:grid;grid-template-columns:1fr 1fr;gap:0 14px}
  .bo-head{padding-right:60px}
  @media (max-width:560px){.bo-line{grid-template-columns:54px 1fr}.bo-line>:last-child{grid-column:2}.bo-kick{font-size:10px}.bo .row2{grid-template-columns:1fr}.bo-title{font-size:22px}.bo-body,.bo-head,.bo-foot{padding-left:16px;padding-right:16px}}
  .bo-hint{font-size:12.5px;color:var(--ivory-dim,#B9B6AC);margin-top:6px}
  .bo-pm{display:grid;gap:8px;margin-top:14px}
  .bo-pm label{display:flex;gap:10px;align-items:flex-start;border:1px solid var(--line,rgba(245,241,232,.12));border-radius:10px;padding:12px;font-size:14px}
  .bo-pm label.sel{border-color:var(--gold,#D4AF6A)}
  .bo-pm label.off{opacity:.5}
  .bo-pm small{display:block;color:var(--ivory-dim,#B9B6AC);font-size:12px;margin-top:2px}
  .bo-pay{display:grid;grid-template-columns:230px 1fr;gap:20px;align-items:start}
  @media (max-width:600px){.bo-pay{grid-template-columns:1fr}}
  .bo-qr{width:220px;height:220px;background:#fff;border-radius:12px;padding:10px;box-sizing:border-box;margin:0 auto}
  .bo-qr svg,.bo-qr img{width:100%;height:100%;display:block}
  .bo-open{display:none;margin-top:10px;width:100%;justify-content:center}
  @media (hover:none) and (pointer:coarse){.bo-open{display:inline-flex}}
  .bo-id{display:flex;align-items:center;justify-content:space-between;gap:10px;border:1px solid var(--line,rgba(245,241,232,.12));border-radius:10px;padding:10px 12px;margin-bottom:8px;font-size:14px}
  .bo-id b{word-break:break-all} .bo-id small{display:block;color:var(--ivory-dim,#B9B6AC);font-size:12px}
  .bo-id button{flex:none;background:none;border:1px solid var(--line,rgba(245,241,232,.12));color:var(--gold,#D4AF6A);border-radius:8px;padding:7px 11px;font-size:12px;font-weight:700;cursor:pointer}
  .bo-imgs{display:flex;gap:10px;flex-wrap:wrap;margin-top:8px} .bo-imgs img{width:130px;border-radius:10px;background:#fff}
  .bo-amt{font-family:'Fraunces',Georgia,serif;font-size:30px;color:var(--gold,#D4AF6A);font-weight:600}
  .bo-tip{border-left:3px solid var(--gold,#D4AF6A);background:rgba(212,175,106,.08);border-radius:0 10px 10px 0;padding:10px 14px;font-size:13.5px;margin:0 0 16px;color:var(--ivory,#F5F1E8)}
  .bo-err{color:#ff9b7a;font-size:13.5px;margin-top:10px;min-height:1em}
  .bo-rv{font-size:14px;border:1px solid var(--line,rgba(245,241,232,.12));border-radius:12px;padding:12px 14px;margin-top:16px}
  .bo-rv div{display:flex;justify-content:space-between;gap:12px;padding:4px 0} .bo-rv span{color:var(--ivory-dim,#B9B6AC)} .bo-rv b{text-align:right;font-weight:600}
  .bo-ok{text-align:center;padding:12px 0} .bo-ok .tick{width:56px;height:56px;border-radius:50%;border:2px solid var(--gold,#D4AF6A);color:var(--gold,#D4AF6A);font-size:28px;display:inline-flex;align-items:center;justify-content:center}
  .bo-ref{font-family:ui-monospace,Menlo,monospace;color:var(--gold,#D4AF6A);font-weight:700}
  .sc-direct{width:100%;justify-content:center;margin-top:12px}
  .sc-direct small{opacity:.85;font-weight:600;margin-left:6px} .sc-direct s,.bo s{opacity:.6;font-weight:400}
  .sc-direct-note{font-size:11.5px;color:var(--ivory-dim,#B9B6AC);margin-top:6px;text-align:center}
  body.bo-lock{overflow:hidden}
  .bo-card{border:1px solid rgba(212,175,106,.45);background:rgba(212,175,106,.07);border-radius:12px;padding:14px 16px;margin:0 0 16px}
  .bo-card .btn{width:100%;justify-content:center}
  .bo-card .cp-note{font-size:12px;color:var(--ivory-dim,#B9B6AC);margin:8px 0 0;text-align:center}
  .bo-card .cp-or{text-align:center;font-size:11.5px;letter-spacing:.12em;text-transform:uppercase;color:var(--ivory-dim,#B9B6AC);margin:12px 0 0}
  .bo-card .cp-msg{font-size:13px;margin-top:8px} .bo-card .cp-msg.err{color:#ff9b7a} .bo-card .cp-msg.ok{color:#9be39b}`;
  document.head.appendChild(css);

  /* ---------------- helpers ---------------- */
  const $ = (s) => root.querySelector(s);
  const book = (id) => books.find((b) => b.id === id);
  const mrp = (id, fmt) => { const b = book(id); return b && b.formats[fmt] ? b.formats[fmt].price.INR : 0; };
  const price = (id, fmt) => Math.round(mrp(id, fmt) * (1 - DISC));
  const anyPrint = () => order.lines.some(isPrint);
  const mrpTotal = () => order.lines.reduce((s, l) => s + mrp(l.id, l.fmt) * l.qty, 0);
  const pct = () => Math.round(DISC * 100) + "%";
  const total = () => order.lines.reduce((s, l) => s + price(l.id, l.fmt) * l.qty, 0);
  const count = () => order.lines.reduce((s, l) => s + l.qty, 0);
  const val = (id) => (($("#" + id) || {}).value || "").trim();
  const cover = (b) => SHOP.coverSrc(b, "print") || b.cover || "";
  const upiUrl = (u, amt, ref) => `upi://pay?pa=${encodeURIComponent(u.id)}&pn=${encodeURIComponent(u.name)}&am=${Number(amt).toFixed(2)}&cu=INR&tn=${encodeURIComponent(ref)}`;
  let qrLib = null;
  const loadQr = () => qrLib || (qrLib = new Promise((res, rej) => { if (window.qrcode) return res(); const s = document.createElement("script"); s.src = "js/vendor/qrcode.js"; s.onload = res; s.onerror = rej; document.head.appendChild(s); }));
  const saved = () => { try { return JSON.parse(localStorage.getItem("vs_bo_addr") || "{}"); } catch (e) { return {}; } };
  const remember = (o) => { try { localStorage.setItem("vs_bo_addr", JSON.stringify(o)); } catch (e) {} };

  /* ---------------- the pop-up ---------------- */
  function build() {
    root = document.createElement("div");
    root.className = "bo-ov"; root.hidden = true;
    root.innerHTML = `<div class="bo" role="dialog" aria-modal="true" aria-labelledby="boTitle">
      <button class="bo-x" type="button" aria-label="Close">×</button>
      <div class="bo-head"><div class="bo-kick">Signed copies · direct from the author</div><div class="bo-title" id="boTitle">Order your books</div>
        <div class="bo-steps"><span data-s="1">1 Books</span><span data-s="2">2 Delivery</span><span data-s="3">3 Pay</span><span data-s="4">4 Proof</span></div></div>
      <div class="bo-body"></div>
      <div class="bo-foot"><button class="btn" type="button" data-back>← Back</button><div class="bo-total"></div><button class="btn btn-solid" type="button" data-next>Continue →</button></div>
      <form id="boProof" method="POST" enctype="multipart/form-data" target="boFrame" style="display:none"></form>
      <iframe name="boFrame" id="boFrame" title="Payment proof upload" style="display:none" aria-hidden="true"></iframe>
    </div>`;
    document.body.appendChild(root);
    root.addEventListener("click", (e) => { if (e.target === root) close(); });
    $(".bo-x").addEventListener("click", close);
    $("[data-back]").addEventListener("click", () => go(step - 1));
    $("[data-next]").addEventListener("click", next);
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !root.hidden) close(); });
  }
  function close() {
    if (order && order.sent) order = null;
    root.hidden = true; document.body.classList.remove("bo-lock");
  }
  function open(id, fmt) {
    if (!root) build();
    if (!order || order.sent) order = { ref: VS.makeRef("BK"), lines: [], signFor: "", addr: saved() };
    if (id && book(id)) {
      const ex = order.lines.find((l) => l.id === id && l.fmt === (fmt || "print"));
      if (ex) ex.qty = Math.min(MAXQ, ex.qty + 1); else order.lines.push({ id, fmt: fmt || "print", qty: 1 });
    }
    root.hidden = false; document.body.classList.add("bo-lock");
    go(1);
  }
  window.openBookOrder = open;

  function go(n) {
    if (n < 1) return close();
    step = n;
    root.querySelectorAll(".bo-steps span").forEach((s) => { const k = +s.dataset.s; s.className = k === n ? "on" : k < n ? "done" : ""; });
    $(".bo-body").innerHTML = [, s1, s2, s3, s4][n]();
    $("[data-back]").textContent = n === 1 ? "Cancel" : "← Back";
    $("[data-next]").textContent = n === 4 ? "Send order and payment proof" : n === 3 ? "I have paid →" : "Continue →";
    $("[data-next]").hidden = false; $("[data-back]").hidden = false;
    bind[n] && bind[n]();
    paintTotal();
    root.scrollTop = 0;
  }
  function paintTotal() { $(".bo-total").innerHTML = order.lines.length ? `${count()} ${count() === 1 ? "book" : "books"} · delivery included<b>${inr(total())}</b>` : ""; }
  function err(msg) { let e = $(".bo-err"); if (!e) { e = document.createElement("div"); e.className = "bo-err"; $(".bo-body").appendChild(e); } e.textContent = msg; e.scrollIntoView({ block: "nearest", behavior: "smooth" }); }

  /* step 1 — books */
  function s1() {
    const lines = order.lines.map((l, i) => {
      const b = book(l.id), c = cover(b);
      return `<div class="bo-line" data-i="${i}">${c ? `<img src="${esc(c)}" alt="">` : `<div class="bo-ph"></div>`}
        <div><h4>${esc(b.title)}</h4><div class="bo-fmt">${fmtsOf(b).map((k) =>
          `<label class="${l.fmt === k ? "sel" : ""}"><input type="radio" name="f${i}" value="${k}" ${l.fmt === k ? "checked" : ""}>${FMT[k]} · ${inr(price(l.id, k))} <s>${inr(mrp(l.id, k))}</s></label>`).join("")}</div>
          <button type="button" class="bo-rm" data-rm="${i}">Remove</button></div>
        ${isPrint(l) ? `<div class="bo-qty"><button type="button" data-q="-1" aria-label="One less">−</button><b>${l.qty}</b><button type="button" data-q="1" aria-label="One more">+</button></div>` : `<div class="bo-hint">1 copy<br>sent by email</div>`}</div>`;
    }).join("");
    return `<div class="bo-perks"><span>🏷 ${pct()} off the Amazon price</span><span>✍ Print copies signed by Vishal Singh</span><span>🚚 Delivered within ${DELIVERY_DAYS} days · delivery included</span><span>India only · prepaid by UPI</span></div>
      ${lines || `<p class="bo-hint">No books yet: choose one below.</p>`}
      <div class="bo-add"><select class="i" id="boAddSel"><option value="">+ Add another book</option>${books.map((b) => `<option value="${b.id}">${esc(b.title)}</option>`).join("")}</select></div>
      ${anyPrint() ? `<label class="f" for="boSign">Sign it for (optional)</label>
      <input class="i" id="boSign" maxlength="60" placeholder="e.g. To Priya, with blessings" value="${esc(order.signFor)}">` : ""}
      <p class="bo-hint">The ${pct()} discount is for prepaid orders on this website only. Want to pay on delivery, or live outside India? Buy on Amazon using the buttons on each book. Kindle eBooks are sold on Amazon only.${order.lines.some((l) => !isPrint(l)) ? " eBooks are emailed to you within 24 hours of payment verification." : ""}</p>`;
  }
  const bind = {};
  bind[1] = () => {
    $(".bo-body").addEventListener("change", (e) => {
      const ln = e.target.closest(".bo-line");
      if (ln && e.target.type === "radio") { order.lines[+ln.dataset.i].fmt = e.target.value; merge(); go(1); }
      if (e.target.id === "boAddSel" && e.target.value) { order.lines.push({ id: e.target.value, fmt: fmtsOf(book(e.target.value))[0], qty: 1 }); merge(); go(1); }
    });
    $(".bo-body").addEventListener("click", (e) => {
      const q = e.target.closest("[data-q]"), rm = e.target.closest("[data-rm]");
      if (q) { const l = order.lines[+q.closest(".bo-line").dataset.i]; if (!isPrint(l)) return; l.qty = Math.max(1, Math.min(MAXQ, l.qty + +q.dataset.q)); go(1); }
      if (rm) { order.lines.splice(+rm.dataset.rm, 1); go(1); }
    });
    $("#boSign") && $("#boSign").addEventListener("input", (e) => { order.signFor = e.target.value; });
  };
  function merge() { const m = []; order.lines.forEach((l) => { if (!isPrint(l)) l.qty = 1; const ex = m.find((x) => x.id === l.id && x.fmt === l.fmt); if (ex) ex.qty = Math.min(MAXQ, ex.qty + l.qty); else m.push(l); }); order.lines = m; }

  /* step 2 — delivery */
  function s2() {
    const a = order.addr || {};
    const f = (id, label, attrs, v) => `<div><label class="f" for="${id}">${label}</label><input class="i" id="${id}" ${attrs} value="${esc(v || "")}"></div>`;
    return `${f("boName", "Full name", 'autocomplete="name" maxlength="80"', a.name)}
      <div class="row2">${f("boMobile", "Mobile number", 'inputmode="tel" autocomplete="tel" maxlength="14" placeholder="10-digit mobile"', a.mobile)}${f("boWa", "WhatsApp (if different)", 'inputmode="tel" maxlength="14"', a.wa)}</div>
      ${f("boEmail", "Email", 'type="email" autocomplete="email" maxlength="100" placeholder="' + (anyPrint() ? "Order confirmation is sent here" : "Your eBook is sent to this email") + '"', a.email)}
      <div id="boAddr"${anyPrint() ? "" : " hidden"}>${f("boA1", "House / flat, building, street", 'autocomplete="address-line1" maxlength="140"', a.a1)}
      <div class="row2">${f("boA2", "Area, locality", 'autocomplete="address-line2" maxlength="120"', a.a2)}${f("boLm", "Landmark (optional)", 'maxlength="80"', a.lm)}</div>
      <div class="row2">${f("boPin", "PIN code", 'inputmode="numeric" autocomplete="postal-code" maxlength="6" placeholder="6 digits"', a.pin)}${f("boCity", "City / district", 'autocomplete="address-level2" maxlength="60"', a.city)}</div>
      ${f("boState", "State", 'autocomplete="address-level1" maxlength="40"', a.state)}</div>
      <div class="bo-pm" role="radiogroup" aria-label="Payment method">
        <label class="sel"><input type="radio" name="boPm" checked> <span><b>Prepaid by UPI</b><small>Scan a QR code or pay to a UPI ID in the next step. Your books are dispatched once the payment is verified.</small></span></label>
        <label class="off" aria-disabled="true"><input type="radio" name="boPm" disabled> <span><b>Cash on Delivery / pay later</b><small>Not available on direct orders: the ${pct()} discount is for prepaid orders only. To pay on delivery, buy this book on Amazon instead.</small></span></label>
      </div>`;
  }
  bind[2] = () => {
    const pin = $("#boPin");
    pin.addEventListener("input", async () => {
      const p = pin.value.replace(/\D/g, ""); if (p.length !== 6 || pin.dataset.looked === p) return;
      pin.dataset.looked = p;
      try {
        const r = await fetch("https://api.postalpincode.in/pincode/" + p); const j = await r.json();
        const po = j && j[0] && j[0].Status === "Success" && j[0].PostOffice && j[0].PostOffice[0];
        if (po) { if (!val("boCity")) $("#boCity").value = po.District; if (!val("boState")) $("#boState").value = po.State; }
      } catch (e) { /* type it in */ }
    });
  };
  function readAddr() {
    order.addr = { name: val("boName"), mobile: val("boMobile").replace(/[^\d+]/g, ""), wa: val("boWa").replace(/[^\d+]/g, ""), email: val("boEmail"),
      a1: val("boA1"), a2: val("boA2"), lm: val("boLm"), pin: val("boPin").replace(/\D/g, ""), city: val("boCity"), state: val("boState") };
    const a = order.addr, bad = [];
    const chk = (id, ok) => { $("#" + id).classList.toggle("bad", !ok); if (!ok) bad.push(id); };
    chk("boName", a.name.length >= 3); chk("boMobile", /^(\+?91)?[6-9]\d{9}$/.test(a.mobile)); chk("boWa", !a.wa || a.wa.replace(/\D/g, "").length >= 10);
    chk("boEmail", /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(a.email));
    if (anyPrint()) { chk("boA1", a.a1.length >= 5); chk("boA2", a.a2.length >= 2); chk("boPin", /^[1-9]\d{5}$/.test(a.pin)); chk("boCity", a.city.length >= 2); chk("boState", a.state.length >= 2); }
    if (bad.length) { $("#" + bad[0]).focus(); return "Please check the highlighted fields: a 10-digit Indian mobile number, a valid email and the full address with a 6-digit PIN code."; }
    remember(a); return "";
  }

  /* step 3 — pay */
  function s3() {
    return `<div class="bo-card" id="boCard" hidden><button type="button" class="btn btn-solid" id="boCardBtn">Pay ${inr(total())} by card, UPI or netbanking</button>
      <p class="cp-note">Secure checkout by Razorpay · Indian and international cards · no screenshot needed — your order is sent automatically</p>
      <div class="cp-msg" id="boCardMsg" role="status"></div><p class="cp-or">— or pay by UPI QR and upload proof —</p></div>
      <p class="bo-tip"><b>Step 3 of 4 · Pay ${inr(total())}</b><br>Scan the code with any UPI app (Google Pay, PhonePe, Paytm, BHIM). The exact amount and your order number <b>${esc(order.ref)}</b> are already filled in. Then tap <b>I have paid</b>.</p>
      <div class="bo-pay"><div><div class="bo-qr" id="boQr" role="img" aria-label="UPI QR code with the amount filled in"></div>
        <a class="btn btn-accent bo-open" id="boOpen" href="#">Open UPI app</a></div>
        <div><div class="bo-amt">${inr(total())}</div><p class="bo-hint" style="margin:2px 0 14px">Order ${esc(order.ref)} · ${count()} ${count() === 1 ? "book" : "books"} · <s>${inr(mrpTotal())}</s> · you save ${inr(mrpTotal() - total())}</p>
        <div class="bo-kick" style="margin-bottom:8px">Or pay to a UPI ID</div>
        ${UPI.map((u) => `<div class="bo-id"><div><b>${esc(u.id)}</b><small>${esc(u.label || u.name)}</small></div><button type="button" data-copy="${esc(u.id)}">Copy</button></div>`).join("")}
        <details><summary style="cursor:pointer;color:var(--gold,#D4AF6A);font-size:13px;font-weight:600">Show my QR codes</summary><div class="bo-imgs">${UPI.filter((u) => u.qr).map((u) => `<img src="${esc(u.qr)}" alt="UPI QR code for ${esc(u.id)}" loading="lazy">`).join("")}</div></details>
        <p class="bo-hint">Pay exactly <b>${inr(total())}</b> and write <b>${esc(order.ref)}</b> in the payment note if your app allows. Keep the payment screenshot for the next step.</p></div></div>`;
  }
  bind[3] = async () => {
    if (window.VSPay) VSPay.enabled().then((on) => { const c = $("#boCard"); if (c) c.hidden = !on; });
    $(".bo-body").addEventListener("click", async (e) => {
      if (!e.target.closest("#boCardBtn")) return;
      const btn = $("#boCardBtn"), msg = $("#boCardMsg"), a = order.addr;
      msg.className = "cp-msg"; msg.textContent = "Opening secure checkout…"; btn.disabled = true;
      try {
        const r = await VSPay.pay({ kind: "books", ref: order.ref, lines: order.lines.map((l) => ({ id: l.id, fmt: l.fmt, qty: l.qty })), expect: total(),
          name: a.name, email: a.email, phone: a.mobile, description: `${count()} signed ${count() === 1 ? "book" : "books"} · ${order.ref}` });
        order.card = Object.assign({ ref: order.ref }, r);
        order.proof = { utr: "", app: "Razorpay", to: "Razorpay" };
        msg.className = "cp-msg ok"; msg.textContent = `✓ Payment received (${r.payment_id}). Sending your order…`; btn.hidden = true;
        send();
      } catch (err) {
        msg.className = err.message === "dismissed" ? "cp-msg" : "cp-msg err";
        msg.textContent = err.message === "dismissed" ? "Payment window closed. You can try again, or pay by UPI below." : err.message;
      } finally { btn.disabled = false; }
    });
    $(".bo-body").addEventListener("click", (e) => { const b = e.target.closest("[data-copy]"); if (!b) return; (navigator.clipboard ? navigator.clipboard.writeText(b.dataset.copy) : Promise.reject()).then(() => { b.textContent = "Copied"; setTimeout(() => (b.textContent = "Copy"), 1500); }).catch(() => {}); });
    const u = UPI[0]; if (!u) return;
    const url = upiUrl(u, total(), order.ref); $("#boOpen").href = url;
    try { await loadQr(); const q = window.qrcode(0, "M"); q.addData(url); q.make(); $("#boQr").innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); }
    catch (e) { $("#boQr").innerHTML = u.qr ? `<img src="${esc(u.qr)}" alt="UPI QR code">` : ""; }
  };

  /* step 4 — proof + review */
  function s4() {
    const a = order.addr, p = order.proof || {};
    return `<p class="bo-tip"><b>Step 4 of 4 · Attach your payment proof</b><br>Add the UPI transaction ID and a screenshot of the payment. Vishal matches it with his account, then signs and couriers your books.</p>
      <div class="row2"><div><label class="f" for="boUtr">UPI transaction ID / UTR</label><input class="i" id="boUtr" maxlength="40" autocomplete="off" placeholder="12-digit number in your UPI app" value="${esc(p.utr || "")}"></div>
      <div><label class="f" for="boApp">Paid with</label><select class="i" id="boApp">${["Google Pay", "PhonePe", "Paytm", "MobiKwik", "BHIM", "Bank app", "Other"].map((x) => `<option${p.app === x ? " selected" : ""}>${x}</option>`).join("")}</select></div></div>
      <div class="row2"><div><label class="f" for="boShot">Payment screenshot</label><input class="i" type="file" id="boShot" accept="image/*"><div class="bo-hint" id="boShotInfo">JPG or PNG, up to 10 MB.</div></div>
      <div><label class="f" for="boTo">Paid to</label><select class="i" id="boTo">${UPI.map((u) => `<option${p.to === u.id ? " selected" : ""}>${esc(u.id)}</option>`).join("")}</select></div></div>
      <label class="bo-hint" style="display:flex;gap:10px;align-items:flex-start;margin-top:14px;color:var(--ivory,#fff);font-size:14px"><input type="checkbox" id="boPaid" style="margin-top:3px"> I have paid ${inr(total())} for order ${esc(order.ref)}.</label>
      <div class="bo-rv"><div><span>Order</span><b class="bo-ref">${esc(order.ref)}</b></div>
        ${order.lines.map((l) => `<div><span>${esc(book(l.id).title)} · ${FMT[l.fmt]} × ${l.qty}</span><b>${inr(price(l.id, l.fmt) * l.qty)}</b></div>`).join("")}
        <div><span>Amazon price ${inr(mrpTotal())} − ${pct()} prepaid discount</span><b>− ${inr(mrpTotal() - total())}</b></div>
        ${order.signFor && anyPrint() ? `<div><span>Signed for</span><b>${esc(order.signFor)}</b></div>` : ""}
        ${anyPrint() ? `<div><span>Deliver to</span><b>${esc(a.name)}<br>${esc([a.a1, a.a2, a.lm].filter(Boolean).join(", "))}<br>${esc(a.city)}, ${esc(a.state)} ${esc(a.pin)}<br>${esc(a.mobile)}</b></div>` : ""}
        ${order.lines.some((l) => !isPrint(l)) ? `<div><span>eBook sent to</span><b>${esc(a.email)}</b></div>` : ""}
        <div><span>Total${anyPrint() ? " (delivery included)" : ""}</span><b style="color:var(--gold,#D4AF6A)">${inr(total())}</b></div></div>
      <p class="bo-hint">Need to change something? Use <b>← Back</b>; nothing is sent until you press <b>Send order</b>.</p>`;
  }
  bind[4] = () => {
    $("#boShot").addEventListener("change", () => { const f = $("#boShot").files[0]; $("#boShotInfo").textContent = f ? `${f.name} · ${(f.size / 1048576).toFixed(1)} MB` : "JPG or PNG, up to 10 MB."; $("#boShot").classList.remove("bad"); });
  };
  function readProof() {
    order.proof = { utr: val("boUtr"), app: $("#boApp").value, to: $("#boTo").value };
    const f = $("#boShot").files[0];
    if (!/^[A-Za-z0-9-]{6,40}$/.test(order.proof.utr)) { $("#boUtr").classList.add("bad"); $("#boUtr").focus(); return "Please enter the UPI transaction ID (UTR) from your payment app."; }
    if (!f) { $("#boShot").classList.add("bad"); return "Please attach a screenshot of your payment."; }
    if (!/^image\//.test(f.type)) { $("#boShot").classList.add("bad"); return "The payment screenshot must be an image (JPG or PNG)."; }
    if (f.size > 10 * 1048576) { $("#boShot").classList.add("bad"); return "The screenshot is larger than 10 MB. Please attach a smaller image."; }
    if (!$("#boPaid").checked) return `Please tick the box to confirm you have paid ${inr(total())}.`;
    return "";
  }
  async function shrink(file) {
    if (file.size < 900000 || !window.createImageBitmap) return file;
    try {
      const bmp = await createImageBitmap(file); const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
      const cv = document.createElement("canvas"); cv.width = Math.round(bmp.width * k); cv.height = Math.round(bmp.height * k);
      cv.getContext("2d").drawImage(bmp, 0, 0, cv.width, cv.height);
      const blob = await new Promise((r) => cv.toBlob(r, "image/jpeg", 0.82));
      return blob && blob.size < file.size ? new File([blob], file.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" }) : file;
    } catch (e) { return file; }
  }

  /* ---------------- sending ---------------- */
  function summaryRows() {
    const a = order.addr, p = order.proof;
    return [
      ["Order", order.ref],
      ["Books", order.lines.map((l) => `${book(l.id).title} — ${FMT[l.fmt]} × ${l.qty} = ${inr(price(l.id, l.fmt) * l.qty)} (MRP ${inr(mrp(l.id, l.fmt) * l.qty)})`).join("\n")],
      ["Copies", String(count())],
      ["Sign for", anyPrint() ? (order.signFor || "(no dedication)") : "(eBook only)"],
      ["Amazon price (MRP)", inr(mrpTotal())],
      ["Prepaid discount", `${pct()} — ${inr(mrpTotal() - total())}`],
      ["Total paid" + (anyPrint() ? " (delivery included)" : ""), inr(total())],
      ["Name", a.name], ["Mobile", a.mobile], ["WhatsApp", a.wa || a.mobile], ["Email", a.email],
      ["Delivery address", anyPrint() ? [a.a1, a.a2, a.lm ? "Landmark: " + a.lm : "", `${a.city}, ${a.state} — ${a.pin}`].filter(Boolean).join("\n") : "(eBook only — email the file to " + a.email + ")"],
      ["PIN code", a.pin || "—"],
      ...(order.card ? [["Payment", "Paid online (Razorpay) — " + order.card.method + (order.card.card_network ? " · " + order.card.card_network : "") + (order.card.international ? " · international" : "")],
        ["Razorpay payment ID", order.card.payment_id], ["Status", "Verified by the website — check it in the Razorpay dashboard before dispatch"]]
      : [["Payment", "Prepaid by UPI"], ["UPI transaction ID / UTR", p.utr], ["Paid with", p.app], ["Paid to", p.to],
        ["Screenshot", `Sent in a separate email: "BOOKSALE-WEBSITE payment proof ${order.ref}"`]]),
      ["Promised delivery", [anyPrint() ? `Print: within ${DELIVERY_DAYS} days of payment verification` : "", order.lines.some((l) => !isPrint(l)) ? "eBook: email the file within 24 hours of payment verification" : ""].filter(Boolean).join("\n")],
    ];
  }
  async function sendProofEmail(file) {
    const ep = (C.formEndpoint || "").replace("/ajax/", "/"); if (!ep) return false;
    const f = $("#boProof"); f.action = ep; f.innerHTML = "";
    const a = order.addr, add = (n, v) => { const i = document.createElement("input"); i.type = "hidden"; i.name = n; i.value = v; f.appendChild(i); };
    add("_subject", `BOOKSALE-WEBSITE payment proof ${order.ref} — ${inr(total())} — ${a.name}`); add("_captcha", "false"); add("_template", "table");
    add("_next", new URL("payment-received.html", location.href).href);
    add("Order", order.ref); add("Buyer", a.name); add("Mobile", a.mobile); add("Amount", inr(total())); add("UPI transaction ID", order.proof.utr); add("Paid with", order.proof.app); add("Paid to", order.proof.to);
    const fi = document.createElement("input"); fi.type = "file"; fi.name = "attachment"; f.appendChild(fi);
    try { const dt = new DataTransfer(); dt.items.add(file); fi.files = dt.files; } catch (e) { return false; }
    return new Promise((res) => { const fr = $("#boFrame"); const done = () => { fr.removeEventListener("load", done); res(true); }; fr.addEventListener("load", done); setTimeout(() => res(false), 20000); f.submit(); });
  }
  async function send() {
    const btn = $("[data-next]"); btn.disabled = true; btn.textContent = "Sending…";
    const card = order.card;
    const a = order.addr, rows = summaryRows(), fields = {};
    rows.forEach((r) => (fields[r[0]] = r[1]));
    fields["Order data (for the book-order agent)"] = JSON.stringify({ ref: order.ref, lines: order.lines.map((l) => ({ id: l.id, title: book(l.id).title, format: l.fmt, qty: l.qty, unit: price(l.id, l.fmt) })), total: total(), signFor: order.signFor, address: a, payment: card ? { gateway: "razorpay", method: card.method, payment_id: card.payment_id, order_id: card.order_id, amount: card.amount, verified: true } : order.proof, submitted: new Date().toISOString() });
    fields.name = a.name; fields.email = a.email; fields.phone = a.mobile;
    const proofP = card ? Promise.resolve(true) : shrink($("#boShot").files[0]).then(sendProofEmail);
    const res = await VS.submitRequest("booksale", fields, {
      ref: order.ref,
      subject: `BOOKSALE-WEBSITE — ${order.ref} — ${inr(total())} — ${a.name} — ${anyPrint() ? a.pin : "EBOOK"}${card ? " — PAID ONLINE" : ""}`,
      autoresponse: `Thank you for ordering from Vishal Singh (order ${order.ref}, ${inr(total())}, ${pct()} prepaid discount applied). We have received your order and payment details. Once your payment is verified, ` + [anyPrint() ? `your print copies are signed and couriered to you and arrive within ${DELIVERY_DAYS} days (tracking details on WhatsApp)` : "", order.lines.some((l) => !isPrint(l)) ? "your eBook is emailed to you within 24 hours" : ""].filter(Boolean).join(", and ") + `. — Vishal Singh`
    });
    const proofOk = await proofP;
    order.sent = res.ok;
    if (res.ok && window.VSAccount) VSAccount.record("book", order.ref, order.lines.map((l) => `${l.qty} × ${book(l.id).title} (${l.fmt})`).join(", "), total(), order.lines.map((l) => ({ title: book(l.id).title + " · " + l.fmt, qty: l.qty, price: price(l.id, l.fmt) })));   // v65
    if (window.vsStats && res.ok && vsStats.bookOrder) vsStats.bookOrder(order.ref, count());
    root.querySelectorAll(".bo-steps span").forEach((s) => (s.className = "done"));
    const wa = VS.waLink(`Book order ${order.ref}\n` + rows.map((r) => r[0] + ": " + r[1]).join("\n") + (proofOk ? "" : "\n\n(I will send the payment screenshot here)"));
    $(".bo-body").innerHTML = res.ok
      ? `<div class="bo-ok"><div class="tick">✓</div><div class="bo-title">Order received</div>
         <p>Your order number is <span class="bo-ref">${esc(order.ref)}</span> · ${inr(total())}.</p>
         <p class="bo-hint">${card ? `Your payment was received (payment ID ${esc(card.payment_id)}).` : proofOk ? "Your payment proof has been sent too." : "<b>Your screenshot could not be uploaded.</b> Please send it on WhatsApp so we can verify your payment."} ${anyPrint() ? `Vishal verifies the payment, signs your books and couriers them: they arrive within ${DELIVERY_DAYS} days.` : "Vishal verifies the payment and emails your eBook within 24 hours."} A confirmation email is on its way to ${esc(a.email)}.</p>
         <p><a class="btn" href="${wa}" target="_blank" rel="noopener">${proofOk ? "Questions? WhatsApp us" : "Send screenshot on WhatsApp"}</a></p></div>`
      : `<div class="bo-ok"><div class="bo-title">We couldn't send this automatically</div><p class="bo-hint">Please send your order on WhatsApp instead. All your details are filled in; attach the payment screenshot there.</p><p><a class="btn btn-solid" href="${wa}" target="_blank" rel="noopener">Send order on WhatsApp</a></p></div>`;
    $("[data-back]").hidden = true; btn.disabled = false; btn.textContent = "Close"; btn.onclick = () => { btn.onclick = null; close(); };
    $(".bo-total").innerHTML = "";
  }
  function next() {
    if (order.sent) return;
    if (step === 1) { if (!order.lines.length) return err("Please add at least one book."); return go(2); }
    if (step === 2) { const m = readAddr(); if (m) return err(m); return go(3); }
    if (step === 3) return go(4);
    if (step === 4) { const m = readProof(); if (m) return err(m); return send(); }
  }

  /* ---------------- buttons on the book cards ---------------- */
  function addButtons() {
    if (SHOP.region() !== "IN" || !books.length) return;
    document.querySelectorAll(".store-card[data-id]:not(.soon)").forEach((card) => {
      if (card.querySelector(".sc-direct") || !book(card.dataset.id)) return;
      const b = book(card.dataset.id), fs = fmtsOf(b).filter((k) => k !== "ebook"), k0 = fs.reduce((m, k) => (price(b.id, k) < price(b.id, m) ? k : m), fs[0]);
      const wrap = document.createElement("div");
      wrap.innerHTML = `<button type="button" class="btn btn-solid sc-direct" data-direct="${esc(b.id)}">Buy direct · ${pct()} off <small>from ${inr(price(b.id, k0))} <s>${inr(mrp(b.id, k0))}</s></small></button><div class="sc-direct-note">Paperback &amp; hardcover, signed by the author · delivered in ${DELIVERY_DAYS} days · prepaid only${ebookDirect(b) ? " · eBook also available" : ""}<br>Cash on delivery? Buy on Amazon below.</div>`;
      const opts = card.querySelector(".fmt-opts"); if (opts) opts.before(wrap); else card.appendChild(wrap);
    });
  }
  document.addEventListener("click", (e) => { const b = e.target.closest("[data-direct]"); if (b) { e.preventDefault(); open(b.dataset.direct, "print"); } });
  SHOP.catalog().then((c) => {
    cat = c; if (c.directOffer && c.directOffer.discount >= 0) DISC = c.directOffer.discount; EBOOK_ON = !!(c.directOffer && c.directOffer.ebookDirect === true);
    books = c.books.filter((b) => b.status === "sale" && fmtsOf(b).some((k) => k !== "ebook"));
    addButtons();
    const grid = document.getElementById("storeGrid");
    if (grid && window.MutationObserver) new MutationObserver(addButtons).observe(grid, { childList: true, subtree: true });
    const m = location.hash.match(/^#order-([a-z0-9-]+)/); if (m && book(m[1])) open(m[1], "print");
  });
  document.addEventListener("vs-region", () => setTimeout(addButtons, 50));
})();
