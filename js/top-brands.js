// Top Brands page: live Top Brands, latest bid updates, open leaderboard, bid + raise (UPI QR with UTR + screenshot,
// or Razorpay when switched on), owner review of UPI payments (screenshot check: green / orange / red), refunds list.
(function(){
  const S = window.SHOPINDIA, API = '/api/bids', LS_KEY = 'vs_wisdom_owner';
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  const store = { get(k){ try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }, set(k, v){ try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch (e) {} } };
  const monthName = (p) => { const [y, m] = p.split('-').map(Number); return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-IN', { month:'long', year:'numeric', timeZone:'UTC' }); };
  const ago = (t) => { const s = Math.max(1, Math.round((Date.now() - t) / 1000)); if (s < 60) return 'just now'; const m = Math.round(s / 60); if (m < 60) return m + ' min ago'; const h = Math.round(m / 60); if (h < 24) return h + ' h ago'; return new Date(t).toLocaleDateString('en-IN', { day:'numeric', month:'short' }); };
  const post = async (body, url) => { const r = await fetch(url || API, { method:'POST', headers:{ 'Content-Type':'application/json' }, body: JSON.stringify(body) }); const j = await r.json().catch(() => ({})); if (!r.ok || !j.ok) { const e = new Error(j.reason || 'error'); e.data = j; throw e; } return j; };
  let key = store.get(LS_KEY), board = null, cat = new URLSearchParams(location.search).get('cat') || 'cars';
  if (!S.CATEGORIES.some(c => c.id === cat)) cat = 'cars';

  const REASONS = { category:'Please choose a category.', business:'Please add your business name.', website:'Website must start with http:// or https://', phone:'Please add a business phone / WhatsApp (10 digits or more).', email:'Please add a valid email for your receipt.', logo:'That logo could not be used. Try a smaller JPG or PNG.',
    'below-minimum':'The minimum bid is ₹999.', 'below-raise':'Add at least ₹100.', utr:'Please enter the UPI transaction ID / UTR.', screenshot:'Please add a clear payment screenshot.', 'utr-already-used':'This UTR has already been used for a bid. Please check it.',
    'payment-not-complete':'The payment did not complete. You have not been charged.', 'payment-already-used':'This payment was already used.', 'payment-mismatch':'This payment does not match the bid. Please contact us on WhatsApp.',
    'card-payments-not-configured':'Card payment is not switched on yet. Please pay by UPI QR.', 'no-such-bid':'No bid with that reference.', 'bidding-closed':'Bidding for that month has closed. Place a new bid for next month.', 'storage-not-configured':'Bidding is being switched on. Please WhatsApp +91 91365 40798.', 'wrong-key':'Owner password is not correct.' };
  const why = (e) => REASONS[e.message] || (e.message === 'dismissed' ? 'Payment window closed. Nothing was submitted.' : e.message && e.message.length > 30 ? e.message : 'Something went wrong. Please try again.');
  const confirmed = (L) => (L || []).filter(b => b.rank);

  // ---- live Top Brands
  const slot = (b, period) => `<div class="tb-slot"><span class="lab">Sponsored · Paid</span><div class="rk">#${b.rank}</div>
      ${b.hasLogo ? `<img src="${API}?logo=${b.id}&p=${period}" alt="">` : `<div class="lg">${esc((b.business || '?')[0])}</div>`}
      <div style="min-width:0;"><b>${esc(b.business)}</b>${b.tagline ? `<div class="tg">${esc(b.tagline)}</div>` : ''}
      <div style="display:flex; gap:10px; margin-top:6px; font-size:12.5px; flex-wrap:wrap;">${b.website ? `<a href="${esc(b.website)}" target="_blank" rel="noopener sponsored" style="color:var(--shop);">Website</a>` : ''}${b.phone ? `<a href="https://wa.me/${esc(b.phone.replace(/\D/g, '').replace(/^(\d{10})$/, '91$1'))}" target="_blank" rel="noopener" style="color:var(--shop);">WhatsApp</a><a href="tel:${esc(b.phone.replace(/[^\d+]/g, ''))}" style="color:var(--shop);">Call</a>` : ''}</div></div></div>`;
  async function loadLive(){
    try {
      const j = await (await fetch(API + '?live=1')).json(); if (!j.ok) throw 0;
      $('liveTitle').textContent = 'Top Brands for ' + monthName(j.period);
      const cats = S.CATEGORIES.filter(c => (j.top[c.id] || []).length);
      $('liveWrap').innerHTML = cats.length ? cats.map(c => `<div style="margin-bottom:22px;"><div style="font-weight:700; margin-bottom:10px;">${c.icon} ${esc(c.name)}</div><div class="tb-live">${j.top[c.id].map(b => slot(b, j.period)).join('')}</div></div>`).join('')
        : `<div class="sh-empty">No Top Brands this month yet. The first Top Brands go live on 1 ${board ? monthName(board.biddingFor) : 'next month'}, from the bids below.</div>`;
    } catch (e) { $('liveWrap').innerHTML = '<div class="sh-empty">Top Brands will appear here.</div>'; }
  }
  // ---- public notifications: confirmed bids and raises
  async function loadFeed(){
    try { const j = await (await fetch(API + '?feed=1&t=' + Date.now())).json(); if (!j.ok || !j.feed.length) return;
      $('feed').innerHTML = j.feed.slice(0, 8).map(f => `<li style="padding:8px 0; border-top:1px solid var(--line);">🔔 <b>${esc(f.business)}</b> ${f.type === 'raise' ? `raised their bid by ${S.inr(f.amount)} to <b>${S.inr(f.total)}</b>` : `bid <b>${S.inr(f.total)}</b>`} in ${esc(S.cat(f.category).name)} for ${monthName(f.period)}${f.rank ? ` — now <b>#${f.rank}</b>` : ''}. <span style="color:var(--ivory-dim); font-size:12px;">${ago(f.at)} · payment confirmed</span></li>`).join('');
    } catch (e) {}
  }

  // ---- leaderboard
  function renderBoard(){
    if (!board) return;
    $('boardTabs').innerHTML = S.CATEGORIES.map(c => { const n = (board.board[c.id] || []).length; return `<button type="button" data-cat="${c.id}" aria-pressed="${c.id === cat}">${c.icon} ${esc(c.name)}${n ? ' · ' + n : ''}</button>`; }).join('');
    const L = board.board[cat] || [], C = confirmed(L);
    const row = (b) => `<tr class="${b.winning ? 'win' : ''}"><td><b>${b.rank ? '#' + b.rank : '—'}</b></td><td><b>${esc(b.business)}</b>${b.tagline ? `<div style="font-size:12.5px; color:var(--ivory-dim);">${esc(b.tagline)}</div>` : ''}</td>
      <td>${b.rank ? `<b>${S.inr(b.total)}</b>` : `<span style="color:var(--ivory-dim);">${S.inr(b.pendingTotal)}</span>`}${b.raises ? `<div style="font-size:11.5px; color:var(--ivory-dim);">raised ${b.raises}×</div>` : ''}${b.rank && b.pendingTotal ? `<div style="font-size:11.5px; color:#E0A72F;">+${S.inr(b.pendingTotal)} being checked</div>` : ''}</td>
      <td>${b.rank ? `<span class="tb-st ${b.winning ? 'win' : ''}">${b.winning ? 'Top ' + board.slots : 'Outbid'}</span>` : '<span class="tb-st" style="background:#E0A72F; color:#0b0b10;">Payment being checked</span>'}</td></tr>`;
    $('boardWrap').innerHTML = (L.length ? `<table class="tb-table"><thead><tr><th>Rank</th><th>Business</th><th>Bid</th><th>Status</th></tr></thead><tbody>${L.map(row).join('')}</tbody></table>`
      : `<div class="sh-empty" style="margin-top:14px;">No bids yet in ${esc(S.cat(cat).name)}. Bid ${S.inr(board.minBid)} to take spot #1.</div>`)
      + `<p class="tb-hint" style="margin-top:12px;">To take #1 in ${esc(S.cat(cat).name)}: bid ${S.inr(C.length ? C[0].total + 1 : board.minBid)} or more · To get into the top ${board.slots}: ${S.inr(C.length >= board.slots ? C[board.slots - 1].total + 1 : board.minBid)} or more. Only confirmed payments count.</p>`;
    hint();
  }
  $('boardTabs').addEventListener('click', (e) => { const b = e.target.closest('[data-cat]'); if (!b) return; cat = b.dataset.cat; renderBoard(); $('bidForm').elements.category.value = cat; hint(); });
  let timer = null;
  function countdown(){
    if (!board) return; clearInterval(timer);
    const tick = () => { const ms = Math.max(0, board.closesAt - Date.now()), d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24, m = Math.floor(ms / 6e4) % 60;
      $('tbCount').innerHTML = [[d, 'days'], [h, 'hours'], [m, 'minutes']].map(([n, l]) => `<div><b>${n}</b><span>${l}</span></div>`).join(''); };
    tick(); timer = setInterval(tick, 30000);
    $('tbClose').innerHTML = `Bidding is open for <b>${monthName(board.biddingFor)}</b>. It closes at 11:59 pm IST on ${new Date(board.closesAt - 60000).toLocaleDateString('en-IN', { day:'numeric', month:'long', timeZone:'Asia/Kolkata' })}.`;
    $('boardTitle').textContent = 'Bids for ' + monthName(board.biddingFor);
    $('bidTitle').textContent = 'Bid for a Top Brand spot in ' + monthName(board.biddingFor);
  }
  async function loadBoard(){
    try { const j = await (await fetch(API + '?board=1&t=' + Date.now())).json(); if (!j.ok) throw new Error(j.reason); board = j; $('cardOpt').hidden = !j.cardPay; renderBoard(); countdown(); }
    catch (e) { $('tbClose').textContent = 'Bidding opens soon. WhatsApp +91 91365 40798 to reserve a spot.'; $('boardWrap').innerHTML = '<div class="sh-empty">Bids will appear here.</div>'; }
    loadLive(); loadFeed();
  }

  // ---- email report to the owner (FormSubmit, same as bookings)
  const report = (kind, b, ref, amount, upi) => { try {
    const flag = upi ? `${VSUpi.FLAG[upi.check.flag][0]} ${upi.check.flag.toUpperCase()} (preliminary, read on the bidder's device): ${upi.check.note}` : 'Razorpay payment, confirmed automatically';
    VS.submitRequest('contact', { name: b.contactName || b.business, email: b.email, phone: b.phone, interest: 'Top Brands ' + kind,
      message: `${kind === 'raise' ? 'RAISE' : 'NEW BID'} · ${b.business} · ${S.cat(b.category).name} · ${monthName(board.biddingFor)}\nAmount: ${S.inr(amount)}\nRef: ${ref}\n${upi ? `UTR typed: ${upi.utr}\nUTR in screenshot: ${upi.check.foundUtr || 'not found'}\nAmount in screenshot: ${upi.check.foundAmount ? S.inr(upi.check.foundAmount) : 'not found'}\nPaid with: ${upi.app} to ${upi.paidTo}\n` : ''}Check: ${flag}\n\n${upi ? 'Confirm the money in your UPI/bank app, then Approve or Reject it in owner mode at the bottom of top-brands.html (the screenshot is there).' : ''}`, _honey: '' },
      { prefix: 'BID', subject: `${upi ? VSUpi.FLAG[upi.check.flag][0] + ' ' : ''}Top Brands ${kind} ${S.inr(amount)} — ${b.business} (${S.cat(b.category).name})`,
        autoresponse: b.email ? `We received your Top Brands ${kind} of ${S.inr(amount)} for ${S.cat(b.category).name} (${monthName(board.biddingFor)}). Reference: ${ref}. ${upi ? 'It will count as soon as your UPI payment is confirmed, usually within a day.' : 'Your payment is confirmed.'} If you don't finish in the top 3 you get a full refund. — ShopIndia` : '' }); } catch (e) {} };

  // ---- bid form
  const form = $('bidForm');
  S.CATEGORIES.forEach(c => form.elements.category.insertAdjacentHTML('beforeend', `<option value="${c.id}">${c.icon} ${esc(c.name)}</option>`));
  form.elements.category.value = cat;
  function hint(){
    const c = form.elements.category.value; if (!board || !c) { $('bidHint').textContent = ''; return; }
    const L = confirmed(board.board[c]), top = L[0], third = L[board.slots - 1];
    $('bidHint').textContent = !L.length ? `No confirmed bids yet in ${S.cat(c).name}: ${S.inr(board.minBid)} takes #1.` : `Current #1 in ${S.cat(c).name}: ${S.inr(top.total)}. Bid ${S.inr(top.total + 1)}+ for #1` + (third ? `, ${S.inr(third.total + 1)}+ for the top ${board.slots}.` : `; ${board.slots - L.length} more spot${board.slots - L.length === 1 ? '' : 's'} open at ${S.inr(board.minBid)}.`);
  }
  form.elements.category.addEventListener('change', () => { cat = form.elements.category.value || cat; renderBoard(); });
  let logo = '';
  $('logoBtn').addEventListener('click', () => $('logoFile').click());
  $('logoFile').addEventListener('change', (e) => {
    const f = e.target.files[0]; if (!f) return; const img = new Image(), url = URL.createObjectURL(f);
    img.onload = () => { const s = 320, c = document.createElement('canvas'); c.width = c.height = s; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, s, s);
      const r = Math.min(s / img.width, s / img.height), w = img.width * r, h = img.height * r; g.drawImage(img, (s - w) / 2, (s - h) / 2, w, h); URL.revokeObjectURL(url);
      logo = c.toDataURL('image/jpeg', 0.85).split(',')[1]; $('logoPrev').innerHTML = `<img src="data:image/jpeg;base64,${logo}" alt="Logo preview" style="width:100%;height:100%;object-fit:cover;">`; };
    img.src = url; e.target.value = '';
  });
  const newRef = () => 'BD-' + Array.from(crypto.getRandomValues(new Uint8Array(8)), b => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 32]).join('');
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); const el = form.elements, msg = $('bidMsg'), btn = $('bidBtn');
    const bid = { category: el.category.value, business: el.business.value.trim(), tagline: el.tagline.value.trim(), website: el.website.value.trim(), phone: el.phone.value.trim(), contactName: el.contactName.value.trim(), email: el.email.value.trim() };
    const amount = Math.round(Number(el.amount.value)), method = el.method.value || 'upi';
    if (!bid.category) { msg.textContent = REASONS.category; return; }
    if (bid.business.length < 2) { msg.textContent = REASONS.business; return; }
    if (bid.website && !/^https?:\/\/\S+\.\S+$/.test(bid.website)) { msg.textContent = REASONS.website; return; }
    if (bid.phone.replace(/\D/g, '').length < 10) { msg.textContent = REASONS.phone; return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(bid.email)) { msg.textContent = REASONS.email; return; }
    if (!(amount >= 999)) { msg.textContent = 'The minimum bid is ₹999.'; return; }
    if (!el.agree.checked) { msg.textContent = 'Please accept the Top Brands rules.'; return; }
    const ref = newRef(), title = `Top Brands bid · ${S.cat(bid.category).name} · ${monthName(board.biddingFor)}`;
    btn.disabled = true; msg.textContent = '';
    try {
      let r, upi = null;
      if (method === 'card') {
        if (!window.VSPay || !(await VSPay.enabled())) throw new Error('card-payments-not-configured');
        msg.textContent = 'Opening secure payment…';
        const pay = await VSPay.pay({ kind:'bid', ref, amount, name: bid.contactName || bid.business, email: bid.email, phone: bid.phone, description: title });
        msg.textContent = 'Payment received. Recording your bid…';
        r = await post({ action:'place', ref, bid, logo, payment: pay });
      } else {
        const got = await VSUpi.pay({ amount, ref, title }); upi = got.upi;
        msg.textContent = 'Sending your bid and payment proof…';
        r = await post({ action:'place-upi', ref, bid, logo, upi, shot: got.shot });
      }
      report('bid', bid, ref, amount, upi);
      form.hidden = true; $('bidDone').hidden = false;
      $('bidDone').innerHTML = `<div class="tb-ok"><b>${upi ? `Your bid of ${S.inr(amount)} is in. It will count as soon as your payment is confirmed, usually within a day.` : `Your bid of ${S.inr(r.total)} is in and confirmed.`}</b>
        <p style="margin-top:8px;">Bid reference (keep it to check or raise your bid):</p><code>${esc(ref)}</code>
        ${upi ? `<p style="font-size:13px; margin-top:8px;">Screenshot check: ${VSUpi.FLAG[upi.check.flag][0]} ${esc(upi.check.note)}</p>` : ''}
        <p style="font-size:13px; color:var(--ivory-dim); margin-top:8px;">A confirmation has been emailed to ${esc(bid.email)}.</p></div><button class="btn" type="button" style="margin-top:12px;" onclick="location.reload()">Place another bid</button>`;
      store.set('vs_bid_ref', ref); $('raiseForm').elements.ref.value = ref;
      loadBoard();
    } catch (er) { msg.textContent = why(er); }
    btn.disabled = false;
  });

  // ---- raise
  const rf = $('raiseForm'); rf.elements.ref.value = store.get('vs_bid_ref'); let rbid = null;
  async function checkBid(){
    const ref = rf.elements.ref.value.trim().toUpperCase(), m = $('raiseMsg'); m.textContent = 'Checking…';
    try { const j = await post({ action:'lookup', ref }); rbid = j.bid;
      $('raiseInfo').innerHTML = `${esc(rbid.business)} · ${esc(S.cat(rbid.category).name)} · ${monthName(rbid.period)}<br>Confirmed bid ${S.inr(rbid.total)}${rbid.pendingTotal ? ` · ${S.inr(rbid.pendingTotal)} being checked` : ''} · ${rbid.rank ? `rank #${rbid.rank} (${rbid.winning ? 'in the top ' + (board ? board.slots : 3) : 'outbid'})` : 'not ranked until a payment is confirmed'}${j.open ? '' : ' · bidding closed'}`;
      rf.elements.amount.hidden = $('raiseBtn').hidden = !j.open; m.textContent = '';
      if (j.open && board) { const top = confirmed(board.board[rbid.category])[0]; if (top && top.id !== rbid.id) rf.elements.amount.placeholder = `Add ₹ (add ${S.inr(top.total - rbid.total + 1)} to take #1)`; }
    } catch (er) { m.textContent = why(er); }
  }
  $('raiseCheck').addEventListener('click', checkBid);
  rf.addEventListener('submit', async (e) => {
    e.preventDefault(); const m = $('raiseMsg'), amount = Math.round(Number(rf.elements.amount.value)), ref = rf.elements.ref.value.trim().toUpperCase();
    if (!rbid) { checkBid(); return; }
    if (!(amount >= 100)) { m.textContent = 'Add at least ₹100.'; return; }
    $('raiseBtn').disabled = true; m.textContent = '';
    try {
      const useCard = board && board.cardPay && confirm('Pay instantly by card / netbanking (OK), or by UPI QR with a screenshot (Cancel)?');
      let j, upi = null;
      if (useCard) { const pay = await VSPay.pay({ kind:'bid', ref, amount, name: rbid.business, description: `Raise Top Brands bid ${ref}` }); j = await post({ action:'raise', ref, payment: pay }); }
      else { const got = await VSUpi.pay({ amount, ref, title: `Raise Top Brands bid · ${rbid.business}` }); upi = got.upi; j = await post({ action:'raise-upi', ref, upi, shot: got.shot }); }
      report('raise', { ...rbid, email: '', contactName: rbid.business }, ref, amount, upi);
      rf.elements.amount.value = ''; await loadBoard(); await checkBid();
      m.textContent = upi ? `Thank you. ${S.inr(amount)} will be added once the payment is confirmed.` : `Raised. Your confirmed bid is now ${S.inr(j.total)}.`;
    } catch (er) { m.textContent = why(er); }
    $('raiseBtn').disabled = false;
  });

  // ---- owner
  function ownerUI(){ $('ownPanel').hidden = !key; $('ownLink').textContent = key ? 'Leave owner mode' : 'Owner'; }
  const flagChip = (c) => c ? `<span title="${esc(c.note || '')}">${VSUpi.FLAG[c.flag][0]} ${esc(c.flag)}</span>` : '';
  async function loadOwner(){
    ownerUI(); if (!key) return;
    try {
      const j = await post({ action:'owner-list', key });
      const refundDue = [], pending = [], blocks = [];
      for (const [per, by] of Object.entries(j.periods)) {
        const closed = per <= j.live, rows = [];
        for (const c of S.CATEGORIES) for (const b of (by[c.id] || [])) {
          if (closed && (!b.winning || b.hidden) && !b.refunded && b.total > 0) refundDue.push({ ...b, per });
          for (const p of b.payments || []) if (p.status === 'pending') pending.push({ b, p, per });
          const pays = (b.payments || []).map(p => `<div style="font-size:12px; margin-top:3px;">${p.method === 'upi' ? 'UPI' : 'Razorpay'} ${S.inr(p.amount)} · ${esc(p.id)}${p.utr ? ' · UTR ' + esc(p.utr) : ''} · <b style="color:${p.status === 'approved' ? '#58d39a' : p.status === 'pending' ? '#E0A72F' : 'var(--flame)'}">${esc(p.status)}</b> ${p.check ? flagChip(p.check) : ''}</div>`).join('');
          rows.push(`<div class="own-item" style="grid-template-columns:60px 1fr auto;"><div class="ni" style="width:60px;height:46px;font-size:18px;">${b.rank ? '#' + b.rank : '—'}</div>
            <div><div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;"><span class="own-st ${b.winning && !b.hidden ? 'pending' : ''}">${b.hidden ? 'hidden' : !b.rank ? 'unconfirmed' : b.winning ? 'top ' + j.slots : 'outbid'}</span>${b.refunded ? '<span class="own-st">refunded</span>' : ''}<b>${esc(b.business)}</b> · ${c.icon} ${esc(c.name)} · <b>${S.inr(b.total)}</b>${b.pendingTotal ? ` <span style="color:#E0A72F;">(+${S.inr(b.pendingTotal)} pending)</span>` : ''}</div>
            <div style="font-size:12.5px; color:var(--ivory-dim); margin-top:4px;">${esc(b.ref)} · ${esc(b.contactName || '')} ${esc(b.email)} · ${esc(b.phone)}${b.website ? ' · ' + esc(b.website) : ''}</div>${pays}</div>
            <div class="ac"><button data-act="${b.hidden ? 'unhide' : 'hide'}" data-id="${b.id}" data-per="${per}">${b.hidden ? 'Show' : 'Hide'}</button><button data-act="refunded" data-id="${b.id}" data-per="${per}">${b.refunded ? 'Undo refunded' : 'Mark refunded'}</button><button class="no" data-act="delete" data-id="${b.id}" data-per="${per}">Delete</button></div></div>`);
        }
        blocks.push(`<h4 style="margin-top:18px;">${monthName(per)} · ${per === j.live ? 'live now' : per === j.biddingFor ? 'bidding open' : 'closed'}</h4>` + (rows.length ? rows.join('') : '<p style="color:var(--ivory-dim); font-size:13px;">No bids.</p>'));
      }
      const pendHTML = pending.map(({ b, p, per }) => `<div class="card" style="padding:14px; margin-top:10px;" data-pay="${esc(p.id)}">
          <div style="display:flex; gap:10px; flex-wrap:wrap; align-items:center;"><b>${esc(b.business)}</b> · ${esc(S.cat(b.category).name)} · ${monthName(per)} · <b>${S.inr(p.amount)}</b> · UTR <code>${esc(p.utr)}</code> · ${esc(p.app || '')} → ${esc(p.paidTo || '')} · ${ago(p.at)}</div>
          <div style="font-size:13px; margin-top:6px;">Bidder's device: ${p.check ? flagChip(p.check) + ' — ' + esc(p.check.note) : 'no check'}</div>
          <div data-check style="font-size:13.5px; margin-top:6px;"></div>
          <div data-shot style="margin-top:8px;"></div>
          <div class="ac" style="justify-content:flex-start; margin-top:8px;"><button data-act="shot" data-id="${b.id}" data-per="${per}" data-pay="${esc(p.id)}" data-utr="${esc(p.utr)}" data-amt="${p.amount}">View screenshot &amp; check</button>
            <button class="ok" data-act="approve-pay" data-id="${b.id}" data-per="${per}" data-pay="${esc(p.id)}">Approve: money received</button><button class="no" data-act="reject-pay" data-id="${b.id}" data-per="${per}" data-pay="${esc(p.id)}">Reject</button></div></div>`).join('');
      const orph = (j.orphans || []).map(o => `<li>${esc(o.business)} · ${S.inr(o.amount)} · payment ${esc(o.id)} · ${esc(o.email)} (${esc(o.reason)}) <button data-act="orphan-refunded" data-id="${esc(o.id)}" style="font-size:11px;">Mark refunded</button></li>`).join('');
      $('ownList').innerHTML = `<div class="card" style="padding:14px 16px; border-color:${pending.length ? '#E0A72F' : 'var(--line)'};"><b>UPI payments to check: ${pending.length}</b>
          <p style="font-size:12.5px; color:var(--ivory-dim); margin-top:4px;">Open your UPI / bank app, find the UTR and amount, then Approve. 🟢 = screenshot UTR and amount match · 🟠 = pending or unreadable · 🔴 = doesn't match or failed. The colour is a helper; a screenshot can be edited, so approve only money you can see in your account.</p>${pendHTML}</div>
        <div class="card" style="padding:14px 16px; margin-top:12px; border-color:${refundDue.length || orph ? 'rgba(224,86,47,.6)' : 'var(--line)'};"><b>Refunds due: ${refundDue.length + (j.orphans || []).length}</b>
        <p style="font-size:12.5px; color:var(--ivory-dim); margin-top:4px;">UPI bids: send the money back by UPI to the payer. Card bids: Razorpay Dashboard → Payments → search the payment ID → Refund. Then tap "Mark refunded".</p>
        ${refundDue.length ? '<ul style="font-size:13px; margin-top:6px; padding-left:18px;">' + refundDue.map(b => `<li>${esc(b.business)} · ${S.inr(b.total)} · ${(b.payments || []).filter(p => p.status === 'approved').map(p => esc(p.utr ? 'UTR ' + p.utr : p.id)).join(', ')} · ${esc(b.email)} · ${esc(b.phone)}</li>`).join('') + '</ul>' : ''}${orph ? `<ul style="font-size:13px; padding-left:18px;">${orph}</ul>` : ''}</div>` + blocks.join('');
    } catch (er) { if (er.message === 'wrong-key') { key = ''; store.set(LS_KEY, ''); ownerUI(); } else $('ownList').textContent = 'Could not load bids. Please refresh.'; }
  }
  $('ownList').addEventListener('click', async (e) => {
    const b = e.target.closest('button[data-act]'); if (!b) return;
    const act = b.dataset.act;
    if (act === 'shot') {
      const card = b.closest('.card[data-pay]'), out = card.querySelector('[data-check]'), img = card.querySelector('[data-shot]'); b.disabled = true; out.textContent = 'Loading screenshot…';
      try { const j = await post({ action:'shot', key, id: b.dataset.id, period: b.dataset.per, payId: b.dataset.pay }); const src = 'data:image/jpeg;base64,' + j.shot;
        img.innerHTML = `<a href="${src}" target="_blank" rel="noopener"><img src="${src}" alt="Payment screenshot" style="max-width:260px; max-height:420px; border-radius:10px; border:1px solid var(--line);"></a>`;
        out.textContent = 'Reading the screenshot on this device…';
        const text = await VSUpi.read(src, (p) => { out.textContent = 'Reading the screenshot on this device… ' + p + '%'; });
        const c = VSUpi.analyse(text, { utr: b.dataset.utr, amount: Number(b.dataset.amt) });
        out.innerHTML = `<b>Owner check: ${VSUpi.FLAG[c.flag][0]} ${esc(VSUpi.FLAG[c.flag][1])}</b> — ${esc(c.note)}`;
      } catch (er) { out.textContent = 'Could not read the screenshot automatically; please check it by eye.'; }
      b.disabled = false; return;
    }
    if ((act === 'delete' || act === 'reject-pay') && !b.dataset.armed) { b.dataset.armed = 1; b.textContent = act === 'delete' ? 'Confirm delete' : 'Confirm reject'; return; }
    b.disabled = true; try { await post({ action: act, key, id: b.dataset.id, period: b.dataset.per, payId: b.dataset.pay }); await loadOwner(); loadBoard(); } catch (er) { b.textContent = 'Failed'; b.disabled = false; }
  });
  $('ownRefresh').addEventListener('click', loadOwner);
  $('ownLink').addEventListener('click', () => { if (key) { key = ''; store.set(LS_KEY, ''); ownerUI(); return; } $('ownLogin').hidden = !$('ownLogin').hidden; if (!$('ownLogin').hidden) $('ownPass').focus(); });
  $('ownLogin').addEventListener('submit', async (e) => { e.preventDefault(); const k = $('ownPass').value.trim(), m = $('ownLoginMsg'); m.textContent = 'Checking…';
    try { await post({ action:'check', key: k }); key = k; store.set(LS_KEY, k); $('ownPass').value = ''; $('ownLogin').hidden = true; m.textContent = ''; loadOwner(); } catch (er) { m.textContent = why(er); } });
  if (location.hash === '#owner' && !key) $('ownLogin').hidden = false;
  loadBoard(); loadOwner();
})();
