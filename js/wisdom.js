// Daily Wisdom on talk2me.html — notes, public discussion, and owner moderation.
// Owner mode: tap "Owner" at the bottom of the section and enter the owner password (the WISDOM_KEY / STATS_KEY
// Vercel setting). It is kept only in this browser (localStorage) and sent to /api/wisdom in the request body.
(function(){
  const root = document.getElementById('wisdomList'); if (!root) return;
  const API = '/api/wisdom', LS_KEY = 'vs_wisdom_owner', LS_NAME = 'vs_wisdom_name';
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  const store = { get(k){ try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }, set(k, v){ try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch (e) {} } };
  let key = store.get(LS_KEY), posts = [], live = true;
  const LINKS = { instagram:'Instagram', facebook:'Facebook', youtube:'YouTube', x:'X', linkedin:'LinkedIn', threads:'Threads' };

  // Shown until the first note is published (or when the blog storage is not reachable).
  const SEED = [{ id:'seed', date:'2026-12-06', title:'To know yourself truly is Awakening', image:'assets/brand/sanatani-v-awakening-poster.webp', links:{}, comments:[], seed:true,
    text:'To know yourself truly is awakening, and the process has begun.\n\nEvery day I will share one short note here — the same wisdom I post on Instagram, Facebook, YouTube, X and LinkedIn — so you can read it in one place and talk about it with me and with each other.' }];

  const fmtDate = (d) => { try { return new Date(d + 'T12:00:00').toLocaleDateString('en-IN', { weekday:'short', day:'numeric', month:'long', year:'numeric' }); } catch (e) { return d; } };
  const ago = (t) => { const s = Math.max(1, Math.round((Date.now() - t) / 1000)); if (s < 60) return 'just now'; const m = Math.round(s/60); if (m < 60) return m + ' min ago'; const h = Math.round(m/60); if (h < 24) return h + ' h ago'; const d = Math.round(h/24); return d < 30 ? d + ' d ago' : new Date(t).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' }); };
  const para = (t) => esc(t).split(/\n{2,}/).map(p => '<p>' + p.replace(/\n/g, '<br>') + '</p>').join('');

  async function call(body){
    const r = await fetch(API, { method:'POST', headers:{ 'Content-Type':'application/json' }, body: JSON.stringify(body) });
    let j = {}; try { j = await r.json(); } catch (e) {}
    if (!r.ok || !j.ok) throw new Error(j.reason || ('http-' + r.status));
    return j;
  }
  const REASONS = { 'slow-down':'You are commenting very fast. Please wait a minute and try again.', 'too-many-links':'Please include at most one link.', name:'Please add your name.', empty:'Please write a comment.', 'thread-full':'This discussion is full.', 'wrong-key':'Owner password is not correct.', 'storage-not-configured':'Comments are not switched on yet.' };
  const why = (e) => REASONS[e.message] || 'Something went wrong. Please try again.';

  function commentHTML(c, post, kids){
    const del = key && !post.seed ? `<button type="button" class="wz-x" data-del-c="${esc(c.id)}" data-post="${esc(post.id)}" title="Delete this comment" aria-label="Delete comment by ${esc(c.name)}">Delete</button>` : '';
    return `<div class="wz-c${c.owner ? ' own' : ''}" id="c-${esc(c.id)}">
      <div class="wz-ch"><b>${esc(c.name)}</b>${c.owner ? '<span class="wz-badge">Author</span>' : ''}<span class="wz-t">${ago(c.at)}</span>${del}</div>
      <div class="wz-ct">${para(c.text)}</div>
      ${!c.parent && !post.seed ? `<button type="button" class="wz-rbtn" data-reply="${esc(c.id)}" data-post="${esc(post.id)}">Reply</button>` : ''}
      ${kids && kids.length ? `<div class="wz-kids">${kids.map(k => commentHTML(k, post)).join('')}</div>` : ''}
    </div>`;
  }

  function formHTML(post, parent){
    const name = esc(store.get(LS_NAME));
    return `<form class="wz-form" data-post="${esc(post.id)}" data-parent="${esc(parent || '')}" novalidate>
      ${key ? '<div class="wz-asowner">Replying as <b>Vishal Singh · Author</b></div>' : `<input name="name" maxlength="50" placeholder="Your name" value="${name}" aria-label="Your name" autocomplete="name">`}
      <textarea name="text" maxlength="1000" placeholder="${parent ? 'Write a reply…' : 'Share your thoughts on today\'s note…'}" aria-label="Comment"></textarea>
      <input name="website" class="hp-field" tabindex="-1" autocomplete="off" aria-hidden="true">
      <div class="wz-fr"><button class="btn btn-accent" type="submit">${parent ? 'Post reply' : 'Post comment'}</button>${parent ? '<button class="btn" type="button" data-cancel>Cancel</button>' : ''}<span class="wz-msg" role="status"></span></div>
    </form>`;
  }

  function postHTML(p, i){
    const top = p.comments.filter(c => !c.parent), kids = (id) => p.comments.filter(c => c.parent === id);
    const links = Object.entries(p.links || {}).filter(([k, u]) => LINKS[k] && u).map(([k, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${LINKS[k]}</a>`).join('');
    const own = key && !p.seed ? `<div class="wz-own"><button type="button" class="btn" data-edit="${esc(p.id)}">Edit</button><button type="button" class="btn wz-danger" data-del-p="${esc(p.id)}">Delete note</button></div>` : '';
    return `<article class="wz-post card${i === 0 ? ' latest' : ''}" id="note-${esc(p.id)}">
      <div class="wz-date">${i === 0 ? '<span class="wz-today">Latest</span>' : ''}${esc(fmtDate(p.date))}</div>
      <h3>${esc(p.title)}</h3>
      ${p.image ? `<img class="wz-img" src="${esc(p.image)}" alt="" loading="lazy">` : ''}
      <div class="wz-text">${para(p.text)}</div>
      ${links ? `<div class="wz-links"><span>Also on</span>${links}</div>` : ''}
      ${own}
      <div class="wz-disc">
        <div class="wz-dh">Discussion <span>${p.comments.length ? p.comments.length : ''}</span></div>
        ${top.length ? top.map(c => commentHTML(c, p, kids(c.id))).join('') : `<p class="wz-none">${p.seed ? 'The discussion opens with the first daily note.' : 'No comments yet — start the conversation.'}</p>`}
        ${p.seed ? '' : formHTML(p)}
      </div>
    </article>`;
  }

  function render(){
    const list = posts.length ? posts : SEED;
    const shown = root.dataset.all ? list : list.slice(0, 5);
    root.innerHTML = shown.map(postHTML).join('') + (list.length > shown.length ? `<button type="button" class="btn" id="wzMore" style="margin:6px auto 0; display:flex;">Show earlier notes (${list.length - shown.length})</button>` : '');
    $('wzOwnerBar').hidden = !key;
    $('wzOwnerLink').textContent = key ? 'Leave owner mode' : 'Owner';
  }

  async function load(){
    try { const r = await fetch(API + '?t=' + Date.now(), { cache:'no-store' }); const j = await r.json(); live = !!j.ok; posts = j.posts || []; }
    catch (e) { live = false; posts = []; }
    render();
    if (location.hash.startsWith('#note-')) { const el = document.querySelector(location.hash); if (el) el.scrollIntoView(); }
  }

  root.addEventListener('click', async (e) => {
    const t = e.target;
    if (t.id === 'wzMore') { root.dataset.all = 1; render(); return; }
    const rp = t.closest('[data-reply]');
    if (rp) {
      const box = rp.parentElement; const old = box.querySelector(':scope > .wz-form'); if (old) { old.remove(); return; }
      const p = posts.find(x => x.id === rp.dataset.post); rp.insertAdjacentHTML('afterend', formHTML(p, rp.dataset.reply)); rp.nextElementSibling.querySelector('textarea').focus(); return;
    }
    if (t.closest('[data-cancel]')) { t.closest('.wz-form').remove(); return; }
    const dc = t.closest('[data-del-c]');
    if (dc) {
      if (!dc.dataset.armed) { dc.dataset.armed = 1; dc.textContent = 'Confirm delete'; return; }
      try { await call({ action:'delete-comment', key, post: dc.dataset.post, id: dc.dataset.delC }); await load(); } catch (er) { alertBox(why(er)); }
      return;
    }
    const dp = t.closest('[data-del-p]');
    if (dp) {
      if (!dp.dataset.armed) { dp.dataset.armed = 1; dp.textContent = 'Confirm: delete note and its discussion'; return; }
      try { await call({ action:'delete-post', key, id: dp.dataset.delP }); await load(); } catch (er) { alertBox(why(er)); }
      return;
    }
    const ed = t.closest('[data-edit]');
    if (ed) { const p = posts.find(x => x.id === ed.dataset.edit); fillCompose(p); $('wzCompose').scrollIntoView({ behavior:'smooth', block:'center' }); }
  });

  root.addEventListener('submit', async (e) => {
    const f = e.target.closest('.wz-form'); if (!f) return; e.preventDefault();
    const msg = f.querySelector('.wz-msg'), btn = f.querySelector('button[type=submit]');
    const text = f.elements.text.value.trim(), name = f.elements.name ? f.elements.name.value.trim() : '';
    if (!key && name.length < 2) { msg.textContent = REASONS.name; return; }
    if (text.length < 2) { msg.textContent = REASONS.empty; return; }
    btn.disabled = true; msg.textContent = 'Posting…';
    try {
      const body = key ? { action:'reply', key, post: f.dataset.post, parent: f.dataset.parent, text } : { action:'comment', post: f.dataset.post, parent: f.dataset.parent, name, text, website: f.elements.website.value };
      await call(body); if (name) store.set(LS_NAME, name); await load();
    } catch (er) { msg.textContent = why(er); btn.disabled = false; }
  });

  function alertBox(t){ const n = $('wzOwnerMsg'); n.textContent = t; n.style.display = 'block'; }

  // ---- owner mode
  $('wzOwnerLink').addEventListener('click', async () => {
    if (key) { key = ''; store.set(LS_KEY, ''); render(); return; }
    $('wzLogin').hidden = !$('wzLogin').hidden; if (!$('wzLogin').hidden) $('wzPass').focus();
  });
  $('wzLogin').addEventListener('submit', async (e) => {
    e.preventDefault(); const k = $('wzPass').value.trim(), m = $('wzLoginMsg');
    m.textContent = 'Checking…';
    try { await call({ action:'check', key: k }); key = k; store.set(LS_KEY, k); $('wzPass').value = ''; $('wzLogin').hidden = true; m.textContent = ''; render(); }
    catch (er) { m.textContent = why(er); }
  });
  function fillCompose(p){
    const f = $('wzCompose'); f.elements.id_.value = p ? p.id : ''; f.elements.title.value = p ? p.title : ''; f.elements.text.value = p ? p.text : '';
    f.elements.date.value = p ? p.date : new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10); f.elements.image.value = p ? (p.image || '') : '';
    Object.keys(LINKS).forEach(k => { f.elements['l_' + k].value = p && p.links ? (p.links[k] || '') : ''; });
    $('wzComposeTitle').textContent = p ? 'Edit note' : 'Post today\'s note';
  }
  $('wzCompose').addEventListener('submit', async (e) => {
    e.preventDefault(); const f = e.target, m = $('wzOwnerMsg');
    const links = {}; Object.keys(LINKS).forEach(k => { if (f.elements['l_' + k].value.trim()) links[k] = f.elements['l_' + k].value.trim(); });
    m.style.display = 'block'; m.textContent = 'Publishing…';
    try { await call({ action:'post', key, id: f.elements.id_.value || undefined, date: f.elements.date.value, title: f.elements.title.value, text: f.elements.text.value, image: f.elements.image.value.trim(), links });
      m.textContent = 'Published.'; fillCompose(null); await load(); }
    catch (er) { m.textContent = er.message === 'title-and-text-needed' ? 'Please add a title and the note text.' : er.message === 'bad-image-url' ? 'Image must be an https:// link or an assets/ path.' : why(er); }
  });
  fillCompose(null);
  load();
})();
