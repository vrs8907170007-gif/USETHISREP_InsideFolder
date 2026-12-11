/* GenXMall — dropshipping store: products, cart, UPI checkout, order tracking, owner panel (products + orders). */
(function(){
  const API = '/api/genx', LS_KEY = 'vs_wisdom_owner', CART_KEY = 'gx_cart';
  const C = window.SITE_CONFIG || {}, WA = (C.whatsapp || '918369578225').replace(/\D/g, '');
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  const inr = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');
  const wa = (t) => `https://wa.me/${WA}?text=${encodeURIComponent(t)}`;
  const store = { get(k){ try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }, set(k, v){ try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch (e) {} } };
  const img = (id, n) => `${API}?img=${id}&n=${n || 0}`;
  const post = async (body) => { const r = await fetch(API, { method:'POST', headers:{ 'Content-Type':'application/json' }, body: JSON.stringify(body) }); const j = await r.json().catch(() => ({})); if (!r.ok || !j.ok) { const e = new Error(j.reason || 'error'); e.reason = j.reason; e.data = j; throw e; } return j; };
  const WHY = { name:'Please enter your full name.', phone:'Please enter a 10-digit mobile number.', email:'Please check the email address.', address:'Please enter your full address, city and state.', pin:'Please enter a valid 6-digit PIN code.',
    cart:'Your cart is empty.', 'item-gone':'One item in your cart is no longer available. It has been removed; please check your cart.', amount:'The cart total changed. Please check your cart and pay again.',
    utr:'Please enter the UPI transaction ID (UTR).', 'utr-used':'That UTR has already been used for an order. Please check the transaction ID.', shot:'Please add a payment screenshot.', agree:'Please tick the box to continue.',
    'not-found':'No order found with that number and phone.', 'not-shipped':'You can confirm once the order has shipped.', 'wrong-key':'Wrong password.', 'not-configured':'The shop is being set up. Please WhatsApp us to order.',
    title:'Please enter a product name.', category:'Please choose a category.', cost:'Please enter the supplier cost price.', mult:'Markup must be between 5x and 10x (or enter a fixed price).', price:'The customer price must be at least your cost.', options:'Check the options: each line needs a name, a price and a cost, and the price must be at least the cost.', source:'Please choose the supplier source.', supplierUrl:'Please paste the supplier product link (https://…).', origin:'Please enter the country of origin.', photo:'Please add at least one photo.', image:'One photo could not be used. Please try another.' };
  const why = (e) => WHY[e.reason] || 'Something went wrong. Please try again, or WhatsApp us.';
  const CATS = [['all','All','✨'],['gadgets','Gadgets & Accessories','🎧'],['home-kitchen','Home & Kitchen','🏠'],['fashion','Fashion & Jewellery','👗'],['tees-jeans','T-shirts & Jeans','👕'],['office-wear','Office Wear · Him & Her','💼'],['blazers','Blazers · Formal & Casual','🧥'],['sarees','Sarees & Blouses','🥻'],['kurta-sets','Women Kurta Sets','👘'],['ethnic-men','Men Ethnic Wear','🕌'],['handbags','Handbags & Totes','👜'],['watches','Watches · Him & Her','⌚'],['sunglasses','Sunglasses','🕶️'],['casual-shirts','Men Casual Shirts','👔'],['bed-decor','Bedsheets & Cushions','🛏️'],['jewellery-sets','Jewellery Sets','💍'],['kids-wear','Kids Party & Ethnic Wear','🧒'],['beauty','Beauty & Personal Care','💄'],['fitness','Fitness & Outdoor','🏋️'],['kids-toys','Kids & Toys','🧸'],['auto','Car & Bike Accessories','🚗'],['spiritual-gifts','Spiritual & Gifts','🪔'],['office','Office & Stationery','🖊️'],['pets','Pet Supplies','🐾']];
  const catName = (id) => (CATS.find(c => c[0] === id) || [, id])[1];
  if ($('gxWaPol')) $('gxWaPol').href = wa('Hi, I need help with a GenXMall order.');

  // ---------- products
  let products = [], cat = 'all', q = '';
  async function load(){
    try { const r = await fetch(API + '?products=1', { cache:'no-store' }); const j = await r.json(); products = j.ok ? j.products : []; } catch (e) { products = []; }
    pruneCart(); renderCats(); renderGrid(); renderCartBtn();
    const m = location.hash.match(/^#p-([a-z0-9]{10})$/); if (m) { const p = products.find(x => x.id === m[1]); if (p) productModal(p); }
  }
  function renderCats(){
    const used = new Set(products.map(p => p.category));
    $('gxCats').innerHTML = CATS.filter(c => c[0] === 'all' || used.has(c[0])).map(c => `<button type="button" data-cat="${c[0]}" aria-pressed="${c[0] === cat}">${c[2]} ${esc(c[1])}</button>`).join('');
  }
  function renderGrid(){
    const list = products.filter(p => (cat === 'all' || p.category === cat) && (!q || (p.title + ' ' + p.description).toLowerCase().includes(q)));
    if (!products.length) { $('gxGrid').outerHTML = `<div id="gxGrid" class="gx-empty">New trending products are being added. <a href="#csForm" style="color:var(--gx);">Get new-arrival alerts</a> or <a href="${wa('Hi, I am looking for a product on GenXMall: ')}" target="_blank" rel="noopener" style="color:var(--gx);">ask us on WhatsApp</a>.</div>`; return; }
    const g = $('gxGrid'); g.className = 'gx-grid';
    g.innerHTML = list.length ? list.map(p => `<button type="button" class="gx-card" data-p="${p.id}">
      <img src="${img(p.id, 0)}" alt="${esc(p.title)}" loading="lazy">
      <div class="b"><h3>${esc(p.title)}</h3><div class="gx-price">${p.options ? 'From ' : ''}${inr(p.price)}</div>
      <div class="gx-meta">${p.stock ? `Free delivery · ${esc(p.deliveryDays)}` : 'Out of stock'}${p.abroad ? ' · imported' : ''}</div></div></button>`).join('')
      : '<p style="color:var(--ivory-dim);">No products match. Try another category or search.</p>';
  }
  $('gxCats').addEventListener('click', (e) => { const b = e.target.closest('[data-cat]'); if (!b) return; cat = b.dataset.cat; renderCats(); renderGrid(); });
  $('gxSearch').addEventListener('input', (e) => { q = e.target.value.trim().toLowerCase(); renderGrid(); });
  document.addEventListener('click', (e) => { const c = e.target.closest('[data-p]'); if (!c) return; const p = products.find(x => x.id === c.dataset.p); if (p) productModal(p); });

  function modal(html, small){
    const m = document.createElement('div'); m.className = 'gx-modal' + (small ? ' sm' : ''); m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
    m.innerHTML = `<div class="card"><div style="display:flex; justify-content:flex-end;"><button type="button" class="btn" data-x style="padding:6px 12px; font-size:12px;" aria-label="Close">✕</button></div>${html}</div>`;
    document.body.appendChild(m); document.body.style.overflow = 'hidden';
    const close = () => { m.remove(); if (!document.querySelector('.gx-modal')) document.body.style.overflow = ''; };
    m.querySelector('[data-x]').onclick = close; m.addEventListener('click', (e) => { if (e.target === m) close(); });
    return { m, close };
  }
  function productModal(p){
    let qty = 1, opt = p.options ? p.options.choices[0].name : '';
    const optPrice = () => p.options ? (p.options.choices.find(c => c.name === opt) || p.options.choices[0]).price : p.price;
    const { m, close } = modal(`<div class="gx-pd">
      <div><img class="main" src="${img(p.id, 0)}" alt="${esc(p.title)}"><div class="gx-thumbs">${Array.from({ length: p.images }, (_, n) => `<img src="${img(p.id, n)}" alt="" data-n="${n}" aria-pressed="${n === 0}">`).join('')}</div></div>
      <div><div class="eyebrow" style="color:var(--gx);">${esc(catName(p.category))}</div><h2 style="font-size:clamp(24px,3vw,32px); margin-top:6px;">${esc(p.title)}</h2>
        <div class="gx-price" data-pp style="font-size:34px; margin-top:10px;">${inr(optPrice())}</div>
        ${p.options ? `<label style="display:block; margin-top:12px; font-size:13.5px;">${esc(p.options.label)} <select data-opt style="margin-top:6px; padding:9px 12px; border-radius:8px; background:#14161d; color:var(--ivory); border:1px solid var(--line); font:inherit; width:100%; max-width:320px;">${p.options.choices.map(c => `<option value="${esc(c.name)}">${esc(c.name)} — ${inr(c.price)}</option>`).join('')}</select></label>` : ''}
        <div class="gx-meta" style="margin-top:4px;">Inclusive of delivery · ${esc(p.deliveryDays)} · Country of origin: ${esc(p.origin)}${p.abroad ? ' · ships from abroad' : ''}</div>
        ${p.highlights && p.highlights.length ? `<ul style="margin:14px 0 0 18px; font-size:14px; line-height:1.7;">${p.highlights.map(h => `<li>${esc(h)}</li>`).join('')}</ul>` : ''}
        ${p.stock ? `<div style="display:flex; gap:12px; align-items:center; flex-wrap:wrap; margin-top:18px;"><div class="gx-qty"><button type="button" data-q="-1" aria-label="Less">−</button><span data-qv>1</span><button type="button" data-q="1" aria-label="More">+</button></div>
          <button type="button" class="btn btn-accent" data-add>Add to cart</button><button type="button" class="btn" data-buy>Buy now</button></div>` : '<p style="margin-top:16px; color:var(--shop);">Out of stock right now.</p>'}
        <a class="btn" style="margin-top:12px; background:#1f9d55; border-color:#1f9d55; color:#fff;" target="_blank" rel="noopener" href="${wa(`Hi, I have a question about "${p.title}" on GenXMall (${location.origin}/genxmall.html#p-${p.id}).`)}">Ask on WhatsApp</a>
      </div></div>
      ${p.description ? `<div style="white-space:pre-wrap; margin-top:20px; font-size:14.5px; line-height:1.7; color:var(--ivory-dim);">${esc(p.description)}</div>` : ''}`);
    const main = m.querySelector('.main'), sel = m.querySelector('[data-opt]');
    const AC = window.VSAccount;   // v65: wishlist + recently viewed for members
    if (AC && AC.enabled) {
      AC.view({ id: p.id, title: p.title, price: p.price });
      const h = document.createElement('button'); h.type = 'button'; h.className = 'btn'; h.style.cssText = 'margin-top:12px; margin-left:8px;';
      const paint = () => { const on = AC.wish.has(p.id); h.textContent = on ? '♥ In wishlist' : '♡ Save to wishlist'; h.style.color = on ? '#ff6b8a' : ''; h.style.borderColor = on ? '#ff6b8a' : ''; };
      paint(); if (AC.user && !AC.wishLoaded) { AC.wishLoaded = true; AC.wish.load().then(paint); }
      h.onclick = async () => { const r = await AC.wish.toggle({ id: p.id, title: p.title, price: p.price }); if (r !== null) { paint(); toast(r ? 'Saved to your wishlist' : 'Removed from wishlist'); } };
      const waBtn = m.querySelector('a.btn[target=_blank]'); if (waBtn) waBtn.after(h);
    }
    if (sel) sel.addEventListener('change', () => { opt = sel.value; m.querySelector('[data-pp]').textContent = inr(optPrice()); });
    m.querySelector('.gx-thumbs').addEventListener('click', (e) => { const t = e.target.closest('[data-n]'); if (!t) return; main.src = img(p.id, t.dataset.n); m.querySelectorAll('.gx-thumbs img').forEach(x => x.setAttribute('aria-pressed', x === t)); });
    m.addEventListener('click', (e) => {
      const d = e.target.closest('[data-q]'); if (d) { qty = Math.max(1, Math.min(10, qty + Number(d.dataset.q))); m.querySelector('[data-qv]').textContent = qty; return; }
      if (e.target.closest('[data-add]')) { addToCart(p.id, qty, opt); close(); toast(`Added to cart: ${p.title}${opt ? ' (' + opt + ')' : ''}`); return; }
      if (e.target.closest('[data-buy]')) { addToCart(p.id, qty, opt); close(); cartModal(); }
    });
  }
  function toast(t){ const d = document.createElement('div'); d.textContent = t; d.style.cssText = 'position:fixed;left:50%;bottom:150px;transform:translateX(-50%);z-index:300;background:#14161d;border:1px solid var(--gx);color:var(--ivory);padding:10px 16px;border-radius:999px;font-size:13.5px;'; document.body.appendChild(d); setTimeout(() => d.remove(), 2200); }

  // ---------- cart (kept in this browser)
  let cart = []; try { cart = JSON.parse(store.get(CART_KEY) || '[]'); } catch (e) { cart = []; }
  const saveCart = () => { store.set(CART_KEY, JSON.stringify(cart)); renderCartBtn(); };
  const lk = (l) => l.id + '|' + (l.opt || '');
  const choiceOf = (p, opt) => p && p.options ? p.options.choices.find(c => c.name === opt) : null;
  const lines = () => cart.map(l => { const p = products.find(x => x.id === l.id), ch = choiceOf(p, l.opt); return { ...l, k: lk(l), p, unit: ch ? ch.price : p && p.price, name: p ? p.title + (ch ? ` — ${p.options.label}: ${ch.name}` : '') : '' }; }).filter(l => l.p);
  const total = () => lines().reduce((t, l) => t + l.unit * l.qty, 0);
  function addToCart(id, qty, opt){ opt = opt || ''; const l = cart.find(x => x.id === id && (x.opt || '') === opt); if (l) l.qty = Math.min(10, l.qty + qty); else cart.push({ id, qty, opt }); saveCart(); }
  function pruneCart(){ const before = cart.length; cart = cart.filter(l => products.some(p => p.id === l.id && p.stock && (!p.options || choiceOf(p, l.opt)))); if (cart.length !== before) saveCart(); }
  function renderCartBtn(){ const n = lines().reduce((t, l) => t + l.qty, 0); $('gxCartBtn').hidden = !n; $('gxCartCount').textContent = n; $('gxCartTotal').textContent = inr(total()); }
  $('gxCartBtn').addEventListener('click', () => cartModal());
  function cartModal(){
    const { m, close } = modal('<div data-body></div>', true);
    const draw = () => {
      const L = lines();
      m.querySelector('[data-body]').innerHTML = L.length ? `<div class="eyebrow">Your cart</div>
        ${L.map(l => `<div class="gx-line"><img src="${img(l.id, 0)}" alt=""><div><div style="font-size:14px; font-weight:600;">${esc(l.name)}</div><div class="gx-meta">${inr(l.unit)} each · ${esc(l.p.deliveryDays)}</div>
          <div class="gx-qty" style="margin-top:6px;"><button type="button" data-cq="-1" data-id="${esc(l.k)}" aria-label="Less">−</button><span>${l.qty}</span><button type="button" data-cq="1" data-id="${esc(l.k)}" aria-label="More">+</button></div></div>
          <div style="text-align:right;"><div style="font-weight:700;">${inr(l.unit * l.qty)}</div><button type="button" data-rm="${esc(l.k)}" style="background:none; border:none; color:var(--ivory-dim); text-decoration:underline; cursor:pointer; font-size:12px; margin-top:6px;">Remove</button></div></div>`).join('')}
        <div style="display:flex; justify-content:space-between; margin-top:14px; font-size:16px;"><b>Total (free delivery)</b><b style="color:var(--gold);">${inr(total())}</b></div>
        <button type="button" class="btn btn-accent" data-checkout style="width:100%; justify-content:center; margin-top:16px;">Checkout · pay by UPI</button>` : '<p>Your cart is empty.</p>';
    };
    draw();
    m.addEventListener('click', (e) => {
      const q = e.target.closest('[data-cq]'); if (q) { const l = cart.find(x => lk(x) === q.dataset.id); l.qty = Math.max(1, Math.min(10, l.qty + Number(q.dataset.cq))); saveCart(); draw(); return; }
      const r = e.target.closest('[data-rm]'); if (r) { cart = cart.filter(x => lk(x) !== r.dataset.rm); saveCart(); draw(); return; }
      if (e.target.closest('[data-checkout]')) { close(); checkout(); }
    });
  }

  // ---------- checkout: delivery details -> UPI QR + UTR + screenshot -> order
  async function checkout(){
    const VS = window.VS || {}, st = VS.store || { get: () => '' };
    let saved = (() => { try { return JSON.parse(store.get('gx_addr') || '{}'); } catch (e) { return {}; } })();
    const AC = window.VSAccount;   // v65: signed-in members get their default address and email filled in
    if (AC && AC.user) { try { const d = await AC.defaultAddress(); if (d) saved = { name: d.name, phone: d.phone, address: d.address, landmark: d.landmark || '', city: d.city, state: d.state, pin: d.pin, email: AC.user.email }; else saved.email = saved.email || AC.user.email; } catch (e) {} }
    const { m, close } = modal(`<div class="eyebrow">Delivery details</div><h3 style="font-size:24px; margin-top:6px;">Where should we deliver?</h3>
      <form novalidate style="display:grid; gap:10px; margin-top:14px;">
        <div class="gx-2"><input name="name" maxlength="60" placeholder="Full name *" autocomplete="name" value="${esc(saved.name || st.get('name'))}"><input name="phone" type="tel" maxlength="14" placeholder="Mobile / WhatsApp *" autocomplete="tel" value="${esc(saved.phone || st.get('phone'))}"></div>
        <input name="email" type="email" maxlength="120" placeholder="Email (optional, for updates)" autocomplete="email" value="${esc(saved.email || st.get('email'))}">
        <textarea name="address" maxlength="300" rows="2" placeholder="House / flat, building, street, area *" autocomplete="street-address">${esc(saved.address || '')}</textarea>
        <input name="landmark" maxlength="100" placeholder="Landmark (optional)" value="${esc(saved.landmark || '')}">
        <div class="gx-2"><input name="city" maxlength="60" placeholder="City *" autocomplete="address-level2" value="${esc(saved.city || '')}"><input name="state" maxlength="40" placeholder="State *" autocomplete="address-level1" value="${esc(saved.state || '')}"></div>
        <div class="gx-2"><input name="pin" inputmode="numeric" maxlength="6" placeholder="PIN code *" autocomplete="postal-code" value="${esc(saved.pin || '')}"><input name="note" maxlength="300" placeholder="Note for delivery (optional)"></div>
        <input name="website" class="hp-field" tabindex="-1" autocomplete="off" aria-hidden="true">
        <div style="display:flex; justify-content:space-between; font-size:15px; margin-top:4px;"><span>To pay (free delivery)</span><b style="color:var(--gold);">${inr(total())}</b></div>
        <label style="font-size:13px; display:flex; gap:8px; align-items:flex-start;"><input type="checkbox" name="agree" style="width:auto; margin-top:3px;"> <span>I agree to the <a href="#policies" style="color:var(--gx);">shipping, replacement and refund terms</a>. My order ships directly from the supplier to this address.</span></label>
        <div style="display:flex; gap:10px; align-items:center; flex-wrap:wrap;"><button class="btn btn-accent" type="submit">Continue to UPI payment</button><span data-msg style="font-size:13px; color:var(--shop);"></span></div>
      </form>
      ${AC && AC.enabled && !AC.user ? `<p style="font-size:12.5px; color:var(--ivory-dim); margin-top:10px;">Have an account? <button type="button" data-signin style="background:none; border:0; color:var(--gx); text-decoration:underline; cursor:pointer; font:inherit;">Sign in</button> to track this order in My Account and fill in your saved address.</p>` : AC && AC.user ? `<p style="font-size:12.5px; color:var(--ivory-dim); margin-top:10px;">✓ Signed in as ${esc(AC.user.email)} — this order will appear in <a href="account.html#orders" style="color:var(--gx);">My Account</a>.</p>` : ''}`, true);
    const f = m.querySelector('form'), msg = m.querySelector('[data-msg]');
    const si = m.querySelector('[data-signin]'); if (si) si.onclick = () => { close(); AC.open('login', 'Sign in, then press Checkout again.'); };
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const v = {}; ['name','phone','email','address','landmark','city','state','pin','note'].forEach(k => v[k] = f[k].value.trim());
      if (v.name.length < 2) { msg.textContent = WHY.name; return; }
      if (v.phone.replace(/\D/g, '').length < 10) { msg.textContent = WHY.phone; return; }
      if (v.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) { msg.textContent = WHY.email; return; }
      if (v.address.length < 8 || !v.city || !v.state) { msg.textContent = WHY.address; return; }
      if (!/^[1-9]\d{5}$/.test(v.pin)) { msg.textContent = WHY.pin; return; }
      if (!f.agree.checked) { msg.textContent = WHY.agree; return; }
      store.set('gx_addr', JSON.stringify({ ...v, note: '' }));
      const amount = total(), L = lines(), ref = 'GX-' + Math.random().toString(36).slice(2, 8).toUpperCase();
      close();
      let paid;
      try { paid = await window.VSUpi.pay({ amount, ref, title: 'GenXMall order · ' + L.reduce((t, l) => t + l.qty, 0) + ' item(s)', note: 'Your order is confirmed once the payment shows in our account, usually within a few hours. You will get the order number to track it.' }); }
      catch (er) { return; }
      let res;
      const acctToken = window.VSAccount && VSAccount.user ? await VSAccount.token() : '';
      try { res = await post({ action:'order', token: acctToken || undefined, website: f.website.value, agree: true, cart: cart.map(l => ({ id: l.id, qty: l.qty, opt: l.opt || '' })), customer: v, upi: paid.upi, shot: paid.shot }); }
      catch (er) { if (er.reason === 'item-gone') { load(); } done('Order not placed', esc(why(er)) + (er.reason === 'amount' ? '' : ` Your UPI transaction ID was <b>${esc(paid.upi.utr)}</b>; WhatsApp us if money left your account.`), ''); return; }
      try { if (VS.submitRequest) await VS.submitRequest('genxmall-order', { order: res.ref, total: inr(res.total), items: L.map(l => `${l.qty} × ${l.name} (${inr(l.unit)})`).join('; '), name: v.name, phone: v.phone, email: v.email,
        ship_to: `${v.address}${v.landmark ? ', ' + v.landmark : ''}, ${v.city}, ${v.state} ${v.pin}`, note: v.note, utr: paid.upi.utr, app: paid.upi.app, paid_to: paid.upi.paidTo, check: paid.upi.check.flag + ' – ' + paid.upi.check.note, supplier_links: 'see owner mode: ' + location.origin + '/genxmall.html#owner' },
        { ref: res.ref, subject: 'GENXMALL order — ' + res.ref + ' — ' + inr(res.total) + ' — ' + v.name + ' — ' + v.pin }); } catch (er) {}
      cart = []; saveCart();
      done('Order placed ✓', `Your order number is <b>${esc(res.ref)}</b> (${inr(res.total)}). We will confirm your payment and dispatch it, usually within 24 hours. ` + (res.linked ? `Follow every step in <a href="account.html#orders" style="color:var(--gx);">My Account</a> — updates arrive in your inbox.` : `Track it any time below with this number and your phone.`), res.ref);
    });
  }
  function done(title, html, ref){
    const { m, close } = modal(`<h3 style="font-size:24px;">${title}</h3><p style="margin-top:10px; font-size:14.5px;">${html}</p>
      <div style="display:flex; gap:10px; flex-wrap:wrap; margin-top:16px;">${ref ? `<a class="btn btn-accent" href="#track" data-tr>Track my order</a>` : ''}<a class="btn" style="background:#1f9d55; border-color:#1f9d55; color:#fff;" target="_blank" rel="noopener" href="${wa(ref ? `Hi, I placed GenXMall order ${ref}.` : 'Hi, I had a problem placing a GenXMall order.')}">WhatsApp us</a></div>`, true);
    const t = m.querySelector('[data-tr]'); if (t) t.addEventListener('click', () => { close(); document.querySelector('#trackForm [name=ref]').value = ref; });
  }

  // ---------- track my order
  const STEPS = { pending:'Payment being checked', paid:'Payment confirmed', ordered:'Placed with our supplier', shipped:'Shipped', delivered:'Delivered', received:'You confirmed delivery', cancelled:'Cancelled', refunded:'Refunded' };
  function showOrder(o, phone){
    $('trackOut').innerHTML = `<div style="margin-top:16px;"><b>${esc(o.ref)}</b> · ${inr(o.total)} · <span style="color:var(--gx);">${esc(STEPS[o.status] || o.status)}</span>
      <div class="gx-meta" style="margin-top:4px;">${o.items.map(i => `${i.qty} × ${esc(i.title)}`).join(' · ')}</div>
      ${o.tracking ? `<p style="margin-top:8px; font-size:13.5px;">Courier tracking: ${/^https?:\/\//.test(o.tracking) ? `<a href="${esc(o.tracking)}" target="_blank" rel="noopener" style="color:var(--gx);">${esc(o.tracking)}</a>` : esc(o.tracking)}</p>` : ''}
      <ul class="gx-tl">${o.history.slice().reverse().map(h => `<li>${esc(h.note)}<small>${new Date(h.at).toLocaleString('en-IN', { timeZone:'Asia/Kolkata', dateStyle:'medium', timeStyle:'short' })}</small></li>`).join('')}</ul>
      ${o.status === 'shipped' || o.status === 'delivered' ? `<button type="button" class="btn btn-accent" id="gotIt" style="margin-top:12px;">I have received my parcel</button>` : ''}</div>`;
    const g = $('gotIt'); if (g) g.onclick = async () => { g.disabled = true; try { const j = await post({ action:'received', ref: o.ref, phone }); showOrder(j.order, phone); } catch (er) { $('trackMsg').textContent = why(er); g.disabled = false; } };
  }
  $('trackForm').addEventListener('submit', async (e) => {
    e.preventDefault(); const f = e.target, ref = f.ref.value.trim().toUpperCase(), phone = f.phone.value.trim();
    $('trackMsg').textContent = 'Looking…'; $('trackOut').innerHTML = '';
    try { const j = await post({ action:'track', ref, phone }); $('trackMsg').textContent = ''; showOrder(j.order, phone); } catch (er) { $('trackMsg').textContent = why(er); }
  });

  // ---------- owner panel
  let key = store.get(LS_KEY), otab = 'orders', editing = null;
  const opost = (b) => post({ ...b, key });
  async function owner(){
    $('ownPanel').hidden = !key; $('ownLink').textContent = key ? 'Leave owner mode' : 'Owner';
    if (!key) return;
    document.querySelectorAll('[data-otab]').forEach(b => b.setAttribute('aria-pressed', b.dataset.otab === otab));
    try {
      if (otab === 'orders') ownOrders((await opost({ action:'owner-orders' })).orders);
      else if (otab === 'products') ownProducts((await opost({ action:'owner-products' })).products);
      else productForm(editing);
    } catch (er) { if (er.reason === 'wrong-key') { key = ''; store.set(LS_KEY, ''); owner(); } else $('ownBody').innerHTML = `<p>${esc(why(er))}</p>`; }
  }
  document.addEventListener('click', (e) => { const t = e.target.closest('[data-otab]'); if (!t) return; otab = t.dataset.otab; if (otab === 'add') editing = null; owner(); });
  const FL = { green:'🟢', orange:'🟠', red:'🔴' };
  const supplierMsg = (o) => `New order — please ship directly to my customer (no invoice or prices in the parcel, please):\n\n${o.items.map(i => `• ${i.qty} × ${i.title}\n  ${i.supplierUrl}`).join('\n')}\n\nShip to:\n${o.customer.name}\n${o.customer.phone}\n${o.customer.address}${o.customer.landmark ? '\nLandmark: ' + o.customer.landmark : ''}\n${o.customer.city}, ${o.customer.state} – ${o.customer.pin}\n\nPlease share the tracking number once dispatched. Order ref ${o.ref}.`;
  function ownOrders(list){
    const due = list.filter(o => ['pending','paid','ordered'].includes(o.status)).length;
    $('ownBody').innerHTML = `<p style="margin-top:12px; color:var(--ivory-dim); font-size:13.5px;">${list.length} order(s) · ${due} need action</p>` + (list.length ? list.map(o => `<div class="gx-own" data-o="${o.id}">
      <div style="display:flex; justify-content:space-between; gap:10px; flex-wrap:wrap;"><b>${esc(o.ref)} · ${inr(o.total)} <span style="color:var(--ivory-dim); font-weight:400;">(cost ${inr(o.cost)} · profit ${inr(o.total - o.cost)})</span></b><span style="color:var(--gx);">${esc(STEPS[o.status] || o.status)}</span></div>
      <div style="margin-top:6px;">${o.items.map(i => `${i.qty} × ${esc(i.title)} — ${inr(i.price)} (cost ${inr(i.cost)}) · <a href="${esc(i.supplierUrl)}" target="_blank" rel="noopener" style="color:var(--gold);">${esc(i.supplier || 'supplier')} ↗</a> · ${esc(i.deliveryDays)}`).join('<br>')}</div>
      <pre>${esc(o.customer.name)} · ${esc(o.customer.phone)}${o.customer.email ? ' · ' + esc(o.customer.email) : ''}\n${esc(o.customer.address)}${o.customer.landmark ? ', ' + esc(o.customer.landmark) : ''}\n${esc(o.customer.city)}, ${esc(o.customer.state)} – ${esc(o.customer.pin)}${o.customer.note ? '\nNote: ' + esc(o.customer.note) : ''}</pre>
      <div style="margin-top:6px;">UPI ${FL[o.upi.check.flag] || '🟠'} UTR <b>${esc(o.upi.utr)}</b> · ${esc(o.upi.app)} → ${esc(o.upi.paidTo)} · ${esc(o.upi.check.note || '')} · ${new Date(o.at).toLocaleString('en-IN', { timeZone:'Asia/Kolkata' })}</div>
      ${o.supplierOrder ? `<div style="margin-top:4px;">Supplier order: ${esc(o.supplierOrder)}</div>` : ''}${o.tracking ? `<div style="margin-top:4px;">Tracking: ${esc(o.tracking)}</div>` : ''}
      <div class="ac"><button type="button" data-oa="shot">View screenshot</button><button type="button" data-oa="copy">Copy order for supplier</button><a target="_blank" rel="noopener" href="https://wa.me/${esc(o.customer.phone.replace(/^(\d{10})$/, '91$1'))}">WhatsApp customer</a>
        ${o.status === 'pending' ? '<button type="button" data-st="paid">✅ Payment received</button>' : ''}
        ${['paid','pending'].includes(o.status) ? '<button type="button" data-st="ordered">📦 Placed with supplier</button>' : ''}
        ${['ordered','paid'].includes(o.status) ? '<button type="button" data-st="shipped">🚚 Shipped (add tracking)</button>' : ''}
        ${o.status === 'shipped' ? '<button type="button" data-st="delivered">🏠 Delivered</button>' : ''}
        ${['pending','paid','ordered'].includes(o.status) ? '<button type="button" data-st="cancelled">Cancel</button>' : ''}
        ${o.status === 'cancelled' ? '<button type="button" data-st="refunded">Refund sent</button>' : ''}</div><div data-shot></div></div>`).join('') : '<p style="color:var(--ivory-dim);">No orders yet.</p>');
    $('ownBody').onclick = async (e) => {
      const box = e.target.closest('[data-o]'); if (!box) return; const id = box.dataset.o, o = list.find(x => x.id === id);
      const a = e.target.closest('[data-oa]'), s = e.target.closest('[data-st]');
      if (a && a.dataset.oa === 'copy') { try { await navigator.clipboard.writeText(supplierMsg(o)); a.textContent = 'Copied ✓'; } catch (er) { prompt('Copy this for the supplier:', supplierMsg(o)); } return; }
      if (a && a.dataset.oa === 'shot') { const j = await opost({ action:'shot', id }); box.querySelector('[data-shot]').innerHTML = j.shot ? `<img src="data:image/jpeg;base64,${j.shot}" alt="Payment screenshot" style="max-width:100%; max-height:520px; margin-top:10px; border-radius:8px;">` : '<p>No screenshot.</p>'; return; }
      if (!s) return;
      const body = { action:'status', id, status: s.dataset.st };
      if (s.dataset.st === 'ordered') { const x = prompt('Supplier order number (optional):', o.supplierOrder || ''); if (x === null) return; body.supplierOrder = x; }
      if (s.dataset.st === 'shipped') { const x = prompt('Courier tracking number or link (shown to the customer):', o.tracking || ''); if (x === null) return; body.tracking = x; }
      if (s.dataset.st === 'cancelled' && !confirm('Cancel this order? Remember to refund the customer.')) return;
      s.disabled = true; try { await opost(body); owner(); } catch (er) { alert(why(er)); s.disabled = false; }
    };
  }
  function ownProducts(list){
    $('ownBody').innerHTML = `<p style="margin-top:12px; color:var(--ivory-dim); font-size:13.5px;">${list.length} product(s) · ${list.filter(p => p.active).length} live</p>` + (list.length ? list.map(p => `<div class="gx-own" data-pid="${p.id}" style="display:grid; grid-template-columns:70px 1fr; gap:12px;">
      <img src="${img(p.id, 0)}" alt="" style="width:70px; height:70px; object-fit:cover; border-radius:8px; background:#fff;">
      <div><b>${esc(p.title)}</b> ${p.active ? '' : '<span style="color:var(--shop);">(hidden)</span>'} ${p.stock ? '' : '<span style="color:var(--shop);">(out of stock)</span>'}
        <div class="gx-meta" style="margin-top:4px;">${esc(catName(p.category))} · ${p.options ? `${esc(p.options.label)}: ${p.options.choices.map(c => `${esc(c.name)} ${inr(c.price)} (cost ${inr(c.cost)})`).join(' · ')}` : `cost ${inr(p.cost)}${p.mult ? ' × ' + p.mult : ''} = <b style="color:var(--gold);">${inr(p.price)}</b> · profit ${inr(p.price - p.cost)}`} · ${esc(p.source)} · ${esc(p.deliveryDays)}</div>
        <div class="ac"><button type="button" data-pa="edit">Edit</button><a href="${esc(p.supplierUrl)}" target="_blank" rel="noopener">Supplier ↗</a><a href="#p-${p.id}" data-pa="view">View in shop</a><button type="button" data-pa="del">Delete</button></div></div></div>`).join('') : '<p style="color:var(--ivory-dim);">No products yet. Use “+ Add product”.</p>');
    $('ownBody').onclick = async (e) => {
      const box = e.target.closest('[data-pid]'), a = e.target.closest('[data-pa]'); if (!box || !a) return; const p = list.find(x => x.id === box.dataset.pid);
      if (a.dataset.pa === 'edit') { editing = p; otab = 'add'; owner(); return; }
      if (a.dataset.pa === 'view') { const pp = products.find(x => x.id === p.id); if (pp) { e.preventDefault(); productModal(pp); } return; }
      if (a.dataset.pa === 'del' && confirm('Delete this product from GenXMall?')) { await opost({ action:'product-delete', id: p.id }); load(); owner(); }
    };
  }
  const toJpeg = (file) => new Promise((res, rej) => {   // product photos: max 1000 px, under ~430 KB of base64
    const im = new Image(), url = URL.createObjectURL(file);
    im.onload = () => { const sc = Math.min(1, 1000 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * sc); c.height = Math.round(im.height * sc);
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      let q = 0.85, out = c.toDataURL('image/jpeg', q); while (out.length > 440000 && q > 0.35) { q -= 0.1; out = c.toDataURL('image/jpeg', q); } res(out); };
    im.onerror = () => { URL.revokeObjectURL(url); rej(Object.assign(new Error('image'), { reason:'image' })); }; im.src = url;
  });
  function productForm(p){
    p = p || { mult: 5, active: true, stock: true, highlights: [] };
    $('ownBody').innerHTML = `<form class="gx-own gx-pf" novalidate>
      <div class="eyebrow">${p.id ? 'Edit product' : 'Add a product'}</div>
      <label>Product name *<input name="title" maxlength="90" value="${esc(p.title || '')}"></label>
      <div class="gx-2"><label>Category *<select name="category"><option value="">Choose…</option>${CATS.slice(1).map(c => `<option value="${c[0]}"${p.category === c[0] ? ' selected' : ''}>${esc(c[1])}</option>`).join('')}</select></label>
        <label>Supplier source *<select name="source"><option value="">Choose…</option>${[['indiamart','IndiaMart (India)'],['other-india','Other Indian supplier'],['alibaba','Alibaba (imported)'],['other-abroad','Other overseas supplier']].map(s => `<option value="${s[0]}"${p.source === s[0] ? ' selected' : ''}>${s[1]}</option>`).join('')}</select></label></div>
      <div class="gx-2"><label>Supplier name<input name="supplier" maxlength="80" value="${esc(p.supplier || '')}"></label><label>Supplier product link * (never shown to customers)<input name="supplierUrl" maxlength="400" placeholder="https://…" value="${esc(p.supplierUrl || '')}"></label></div>
      <div class="gx-2"><label>Your cost per piece, delivered to customer (₹) *<input name="cost" type="number" min="1" value="${esc(p.cost || '')}"></label>
        <label>Markup: <b data-mv>${p.mult || 5}x</b><input name="mult" type="range" min="5" max="10" step="0.5" value="${p.mult || 5}"></label></div>
      <label>Or a fixed customer price (₹) — overrides the markup<input name="price" type="number" min="1" value="${esc(!p.mult && !p.options && p.price ? p.price : '')}"></label>
      <div class="gx-2"><label>Options name (e.g. Ring size)<input name="optLabel" maxlength="30" value="${esc(p.options ? p.options.label : '')}"></label>
        <label>Options — one per line: name | price | cost<textarea name="optLines" rows="3" placeholder="6 | 3499 | 2215">${esc(p.options ? p.options.choices.map(c => `${c.name} | ${c.price} | ${c.cost}`).join('\n') : '')}</textarea></label></div>
      <div data-price style="font-size:14px;"></div>
      <div class="gx-2"><label>Country of origin * (required by law)<input name="origin" maxlength="40" placeholder="India / China / …" value="${esc(p.origin || '')}"></label><label>Delivery time (blank = automatic)<input name="deliveryDays" maxlength="20" placeholder="3–7 days or 15–30 days" value="${esc(p.deliveryDays || '')}"></label></div>
      <label>Highlights (one per line, up to 6)<textarea name="highlights" rows="4">${esc((p.highlights || []).join('\n'))}</textarea></label>
      <label>Description<textarea name="description" rows="5" maxlength="2000">${esc(p.description || '')}</textarea></label>
      <label>Photos ${p.id ? '(choose new ones only to replace all)' : '*'} — up to 6. Use the supplier's photos only if they allow it, or your own.<input name="photos" type="file" accept="image/*" multiple></label>
      <div style="display:flex; gap:16px; flex-wrap:wrap; font-size:13.5px;"><label style="display:flex; gap:6px; align-items:center;"><input type="checkbox" name="active" style="width:auto;"${p.active ? ' checked' : ''}> Live in the shop</label><label style="display:flex; gap:6px; align-items:center;"><input type="checkbox" name="stock" style="width:auto;"${p.stock !== false ? ' checked' : ''}> In stock</label></div>
      <div style="display:flex; gap:10px; align-items:center;"><button class="btn btn-accent" type="submit">${p.id ? 'Save changes' : 'Add to GenXMall'}</button><span data-m style="font-size:13px; color:var(--shop);"></span></div></form>`;
    const f = $('ownBody').querySelector('form');
    const price = () => { const c = Number(f.cost.value), m = Number(f.mult.value), fx = Number(f.price.value); f.querySelector('[data-mv]').textContent = m + 'x'; if (c && fx) { f.querySelector('[data-price]').innerHTML = `Customer price <b style="color:var(--gold); font-size:18px;">${inr(fx)}</b> · your profit ${inr(fx - c)} per piece`; return; } if (!c) { f.querySelector('[data-price]').textContent = ''; return; } const pr = Math.ceil((Math.ceil(c * m) + 1) / 10) * 10 - 1; f.querySelector('[data-price]').innerHTML = `Customer price <b style="color:var(--gold); font-size:18px;">${inr(pr)}</b> · your profit ${inr(pr - c)} per piece`; };
    f.cost.addEventListener('input', price); f.mult.addEventListener('input', price); f.price.addEventListener('input', price); price();
    $('ownBody').onclick = null;
    f.addEventListener('submit', async (e) => {
      e.preventDefault(); const msg = f.querySelector('[data-m]'); msg.textContent = 'Saving…';
      try {
        const files = [...f.photos.files].slice(0, 6), images = [];
        for (const x of files) images.push((await toJpeg(x)).split(',')[1]);
        const prod = { id: p.id, title: f.title.value, category: f.category.value, source: f.source.value, supplier: f.supplier.value, supplierUrl: f.supplierUrl.value.trim(), cost: f.cost.value, mult: f.mult.value, price: f.price.value,
          options: f.optLines.value.trim() ? { label: f.optLabel.value, choices: f.optLines.value.split('\n').map(x => x.split('|').map(y => y.trim())).filter(a => a[0]).map(a => ({ name: a[0], price: a[1], cost: a[2] })) } : null,
          origin: f.origin.value, deliveryDays: f.deliveryDays.value, highlights: f.highlights.value.split('\n'), description: f.description.value, active: f.active.checked, stock: f.stock.checked };
        await opost({ action:'product-save', product: prod, images: images.length ? images : undefined });
        msg.textContent = 'Saved ✓'; editing = null; otab = 'products'; load(); owner();
      } catch (er) { msg.textContent = why(er); }
    });
  }
  $('ownLink').addEventListener('click', () => { if (key) { key = ''; store.set(LS_KEY, ''); owner(); return; } $('ownLogin').hidden = !$('ownLogin').hidden; if (!$('ownLogin').hidden) $('ownPass').focus(); });
  $('ownLogin').addEventListener('submit', async (e) => { e.preventDefault(); const k = $('ownPass').value.trim(), m = $('ownLoginMsg'); m.textContent = 'Checking…';
    try { await post({ action:'check', key: k }); key = k; store.set(LS_KEY, k); $('ownPass').value = ''; $('ownLogin').hidden = true; m.textContent = ''; owner(); } catch (er) { m.textContent = why(er); } });
  if (location.hash === '#owner' && !key) $('ownLogin').hidden = false;

  load(); owner();
})();
