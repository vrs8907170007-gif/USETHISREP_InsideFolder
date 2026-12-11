/* Member accounts (v65) — Supabase Auth + My Account helpers, loaded on every page by shell.js.
   window.VSAccount: ready (Promise) · user · token() · open(tab) · signOut() · api(action, body)
                     record(kind, ref, title, total, items) · addresses() · defaultAddress()
                     wish.has(id) / wish.toggle(product) / wish.list() · view(product) · recent() */
(function(){
  if (window.VSAccount) return;
  const SB_URL = 'https://sguwndiqbclmvwlqfpuw.supabase.co', SB_ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNndXduZGlxYmNsbXZ3bHFmcHV3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY5OTgxMzgsImV4cCI6MjExMjU3NDEzOH0.GrWjiy9edVJhPmjLuno78Wyu5IN02rI6IRJA9Z3q5yQ';
  const CFG = (window.SITE_CONFIG && window.SITE_CONFIG.supabase) || { url: SB_URL, anonKey: SB_ANON };
  const enabled = CFG.url && !String(CFG.url).startsWith('__');
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  const A = { user: null, session: null, enabled, listeners: [] };
  window.VSAccount = A;
  let sb = null, resolveReady;
  A.ready = new Promise(r => resolveReady = r);

  // ---------- styles (shared by the header button and the sign-in window)
  const css = document.createElement('style');
  css.textContent = `
  .acct-btn{ display:inline-flex; align-items:center; gap:7px; border:1px solid var(--gold,#D4AF6A); color:var(--gold,#D4AF6A) !important; border-radius:999px; padding:7px 14px !important; font-size:13px; font-weight:600; text-decoration:none; white-space:nowrap; background:none; cursor:pointer; font-family:inherit; }
  .acct-btn:hover{ background:var(--gold,#D4AF6A); color:#0B0D12 !important; }
  .acct-btn .av{ width:22px; height:22px; border-radius:50%; background:var(--gold,#D4AF6A); color:#0B0D12; display:inline-grid; place-items:center; font-size:11px; font-weight:800; }
  .acct-btn:hover .av{ background:#0B0D12; color:var(--gold,#D4AF6A); }
  .acct-btn .bd{ background:#E0562F; color:#fff; border-radius:999px; font-size:11px; padding:1px 7px; font-weight:700; }
  .acct-modal{ position:fixed; inset:0; z-index:400; background:rgba(5,6,10,.78); backdrop-filter:blur(6px); display:grid; place-items:center; padding:18px; overflow-y:auto; }
  .acct-box{ width:100%; max-width:430px; background:#11131a; border:1px solid rgba(245,241,232,.12); border-radius:18px; padding:26px 24px 22px; color:var(--ivory,#F5F1E8); box-shadow:0 30px 90px rgba(0,0,0,.6); position:relative; }
  .acct-box h2{ font-family:Fraunces,serif; font-size:28px; font-weight:500; line-height:1.15; }
  .acct-box .sub{ color:var(--ivory-dim,#B9B6AC); font-size:13.5px; margin-top:6px; }
  .acct-tabs{ display:flex; gap:6px; background:rgba(255,255,255,.04); border-radius:999px; padding:4px; margin:18px 0 16px; }
  .acct-tabs button{ flex:1; border:0; background:none; color:var(--ivory-dim,#B9B6AC); padding:9px; border-radius:999px; font:inherit; font-size:13.5px; font-weight:600; cursor:pointer; }
  .acct-tabs button[aria-selected=true]{ background:var(--gold,#D4AF6A); color:#0B0D12; }
  .acct-f{ display:grid; gap:10px; }
  .acct-f label{ font-size:12.5px; color:var(--ivory-dim,#B9B6AC); display:grid; gap:5px; }
  .acct-f input{ width:100%; padding:12px 14px; border-radius:10px; border:1px solid rgba(245,241,232,.14); background:rgba(255,255,255,.04); color:var(--ivory,#F5F1E8); font:inherit; font-size:15px; }
  .acct-f input:focus{ outline:none; border-color:var(--gold,#D4AF6A); }
  .acct-pw{ position:relative; } .acct-pw button{ position:absolute; right:8px; top:50%; transform:translateY(-50%); background:none; border:0; color:var(--ivory-dim,#B9B6AC); font-size:12px; cursor:pointer; padding:6px; }
  .acct-go{ width:100%; padding:13px; border-radius:999px; border:0; background:var(--gold,#D4AF6A); color:#0B0D12; font:inherit; font-weight:700; font-size:15px; cursor:pointer; margin-top:4px; }
  .acct-go[disabled]{ opacity:.6; cursor:wait; }
  .acct-msg{ font-size:13px; min-height:18px; line-height:1.5; } .acct-msg.err{ color:#ff8a6b; } .acct-msg.ok{ color:#7ee2b0; }
  .acct-link{ background:none; border:0; color:var(--gold,#D4AF6A); text-decoration:underline; cursor:pointer; font:inherit; font-size:13px; padding:0; }
  .acct-x{ position:absolute; top:12px; right:12px; background:none; border:1px solid rgba(245,241,232,.14); color:var(--ivory,#F5F1E8); border-radius:999px; width:32px; height:32px; cursor:pointer; }
  .acct-perks{ display:grid; grid-template-columns:1fr 1fr; gap:6px 12px; font-size:12.5px; color:var(--ivory-dim,#B9B6AC); margin-top:14px; }
  .acct-f .acct-chk{ display:flex; gap:8px; align-items:flex-start; font-size:12.5px; color:var(--ivory-dim,#B9B6AC); } .acct-chk input{ width:auto !important; margin-top:3px; flex:none; }
  @media (max-width:1180px){ .main-nav .acct-btn{ margin-top:8px; align-self:flex-start; } }`;
  document.head.appendChild(css);

  // ---------- Supabase client (from jsDelivr, loaded once)
  function loadSdk(){
    return new Promise((res, rej) => {
      if (window.supabase && window.supabase.createClient) return res();
      const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/dist/umd/supabase.min.js';
      s.onload = res; s.onerror = rej; document.head.appendChild(s);
    });
  }
  async function init(){
    if (!enabled) { resolveReady(null); paintButton(); return; }
    try { await loadSdk(); } catch (e) { resolveReady(null); paintButton(); return; }
    sb = window.supabase.createClient(CFG.url, CFG.anonKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: 'vs-acct' } });
    A.sb = sb;
    const { data } = await sb.auth.getSession();
    setSession(data.session);
    resolveReady(A.user);
    sb.auth.onAuthStateChange((ev, session) => {
      setSession(session);
      if (ev === 'PASSWORD_RECOVERY') open('newpw');
    });
  }
  function setSession(s){
    const was = A.user && A.user.id;
    A.session = s || null; A.user = s ? s.user : null;
    if ((A.user && A.user.id) !== was) { paintButton(); A.listeners.forEach(f => { try { f(A.user); } catch (e) {} }); if (A.user) badge(); }
  }
  A.onChange = (f) => { A.listeners.push(f); };
  A.token = async () => { if (!sb) return ''; const { data } = await sb.auth.getSession(); return data.session ? data.session.access_token : ''; };
  A.name = () => { const u = A.user; if (!u) return ''; const m = u.user_metadata || {}; return m.full_name || (u.email || '').split('@')[0]; };
  A.signOut = async () => { if (sb) await sb.auth.signOut(); location.href = 'index.html'; };
  A.api = async (action, body) => {
    const token = await A.token(); if (!token) { const e = new Error('signed-out'); e.reason = 'signed-out'; throw e; }
    const r = await fetch('/api/account', { method:'POST', headers:{ 'Content-Type':'application/json' }, body: JSON.stringify({ ...(body || {}), action, token }) });
    const j = await r.json().catch(() => ({})); if (!r.ok || !j.ok) { const e = new Error(j.reason || 'error'); e.reason = j.reason; throw e; } return j;
  };
  // Book / numerology orders: add to My Account (only when signed in; never blocks the order)
  A.record = async (kind, ref, title, total, items) => { try { await A.ready; if (A.user) await A.api('record', { kind, ref, title, total, items }); } catch (e) {} };

  // ---------- addresses, wishlist, recently viewed (Supabase tables, each member sees only their own rows)
  A.addresses = async () => { if (!sb || !A.user) return []; const { data } = await sb.from('addresses').select('*').order('is_default', { ascending:false }).order('created_at', { ascending:false }); return data || []; };
  A.defaultAddress = async () => (await A.addresses())[0] || null;
  A.profile = async () => { if (!sb || !A.user) return null; const { data } = await sb.from('profiles').select('*').eq('id', A.user.id).maybeSingle(); return data; };
  let wishIds = null;
  A.wish = {
    list: async () => { if (!sb || !A.user) return []; const { data } = await sb.from('wishlist').select('*').order('added_at', { ascending:false }); wishIds = new Set((data || []).map(w => w.product_id)); return data || []; },
    has: (id) => !!(wishIds && wishIds.has(id)),
    load: async () => { await A.wish.list(); return wishIds; },
    toggle: async (p) => {
      if (!A.user) { open('login', 'Sign in to save items to your wishlist.'); return null; }
      if (!wishIds) await A.wish.list();
      if (wishIds.has(p.id)) { await sb.from('wishlist').delete().eq('product_id', p.id); wishIds.delete(p.id); return false; }
      await sb.from('wishlist').upsert({ user_id: A.user.id, product_id: p.id, title: p.title, price: p.price || 0, shop: p.shop || 'genxmall' }); wishIds.add(p.id); return true;
    }
  };
  A.view = async (p) => { try { if (!sb || !A.user || !p || !p.id) return; await sb.from('recently_viewed').upsert({ user_id: A.user.id, product_id: p.id, title: p.title, price: p.price || 0, shop: p.shop || 'genxmall', viewed_at: new Date().toISOString() }); } catch (e) {} };
  A.recent = async () => { if (!sb || !A.user) return []; const { data } = await sb.from('recently_viewed').select('*').order('viewed_at', { ascending:false }).limit(24); return data || []; };

  // ---------- header button
  let unread = 0;
  function paintButton(){
    const nav = document.getElementById('mainNav'); if (!nav) return;
    let b = nav.querySelector('.acct-btn');
    if (!enabled) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement('a'); b.className = 'acct-btn'; nav.appendChild(b); }
    if (A.user) {
      const n = A.name(), ini = n.split(/\s+/).map(x => x[0]).join('').slice(0, 2).toUpperCase();
      b.href = 'account.html'; b.onclick = null;
      b.innerHTML = `<span class="av">${esc(ini || '★')}</span>My Account${unread ? ` <span class="bd">${unread}</span>` : ''}`;
      b.title = 'My Account — orders, inbox, wishlist';
    } else {
      b.href = 'account.html'; b.innerHTML = 'Sign in / Register'; b.title = 'Create a free account or sign in';
      b.onclick = (e) => { if (location.pathname.endsWith('account.html')) return; e.preventDefault(); open('login'); };
    }
  }
  async function badge(){ try { const j = await A.api('badge'); unread = j.unread || 0; paintButton(); } catch (e) {} }
  A.setUnread = (n) => { unread = n; paintButton(); };

  // ---------- sign-in / register / forgot window
  const WHY = (e) => {
    const m = String((e && e.message) || e || '').toLowerCase();
    if (m.includes('invalid login')) return 'Wrong email or password.';
    if (m.includes('email not confirmed')) return 'Please confirm your email first — open the link we sent you (check spam too).';
    if (m.includes('already registered') || m.includes('already been registered')) return 'This email already has an account. Sign in instead, or use “Forgot password”.';
    if (m.includes('rate limit') || m.includes('too many')) return 'Too many attempts. Please wait a minute and try again.';
    if (m.includes('password should be') || m.includes('weak')) return 'Please choose a stronger password (at least 8 characters, with letters and numbers).';
    if (m.includes('network') || m.includes('fetch')) return 'No connection. Please check your internet and try again.';
    return (e && e.message) || 'Something went wrong. Please try again.';
  };
  function open(tab, note){
    if (!enabled) return;
    const old = document.querySelector('.acct-modal'); if (old) old.remove();
    const m = document.createElement('div'); m.className = 'acct-modal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
    m.innerHTML = `<div class="acct-box"><button class="acct-x" type="button" aria-label="Close">✕</button><div data-v></div></div>`;
    document.body.appendChild(m); document.body.style.overflow = 'hidden';
    const close = () => { m.remove(); document.body.style.overflow = ''; };
    m.querySelector('.acct-x').onclick = close; m.addEventListener('mousedown', (e) => { if (e.target === m) close(); });
    const v = m.querySelector('[data-v]');
    const pw = (name, ph, ac) => `<div class="acct-pw"><input name="${name}" type="password" minlength="8" maxlength="72" placeholder="${ph}" autocomplete="${ac}" required><button type="button" data-eye>Show</button></div>`;
    const draw = (t) => {
      if (t === 'newpw') {
        v.innerHTML = `<h2>Set a new password</h2><p class="sub">Choose a new password for your account.</p>
          <form class="acct-f" style="margin-top:16px;">${pw('p1', 'New password (8+ characters)', 'new-password')}${pw('p2', 'Type it again', 'new-password')}<div class="acct-msg" data-m></div><button class="acct-go">Save new password</button></form>`;
      } else if (t === 'forgot') {
        v.innerHTML = `<h2>Forgot password?</h2><p class="sub">Enter your email and we will send you a link to set a new one.</p>
          <form class="acct-f" style="margin-top:16px;"><input name="email" type="email" placeholder="Email" autocomplete="email" required><div class="acct-msg" data-m></div><button class="acct-go">Send reset link</button>
          <button type="button" class="acct-link" data-t="login">← Back to sign in</button></form>`;
      } else {
        const reg = t === 'register';
        v.innerHTML = `<h2>${reg ? 'Create your free account' : 'Welcome back'}</h2><p class="sub">${esc(note || (reg ? 'One account for GenXMall, books, numerology and Live Demos.' : 'Sign in to see your orders, inbox and wishlist.'))}</p>
          <div class="acct-tabs" role="tablist"><button type="button" role="tab" data-t="login" aria-selected="${!reg}">Sign in</button><button type="button" role="tab" data-t="register" aria-selected="${reg}">Register</button></div>
          <form class="acct-f">
            ${reg ? `<input name="name" maxlength="60" placeholder="Full name" autocomplete="name" required><input name="phone" type="tel" maxlength="14" placeholder="Mobile / WhatsApp (for delivery updates)" autocomplete="tel">` : ''}
            <input name="email" type="email" maxlength="120" placeholder="Email" autocomplete="email" required>
            ${pw('password', reg ? 'Create a password (8+ characters)' : 'Password', reg ? 'new-password' : 'current-password')}
            ${reg ? `<label class="acct-chk"><input type="checkbox" name="agree"> <span>I agree to the <a href="terms.html" target="_blank" style="color:var(--gold,#D4AF6A);">terms</a> and <a href="privacy.html" target="_blank" style="color:var(--gold,#D4AF6A);">privacy policy</a>.</span></label>` : `<div style="text-align:right;"><button type="button" class="acct-link" data-t="forgot">Forgot password?</button></div>`}
            <div class="acct-msg" data-m></div>
            <button class="acct-go">${reg ? 'Create account' : 'Sign in'}</button>
          </form>
          ${reg ? `<div class="acct-perks"><span>📦 Track every order</span><span>✉️ Personal inbox</span><span>❤️ Wishlist</span><span>⚡ One-tap checkout</span></div>` : ''}`;
      }
      const f = v.querySelector('form'), msg = v.querySelector('[data-m]'), go = v.querySelector('.acct-go');
      const say = (t, ok) => { msg.textContent = t; msg.className = 'acct-msg ' + (ok ? 'ok' : 'err'); };
      v.querySelectorAll('[data-t]').forEach(x => x.onclick = () => draw(x.dataset.t));
      v.querySelectorAll('[data-eye]').forEach(x => x.onclick = () => { const i = x.previousElementSibling; i.type = i.type === 'password' ? 'text' : 'password'; x.textContent = i.type === 'password' ? 'Show' : 'Hide'; });
      const first = f.querySelector('input'); if (first) setTimeout(() => first.focus(), 30);
      f.onsubmit = async (e) => {
        e.preventDefault(); say('');
        const val = (n) => (f[n] ? f[n].value.trim() : '');
        go.disabled = true;
        try {
          if (t === 'newpw') {
            if (val('p1').length < 8) throw new Error('Password should be at least 8 characters.');
            if (val('p1') !== val('p2')) throw new Error('The two passwords do not match.');
            const { error } = await sb.auth.updateUser({ password: val('p1') }); if (error) throw error;
            say('Password saved ✓ You are signed in.', true); setTimeout(close, 1200);
          } else if (t === 'forgot') {
            const { error } = await sb.auth.resetPasswordForEmail(val('email'), { redirectTo: location.origin + '/account.html' }); if (error) throw error;
            say('If that email has an account, a reset link is on its way. Check your inbox (and spam).', true);
          } else if (t === 'register') {
            if (val('name').length < 2) throw new Error('Please enter your full name.');
            if (val('phone') && val('phone').replace(/\D/g, '').length < 10) throw new Error('Please enter a 10-digit mobile number, or leave it empty.');
            if (val('password').length < 8 || !/[a-z]/i.test(val('password')) || !/\d/.test(val('password'))) throw new Error('Please use at least 8 characters with letters and numbers.');
            if (!f.agree.checked) throw new Error('Please tick the box to agree to the terms.');
            const { data, error } = await sb.auth.signUp({ email: val('email'), password: val('password'), options: { data: { full_name: val('name'), phone: val('phone').replace(/\D/g, '') }, emailRedirectTo: location.origin + '/account.html' } });
            if (error) throw error;
            if (data.user && Array.isArray(data.user.identities) && !data.user.identities.length) throw new Error('already registered');
            if (data.session) { say('Account created ✓', true); setTimeout(() => { close(); if (!location.pathname.endsWith('account.html')) location.href = 'account.html'; }, 700); }
            else say('Almost done! We sent a confirmation link to ' + val('email') + '. Open it to activate your account (check spam too).', true);
          } else {
            const { error } = await sb.auth.signInWithPassword({ email: val('email'), password: val('password') }); if (error) throw error;
            say('Signed in ✓', true); setTimeout(close, 500);
          }
        } catch (er) { say(WHY(er)); }
        go.disabled = false;
      };
    };
    draw(tab || 'login');
  }
  A.open = open;

  // header is built by shell.js before this file runs; paint now and again once the session is known
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { paintButton(); init(); }); else { paintButton(); init(); }
})();
