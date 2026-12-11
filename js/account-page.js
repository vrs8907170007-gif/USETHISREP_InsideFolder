/* My Account page (account.html, v65): overview, orders with live tracking, inbox, wishlist, recently viewed,
   addresses, profile & security — plus the owner's Members panel (#owner). Needs js/account.js. */
(function(){
  const A = window.VSAccount;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  const inr = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');
  const when = (t) => new Date(t).toLocaleString('en-IN', { timeZone:'Asia/Kolkata', dateStyle:'medium', timeStyle:'short' });
  const day = (t) => new Date(t).toLocaleDateString('en-IN', { timeZone:'Asia/Kolkata', dateStyle:'medium' });
  const link = (u) => /^https?:\/\//.test(u) ? `<a href="${esc(u)}" target="_blank" rel="noopener" style="color:var(--gold);">${esc(u)}</a>` : esc(u);
  const WA = ((window.SITE_CONFIG || {}).whatsapp || '918369578225').replace(/\D/g, '');
  const WHY = { 'signed-out':'Your session ended. Please sign in again.', 'too-many':'You have sent many messages in the last hour. Please wait a little.', 'not-found':'No order found with that number and phone.', text:'Please write a message.', 'not-configured':'This feature is being set up. Please try again soon.', 'wrong-key':'Wrong password.' };
  const why = (e) => WHY[e && e.reason] || (e && e.message) || 'Something went wrong. Please try again.';

  const ownerHash = location.hash === '#owner';
  let data = { orders: [], inbox: [], unread: 0, user: null }, tab = (location.hash.match(/^#(overview|orders|inbox|wishlist|viewed|addresses|profile)$/) || [, 'overview'])[1];
  let wish = [], recent = [], addrs = [];

  document.querySelectorAll('[data-open]').forEach(b => b.onclick = () => A.open(b.dataset.open));
  $('acSignOut').onclick = () => A.signOut();
  $('acIn').querySelector('.ac-side').addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (b) { data._clicked = true; go(b.dataset.tab); } });

  async function start(){
    await A.ready;
    $('acLoading').hidden = true;
    if (!A.enabled) { $('acOut').hidden = false; $('acOut').innerHTML = '<p class="ac-empty">Accounts are being switched on. Please check back soon.</p>'; return; }
    show();
    A.onChange(show);
  }
  async function show(){
    if (!A.user) { $('acOut').hidden = false; $('acIn').hidden = true; $('acTitle').innerHTML = 'Your <em>account</em>'; return; }
    $('acOut').hidden = true; $('acIn').hidden = false;
    $('acTitle').innerHTML = `Namaste, <em>${esc(A.name().split(' ')[0])}</em>`;
    $('acSub').textContent = A.user.email;
    $('acPanel').innerHTML = '<p class="ac-empty">Loading…</p>';
    try { data = await A.api('me'); } catch (e) { $('acPanel').innerHTML = `<p class="ac-empty">${esc(why(e))}</p>`; return; }
    [wish, recent, addrs] = await Promise.all([A.wish.list(), A.recent(), A.addresses()]);
    counts(); go(tab);
  }
  function counts(){
    $('nOrders').textContent = data.orders.length; $('nWish').textContent = wish.length;
    $('nInbox').textContent = data.unread || data.inbox.length; $('nInbox').classList.toggle('hot', !!data.unread);
    A.setUnread(data.unread || 0);
  }
  function go(t){
    tab = t; if (!ownerHash || data._shown) history.replaceState(null, '', '#' + t); data._shown = true;
    document.querySelectorAll('.ac-side [data-tab]').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === t));
    ({ overview, orders, inbox, wishlist, viewed, addresses, profile })[t]();
    if (window.innerWidth < 860 && data._clicked) $('acPanel').scrollIntoView({ behavior:'smooth', block:'start' });
  }

  // ---------- order helpers
  const FLOW = { gx: ['pending','paid','ordered','shipped','delivered'], ld: ['pending','paid'], book: ['received','paid','processing','shipped','delivered'], nm: ['received','paid','processing','completed'] };
  const LABEL = { pending:'Payment being checked', paid:'Payment confirmed', ordered:'Placed with supplier', shipped:'Shipped', delivered:'Delivered', received:'Received', processing:'Being prepared', completed:'Completed', cancelled:'Cancelled', refunded:'Refunded', rejected:'Payment not received' };
  const pillCls = (s) => ['delivered','received','completed'].includes(s) ? 'ok' : ['cancelled','refunded','rejected'].includes(s) ? 'bad' : 'go';
  const statusText = (o) => (o.kind === 'gx' && o.status === 'received') ? 'Delivered · you confirmed' : (o.statusText || LABEL[o.status] || o.status);
  function stepBar(o){
    const f = FLOW[o.kind] || FLOW.book; let i = f.indexOf(o.status);
    if (o.kind === 'gx' && o.status === 'received') i = f.length - 1;
    if (i < 0) return '';
    return `<div class="ac-steps" title="${esc(statusText(o))}">${f.map((_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('')}</div>`;
  }
  function orderCard(o, full){
    const hist = (o.history || []).slice().reverse();
    return `<div class="ac-card" data-ref="${esc(o.ref)}">
      <div class="ac-row"><div><span class="eyebrow" style="font-size:10.5px;">${esc(o.shop)}</span><div style="font-weight:700; margin-top:4px;">${esc(o.ref)} · ${inr(o.total)}</div></div><span class="ac-pill ${pillCls(o.status)}">${esc(statusText(o))}</span></div>
      <div class="ac-meta">${esc(o.title)}${o.title ? ' · ' : ''}Ordered ${day(o.at)}</div>
      ${stepBar(o)}
      ${o.tracking ? `<div style="font-size:13.5px; margin-top:6px;">🚚 Courier tracking: ${link(o.tracking)}</div>` : ''}
      ${full && hist.length ? `<ul class="ac-tl">${hist.map(h => `<li>${esc(h.note)}<small>${when(h.at)}</small></li>`).join('')}</ul>` : ''}
      <div class="ac-btns">${full ? '' : '<button type="button" data-goto="orders">Details</button>'}<button type="button" data-ask="${esc(o.ref)}">Message us about this order</button>
        ${o.kind === 'gx' && ['shipped','delivered'].includes(o.status) ? `<a href="genxmall.html#track">Confirm I received it</a>` : ''}
        ${o.kind === 'gx' && o.items ? `<a href="genxmall.html">Buy again</a>` : ''}
        <a href="https://wa.me/${WA}?text=${encodeURIComponent('Hi, about my order ' + o.ref)}" target="_blank" rel="noopener">WhatsApp</a></div></div>`;
  }
  $('acPanel').addEventListener('click', (e) => {
    const g = e.target.closest('[data-goto]'); if (g) { go(g.dataset.goto); return; }
    const a = e.target.closest('[data-ask]'); if (a) { go('inbox'); const t = $('inText'); if (t) { $('inRef').value = a.dataset.ask; t.focus(); } }
  });

  // ---------- overview
  function overview(){
    const live = data.orders.filter(o => !['delivered','received','completed','cancelled','refunded','rejected'].includes(o.status));
    const spent = data.orders.filter(o => !['cancelled','refunded','rejected'].includes(o.status)).reduce((t, o) => t + (o.kind === 'ld' ? (o.paid || 0) : (o.total || 0)), 0);
    const lastMsg = data.inbox[0];
    $('acPanel').innerHTML = `<h2>Overview</h2><p class="lead">Member since ${day(data.user.at)}</p>
      <div class="ac-stats">
        <button type="button" class="ac-stat" data-goto="orders"><b>${live.length}</b><span>Orders in progress</span></button>
        <button type="button" class="ac-stat" data-goto="inbox"><b>${data.unread}</b><span>Unread messages</span></button>
        <button type="button" class="ac-stat" data-goto="wishlist"><b>${wish.length}</b><span>In your wishlist</span></button>
        <button type="button" class="ac-stat" data-goto="orders"><b>${inr(spent)}</b><span>Total purchases</span></button>
      </div>
      ${live.length ? `<h3 style="font-size:20px; font-weight:500; margin-top:28px;">In progress</h3>${live.slice(0, 3).map(o => orderCard(o)).join('')}` : `<div class="ac-empty">No orders in progress. <a href="genxmall.html" style="color:var(--gold);">Shop GenXMall</a> · <a href="bookstore.html" style="color:var(--gold);">Signed books</a> · <a href="numerology.html" style="color:var(--gold);">Numerology</a> · <a href="live-demos.html" style="color:var(--gold);">Get a website</a></div>`}
      ${lastMsg ? `<h3 style="font-size:20px; font-weight:500; margin-top:28px;">Latest message</h3><div class="ac-card"><div class="ac-row"><b>${esc(lastMsg.subject || (lastMsg.from === 'me' ? 'You wrote' : 'Message'))}</b><small class="ac-meta">${when(lastMsg.at)}</small></div><p class="ac-meta" style="white-space:pre-wrap;">${esc(String(lastMsg.body).slice(0, 220))}${String(lastMsg.body).length > 220 ? '…' : ''}</p><div class="ac-btns"><button type="button" data-goto="inbox">Open inbox</button></div></div>` : ''}
      ${!addrs.length ? `<div class="ac-card"><b>Tip:</b> <span class="ac-meta">save your delivery address once and checkout fills itself in.</span><div class="ac-btns"><button type="button" data-goto="addresses">Add an address</button></div></div>` : ''}`;
  }

  // ---------- orders
  function orders(){
    $('acPanel').innerHTML = `<h2>My orders</h2><p class="lead">Every order you place while signed in appears here with live status. Updates also arrive in your inbox.</p>
      ${data.orders.length ? data.orders.map(o => orderCard(o, true)).join('') : '<div class="ac-empty">No orders yet.</div>'}
      <div class="ac-card"><b>Ordered before you had an account?</b><p class="ac-meta">Add a GenXMall (GX-…) or Live Demos (LD-…) order with its number and the phone used for it.</p>
        <form class="ac-f" id="linkF"><div class="ac-2"><input name="ref" placeholder="Order number, e.g. GX-AB12CD" maxlength="12" required><input name="phone" type="tel" placeholder="Phone used for the order" maxlength="14" required></div><button class="btn btn-accent" style="justify-self:start;">Add to my account</button><div class="ac-msg" id="linkM"></div></form></div>`;
    $('linkF').onsubmit = async (e) => {
      e.preventDefault(); const f = e.target, m = $('linkM'); m.className = 'ac-msg'; m.textContent = 'Checking…';
      try { await A.api('link', { ref: f.ref.value.trim().toUpperCase(), phone: f.phone.value }); m.className = 'ac-msg ok'; m.textContent = 'Added ✓'; data = await A.api('me'); counts(); setTimeout(orders, 700); }
      catch (er) { m.className = 'ac-msg err'; m.textContent = why(er); }
    };
  }

  // ---------- inbox
  function inbox(){
    const readAt = data.readAt || 0;
    $('acPanel').innerHTML = `<h2>Inbox</h2><p class="lead">Order updates, replies from Vishal and announcements. Write to us below — we usually reply within a few hours.</p>
      <form class="ac-f" id="inF"><textarea id="inText" rows="3" maxlength="2000" placeholder="Write a message to Vishal Singh…"></textarea>
        <div style="display:flex; gap:10px; flex-wrap:wrap; align-items:center;"><select id="inRef" style="width:auto; min-width:200px;"><option value="">About: general question</option>${data.orders.map(o => `<option value="${esc(o.ref)}">About order ${esc(o.ref)}</option>`).join('')}</select>
        <button class="btn btn-accent">Send message</button><span class="ac-msg" id="inM"></span></div></form>
      <div class="ac-chat">${data.inbox.length ? data.inbox.map(m => `<div class="ac-bub ${m.from === 'me' ? 'me' : ''} ${m.from !== 'me' && m.at > readAt ? 'new' : ''}">`
        + (m.news ? '<div class="ac-tag">📢 Announcement</div>' : m.from === 'me' ? '<div class="ac-tag">You</div>' : '<div class="ac-tag">Vishal Singh · vsofficial</div>')
        + (m.subject ? `<h4>${esc(m.subject)}</h4>` : '') + `<div class="ac-body">${esc(m.body)}</div><small>${when(m.at)}${m.ref && !(m.subject || '').includes(m.ref) ? ' · ' + esc(m.ref) : ''}</small></div>`).join('') : '<div class="ac-empty">No messages yet.</div>'}</div>`;
    $('inF').onsubmit = async (e) => {
      e.preventDefault(); const t = $('inText').value.trim(), m = $('inM'); if (t.length < 2) { m.className = 'ac-msg err'; m.textContent = WHY.text; return; }
      m.className = 'ac-msg'; m.textContent = 'Sending…';
      try { const j = await A.api('send', { text: t, ref: $('inRef').value }); data.inbox.unshift(j.message); inbox(); $('inM').className = 'ac-msg ok'; $('inM').textContent = 'Sent ✓ — you will get the reply here.'; }
      catch (er) { m.className = 'ac-msg err'; m.textContent = why(er); }
    };
    if (data.unread) { A.api('read').catch(() => {}); setTimeout(() => { data.readAt = Date.now(); data.unread = 0; counts(); }, 1500); }
  }

  // ---------- wishlist & recently viewed
  const pImg = (w) => w.shop === 'genxmall' ? `/api/genx?img=${encodeURIComponent(w.product_id)}&n=0` : 'assets/og-image.jpg';
  const pUrl = (w) => w.shop === 'genxmall' ? `genxmall.html#p-${encodeURIComponent(w.product_id)}` : 'index.html';
  function wishlist(){
    $('acPanel').innerHTML = `<h2>Wishlist</h2><p class="lead">Tap the ♡ on any GenXMall product to save it here.</p>
      ${wish.length ? `<div class="ac-grid">${wish.map(w => `<div class="ac-item"><a href="${pUrl(w)}"><img src="${pImg(w)}" alt="" loading="lazy" onerror="this.style.opacity=.2"></a><div class="b">${esc(w.title)}<b>${inr(w.price)}</b>
        <div class="ac-btns"><a href="${pUrl(w)}">View / buy</a><button type="button" data-unwish="${esc(w.product_id)}">Remove</button></div></div></div>`).join('')}</div>` : '<div class="ac-empty">Your wishlist is empty. <a href="genxmall.html" style="color:var(--gold);">Browse GenXMall</a></div>'}`;
    $('acPanel').querySelectorAll('[data-unwish]').forEach(b => b.onclick = async () => { const w = wish.find(x => x.product_id === b.dataset.unwish); await A.wish.toggle({ id: w.product_id }); wish = await A.wish.list(); counts(); wishlist(); });
  }
  function viewed(){
    $('acPanel').innerHTML = `<h2>Recently viewed</h2><p class="lead">Products you looked at while signed in (last 24).</p>
      ${recent.length ? `<div class="ac-grid">${recent.map(w => `<div class="ac-item"><a href="${pUrl(w)}"><img src="${pImg(w)}" alt="" loading="lazy" onerror="this.style.opacity=.2"></a><div class="b">${esc(w.title)}<b>${inr(w.price)}</b><div class="ac-meta">${day(w.viewed_at)}</div></div></div>`).join('')}</div>` : '<div class="ac-empty">Nothing yet.</div>'}`;
  }

  // ---------- addresses
  function addresses(edit){
    const a = edit || {};
    $('acPanel').innerHTML = `<h2>Addresses</h2><p class="lead">Your default address fills in GenXMall and book checkout automatically.</p>
      ${addrs.map(x => `<div class="ac-card"><div class="ac-row"><b>${esc(x.label)} ${x.is_default ? '<span class="ac-pill ok">Default</span>' : ''}</b></div>
        <div class="ac-meta" style="white-space:pre-wrap;">${esc(x.name)} · ${esc(x.phone)}\n${esc(x.address)}${x.landmark ? ', ' + esc(x.landmark) : ''}\n${esc(x.city)}, ${esc(x.state)} – ${esc(x.pin)}</div>
        <div class="ac-btns"><button type="button" data-ae="${x.id}">Edit</button>${x.is_default ? '' : `<button type="button" data-ad="${x.id}">Make default</button>`}<button type="button" data-ax="${x.id}">Delete</button></div></div>`).join('')}
      <div class="ac-card"><b>${a.id ? 'Edit address' : 'Add an address'}</b>
        <form class="ac-f" id="adF"><div class="ac-2"><input name="label" maxlength="20" placeholder="Label (Home, Office…)" value="${esc(a.label || '')}"><input name="name" maxlength="60" placeholder="Full name *" value="${esc(a.name || A.name())}" required></div>
          <div class="ac-2"><input name="phone" type="tel" maxlength="14" placeholder="Mobile *" value="${esc(a.phone || (data.user && data.user.phone) || '')}" required><input name="pin" inputmode="numeric" maxlength="6" placeholder="PIN code *" value="${esc(a.pin || '')}" required></div>
          <textarea name="address" rows="2" maxlength="300" placeholder="House / flat, building, street, area *" required>${esc(a.address || '')}</textarea>
          <input name="landmark" maxlength="100" placeholder="Landmark (optional)" value="${esc(a.landmark || '')}">
          <div class="ac-2"><input name="city" maxlength="60" placeholder="City *" value="${esc(a.city || '')}" required><input name="state" maxlength="40" placeholder="State *" value="${esc(a.state || '')}" required></div>
          <label style="font-size:13px; display:flex; gap:8px; align-items:center;"><input type="checkbox" name="def" style="width:auto;" ${a.is_default || !addrs.length ? 'checked' : ''}> Use as my default address</label>
          <div style="display:flex; gap:10px; align-items:center;"><button class="btn btn-accent">${a.id ? 'Save changes' : 'Save address'}</button>${a.id ? '<button type="button" class="btn" data-cancel>Cancel</button>' : ''}<span class="ac-msg" id="adM"></span></div></form></div>`;
    const P = $('acPanel');
    P.querySelectorAll('[data-ae]').forEach(b => b.onclick = () => addresses(addrs.find(x => String(x.id) === b.dataset.ae)));
    P.querySelectorAll('[data-ad]').forEach(b => b.onclick = async () => { await A.sb.from('addresses').update({ is_default: true }).eq('id', b.dataset.ad); addrs = await A.addresses(); addresses(); });
    P.querySelectorAll('[data-ax]').forEach(b => b.onclick = async () => { if (!confirm('Delete this address?')) return; await A.sb.from('addresses').delete().eq('id', b.dataset.ax); addrs = await A.addresses(); addresses(); });
    const c = P.querySelector('[data-cancel]'); if (c) c.onclick = () => addresses();
    $('adF').onsubmit = async (e) => {
      e.preventDefault(); const f = e.target, m = $('adM');
      const v = { label: f.label.value.trim() || 'Home', name: f.name.value.trim(), phone: f.phone.value.replace(/\D/g, '').slice(-12), address: f.address.value.trim(), landmark: f.landmark.value.trim(), city: f.city.value.trim(), state: f.state.value.trim(), pin: f.pin.value.trim(), is_default: f.def.checked };
      if (v.name.length < 2 || v.phone.length < 10 || v.address.length < 8 || !v.city || !v.state) { m.className = 'ac-msg err'; m.textContent = 'Please fill in all the starred fields (10-digit mobile).'; return; }
      if (!/^[1-9]\d{5}$/.test(v.pin)) { m.className = 'ac-msg err'; m.textContent = 'Please enter a valid 6-digit PIN code.'; return; }
      const q = a.id ? A.sb.from('addresses').update(v).eq('id', a.id) : A.sb.from('addresses').insert(v);
      const { error } = await q; if (error) { m.className = 'ac-msg err'; m.textContent = error.message; return; }
      addrs = await A.addresses(); addresses();
    };
  }

  // ---------- profile & security
  async function profile(){
    const p = (await A.profile()) || {};
    $('acPanel').innerHTML = `<h2>Profile &amp; security</h2><p class="lead">Signed in as ${esc(A.user.email)}</p>
      <div class="ac-card"><b>Your details</b><form class="ac-f" id="pfF"><div class="ac-2"><input name="name" maxlength="60" placeholder="Full name" value="${esc(p.full_name || A.name())}"><input name="phone" type="tel" maxlength="14" placeholder="Mobile / WhatsApp" value="${esc(p.phone || '')}"></div>
        <div class="ac-2"><label class="ac-meta" style="display:grid; gap:5px;">Date of birth (optional — birthday offers)<input name="dob" type="date" value="${esc(p.birth_date || '')}"></label>
        <label style="font-size:13px; display:flex; gap:8px; align-items:center; align-self:end; padding-bottom:12px;"><input type="checkbox" name="news" style="width:auto;" ${p.newsletter !== false ? 'checked' : ''}> Members-only offers in my inbox</label></div>
        <div style="display:flex; gap:10px; align-items:center;"><button class="btn btn-accent">Save</button><span class="ac-msg" id="pfM"></span></div></form></div>
      <div class="ac-card"><b>Change password</b><form class="ac-f" id="pwF"><div class="ac-2"><input name="p1" type="password" minlength="8" placeholder="New password (8+ characters)" autocomplete="new-password"><input name="p2" type="password" minlength="8" placeholder="Type it again" autocomplete="new-password"></div>
        <div style="display:flex; gap:10px; align-items:center;"><button class="btn btn-accent">Update password</button><span class="ac-msg" id="pwM"></span></div></form></div>
      <div class="ac-card"><b>Change email</b><form class="ac-f" id="emF"><input name="email" type="email" maxlength="120" placeholder="New email address">
        <div style="display:flex; gap:10px; align-items:center;"><button class="btn btn-accent">Change email</button><span class="ac-msg" id="emM"></span></div></form></div>
      <div class="ac-card"><b>Your data</b><p class="ac-meta">Download a copy of everything in your account, or delete your account for good.</p>
        <div class="ac-btns"><button type="button" id="dlData">Download my data</button><button type="button" id="delAcct" style="border-color:#E0562F; color:#ff8a6b;">Delete my account</button></div></div>`;
    const msg = (id, t, ok) => { $(id).className = 'ac-msg ' + (ok ? 'ok' : 'err'); $(id).textContent = t; };
    $('pfF').onsubmit = async (e) => {
      e.preventDefault(); const f = e.target, name = f.name.value.trim(), phone = f.phone.value.replace(/\D/g, '');
      if (name.length < 2) return msg('pfM', 'Please enter your name.');
      const { error } = await A.sb.from('profiles').upsert({ id: A.user.id, full_name: name, phone, birth_date: f.dob.value || null, newsletter: f.news.checked, updated_at: new Date().toISOString() });
      if (error) return msg('pfM', error.message);
      await A.sb.auth.updateUser({ data: { full_name: name, phone } });
      try { await A.api('profile', { name, phone }); } catch (er) {}
      msg('pfM', 'Saved ✓', true); $('acTitle').innerHTML = `Namaste, <em>${esc(name.split(' ')[0])}</em>`;
    };
    $('pwF').onsubmit = async (e) => {
      e.preventDefault(); const f = e.target;
      if (f.p1.value.length < 8) return msg('pwM', 'At least 8 characters, please.');
      if (f.p1.value !== f.p2.value) return msg('pwM', 'The two passwords do not match.');
      const { error } = await A.sb.auth.updateUser({ password: f.p1.value }); if (error) return msg('pwM', error.message);
      f.reset(); msg('pwM', 'Password updated ✓', true);
    };
    $('emF').onsubmit = async (e) => {
      e.preventDefault(); const em = e.target.email.value.trim(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) return msg('emM', 'Please enter a valid email.');
      const { error } = await A.sb.auth.updateUser({ email: em }, { emailRedirectTo: location.origin + '/account.html' }); if (error) return msg('emM', error.message);
      msg('emM', 'Check both your old and new inbox for a confirmation link.', true);
    };
    $('dlData').onclick = () => {
      const blob = new Blob([JSON.stringify({ exported: new Date().toISOString(), email: A.user.email, profile: p, addresses: addrs, wishlist: wish, recently_viewed: recent, orders: data.orders, inbox: data.inbox }, null, 2)], { type:'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'my-vsofficial-account.json'; a.click();
    };
    $('delAcct').onclick = async () => {
      if (prompt('This permanently deletes your account, addresses and wishlist. Your order records stay with us for accounting and warranty.\n\nType DELETE to confirm:') !== 'DELETE') return;
      try { await A.api('forget'); } catch (er) {}
      const { error } = await A.sb.rpc('delete_my_account'); if (error) { alert(error.message); return; }
      await A.sb.auth.signOut(); location.href = 'index.html';
    };
  }

  // ---------- owner: members, messages, announcements, book / numerology orders
  const LS = 'vs_wisdom_owner';
  const st = { get(){ try { return localStorage.getItem(LS) || ''; } catch (e) { return ''; } }, set(v){ try { v ? localStorage.setItem(LS, v) : localStorage.removeItem(LS); } catch (e) {} } };
  let key = st.get(), oview = 'members';
  const opost = async (b) => { const r = await fetch('/api/account', { method:'POST', headers:{ 'Content-Type':'application/json' }, body: JSON.stringify({ ...b, key }) }); const j = await r.json().catch(() => ({})); if (!r.ok || !j.ok) { const e = new Error(j.reason || 'error'); e.reason = j.reason; throw e; } return j; };
  $('ownLink').onclick = () => { if (key) { key = ''; st.set(''); owner(); } else { $('ownLogin').hidden = !$('ownLogin').hidden; } };
  $('ownLogin').onsubmit = async (e) => { e.preventDefault(); const k = $('ownPass').value; key = k; try { await opost({ action:'check' }); st.set(k); $('ownLogin').hidden = true; owner(); } catch (er) { key = ''; $('ownMsg').className = 'ac-msg err'; $('ownMsg').textContent = why(er); } };
  async function owner(){
    $('ownLink').textContent = key ? 'Leave owner mode' : 'Owner'; $('ownPanel').hidden = !key; if (!key) return;
    const P = $('ownPanel'); P.innerHTML = '<p class="ac-meta">Loading…</p>';
    let j; try { j = await opost({ action:'members' }); } catch (er) { if (er.reason === 'wrong-key') { key = ''; st.set(''); owner(); } else P.innerHTML = `<p>${esc(why(er))}</p>`; return; }
    const waiting = j.members.filter(m => m.waiting).length, recOpen = j.recorded.filter(o => !['delivered','completed','cancelled','refunded'].includes(o.status));
    P.innerHTML = `<div class="ac-btns" style="margin-top:14px;">${[['members', `Members (${j.members.length})${waiting ? ' · ' + waiting + ' waiting' : ''}`], ['recorded', `Book & numerology orders (${recOpen.length} open)`], ['news', 'Announcements']].map(([v, l]) => `<button type="button" data-ov="${v}" style="${oview === v ? 'border-color:var(--gold); color:var(--gold);' : ''}">${l}</button>`).join('')}</div><div id="ownBody"></div>`;
    P.querySelectorAll('[data-ov]').forEach(b => b.onclick = () => { oview = b.dataset.ov; owner(); });
    const B = $('ownBody');
    if (oview === 'members') {
      B.innerHTML = j.members.length ? j.members.map(m => `<div class="ac-card"><div class="ac-row"><b>${esc(m.name || '(no name)')} · ${esc(m.email)}</b>${m.waiting ? `<span class="ac-pill bad">Waiting for reply since ${when(m.waiting)}</span>` : ''}</div>
        <div class="ac-meta">${m.phone ? esc(m.phone) + ' · ' : ''}${m.orders} order(s) · joined ${day(m.at)} · last seen ${when(m.last)}</div><div class="ac-btns"><button type="button" data-th="${esc(m.uid)}">Open messages &amp; orders</button>${m.phone ? `<a href="https://wa.me/${esc(m.phone.length === 10 ? '91' + m.phone : m.phone)}" target="_blank" rel="noopener">WhatsApp</a>` : ''}</div><div data-thb="${esc(m.uid)}"></div></div>`).join('') : '<p class="ac-empty">No members yet.</p>';
      B.onclick = async (e) => {
        const t = e.target.closest('[data-th]'); if (!t) return; const uid = t.dataset.th, box = B.querySelector(`[data-thb="${uid}"]`);
        box.innerHTML = '<p class="ac-meta">Loading…</p>';
        const th = await opost({ action:'thread', uid });
        box.innerHTML = `${th.orders.length ? `<div class="ac-meta" style="margin-top:10px;"><b>Orders:</b> ${th.orders.map(o => `${esc(o.ref)} (${esc(o.shop)}, ${inr(o.total)}, ${esc(statusText(o))})`).join(' · ')}</div>` : ''}
          <div class="ac-chat" style="max-height:360px;">${th.inbox.map(m => `<div class="ac-bub ${m.from === 'me' ? '' : 'me'}"><div class="ac-tag">${m.from === 'me' ? 'Member' : 'You / store'}</div>${m.subject ? `<h4>${esc(m.subject)}</h4>` : ''}<div class="ac-body">${esc(m.body)}</div><small>${when(m.at)}${m.ref ? ' · ' + esc(m.ref) : ''}</small></div>`).join('')}</div>
          <form class="ac-f" data-rf><input name="subject" maxlength="140" placeholder="Subject (optional)"><textarea name="text" rows="3" maxlength="3000" placeholder="Reply — appears in the member's inbox"></textarea><div style="display:flex; gap:10px; align-items:center;"><button class="btn btn-accent">Send reply</button><span class="ac-msg"></span></div></form>`;
        box.querySelector('[data-rf]').onsubmit = async (ev) => { ev.preventDefault(); const f = ev.target, m = f.querySelector('.ac-msg'); try { await opost({ action:'reply', uid, subject: f.subject.value, text: f.text.value }); m.className = 'ac-msg ok'; m.textContent = 'Sent ✓'; f.reset(); } catch (er) { m.className = 'ac-msg err'; m.textContent = why(er); } };
      };
    } else if (oview === 'recorded') {
      const NEXT = { book: ['paid','processing','shipped','delivered','cancelled','refunded'], nm: ['paid','processing','completed','cancelled','refunded'] };
      B.innerHTML = '<p class="ac-meta" style="margin-top:12px;">Book and numerology orders placed by signed-in members. Each status you set is sent to the member\'s inbox. (GenXMall and Live Demos orders update automatically from their own owner panels.)</p>' +
        (j.recorded.length ? j.recorded.map(o => `<div class="ac-card"><div class="ac-row"><b>${esc(o.ref)} · ${inr(o.total)} · ${esc(o.email)}</b><span class="ac-pill ${pillCls(o.status)}">${esc(LABEL[o.status] || o.status)}</span></div><div class="ac-meta">${esc(o.title)} · ${when(o.at)}</div>
          <div class="ac-btns">${NEXT[o.kind].map(s => `<button type="button" data-rs="${s}" data-ref="${esc(o.ref)}">${esc(LABEL[s])}</button>`).join('')}</div></div>`).join('') : '<p class="ac-empty">None yet.</p>');
      B.onclick = async (e) => {
        const b = e.target.closest('[data-rs]'); if (!b) return; const body = { action:'rec-status', ref: b.dataset.ref, status: b.dataset.rs };
        if (b.dataset.rs === 'shipped') { const t = prompt('Courier tracking number or link (shown to the member):', ''); if (t === null) return; body.tracking = t; }
        const n = prompt('Note for the member (optional):', ''); if (n === null) return; body.note = n;
        b.disabled = true; try { await opost(body); owner(); } catch (er) { alert(why(er)); b.disabled = false; }
      };
    } else {
      B.innerHTML = `<div class="ac-card"><b>Send an announcement to every member's inbox</b><form class="ac-f" id="anF"><input name="subject" maxlength="140" placeholder="Subject, e.g. New arrivals at GenXMall"><textarea name="text" rows="4" maxlength="3000" placeholder="Message"></textarea><div style="display:flex; gap:10px; align-items:center;"><button class="btn btn-accent">Send to all members</button><span class="ac-msg" id="anM"></span></div></form></div>` +
        j.news.map(n => `<div class="ac-card"><div class="ac-row"><b>${esc(n.subject)}</b><small class="ac-meta">${when(n.at)}</small></div><p class="ac-meta" style="white-space:pre-wrap;">${esc(n.body)}</p><div class="ac-btns"><button type="button" data-nd="${esc(n.id)}">Delete</button></div></div>`).join('');
      $('anF').onsubmit = async (e) => { e.preventDefault(); const f = e.target; if (!confirm('Send this to every member?')) return; try { await opost({ action:'announce', subject: f.subject.value, text: f.text.value }); owner(); } catch (er) { $('anM').className = 'ac-msg err'; $('anM').textContent = 'Please write a subject and a message.'; } };
      B.querySelectorAll('[data-nd]').forEach(b => b.onclick = async () => { if (!confirm('Delete this announcement?')) return; await opost({ action:'news-delete', id: b.dataset.nd }); owner(); });
    }
  }
  if (ownerHash) { if (!key) $('ownLogin').hidden = false; setTimeout(() => $('owner').scrollIntoView({ block:'start' }), 600); }
  owner();
  start();
})();
