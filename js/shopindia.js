// ShopIndia marketplace home: categories, Sponsored row, search + filters, sell form (with photo upload), owner moderation.
(function(){
  const S = window.SHOPINDIA, API = '/api/market', LS_KEY = 'vs_wisdom_owner';
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  const store = { get(k){ try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }, set(k, v){ try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch (e) {} } };
  let key = store.get(LS_KEY), items = [];

  // links shared before the marketplace (shopindia.html#skoda-superb etc.) go to the item page
  const OLD = { '#skoda-superb': 'skoda-superb-2nd-gen-mumbai', '#qa': 'skoda-superb-2nd-gen-mumbai', '#benelli-tnt-600i-2015': 'benelli-tnt-600i-2015', '#bose-321-gs-series-2': 'bose-321-gs-series-2' };
  const h = location.hash.replace(/-qa$/, '');
  if (OLD[h] || OLD[location.hash]) { location.replace('shopindia-item.html?id=' + (OLD[h] || OLD[location.hash])); return; }

  const ago = (t) => { const d = Math.floor((Date.now() - t) / 864e5); return d <= 0 ? 'today' : d === 1 ? 'yesterday' : d < 30 ? d + ' days ago' : new Date(t).toLocaleDateString('en-IN', { day:'numeric', month:'short' }); };
  const norm = (it) => it.sponsored && it.photos ? it : {   // visitor/owner items from the API -> same shape as SPONSORED
    ...it, postedTs: it.approvedAt || it.postedAt,
    photos: Array.from({ length: it.images || 0 }, (_, n) => ({ src: API + '?img=' + it.id + '&n=' + n, alt: it.title })),
  };
  const ts = (it) => it.postedTs || (it.postedAt ? Date.parse(it.postedAt) : 0);
  const card = (it) => {
    const c = S.cat(it.category), p = it.photos && it.photos[0];
    return `<a class="sh-card" href="shopindia-item.html?id=${encodeURIComponent(it.id)}">
      <div class="ph">${p ? `<img src="${esc(p.src)}" alt="" loading="lazy" referrerpolicy="no-referrer"${it.containPhotos ? ' class="contain"' : ''} onerror="this.remove()">` : ''}<div class="noimg" style="z-index:0">${c.icon}</div>
        ${it.sponsored ? '<span class="sh-badge">Sponsored</span>' : ''}${it.status === 'sold' ? '<span class="sh-badge sold">Sold</span>' : ''}</div>
      <div class="bd"><div class="pr">${S.inr(it.price)}</div><div class="ti">${esc(it.title)}</div><div class="mt">${esc(it.city)} · ${esc(c.name)} · ${ago(ts(it))}</div></div>
    </a>`;
  };
  // image sits above the emoji placeholder
  const css = document.createElement('style'); css.textContent = '.sh-card .ph img{position:relative;z-index:1}'; document.head.appendChild(css);

  // ---- filters
  const F = { q: $('shQ'), city: $('shCity'), cat: $('fCat'), cond: $('fCond'), min: $('fMin'), max: $('fMax'), sort: $('fSort') };
  S.CATEGORIES.forEach(c => F.cat.insertAdjacentHTML('beforeend', `<option value="${c.id}">${esc(c.name)}</option>`));
  S.CONDITIONS.forEach(c => F.cond.insertAdjacentHTML('beforeend', `<option>${esc(c)}</option>`));
  const qs = new URLSearchParams(location.search);
  if (qs.get('q')) F.q.value = qs.get('q'); if (qs.get('city')) F.city.value = qs.get('city'); if (qs.get('cat')) F.cat.value = qs.get('cat');

  function render(){
    const all = items;
    // categories with counts
    $('shCats').innerHTML = S.CATEGORIES.map(c => { const n = all.filter(i => i.category === c.id && i.status !== 'sold').length;
      return `<button type="button" class="sh-cat" data-cat="${c.id}" aria-pressed="${F.cat.value === c.id}"><span class="i" aria-hidden="true">${c.icon}</span><span class="n">${esc(c.name)}</span><span class="c">${n} ${n === 1 ? 'item' : 'items'}</span></button>`; }).join('');
    const sp = all.filter(i => i.sponsored && i.status !== 'sold');
    $('sponsored').hidden = !sp.length;
    $('shSponsored').innerHTML = sp.map(card).join('');
    // results
    const q = F.q.value.trim().toLowerCase(), city = F.city.value.trim().toLowerCase(), min = Number(F.min.value) || 0, max = Number(F.max.value) || Infinity;
    let r = all.filter(i => (!F.cat.value || i.category === F.cat.value) && (!F.cond.value || i.condition === F.cond.value) && i.price >= min && i.price <= max
      && (!city || String(i.city).toLowerCase().includes(city))
      && (!q || q.split(/\s+/).every(w => (i.title + ' ' + (i.subtitle || '') + ' ' + (i.description || '') + ' ' + S.cat(i.category).name).toLowerCase().includes(w))));
    const sold = (i) => i.status === 'sold' ? 1 : 0;
    r.sort((a, b) => sold(a) - sold(b) || (F.sort.value === 'low' ? a.price - b.price : F.sort.value === 'high' ? b.price - a.price : (b.sponsored ? 1 : 0) - (a.sponsored ? 1 : 0) || ts(b) - ts(a)));
    const filtered = q || city || F.cat.value || F.cond.value || F.min.value || F.max.value;
    $('shCount').textContent = r.length + (r.length === 1 ? ' listing' : ' listings') + (F.cat.value ? ' in ' + S.cat(F.cat.value).name : '') + (q ? ` matching “${F.q.value.trim()}”` : '') + (city ? ' in ' + F.city.value.trim() : '');
    $('shGrid').innerHTML = r.length ? r.map(card).join('') : `<div class="sh-empty" style="grid-column:1/-1;">Nothing here yet${filtered ? ' for these filters' : ''}. <a href="#sell" style="color:var(--shop);">Be the first to sell one →</a></div>`;
  }
  ['change', 'input'].forEach(ev => [F.cat, F.cond, F.min, F.max, F.sort].forEach(el => el.addEventListener(ev, render)));
  $('shSearch').addEventListener('submit', (e) => { e.preventDefault(); render(); $('browse').scrollIntoView({ behavior:'smooth' }); });
  $('shCats').addEventListener('click', (e) => { const b = e.target.closest('[data-cat]'); if (!b) return; F.cat.value = F.cat.value === b.dataset.cat ? '' : b.dataset.cat; render(); $('browse').scrollIntoView({ behavior:'smooth' }); });

  // ---- Top Brands (paid placement, top-brands.html): this month's top 3 of the chosen category, or each category's #1
  let topBrands = null;
  async function loadTop(){ try { const r = await (await fetch('/api/bids?live=1')).json(); if (r.ok) { topBrands = r; drawTop(); } } catch (e) {} }
  function drawTop(){
    if (!topBrands) return; const c = F.cat.value;
    const L = c ? (topBrands.top[c] || []).map(b => ({ ...b, cat: c })) : S.CATEGORIES.flatMap(k => (topBrands.top[k.id] || []).slice(0, 1).map(b => ({ ...b, cat: k.id })));
    $('topbrands').hidden = !L.length;
    $('shTop').innerHTML = L.map(b => `<a class="tb-mini" href="${b.website ? esc(b.website) : 'https://wa.me/' + esc(String(b.phone || '').replace(/\D/g, '').replace(/^(\d{10})$/, '91$1'))}" target="_blank" rel="noopener sponsored"><span class="lab">Sponsored</span><span class="rk">#${b.pos || b.rank + 1}</span>${b.hasLogo ? `<img src="/api/bids?logo=${b.id}&p=${topBrands.period}" alt="">` : `<span class="lg">${S.cat(b.cat).icon}</span>`}<span style="min-width:0;"><b>${esc(b.business)}</b><span class="tg">${esc(S.cat(b.cat).name)}${b.tagline ? ' · ' + esc(b.tagline) : ''}</span></span></a>`).join('');
  }
  [F.cat].forEach(el => el.addEventListener('change', drawTop));
  $('shCats').addEventListener('click', () => setTimeout(drawTop, 0));
  loadTop();

  async function load(){
    let api = [];
    try { const r = await fetch(API + '?list=1&t=' + Math.floor(Date.now() / 30000)); const j = await r.json(); api = (j.items || []).map(norm); } catch (e) {}
    items = S.SPONSORED.map(i => ({ ...i, postedTs: Date.parse(i.postedAt) })).concat(api);
    render();
  }

  // ---- sell form
  const form = $('sellForm'), photos = [];
  S.CATEGORIES.forEach(c => form.elements.category.insertAdjacentHTML('beforeend', `<option value="${c.id}">${esc(c.name)}</option>`));
  S.CONDITIONS.forEach(c => form.elements.condition.insertAdjacentHTML('beforeend', `<option>${esc(c)}</option>`));
  try { form.elements.name.value = store.get('vs_wisdom_name'); } catch (e) {}
  function drawPhotos(){
    $('sellPhotos').innerHTML = photos.map((p, i) => `<div class="sp"><img src="data:image/jpeg;base64,${p}" alt="Photo ${i + 1}"><button type="button" data-rm="${i}" aria-label="Remove photo ${i + 1}">✕</button></div>`).join('')
      + (photos.length < 5 ? `<button type="button" class="sp" id="sellAdd" style="background:none; cursor:pointer; font:inherit;">+ Add photo</button>` : '');
  }
  const compress = (file) => new Promise((res, rej) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => { const M = 1280, s = Math.min(1, M / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      let q = 0.8, out = c.toDataURL('image/jpeg', q); while (out.length > 440000 && q > 0.4) { q -= 0.1; out = c.toDataURL('image/jpeg', q); }
      res(out.split(',')[1]); };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('bad-image')); }; img.src = url;
  });
  $('sellPhotos').addEventListener('click', (e) => { if (e.target.closest('#sellAdd')) $('sellFiles').click(); const rm = e.target.closest('[data-rm]'); if (rm) { photos.splice(+rm.dataset.rm, 1); drawPhotos(); } });
  $('sellFiles').addEventListener('change', async (e) => { for (const f of [...e.target.files].slice(0, 5 - photos.length)) { try { photos.push(await compress(f)); } catch (er) {} } e.target.value = ''; drawPhotos(); });
  drawPhotos();
  const REASONS = { title:'Please add a title (at least 4 characters).', category:'Please choose a category.', price:'Please enter a price in rupees.', condition:'Please choose the condition.', city:'Please add your city.', description:'Please describe the item (at least 15 characters).', name:'Please add your name.', phone:'Please add a phone / WhatsApp number (10 digits or more).', email:'Please check the email address.', agree:'Please tick the box to confirm the ShopIndia rules.', image:'One of the photos could not be used. Please try another photo.', 'too-many-links':'Please remove extra links from the description.', 'slow-down':'You have posted several items today. Please try again tomorrow.', 'storage-not-configured':'Posting is not switched on yet. Please WhatsApp +91 91365 40798.', 'wrong-key':'Owner password is not correct.' };
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); const el = form.elements, msg = $('sellMsg'), btn = $('sellBtn');
    const item = { title: el.title.value, category: el.category.value, condition: el.condition.value, price: el.price.value === '' ? NaN : Number(el.price.value), city: el.city.value, description: el.description.value, name: el.name.value, phone: el.phone.value, email: el.email.value, showPhone: el.showPhone.checked };
    if (!key && !el.agree.checked) { msg.textContent = REASONS.agree; return; }
    btn.disabled = true; msg.textContent = photos.length ? 'Uploading photos…' : 'Sending…';
    try {
      const body = key ? { action:'owner-post', key, item, images: photos } : { action:'submit', item, images: photos, agree: true, website: el.website.value };
      const r = await fetch(API, { method:'POST', headers:{ 'Content-Type':'application/json' }, body: JSON.stringify(body) });
      const j = await r.json().catch(() => ({})); if (!r.ok || !j.ok) throw new Error(j.reason || 'error');
      if (!key) { try { VS.submitRequest('contact', { name: item.name, phone: item.phone, email: item.email, interest: 'ShopIndia — new listing to approve', message: `${item.title}\n${S.inr(item.price)} · ${item.city} · ${S.cat(item.category).name} · ${item.condition}\n\n${item.description}\n\nApprove it in owner mode at the bottom of shopindia.html`, _honey: '' }, { prefix: 'SELL', subject: 'ShopIndia listing to approve — ' + item.title }); } catch (er) {} }
      form.reset(); el.showPhone.checked = true; photos.length = 0; drawPhotos();
      msg.textContent = key ? 'Published as Sponsored.' : 'Thank you! Your listing has been sent for approval. It will appear here once approved, usually within a day.';
      if (key) { load(); loadOwner(); }
    } catch (er) { msg.textContent = REASONS[er.message] || 'Something went wrong. Please try again.'; }
    btn.disabled = false;
  });

  // ---- owner mode
  async function call(body){ const r = await fetch(API, { method:'POST', headers:{ 'Content-Type':'application/json' }, body: JSON.stringify(body) }); const j = await r.json().catch(() => ({})); if (!r.ok || !j.ok) throw new Error(j.reason || 'error'); return j; }
  function ownerUI(){
    $('ownPanel').hidden = !key; $('ownLink').textContent = key ? 'Leave owner mode' : 'Owner';
    $('sellEyebrow').textContent = key ? 'Owner · Sponsored item' : 'Sell on ShopIndia · Free';
    $('sellTitle').textContent = key ? 'Post a Sponsored item' : 'Post your item';
    $('sellBtn').textContent = key ? 'Publish now as Sponsored' : 'Submit for approval';
  }
  async function loadOwner(){
    ownerUI(); if (!key) return;
    try {
      const j = await call({ action:'owner-list', key });
      const L = j.items || [], pend = L.filter(i => i.status === 'pending');
      const row = (i) => `<div class="own-item">
        ${i.images ? `<img src="${API}?img=${i.id}&n=0" alt="">` : `<div class="ni">${S.cat(i.category).icon}</div>`}
        <div><div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;"><span class="own-st ${i.status}">${i.expired ? 'expired' : esc(i.status)}</span>${i.sponsored ? '<span class="own-st">Sponsored</span>' : ''}<b>${esc(i.title)}</b></div>
          <div style="font-size:13px; color:var(--ivory-dim); margin-top:4px;">${S.inr(i.price)} · ${esc(i.city)} · ${esc(S.cat(i.category).name)} · ${esc(i.condition)} · ${i.images} photo${i.images === 1 ? '' : 's'}</div>
          <div style="font-size:13px; margin-top:4px;">${esc(i.name)} · <a href="tel:${esc(i.phone)}">${esc(i.phone)}</a>${i.email ? ' · ' + esc(i.email) : ''}${i.showPhone ? '' : ' · <i>number hidden from buyers</i>'}</div>
          <details style="margin-top:4px; font-size:13px;"><summary style="cursor:pointer; color:var(--ivory-dim);">Description</summary><div style="white-space:pre-wrap; margin-top:6px;">${esc(i.description)}</div></details></div>
        <div class="ac">${i.status === 'pending' ? `<button class="ok" data-act="approve" data-id="${i.id}">Approve</button><button class="no" data-act="reject" data-id="${i.id}">Reject</button>`
          : `${i.status === 'approved' && !i.expired ? `<a href="shopindia-item.html?id=${i.id}" class="btn" style="padding:6px 11px; font-size:11.5px;">View</a><button data-act="sold" data-id="${i.id}">Mark sold</button>` : ''}${i.status === 'sold' ? `<button data-act="unsold" data-id="${i.id}">Not sold</button>` : ''}${i.expired ? `<button class="ok" data-act="renew" data-id="${i.id}">Renew 60 days</button>` : ''}<button data-act="${i.sponsored ? 'unsponsor' : 'sponsor'}" data-id="${i.id}">${i.sponsored ? 'Remove Sponsored' : 'Make Sponsored'}</button><button class="no" data-act="delete" data-id="${i.id}">Delete</button>`}</div>
      </div>`;
      $('ownList').innerHTML = `<p style="font-size:13.5px;"><b>${pend.length}</b> waiting for approval · ${L.length} in total. Your three built-in Sponsored items (Superb, Benelli, Bose) are edited in js/shop-data.js.</p>`
        + (L.length ? pend.concat(L.filter(i => i.status !== 'pending')).map(row).join('') : '<p style="color:var(--ivory-dim);">No visitor listings yet.</p>');
    } catch (er) { if (er.message === 'wrong-key') { key = ''; store.set(LS_KEY, ''); ownerUI(); } else $('ownList').textContent = 'Could not load listings. Please refresh.'; }
  }
  $('ownList').addEventListener('click', async (e) => {
    const b = e.target.closest('button[data-act]'); if (!b) return;
    if ((b.dataset.act === 'delete' || b.dataset.act === 'reject') && !b.dataset.armed) { b.dataset.armed = 1; b.textContent = 'Confirm ' + b.dataset.act; return; }
    b.disabled = true; try { await call({ action: b.dataset.act, key, id: b.dataset.id }); await loadOwner(); load(); } catch (er) { b.textContent = 'Failed, retry'; b.disabled = false; }
  });
  $('ownRefresh').addEventListener('click', loadOwner);
  $('ownLink').addEventListener('click', () => { if (key) { key = ''; store.set(LS_KEY, ''); ownerUI(); return; } $('ownLogin').hidden = !$('ownLogin').hidden; if (!$('ownLogin').hidden) $('ownPass').focus(); });
  $('ownLogin').addEventListener('submit', async (e) => {
    e.preventDefault(); const k = $('ownPass').value.trim(), m = $('ownLoginMsg'); m.textContent = 'Checking…';
    try { await call({ action:'check', key: k }); key = k; store.set(LS_KEY, k); $('ownPass').value = ''; $('ownLogin').hidden = true; m.textContent = ''; loadOwner(); }
    catch (er) { m.textContent = REASONS[er.message] || 'Could not check the password.'; }
  });
  if (location.hash === '#owner' && !key) { $('ownLogin').hidden = false; }
  load(); loadOwner();
})();
