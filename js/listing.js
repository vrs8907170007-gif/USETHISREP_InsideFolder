// ShopIndia listings: photo galleries + public Q&A per listing, with buyers' phone/email private to the owner.
// Markup:  gallery  -> [data-gallery] containing .ls-main (img), .ls-thumbs (buttons with data-src/data-alt/data-credit), optional .ls-video, optional .ls-credit
//          Q&A      -> [data-qa="<listing id>"] containing form.qa-main, .qa-list, form.qa-login (.qa-pass, .qa-login-msg), .qa-owner-link
// Owner mode uses the same password and browser storage as Daily Wisdom (vs_wisdom_owner).
window.VSListing = (function(){
  const API = '/api/listing', LS_KEY = 'vs_wisdom_owner', LS_NAME = 'vs_wisdom_name';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  const store = { get(k){ try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }, set(k, v){ try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch (e) {} } };
  const owner = { key: store.get(LS_KEY), subs: [] };
  const setKey = (k) => { owner.key = k; store.set(LS_KEY, k); owner.subs.forEach(f => f()); };

  function init(scope){
  scope = scope || document;
  // ---- galleries
  scope.querySelectorAll('[data-gallery]').forEach(g => {
    if (g.dataset.bound) return; g.dataset.bound = 1;
    const main = g.querySelector('.ls-main'), thumbs = g.querySelector('.ls-thumbs'), credit = g.querySelector('.ls-credit');
    if (!thumbs) return;
    thumbs.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-video')) { const v = g.querySelector('.ls-video'); if (v) { v.scrollIntoView({ behavior:'smooth', block:'center' }); v.play().catch(() => {}); } return; }
      main.src = b.dataset.src; main.alt = b.dataset.alt || '';
      if (credit) { credit.hidden = !b.dataset.credit; credit.textContent = b.dataset.credit || ''; }
      thumbs.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
    });
    // a representative photo that fails to load is removed rather than shown broken
    g.querySelectorAll('.ls-thumbs img').forEach(im => im.addEventListener('error', () => { const b = im.closest('button'); if (b) b.remove(); }, { once: true }));
    const tried = new Set();
    main.addEventListener('error', () => {
      tried.add(main.getAttribute('src'));
      const next = [...thumbs.querySelectorAll('button[data-src]')].find(b => !tried.has(b.dataset.src));
      if (next) { next.click(); return; }
      const ph = document.createElement('div'); ph.className = 'ls-main'; ph.style.cssText = 'display:flex;align-items:center;justify-content:center;color:var(--ivory-dim);font-size:15px;text-align:center;padding:20px;';
      ph.textContent = 'Photos on request: WhatsApp the owner for photos or a video of the actual item.'; main.replaceWith(ph); if (credit) credit.hidden = true;
    });
  });

  // ---- Q&A, one per listing
  const ago = (t) => { const s = Math.max(1, Math.round((Date.now() - t) / 1000)); if (s < 60) return 'just now'; const m = Math.round(s/60); if (m < 60) return m + ' min ago'; const h = Math.round(m/60); if (h < 24) return h + ' h ago'; const d = Math.round(h/24); return d < 30 ? d + ' d ago' : new Date(t).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' }); };
  async function call(body){
    const r = await fetch(API, { method:'POST', headers:{ 'Content-Type':'application/json' }, body: JSON.stringify(body) });
    let j = {}; try { j = await r.json(); } catch (e) {}
    if (!r.ok || !j.ok) throw new Error(j.reason || ('http-' + r.status));
    return j;
  }
  const REASONS = { 'slow-down':'You are posting very fast. Please wait a minute.', 'too-many-links':'Please include at most one link.', name:'Please add your name.', empty:'Please write your question or comment.', phone:'Please check the phone number (10 digits or more).', email:'Please check the email address.', 'wrong-key':'Owner password is not correct.', 'storage-not-configured':'Comments are not switched on yet. Please WhatsApp the owner.' };
  const why = (e) => REASONS[e.message] || 'Something went wrong. Please try again, or WhatsApp the owner.';

  scope.querySelectorAll('[data-qa]').forEach(root => {
    if (root.dataset.bound) return; root.dataset.bound = 1;
    const LISTING = root.dataset.qa, TITLE = root.dataset.title || LISTING;
    const list = root.querySelector('.qa-list'), form = root.querySelector('form.qa-main'), login = root.querySelector('form.qa-login'), link = root.querySelector('.qa-owner-link');
    let comments = [];
    const cHTML = (c, kids) => {
      const k = owner.key;
      const priv = k && (c.phone || c.email) ? `<div class="qa-pv">Private · ${c.phone ? `<a href="tel:${esc(c.phone.replace(/[^\d+]/g, ''))}">${esc(c.phone)}</a> · <a href="https://wa.me/${esc(c.phone.replace(/\D/g, '').replace(/^(\d{10})$/, '91$1'))}" target="_blank" rel="noopener">WhatsApp</a>` : ''}${c.phone && c.email ? ' · ' : ''}${c.email ? `<a href="mailto:${esc(c.email)}">${esc(c.email)}</a>` : ''}</div>` : '';
      return `<div class="qa-c${c.owner ? ' own' : ''}">
        <div class="qa-h"><b>${esc(c.name)}</b>${c.owner ? '<span class="qa-badge">Owner</span>' : ''}<span class="t">${ago(c.at)}</span>${k ? `<button type="button" class="qa-x" data-del="${esc(c.id)}">Delete</button>` : ''}</div>
        ${priv}<div class="qa-b">${esc(c.text).replace(/\n/g, '<br>')}</div>
        ${!c.parent ? `<button type="button" class="qa-r" data-reply="${esc(c.id)}">Reply</button>` : ''}
        ${kids && kids.length ? `<div class="qa-kids">${kids.map(x => cHTML(x)).join('')}</div>` : ''}
      </div>`;
    };
    const render = () => {
      const top = comments.filter(c => !c.parent);
      list.innerHTML = top.length ? top.map(c => cHTML(c, comments.filter(k => k.parent === c.id))).join('') : '<p style="color:var(--ivory-dim); font-size:14px;">No questions yet. Be the first to ask.</p>';
      link.textContent = owner.key ? 'Leave owner mode' : 'Owner';
      ['name', 'phone', 'email'].forEach(n => { if (form.elements[n]) form.elements[n].hidden = !!owner.key; });
      form.querySelector('button[type=submit]').textContent = owner.key ? 'Post as owner' : 'Post';
    };
    const load = async () => {
      try {
        if (owner.key) { const j = await call({ action:'owner-list', key: owner.key, listing: LISTING }); comments = j.comments || []; }
        else { const r = await fetch(API + '?id=' + encodeURIComponent(LISTING) + '&t=' + Date.now(), { cache:'no-store' }); const j = await r.json(); comments = j.comments || []; }
      } catch (e) { if (e.message === 'wrong-key') { setKey(''); return; } comments = []; }
      render();
    };
    owner.subs.push(load);
    const notify = (f) => {
      try { if (window.VS && VS.submitRequest) VS.submitRequest('contact', { name: f.name, email: f.email, phone: f.phone, interest: TITLE + ' (ShopIndia listing)', message: f.text, _honey: '' },
        { prefix: 'SHOP', subject: TITLE + ' enquiry — ' + f.name + (f.phone ? ' · ' + f.phone : ''), autoresponse: f.email ? 'Thanks for your interest in the ' + TITLE + ' on ShopIndia. Vishal will get back to you soon.' : '' }); } catch (e) {}
    };
    const post = async (fm, parent) => {
      const msg = fm.querySelector('.qa-msg'), btn = fm.querySelector('button[type=submit]'), el = fm.elements;
      const f = { name: el.name ? el.name.value.trim() : '', phone: el.phone ? el.phone.value.trim() : '', email: el.email ? el.email.value.trim() : '', text: el.text.value.trim() };
      if (!owner.key && f.name.length < 2) { msg.textContent = REASONS.name; return; }
      if (f.text.length < 2) { msg.textContent = REASONS.empty; return; }
      btn.disabled = true; msg.textContent = 'Posting…';
      try {
        await call(owner.key ? { action:'reply', key: owner.key, listing: LISTING, parent, text: f.text } : { action:'comment', listing: LISTING, parent, name: f.name, phone: f.phone, email: f.email, text: f.text, website: el.website ? el.website.value : '' });
        if (!owner.key) { store.set(LS_NAME, f.name); notify(f); }
        el.text.value = ''; msg.textContent = !owner.key && (f.phone || f.email) ? 'Posted. The owner has your contact details and will get in touch.' : 'Posted.';
        btn.disabled = false; await load();
      } catch (e) { msg.textContent = why(e); btn.disabled = false; }
    };
    if (form.elements.name) form.elements.name.value = store.get(LS_NAME);
    form.addEventListener('submit', (e) => { e.preventDefault(); post(form, ''); });
    list.addEventListener('click', async (e) => {
      const r = e.target.closest('[data-reply]');
      if (r) {
        const nx = r.nextElementSibling; if (nx && nx.classList.contains('qa-form')) { nx.remove(); return; }
        r.insertAdjacentHTML('afterend', `<form class="qa-form" novalidate>${owner.key ? '' : `<div class="qa-2"><input name="name" maxlength="50" placeholder="Your name *" value="${esc(store.get(LS_NAME))}" aria-label="Your name"><input name="phone" type="tel" maxlength="20" placeholder="Phone (private)" aria-label="Phone, private"><input name="email" type="email" maxlength="120" placeholder="Email (private)" aria-label="Email, private"></div>`}<textarea name="text" maxlength="1000" placeholder="Write a reply…" aria-label="Reply"></textarea><input name="website" class="hp-field" tabindex="-1" autocomplete="off" aria-hidden="true"><div style="display:flex; gap:10px; align-items:center;"><button class="btn btn-accent" type="submit">Post reply</button><span class="qa-msg" role="status"></span></div></form>`);
        const f = r.nextElementSibling; f.addEventListener('submit', (ev) => { ev.preventDefault(); post(f, r.dataset.reply); }); f.elements.text.focus(); return;
      }
      const d = e.target.closest('[data-del]');
      if (d) {
        if (!d.dataset.armed) { d.dataset.armed = 1; d.textContent = 'Confirm delete'; return; }
        try { await call({ action:'delete-comment', key: owner.key, listing: LISTING, id: d.dataset.del }); await load(); } catch (er) { d.textContent = why(er); }
      }
    });
    link.addEventListener('click', () => {
      if (owner.key) { setKey(''); return; }
      login.hidden = !login.hidden; if (!login.hidden) login.querySelector('.qa-pass').focus();
    });
    login.addEventListener('submit', async (e) => {
      e.preventDefault(); const p = login.querySelector('.qa-pass'), m = login.querySelector('.qa-login-msg'), k = p.value.trim(); m.textContent = 'Checking…';
      try { await call({ action:'check', key: k }); p.value = ''; login.hidden = true; m.textContent = ''; setKey(k); }
      catch (er) { m.textContent = why(er); }
    });
    load();
  });
  }
  init(document);
  return { init };
})();
