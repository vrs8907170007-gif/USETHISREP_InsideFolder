/* Live Demos page: flip cards with live previews, specs & tools, comments, UPI QR orders, WhatsApp chat, order counter, owner panel. */
function ldStart(){
  const D = window.LIVE_DEMOS || [], C = window.SITE_CONFIG || {}, API = '/api/demos', LS_KEY = 'vs_wisdom_owner';
  const WA = (C.whatsapp || '918369578225').replace(/\D/g, '');
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  const inr = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');
  const wa = (t) => `https://wa.me/${WA}?text=${encodeURIComponent(t)}`;
  const store = { get(k){ try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }, set(k, v){ try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch (e) {} } };
  const post = async (body) => { const r = await fetch(API, { method:'POST', headers:{ 'Content-Type':'application/json' }, body: JSON.stringify(body) }); const j = await r.json().catch(() => ({})); if (!r.ok || !j.ok) { const e = new Error(j.reason || 'error'); e.reason = j.reason; throw e; } return j; };
  const WHY = { 'utr-used':'That UTR has already been used for an order. Please check the transaction ID.', utr:'Please enter the UPI transaction ID (UTR).', shot:'Please add a payment screenshot.', name:'Please enter your name.', phone:'Please enter a phone / WhatsApp number with at least 10 digits.', email:'Please check the email address.', 'not-configured':'Ordering is being set up. Please WhatsApp us instead.', 'wrong-key':'Wrong password.' };
  const why = (e) => WHY[e.reason] || 'Something went wrong. Please try again, or WhatsApp us.';

  // ---------- WhatsApp links
  const general = 'Hi Vishal, I saw your Live Demos page and would like a website built.';
  ['heroWa', 'waText', 'ldFloat'].forEach(id => { const a = $(id); if (a) a.href = wa(general); });

  // ---------- data
  const PK = window.LD_PACKAGES || [], AD = window.LD_ADDONS || [], AMC = window.LD_AMC || [];
  const EXP = window.LD_EXPRESS || 0.25, ADV = window.LD_ADVANCE || 0.3;
  const pkg = (id) => PK.find(p => p.id === id);
  const advOf = (t) => Math.round(t * ADV);
  const mock = 'Hi Vishal, I would like a free homepage mockup for my business. Business name: ___, what we do: ___, city: ___.';
  if ($('heroMock')) $('heroMock').href = wa(mock);

  // ---------- packages
  function renderPackages(){
    $('ldPackages').innerHTML = PK.map(p => `<div class="ld-pk${p.popular ? ' pop' : ''} reveal in" id="pkg-${p.id}">
      ${p.popular ? '<span class="badge">Most popular</span>' : ''}
      <div class="no">Package ${p.no}</div><h3>${esc(p.name)}</h3><p class="lead">${esc(p.lead)}</p>
      <div class="pr"><b>${inr(p.price)}${p.from ? '+' : ''}</b><small>Market rate <s>${esc(p.market)}</s> · delivery ${esc(p.delivery)}</small></div>
      <ul>${p.features.map(f => `<li>${esc(f)}</li>`).join('')}</ul>
      <div class="row"><button type="button" class="btn btn-accent" data-quote="${p.id}">Customise &amp; order</button><a class="btn ld-wa" target="_blank" rel="noopener" href="${wa(`Hi Vishal, I am interested in the ${p.name} package (${inr(p.price)}${p.from ? ' onwards' : ''}) on your Live Demos page.`)}">Ask on WhatsApp</a></div>
    </div>`).join('');
  }

  // ---------- instant quote
  function renderQuote(){
    $('qPkg').innerHTML = PK.map(p => `<option value="${p.id}"${p.popular ? ' selected' : ''}>Package ${p.no} · ${esc(p.name)} · ${inr(p.price)}${p.from ? '+' : ''}</option>`).join('');
    $('qAddons').innerHTML = AD.map(a => `<label class="ld-addon"><input type="number" min="0" max="50" value="0" data-addon="${a.id}" aria-label="Quantity of ${esc(a.name)}"><span>${esc(a.name)}</span><em>${inr(a.price)} ${esc(a.unit)}</em></label>`).join('');
    $('qAmc').innerHTML = '<option value="">No care plan</option>' + AMC.map(m => `<option value="${m.id}">${esc(m.name)} · ${inr(m.price)} / month</option>`).join('');
    ['qPkg', 'qAmc', 'qExpress'].forEach(id => $(id).addEventListener('change', calc));
    $('qAddons').addEventListener('input', calc);
    calc();
  }
  let quote = null;
  function calc(){
    const p = pkg($('qPkg').value), lines = [[`${p.name}${p.from ? ' (from)' : ''}`, p.price]];
    $('qAddons').querySelectorAll('[data-addon]').forEach(i => { const n = Math.max(0, Math.min(50, parseInt(i.value, 10) || 0)), a = AD.find(x => x.id === i.dataset.addon); if (n) lines.push([`${a.name}${n > 1 ? ' × ' + n : ''}`, a.price * n]); });
    if ($('qExpress').checked) lines.push(['Express delivery (72 hours)', Math.round(p.price * EXP)]);
    const total = lines.reduce((t, l) => t + l[1], 0), m = AMC.find(x => x.id === $('qAmc').value);
    quote = { id: p.id, title: p.name, price: total, advance: advOf(total), delivery: $('qExpress').checked ? '72 hours' : p.delivery, lines, amc: m ? `${m.name} ${inr(m.price)}/month` : '', from: p.from };
    $('qSum').innerHTML = `<div class="eyebrow">Your quote</div><table style="margin-top:10px;">${lines.map(l => `<tr><td>${esc(l[0])}</td><td>${inr(l[1])}</td></tr>`).join('')}<tr class="tot"><td>Total (one-time, before GST)</td><td>${inr(total)}${p.from ? '+' : ''}</td></tr>${m ? `<tr><td>${esc(m.name)} care plan</td><td>${inr(m.price)}/month</td></tr>` : ''}</table>
      <p class="adv" style="margin-top:14px;">Book now with 30%: <b>${inr(quote.advance)}</b></p>
      <p style="font-size:12.5px; color:var(--ivory-dim); margin-top:4px;">Balance ${inr(total - quote.advance)} after you approve the finished site · delivery ${esc(quote.delivery)}</p>
      <div style="display:flex; gap:10px; flex-wrap:wrap; margin-top:14px;"><button type="button" class="btn btn-accent" data-order-quote>Book with ${inr(quote.advance)}</button><a class="btn ld-wa" target="_blank" rel="noopener" href="${wa(`Hi Vishal, my Live Demos quote: ${lines.map(l => l[0] + ' ' + inr(l[1])).join(', ')}. Total ${inr(total)}${m ? ', care plan ' + m.name : ''}.`)}">Send quote on WhatsApp</a></div>`;
  }
  document.addEventListener('click', (e) => {
    const q = e.target.closest('[data-quote]'); if (q) { $('qPkg').value = q.dataset.quote; calc(); $('quote').scrollIntoView({ behavior:'smooth' }); return; }
    if (e.target.closest('[data-order-quote]') && quote) orderDialog({ ...quote, ref: $('qRef').value.trim() });
  });

  // ---------- add-ons + care plans
  function renderExtras(){
    $('ldAddonTable').innerHTML = AD.map(a => `<tr><td>${esc(a.name)} <small>· ${esc(a.unit)}</small></td><td>${inr(a.price)}</td></tr>`).join('') + `<tr><td>Express delivery in 72 hours</td><td>+25% of the package</td></tr>`;
    $('ldAmc').innerHTML = AMC.map(m => `<div><b>${esc(m.name)}</b><em>${inr(m.price)} / month</em><p>${m.points.map(esc).join(' · ')}</p></div>`).join('');
  }

  // ---------- demos: live frame on one side, specs + rate card on the other
  let counts = { total: 0, byDemo: {} };
  function render(){
    $('ldGrid').innerHTML = D.map(d => { const p = pkg(d.pkg) || PK[0]; return `
      <article class="ld-item ld-row reveal" id="demo-${esc(d.id)}">
        <div class="ld-card" role="button" tabindex="0" data-card="${esc(d.id)}" aria-label="${esc(d.title)}: click to see the tools used, click again to open the site">
          <div class="ld-inner">
            <div class="ld-face ld-front">
              <img src="${esc(d.shot)}" alt="Screenshot of ${esc(d.title)}" loading="eager">
              <div class="ld-tag"><span class="ld-pill">${esc(new URL(d.url).host)}</span><span class="ld-pill go"><span class="ld-full">Click to see how it's built</span><span class="ld-short">How it's built</span> ↻</span></div>
            </div>
            <div class="ld-face ld-back">
              <div class="ld-built">
                <div class="eyebrow" style="font-size:11px;">Built with</div>
                <h4>${esc(d.title)}</h4>
                <div class="ld-btools">${d.tools.map(t => `<span>${esc(t)}</span>`).join('')}</div>
              </div>
              <div class="ld-hint"><span>${d.tools.length} tools &amp; services</span><span class="ld-pill go">Click again to open the site ↗</span></div>
            </div>
          </div>
        </div>
        <div class="ld-side">
          <div class="ld-meta">
            <div style="display:flex; justify-content:space-between; gap:10px; align-items:baseline;"><h3>${esc(d.title)}</h3><span class="ld-count" data-count="${esc(d.id)}"></span></div>
            <p>${esc(d.tagline)}</p>
          </div>
          <ul class="ld-specs" style="margin-bottom:0;">${d.specs.map(s => `<li>${esc(s)}</li>`).join('')}</ul>
          <div class="ld-tools" style="margin-bottom:0;">${d.tools.map(t => `<span>${esc(t)}</span>`).join('')}</div>
          <div class="ld-rate"><div><div class="k">Rate card · Package ${p.no}</div><div class="v">${esc(p.name)}</div></div><div style="text-align:right;"><b>${inr(p.price)}${p.from ? '+' : ''}</b><div style="font-size:12px; color:var(--ivory-dim);">book with ${inr(advOf(p.price))} · ${esc(p.delivery)}</div></div></div>
          <div class="ld-actions">
            <button type="button" class="btn btn-accent" data-order="${esc(d.id)}">Order a site like this</button>
            <button type="button" class="btn" data-quote="${p.id}">Customise</button>
            <a class="btn ld-wa" target="_blank" rel="noopener" href="${wa(`Hi Vishal, I saw the "${d.title}" demo on your Live Demos page (${location.origin}/live-demos.html#demo-${d.id}). I'd like a website like this.`)}">WhatsApp chat</a>
          </div>
          <details class="ld-qa-wrap"><summary>Comments &amp; questions</summary>
            <div class="qa" data-qa="demo-${esc(d.id)}" data-title="${esc(d.title)}" style="padding-bottom:14px;">
              <p style="color:var(--ivory-dim); font-size:13px;">Your name and comment are public. Your phone and email are private: only Vishal sees them.</p>
              <form class="qa-form qa-main" novalidate style="margin-top:10px;">
                <div class="qa-2">
                  <input name="name" maxlength="50" placeholder="Your name *" autocomplete="name" aria-label="Your name">
                  <input name="phone" type="tel" maxlength="20" placeholder="Phone / WhatsApp (private)" autocomplete="tel" aria-label="Phone or WhatsApp number, private">
                  <input name="email" type="email" maxlength="120" placeholder="Email (private, optional)" autocomplete="email" aria-label="Email, private">
                </div>
                <textarea name="text" maxlength="1000" placeholder="Your comment or question" aria-label="Your comment"></textarea>
                <input name="website" class="hp-field" tabindex="-1" autocomplete="off" aria-hidden="true">
                <div style="display:flex; gap:12px; align-items:center; flex-wrap:wrap;"><button class="btn btn-accent" type="submit">Post</button><span class="qa-msg" role="status"></span></div>
              </form>
              <div class="qa-list" aria-live="polite" style="margin-top:14px;"></div>
              <form class="qa-login" hidden novalidate><input class="qa-pass" type="password"><span class="qa-msg qa-login-msg"></span></form>
              <button type="button" class="qa-owner-link" hidden></button>
            </div>
          </details>
        </div>
      </article>`; }).join('');
    document.querySelectorAll('#ldGrid .reveal').forEach(e => e.classList.add('in'));
    document.querySelectorAll('.ld-qa-wrap').forEach(dt => dt.addEventListener('toggle', () => { if (dt.open && window.VSListing && !dt.dataset.on) { dt.dataset.on = 1; window.VSListing.init(dt); } }));
    showCounts();
  }

  // ---------- flip: click 1 = slow flip to the tools used; mouse leaves the frame = flip back;
  //                  click 2 (while flipped) = flip back + open the site in a new window
  const unflip = (c) => c.classList.remove('flipped');
  document.addEventListener('click', (e) => {
    const card = e.target.closest('[data-card]');
    document.querySelectorAll('.ld-card.flipped').forEach(c => { if (c !== card) unflip(c); });   // a tap elsewhere resets (touch screens)
    if (!card) return;
    const d = D.find(x => x.id === card.dataset.card); if (!d) return;
    if (!card.classList.contains('flipped')) { card.classList.add('flipped'); return; }
    unflip(card);
    const w = Math.min(1280, screen.availWidth - 40), h = Math.min(860, screen.availHeight - 60);
    const win = window.open(d.url, 'livedemo', `popup=yes,width=${w},height=${h},left=${Math.max(0, (screen.availWidth - w) / 2)},top=30`);
    if (!win) { window.open(d.url, '_blank', 'noopener'); return; }
    try { win.focus(); } catch (er) {}
    // when the visitor closes that window, bring them back to this demo
    const t = setInterval(() => { if (win.closed) { clearInterval(t); const it = $('demo-' + d.id); if (it) it.scrollIntoView({ behavior:'smooth', block:'center' }); window.focus(); } }, 700);
  });
  // mouse leaving the frame resets it (real mouse only: touch screens fire a fake mouseout right after a tap)
  let lastPointer = 'mouse';
  document.addEventListener('pointerdown', (e) => { lastPointer = e.pointerType || 'mouse'; }, true);
  document.addEventListener('pointerout', (e) => { if (e.pointerType !== 'mouse' || lastPointer !== 'mouse') return; const c = e.target.closest && e.target.closest('[data-card]'); if (c && c.classList.contains('flipped') && !c.contains(e.relatedTarget)) unflip(c); });
  document.addEventListener('focusout', (e) => { const c = e.target.closest && e.target.closest('[data-card]'); if (c) unflip(c); });
  document.addEventListener('keydown', (e) => { const c = e.target.closest && e.target.closest('[data-card]'); if (c && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); c.click(); } });

  // ---------- order counter
  function showCounts(){
    $('ldStats').innerHTML = `<div><b>${inr(Math.min(...PK.map(p => p.price)))}</b><span>websites from</span></div><div><b>${PK.length}</b><span>packages</span></div><div><b>${D.length}</b><span>live demos</span></div><div><b>${counts.total}</b><span>orders placed</span></div>`;
    document.querySelectorAll('[data-count]').forEach(el => { const n = counts.byDemo[el.dataset.count] || 0; el.textContent = n ? `${n} order${n === 1 ? '' : 's'}` : ''; });
  }
  async function loadCounts(){ try { const r = await fetch(API + '?counts=1', { cache:'no-store' }); const j = await r.json(); if (j.ok) { counts = j; showCounts(); } } catch (e) {} }

  // ---------- order flow: details -> UPI QR + UTR + screenshot -> saved + emailed
  function orderDialog(d){
    const m = document.createElement('div'); m.className = 'ld-modal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', 'Order ' + d.title);
    const VS = window.VS || {}, st = VS.store || { get: () => '' };
    m.innerHTML = `<div class="card">
      <div style="display:flex; justify-content:space-between; gap:10px; align-items:center;"><div class="eyebrow">Order a website</div><button type="button" class="btn" data-x style="padding:6px 12px; font-size:12px;" aria-label="Close">✕</button></div>
      <h3 style="font-size:24px; margin-top:8px;">${esc(d.title)}</h3>
      ${d.lines && d.lines.length > 1 ? `<table style="width:100%; font-size:13px; margin-top:8px;">${d.lines.map(l => `<tr><td>${esc(l[0])}</td><td style="text-align:right;">${inr(l[1])}</td></tr>`).join('')}</table>` : ''}
      <p style="font-size:13.5px; color:var(--ivory-dim); margin-top:6px;">Total <b style="color:var(--ivory)">${inr(d.price)}${d.from ? '+' : ''}</b> (before GST) · pay <b style="color:var(--gold)">${inr(d.advance)}</b> now to book · delivery ${esc(d.delivery)}${d.amc ? ' · care plan ' + esc(d.amc) : ''}</p>
      <form novalidate style="display:grid; gap:10px; margin-top:14px;">
        <input name="name" maxlength="60" placeholder="Your name *" autocomplete="name" value="${esc(st.get('name'))}">
        <input name="phone" type="tel" maxlength="20" placeholder="Phone / WhatsApp *" autocomplete="tel" value="${esc(st.get('phone'))}">
        <input name="email" type="email" maxlength="120" placeholder="Email (optional)" autocomplete="email" value="${esc(st.get('email'))}">
        <textarea name="details" maxlength="2000" placeholder="Your business, what the site should do, any links you like"></textarea>
        <input name="website" class="hp-field" tabindex="-1" autocomplete="off" aria-hidden="true">
        <label style="font-size:13px; display:flex; gap:8px; align-items:flex-start;"><input type="checkbox" name="agree" style="width:auto; margin-top:3px;"> <span>I understand the ${inr(d.advance)} advance books the project and counts towards the price, I pay the balance after I approve the finished site, the advance is refunded in full if the project can't be taken up, and GST is extra where applicable.</span></label>
        <div style="display:flex; gap:10px; align-items:center; flex-wrap:wrap;"><button class="btn btn-accent" type="submit">Continue to UPI payment</button><span data-msg style="font-size:13px; color:var(--shop);"></span></div>
      </form></div>`;
    document.body.appendChild(m); document.body.style.overflow = 'hidden';
    const close = () => { m.remove(); document.body.style.overflow = ''; };
    m.querySelector('[data-x]').onclick = close;
    m.addEventListener('click', (e) => { if (e.target === m) close(); });
    const f = m.querySelector('form'), msg = m.querySelector('[data-msg]');
    f.name.focus();
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const v = { name: f.name.value.trim(), phone: f.phone.value.trim(), email: f.email.value.trim(), details: f.details.value.trim() };
      if (v.name.length < 2) { msg.textContent = WHY.name; return; }
      if (v.phone.replace(/\D/g, '').length < 10) { msg.textContent = WHY.phone; return; }
      if (v.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) { msg.textContent = WHY.email; return; }
      if (!f.agree.checked) { msg.textContent = 'Please tick the box to continue.'; return; }
      const ref = 'LD-' + Math.random().toString(36).slice(2, 8).toUpperCase();
      close();
      let paid;
      try { paid = await window.VSUpi.pay({ amount: d.advance, ref, title: 'Booking advance · ' + d.title, note: 'Your order is confirmed once the payment shows in our account, usually within a day. We will WhatsApp you to get started.' }); }
      catch (er) { return; }   // closed the payment window
      const extra = [d.lines && d.lines.length ? 'Quote: ' + d.lines.map(l => l[0] + ' ' + inr(l[1])).join(' + ') + ' = ' + inr(d.price) : '', d.amc ? 'Care plan: ' + d.amc : '', d.ref ? 'Referred by: ' + d.ref : '', 'Delivery: ' + d.delivery].filter(Boolean).join('\n');
      v.details = (v.details ? v.details + '\n\n' : '') + extra;
      const body = { action:'order', website: f.website.value, order: { demo: d.id, demoTitle: d.title, price: d.price, ...v }, upi: paid.upi, shot: paid.shot };
      let res;
      if (window.VSAccount && VSAccount.user) { try { body.token = await VSAccount.token(); } catch (er) {} }   // v65: order shows in My Account
      try { res = await post(body); }
      catch (er) { alertBox('Order not saved', why(er) + ' Your payment details: UTR ' + paid.upi.utr + '.', d); return; }
      try { if (VS.submitRequest) await VS.submitRequest('demo-order', { order: d.title, total: inr(d.price), advance_paid: inr(d.advance), name: v.name, phone: v.phone, email: v.email, details: v.details, utr: paid.upi.utr, app: paid.upi.app, paid_to: paid.upi.paidTo, check: paid.upi.check.flag + ' – ' + paid.upi.check.note, order_ref: res.ref }, { ref: res.ref, subject: 'LIVE DEMOS order — ' + res.ref + ' — ' + d.title + ' — ' + inr(d.advance) + ' — ' + v.name }); } catch (er) {}
      alertBox('Order received ✓', `Your order reference is <b>${esc(res.ref)}</b>. We will check the ${inr(d.advance)} payment and WhatsApp you on ${esc(v.phone)} to get started, usually within a day.`, d, res.ref);
      loadCounts();
    });
  }
  function alertBox(title, html, d, ref){
    const m = document.createElement('div'); m.className = 'ld-modal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
    m.innerHTML = `<div class="card"><h3 style="font-size:24px;">${title}</h3><p style="margin-top:10px; font-size:14.5px;">${html}</p>
      <div style="display:flex; gap:10px; flex-wrap:wrap; margin-top:16px;"><a class="btn ld-wa" target="_blank" rel="noopener" href="${wa(`Hi Vishal, I just ordered the "${d.title}" website on Live Demos${ref ? ' (ref ' + ref + ')' : ''}.`)}">Message Vishal on WhatsApp</a><button type="button" class="btn" data-x>Close</button></div></div>`;
    document.body.appendChild(m); m.querySelector('[data-x]').onclick = () => m.remove();
  }
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-order]'); if (!b) return; const d = D.find(x => x.id === b.dataset.order), p = d && pkg(d.pkg); if (!p) return;
    orderDialog({ id: d.id, title: p.name + ' (like ' + d.title + ')', price: p.price, advance: advOf(p.price), delivery: p.delivery, lines: [[p.name, p.price]], amc: '', from: p.from, demoTitle: d.title }); });

  // ---------- owner panel
  let key = store.get(LS_KEY);
  const FLAG = { green:'🟢', orange:'🟠', red:'🔴' };
  async function loadOwner(){
    $('ownPanel').hidden = !key; $('ownLink').textContent = key ? 'Leave owner mode' : 'Owner';
    if (!key) return;
    let j; try { j = await post({ action:'owner-list', key }); } catch (er) { if (er.reason === 'wrong-key') { key = ''; store.set(LS_KEY, ''); loadOwner(); } else $('ownList').innerHTML = `<p>${esc(why(er))}</p>`; return; }
    $('ownList').innerHTML = j.orders.length ? j.orders.map(o => `<div class="own-order" data-id="${esc(o.id)}">
      <div style="display:flex; justify-content:space-between; gap:10px; flex-wrap:wrap;"><b>${esc(o.ref)} · ${esc(o.demoTitle || o.demo)}</b><span>${o.status === 'paid' ? '✅ Paid' : o.status === 'rejected' ? '✖ Rejected' : '⏳ Waiting for your check'}</span></div>
      <div style="margin-top:6px;">${esc(o.name)} · <a href="tel:${esc(o.phone)}" style="color:var(--gold)">${esc(o.phone)}</a> · <a target="_blank" rel="noopener" href="https://wa.me/${esc(o.phone.replace(/\D/g, '').replace(/^(\d{10})$/, '91$1'))}" style="color:var(--gold)">WhatsApp</a>${o.email ? ' · ' + esc(o.email) : ''}</div>
      <div style="margin-top:4px;">Paid ${inr(o.amount)} of ${inr(o.price)} · UTR <b>${esc(o.upi.utr)}</b> · ${esc(o.upi.app)} → ${esc(o.upi.paidTo)} · ${new Date(o.at).toLocaleString('en-IN', { timeZone:'Asia/Kolkata' })}</div>
      <div style="margin-top:4px;">${FLAG[o.upi.check.flag] || '🟠'} ${esc(o.upi.check.note || '')}</div>
      ${o.details ? `<div style="margin-top:6px; white-space:pre-wrap; color:var(--ivory-dim);">${esc(o.details)}</div>` : ''}
      <div class="ac"><button type="button" data-act="shot">View screenshot</button>${o.status !== 'paid' ? '<button type="button" data-act="paid">Mark paid: money received</button>' : ''}${o.status === 'pending' ? '<button type="button" data-act="reject">Reject</button>' : ''}<button type="button" data-act="delete">Delete</button></div>
      <div data-shot></div></div>`).join('') : '<p style="color:var(--ivory-dim); margin-top:10px;">No orders yet.</p>';
  }
  $('ownList').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const box = b.closest('.own-order'), id = box.dataset.id, act = b.dataset.act;
    if (act === 'delete' && !confirm('Delete this order for good? It will no longer count.')) return;
    b.disabled = true;
    try {
      const j = await post({ action: act, key, id });
      if (act === 'shot') { box.querySelector('[data-shot]').innerHTML = j.shot ? `<img src="data:image/jpeg;base64,${j.shot}" alt="Payment screenshot" style="max-width:100%; max-height:520px; margin-top:10px; border-radius:8px;">` : '<p>No screenshot.</p>'; b.disabled = false; return; }
      loadOwner(); loadCounts();
    } catch (er) { alert(why(er)); b.disabled = false; }
  });
  $('ownLink').addEventListener('click', () => { if (key) { key = ''; store.set(LS_KEY, ''); loadOwner(); return; } $('ownLogin').hidden = !$('ownLogin').hidden; if (!$('ownLogin').hidden) $('ownPass').focus(); });
  $('ownLogin').addEventListener('submit', async (e) => { e.preventDefault(); const k = $('ownPass').value.trim(), m = $('ownLoginMsg'); m.textContent = 'Checking…';
    try { await post({ action:'check', key: k }); key = k; store.set(LS_KEY, k); $('ownPass').value = ''; $('ownLogin').hidden = true; m.textContent = ''; loadOwner(); } catch (er) { m.textContent = why(er); } });
  if (location.hash === '#owner' && !key) $('ownLogin').hidden = false;

  renderPackages(); renderQuote(); renderExtras(); render(); loadCounts(); loadOwner();
}
// v73: apply Site Studio package edits before drawing the page
(window.VS_CMS ? window.VS_CMS.ready.then(function(){ window.VS_CMS.patchPackages(window.LD_PACKAGES); }) : Promise.resolve()).then(ldStart, ldStart);
