// Top Brands page: live Top Brands, open leaderboard, bid + raise with Razorpay, owner moderation and refund list.
(function(){
  const S = window.SHOPINDIA, API = '/api/bids', LS_KEY = 'vs_wisdom_owner';
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  const store = { get(k){ try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }, set(k, v){ try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch (e) {} } };
  const monthName = (p) => { const [y, m] = p.split('-').map(Number); return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-IN', { month:'long', year:'numeric', timeZone:'UTC' }); };
  const post = async (body, url) => { const r = await fetch(url || API, { method:'POST', headers:{ 'Content-Type':'application/json' }, body: JSON.stringify(body) }); const j = await r.json().catch(() => ({})); if (!r.ok || !j.ok) { const e = new Error(j.reason || 'error'); e.data = j; throw e; } return j; };
  let key = store.get(LS_KEY), board = null, cat = new URLSearchParams(location.search).get('cat') || 'cars';
  if (!S.CATEGORIES.some(c => c.id === cat)) cat = 'cars';

  const REASONS = { category:'Please choose a category.', business:'Please add your business name.', website:'Website must start with http:// or https://', phone:'Please add a business phone / WhatsApp (10 digits or more).', email:'Please add a valid email for your receipt.', logo:'That logo could not be used. Try a smaller JPG or PNG.',
    'below-minimum':'The minimum bid is ₹999. Your payment has been recorded and will be refunded.', 'payment-not-complete':'The payment did not complete. You have not been charged.', 'payment-already-used':'This payment was already used.', 'payment-mismatch':'This payment does not match the bid. Please contact us on WhatsApp.',
    'card-payments-not-configured':'Online payment is being switched on. Please WhatsApp +91 91365 40798 to bid.', 'no-such-bid':'No bid with that reference.', 'bidding-closed':'Bidding for that month has closed. Place a new bid for next month.', 'storage-not-configured':'Bidding is being switched on. Please WhatsApp +91 91365 40798.', 'wrong-key':'Owner password is not correct.' };
  const why = (e) => REASONS[e.message] || (e.message === 'dismissed' ? 'Payment window closed. You have not been charged.' : e.message && e.message.length > 30 ? e.message : 'Something went wrong. Please try again.');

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

  // ---- leaderboard
  function renderBoard(){
    if (!board) return;
    $('boardTabs').innerHTML = S.CATEGORIES.map(c => { const n = (board.board[c.id] || []).length; return `<button type="button" data-cat="${c.id}" aria-pressed="${c.id === cat}">${c.icon} ${esc(c.name)}${n ? ' · ' + n : ''}</button>`; }).join('');
    const L = board.board[cat] || [], need = (rank) => L.length >= rank ? L[rank - 1].total + 1 : board.minBid;
    $('boardWrap').innerHTML = (L.length ? `<table class="tb-table"><thead><tr><th>Rank</th><th>Business</th><th>Bid</th><th>Status</th></tr></thead><tbody>${L.map(b => `<tr class="${b.winning ? 'win' : ''}"><td><b>#${b.rank}</b></td><td><b>${esc(b.business)}</b>${b.tagline ? `<div style="font-size:12.5px; color:var(--ivory-dim);">${esc(b.tagline)}</div>` : ''}</td><td><b>${S.inr(b.total)}</b>${b.raises ? `<div style="font-size:11.5px; color:var(--ivory-dim);">raised ${b.raises}×</div>` : ''}</td><td><span class="tb-st ${b.winning ? 'win' : ''}">${b.winning ? 'Top ' + board.slots : 'Outbid'}</span></td></tr>`).join('')}</tbody></table>`
      : `<div class="sh-empty" style="margin-top:14px;">No bids yet in ${esc(S.cat(cat).name)}. Bid ${S.inr(board.minBid)} to take spot #1.</div>`)
      + `<p class="tb-hint" style="margin-top:12px;">To take #1 in ${esc(S.cat(cat).name)}: bid ${S.inr(Math.max(board.minBid, need(1)))} or more · To get into the top ${board.slots}: ${S.inr(Math.max(board.minBid, L.length >= board.slots ? L[board.slots - 1].total + 1 : board.minBid))} or more.</p>`;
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
    try { const j = await (await fetch(API + '?board=1&t=' + Date.now())).json(); if (!j.ok) throw new Error(j.reason); board = j; renderBoard(); countdown(); }
    catch (e) { $('tbClose').textContent = 'Bidding opens soon. WhatsApp +91 91365 40798 to reserve a spot.'; $('boardWrap').innerHTML = '<div class="sh-empty">Bids will appear here.</div>'; }
    loadLive();
  }

  // ---- bid form
  const form = $('bidForm');
  S.CATEGORIES.forEach(c => form.elements.category.insertAdjacentHTML('beforeend', `<option value="${c.id}">${c.icon} ${esc(c.name)}</option>`));
  form.elements.category.value = cat;
  function hint(){
    const c = form.elements.category.value; if (!board || !c) { $('bidHint').textContent = ''; return; }
    const L = board.board[c] || [], top = L[0], third = L[board.slots - 1];
    $('bidHint').textContent = !L.length ? `No bids yet in ${S.cat(c).name}: ${S.inr(board.minBid)} takes #1.` : `Current #1 in ${S.cat(c).name}: ${S.inr(top.total)}. Bid ${S.inr(top.total + 1)}+ for #1` + (third ? `, ${S.inr(third.total + 1)}+ for the top ${board.slots}.` : `; there ${board.slots - L.length === 1 ? 'is 1 free spot' : 'are ' + (board.slots - L.length) + ' free spots'} at ${S.inr(board.minBid)}.`);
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
    const amount = Math.round(Number(el.amount.value));
    if (!bid.category) { msg.textContent = REASONS.category; return; }
    if (bid.business.length < 2) { msg.textContent = REASONS.business; return; }
    if (bid.website && !/^https?:\/\/\S+\.\S+$/.test(bid.website)) { msg.textContent = REASONS.website; return; }
    if (bid.phone.replace(/\D/g, '').length < 10) { msg.textContent = REASONS.phone; return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(bid.email)) { msg.textContent = REASONS.email; return; }
    if (!(amount >= 999)) { msg.textContent = 'The minimum bid is ₹999.'; return; }
    if (!el.agree.checked) { msg.textContent = 'Please accept the Top Brands rules.'; return; }
    if (!window.VSPay || !(await VSPay.enabled())) { msg.textContent = REASONS['card-payments-not-configured']; return; }
    const ref = newRef(); btn.disabled = true; msg.textContent = 'Opening secure payment…';
    try {
      const pay = await VSPay.pay({ kind:'bid', ref, amount, name: bid.contactName || bid.business, email: bid.email, phone: bid.phone, description: `Top Brands bid · ${S.cat(bid.category).name} · ${monthName(board.biddingFor)}` });
      msg.textContent = 'Payment received. Recording your bid…';
      const r = await post({ action:'place', ref, bid, logo, payment: pay });
      try { VS.submitRequest('contact', { name: bid.contactName || bid.business, email: bid.email, phone: bid.phone, interest: 'Top Brands bid', message: `${bid.business} bid ${S.inr(r.total)} for ${S.cat(bid.category).name}, ${monthName(r.period)}. Ref ${ref}. Payment ${pay.payment_id}.`, _honey: '' }, { prefix: 'BID', subject: `Top Brands bid ${S.inr(r.total)} — ${bid.business} (${S.cat(bid.category).name})`, autoresponse: `Your Top Brands bid of ${S.inr(r.total)} for ${S.cat(bid.category).name} (${monthName(r.period)}) is in. Your bid reference is ${ref}: keep it to raise your bid. If you don't finish in the top 3 you get a full refund. — ShopIndia` }); } catch (er) {}
      form.hidden = true; $('bidDone').hidden = false;
      $('bidDone').innerHTML = `<div class="tb-ok"><b>Your bid of ${S.inr(r.total)} is in.</b><p style="margin-top:8px;">Bid reference (keep it to raise your bid):</p><code>${esc(ref)}</code><p style="font-size:13px; color:var(--ivory-dim); margin-top:8px;">Payment ID ${esc(pay.payment_id)}. A confirmation has been emailed to ${esc(bid.email)}.</p></div><button class="btn" type="button" style="margin-top:12px;" onclick="location.reload()">Place another bid</button>`;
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
      $('raiseInfo').innerHTML = `${esc(rbid.business)} · ${esc(S.cat(rbid.category).name)} · ${monthName(rbid.period)}<br>Total bid ${S.inr(rbid.total)} · rank #${rbid.rank} (${rbid.winning ? 'in the top ' + (board ? board.slots : 3) : 'outbid'})${j.open ? '' : ' · bidding closed'}`;
      rf.elements.amount.hidden = $('raiseBtn').hidden = !j.open; m.textContent = '';
      if (j.open && board) { const L = board.board[rbid.category] || []; const top = L[0]; if (top && top.id !== rbid.id) rf.elements.amount.placeholder = `Add ₹ (add ${S.inr(top.total - rbid.total + 1)} to take #1)`; }
    } catch (er) { m.textContent = why(er); }
  }
  $('raiseCheck').addEventListener('click', checkBid);
  rf.addEventListener('submit', async (e) => {
    e.preventDefault(); const m = $('raiseMsg'), amount = Math.round(Number(rf.elements.amount.value)), ref = rf.elements.ref.value.trim().toUpperCase();
    if (!rbid) { checkBid(); return; }
    if (!(amount >= 100)) { m.textContent = 'Add at least ₹100.'; return; }
    if (!(await VSPay.enabled())) { m.textContent = REASONS['card-payments-not-configured']; return; }
    $('raiseBtn').disabled = true; m.textContent = 'Opening secure payment…';
    try { const pay = await VSPay.pay({ kind:'bid', ref, amount, name: rbid.business, description: `Raise Top Brands bid ${ref}` });
      const j = await post({ action:'raise', ref, payment: pay }); rf.elements.amount.value = ''; await loadBoard(); await checkBid(); m.textContent = `Raised. Your total bid is now ${S.inr(j.total)}.`; }
    catch (er) { m.textContent = why(er); }
    $('raiseBtn').disabled = false;
  });

  // ---- owner
  function ownerUI(){ $('ownPanel').hidden = !key; $('ownLink').textContent = key ? 'Leave owner mode' : 'Owner'; }
  async function loadOwner(){
    ownerUI(); if (!key) return;
    try {
      const j = await post({ action:'owner-list', key });
      const refundDue = [], blocks = [];
      for (const [per, by] of Object.entries(j.periods)) {
        const closed = per <= j.live, rows = [];
        for (const c of S.CATEGORIES) for (const b of (by[c.id] || [])) {
          const lost = closed && !b.winning || b.hidden;
          if (closed && lost && !b.refunded) refundDue.push({ ...b, per });
          rows.push(`<div class="own-item" style="grid-template-columns:60px 1fr auto;"><div class="ni" style="width:60px;height:46px;font-size:18px;">#${b.rank}</div>
            <div><div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;"><span class="own-st ${b.winning && !b.hidden ? 'pending' : ''}">${b.hidden ? 'hidden' : b.winning ? 'top ' + j.slots : 'outbid'}</span>${b.refunded ? '<span class="own-st">refunded</span>' : ''}<b>${esc(b.business)}</b> · ${c.icon} ${esc(c.name)} · <b>${S.inr(b.total)}</b></div>
            <div style="font-size:12.5px; color:var(--ivory-dim); margin-top:4px;">${esc(b.ref)} · ${esc(b.contactName || '')} ${esc(b.email)} · ${esc(b.phone)}${b.website ? ' · ' + esc(b.website) : ''}</div>
            <div style="font-size:12px; color:var(--ivory-dim); margin-top:2px;">Payments: ${(b.payments || []).map(p => `${esc(p.id)} ${S.inr(p.amount)}`).join(', ')}</div></div>
            <div class="ac"><button data-act="${b.hidden ? 'unhide' : 'hide'}" data-id="${b.id}" data-per="${per}">${b.hidden ? 'Show' : 'Hide'}</button><button data-act="refunded" data-id="${b.id}" data-per="${per}">${b.refunded ? 'Undo refunded' : 'Mark refunded'}</button><button class="no" data-act="delete" data-id="${b.id}" data-per="${per}">Delete</button></div></div>`);
        }
        blocks.push(`<h4 style="margin-top:18px;">${monthName(per)} · ${per === j.live ? 'live now' : per === j.biddingFor ? 'bidding open' : 'closed'}</h4>` + (rows.length ? rows.join('') : '<p style="color:var(--ivory-dim); font-size:13px;">No bids.</p>'));
      }
      const orph = (j.orphans || []).map(o => `<li>${esc(o.business)} · ${S.inr(o.amount)} · payment ${esc(o.id)} · ${esc(o.email)} (${esc(o.reason)}) <button data-act="orphan-refunded" data-id="${esc(o.id)}" style="font-size:11px;">Mark refunded</button></li>`).join('');
      $('ownList').innerHTML = `<div class="card" style="padding:14px 16px; border-color:${refundDue.length || orph ? 'rgba(224,86,47,.6)' : 'var(--line)'};"><b>Refunds due: ${refundDue.length + (j.orphans || []).length}</b>
        <p style="font-size:12.5px; color:var(--ivory-dim); margin-top:4px;">Refund each payment in full from the Razorpay Dashboard (Transactions → Payments → search the payment ID → Refund), then tap "Mark refunded".</p>
        ${refundDue.length ? '<ul style="font-size:13px; margin-top:6px; padding-left:18px;">' + refundDue.map(b => `<li>${esc(b.business)} · ${S.inr(b.total)} · ${(b.payments || []).map(p => esc(p.id)).join(', ')} · ${esc(b.email)}</li>`).join('') + '</ul>' : ''}${orph ? `<ul style="font-size:13px; padding-left:18px;">${orph}</ul>` : ''}</div>` + blocks.join('');
    } catch (er) { if (er.message === 'wrong-key') { key = ''; store.set(LS_KEY, ''); ownerUI(); } else $('ownList').textContent = 'Could not load bids. Please refresh.'; }
  }
  $('ownList').addEventListener('click', async (e) => {
    const b = e.target.closest('button[data-act]'); if (!b) return;
    if (b.dataset.act === 'delete' && !b.dataset.armed) { b.dataset.armed = 1; b.textContent = 'Confirm delete'; return; }
    b.disabled = true; try { await post({ action: b.dataset.act, key, id: b.dataset.id, period: b.dataset.per }); await loadOwner(); loadBoard(); } catch (er) { b.textContent = 'Failed'; b.disabled = false; }
  });
  $('ownRefresh').addEventListener('click', loadOwner);
  $('ownLink').addEventListener('click', () => { if (key) { key = ''; store.set(LS_KEY, ''); ownerUI(); return; } $('ownLogin').hidden = !$('ownLogin').hidden; if (!$('ownLogin').hidden) $('ownPass').focus(); });
  $('ownLogin').addEventListener('submit', async (e) => { e.preventDefault(); const k = $('ownPass').value.trim(), m = $('ownLoginMsg'); m.textContent = 'Checking…';
    try { await post({ action:'check', key: k }); key = k; store.set(LS_KEY, k); $('ownPass').value = ''; $('ownLogin').hidden = true; m.textContent = ''; loadOwner(); } catch (er) { m.textContent = why(er); } });
  loadBoard(); loadOwner();
})();
