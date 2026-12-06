// ShopIndia item page: shopindia-item.html?id=<id> — a Sponsored item from js/shop-data.js or an approved visitor item from /api/market.
(function(){
  const S = window.SHOPINDIA, API = '/api/market', root = document.getElementById('item');
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  const id = new URLSearchParams(location.search).get('id') || '';
  const wa = (num, text) => 'https://wa.me/' + String(num).replace(/\D/g, '').replace(/^(\d{10})$/, '91$1') + '?text=' + encodeURIComponent(text);
  const date = (t) => new Date(t).toLocaleDateString('en-IN', { day:'numeric', month:'long', year:'numeric' });

  function fromApi(it){
    const photos = Array.from({ length: it.images || 0 }, (_, n) => ({ src: API + '?img=' + it.id + '&n=' + n, alt: it.title + ', photo ' + (n + 1) }));
    const c = S.cat(it.category);
    return { ...it, photos, subtitle: c.name + ' · ' + it.condition + ' · ' + it.city,
      facts: [['Category', c.name], ['Condition', it.condition], ['City', it.city], ['Posted', date(it.approvedAt || it.postedAt)], ['Seller', it.name], ['Listing ID', it.id]],
      contact: it.phone ? { wa: it.phone, phone: it.phone, name: it.name } : { wa: S.OWNER_WA, phone: S.OWNER_PHONE, name: 'ShopIndia (we pass your message to the seller)', relay: true } };
  }

  function render(it){
    const c = S.cat(it.category), sold = it.status === 'sold';
    document.title = it.title + ' — ' + S.inr(it.price) + ' · ShopIndia';
    const md = document.querySelector('meta[name="description"]'); if (md) md.setAttribute('content', `${it.title} for sale on ShopIndia: ${S.inr(it.price)}, ${it.city}.`);
    const crumb = document.getElementById('itCat'); crumb.textContent = c.name; crumb.href = 'shopindia.html?cat=' + c.id + '#browse';
    const rep = it.representative, first = it.photos[0];
    const credit = (p) => rep ? `Representative image — not the actual item${p.credit ? ' · Photo: ' + p.credit : ''}` : '';
    const thumbs = it.photos.map((p, i) => `<button type="button" data-src="${esc(p.src)}" data-alt="${esc(p.alt || it.title)}" data-credit="${esc(credit(p))}" aria-label="Show photo ${i + 1}"${i === 0 ? ' aria-pressed="true"' : ''}><img src="${esc(p.src)}" alt="" loading="lazy" referrerpolicy="no-referrer"></button>`).join('')
      + (it.video ? '<button type="button" class="vid" data-video aria-label="Play the video">▶ Video</button>' : '');
    const msg = `Hi, I'm interested in "${it.title}" (${S.inr(it.price)}) on ShopIndia: ${location.href}`;
    const k = it.contact;
    root.innerHTML = `
    <div class="ls">
      <div class="reveal in" data-gallery>
        ${first ? `<div class="ls-wrap"><img class="ls-main${it.containPhotos ? ' contain' : ''}" src="${esc(first.src)}" alt="${esc(first.alt || it.title)}" referrerpolicy="no-referrer">${rep ? `<div class="ls-credit">${esc(credit(first))}</div>` : ''}</div>
          ${it.photos.length > 1 || it.video ? `<div class="ls-thumbs">${thumbs}</div>` : ''}`
          : `<div class="ls-main" style="display:flex;align-items:center;justify-content:center;font-size:80px;">${c.icon}</div>`}
        ${it.video ? `<video class="ls-video" src="${esc(it.video.src)}" poster="${esc(it.video.poster || '')}" controls playsinline preload="none" aria-label="${esc(it.video.label || 'Video')}"></video>` : ''}
        ${rep ? '<p style="font-size:12px; color:var(--ivory-dim); margin-top:10px;">Photos of the same model, for reference. Ask the seller for photos or a video of the actual item.</p>' : ''}
      </div>
      <div class="reveal in">
        <span class="ls-badge"${sold ? ' style="background:#5b5f6b"' : ''}>${sold ? 'Sold' : 'For sale'}</span>${it.sponsored ? ' <span class="ls-badge" style="background:var(--gold); color:#0b0b10;">Sponsored</span>' : ''}
        <h1 style="font-size:clamp(26px,3vw,38px); margin-top:12px;">${esc(it.title)}</h1>
        <div class="ls-sub">${esc(it.subtitle || '')}</div>
        <div class="ls-price">${S.inr(it.price)}<small>asking price</small></div>
        <div class="ls-facts">${it.facts.map(([a, b]) => `<div><b>${esc(a)}</b><span>${esc(b)}</span></div>`).join('')}</div>
        ${it.note ? `<div class="ls-note"><h4>Owner's note</h4><ul>${it.note.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
        ${!sold ? `<div class="ls-cta">
          <a class="btn btn-accent" href="${wa(k.wa, msg)}" target="_blank" rel="noopener">WhatsApp ${k.relay ? 'ShopIndia' : 'the seller'}</a>
          <a class="btn" href="tel:${esc(String(k.phone).replace(/[^\d+]/g, ''))}">Call ${esc(k.phone)}</a>
          <a class="btn" href="#qa">Ask a question</a>
        </div>
        <p style="font-size:12px; color:var(--ivory-dim); margin-top:10px;">Seller: ${esc(k.name)}. Meet in a public place, check the item before paying, and never pay in advance to a stranger.</p>` : '<p style="margin-top:16px; color:var(--ivory-dim);">This item has been sold.</p>'}
      </div>
    </div>
    ${it.description ? `<div class="card reveal in" style="padding:24px 28px; margin-top:30px;"><div class="eyebrow">Description</div><div style="white-space:pre-wrap; margin-top:10px; font-size:15.5px; line-height:1.7;">${esc(it.description)}</div></div>` : ''}
    ${it.specs ? `<div class="card reveal in" style="padding:26px 30px; margin-top:30px;"><div class="eyebrow">${esc(it.specsTitle || 'Specifications')}</div><div class="spec-cols">
      ${it.specs.map(([g, rows]) => `<table class="spec-tbl"><tbody><tr><th colspan="2">${esc(g)}</th></tr>${rows.map(([a, b]) => `<tr><td>${esc(a)}</td><td>${esc(b)}</td></tr>`).join('')}</tbody></table>`).join('')}
      </div>${it.specNote ? `<p style="font-size:12.5px; color:var(--ivory-dim); margin-top:16px;">${esc(it.specNote)}</p>` : ''}</div>` : ''}
    <div class="qa" id="qa" data-qa="${esc(it.id)}" data-title="${esc(it.title)}" style="margin-top:40px;">
      <div class="eyebrow">Questions, comments &amp; enquiries</div>
      <h3 style="font-size:clamp(24px,3vw,32px); margin-top:10px;">Interested? Leave a message</h3>
      <p style="color:var(--ivory-dim); font-size:14.5px; margin-top:8px;">Your name and comment appear here for everyone. Your phone number and email are <b>private</b>: they go only to ShopIndia, and are passed to the seller so they can contact you.</p>
      <form class="qa-form qa-main card" novalidate style="padding:20px;">
        <div class="qa-2">
          <input name="name" maxlength="50" placeholder="Your name *" autocomplete="name" aria-label="Your name">
          <input name="phone" type="tel" maxlength="20" placeholder="Phone / WhatsApp (private)" autocomplete="tel" aria-label="Phone or WhatsApp number, private">
          <input name="email" type="email" maxlength="120" placeholder="Email (private, optional)" autocomplete="email" aria-label="Email, private">
        </div>
        <textarea name="text" maxlength="1000" placeholder="Your question or offer" aria-label="Your comment"></textarea>
        <input name="website" class="hp-field" tabindex="-1" autocomplete="off" aria-hidden="true">
        <div style="display:flex; gap:12px; align-items:center; flex-wrap:wrap;"><button class="btn btn-accent" type="submit">Post</button><span class="qa-msg" role="status"></span></div>
      </form>
      <div class="qa-list" aria-live="polite" style="margin-top:22px;"></div>
      <form class="card qa-login" hidden novalidate style="margin-top:18px; padding:18px;">
        <div class="eyebrow">Owner sign in</div>
        <input class="qa-pass" type="password" autocomplete="current-password" placeholder="Owner password" aria-label="Owner password" style="margin-top:10px;">
        <div style="display:flex; gap:10px; align-items:center; margin-top:10px;"><button class="btn btn-accent" type="submit">Enter owner mode</button><span class="qa-msg qa-login-msg"></span></div>
      </form>
      <div style="text-align:center; margin-top:22px;"><button type="button" class="qa-owner-link" style="background:none; border:none; color:var(--ivory-dim); text-decoration:underline; cursor:pointer; font-size:12px;">Owner</button>
        · <a href="${wa(S.OWNER_WA, 'Report this ShopIndia listing: ' + location.href)}" target="_blank" rel="noopener" style="color:var(--ivory-dim); font-size:12px;">Report this listing</a></div>
    </div>`;
    window.VSListing.init(root);
  }

  const more = (excludeId, catId) => {
    const pool = S.SPONSORED.filter(i => i.id !== excludeId);
    pool.sort((a, b) => (b.category === catId) - (a.category === catId));
    document.getElementById('more').innerHTML = pool.slice(0, 4).map(i => `<a class="sh-card" href="shopindia-item.html?id=${encodeURIComponent(i.id)}"><div class="ph"><img src="${esc(i.photos[0].src)}" alt="" loading="lazy" referrerpolicy="no-referrer"${i.containPhotos ? ' class="contain"' : ''} onerror="this.style.visibility='hidden'"><span class="sh-badge">Sponsored</span></div><div class="bd"><div class="pr">${S.inr(i.price)}</div><div class="ti">${esc(i.title)}</div><div class="mt">${esc(i.city)} · ${esc(S.cat(i.category).name)}</div></div></a>`).join('');
  };

  (async () => {
    let it = S.SPONSORED.find(x => x.id === id);
    if (!it && /^[a-z0-9]{10}$/.test(id)) {
      try { const r = await fetch(API + '?id=' + id); const j = await r.json(); if (j.ok) it = fromApi(j.item); } catch (e) {}
    }
    if (!it) { root.innerHTML = '<div class="sh-empty">This listing is not available. It may have been sold or removed. <a href="shopindia.html#browse" style="color:var(--shop);">Browse ShopIndia →</a></div>'; more('', ''); return; }
    render(it); more(it.id, it.category);
    if (location.hash === '#qa') setTimeout(() => document.getElementById('qa').scrollIntoView(), 300);
  })();
})();
