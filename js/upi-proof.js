/* upi-proof.js — pay by UPI QR, then give the UTR + a receipt screenshot; the screenshot is read in the browser
   (Tesseract OCR) and compared with the UTR and amount the payer typed.
   VSUpi.analyse(text, {utr, amount})  -> {flag:'green'|'orange'|'red', note, foundUtr, foundAmount}   (pure; used by tests too)
   VSUpi.read(dataUrlOrBlob, onProgress) -> Promise<string>   (OCR text)
   VSUpi.pay({amount, ref, title, accounts}) -> Promise<{upi:{amount, utr, app, paidTo, check}, shot}>   (shows a dialog)
   The colour is a helper only: a screenshot can be edited, so money is confirmed by the owner checking the bank/UPI app. */
(function(){
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  const inr = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');

  // ---------- the check
  function analyse(text, o){
    const T = String(text || ''), utr = String(o.utr || '').replace(/\s/g, '').toUpperCase(), amount = Math.round(Number(o.amount));
    const compact = T.replace(/\s/g, '').toUpperCase(), fix = (s) => s.replace(/O/g, '0').replace(/[IL|]/g, '1');   // common OCR slips inside numbers
    const words = T.toLowerCase();
    const failed = /\b(failed|failure|declined|unsuccessful|cancelled|canceled|rejected|reversed)\b/.test(words);
    const pending = /\b(pending|processing|in progress|awaiting|under process|initiated)\b/.test(words);
    const success = /\b(success|successful|successfully|completed|paid|money sent|payment done|sent to|debited)\b/.test(words);
    // UTR / UPI reference: 12-digit numbers (spaces allowed between groups) or the exact ID typed
    const nums = [...new Set((T.match(/\d[\d ]{10,18}\d/g) || []).map(x => x.replace(/ /g, '')).filter(x => x.length === 12))];
    const utrFound = utr.length >= 10 && (compact.includes(utr) || fix(compact).includes(fix(utr)));
    // amount: ₹1,500 / Rs 1500 / 1,500.00 (₹ is often read as %, Z or 2)
    const a = String(amount), withCommas = Number(amount).toLocaleString('en-IN');
    const amtRe = new RegExp('(?:^|[^\\d,.])(?:[₹%zZ]\\s?|rs\\.?\\s?|inr\\s?)?(' + [withCommas, a].map(x => x.replace(/,/g, ',?')).join('|') + ')(?:\\.0{1,2})?(?![\\d,])', 'i');
    const amountFound = amtRe.test(T) || amtRe.test(T.replace(/[%zZ](?=\d)/g, ' '));
    // other amounts on the receipt: after ₹ / Rs / INR, or a line that is only an amount (the big number on success screens)
    const cur = (T.match(/(?:₹|\brs\.?|\binr)\s?\d[\d,]*(?:\.\d{1,2})?/gi) || []);
    const lone = T.split('\n').map(l => l.trim()).filter(l => /^[₹%zZ]?\s?\d{1,3}(?:,\d{2,3})*(?:\.\d{1,2})?$/.test(l));
    const amounts = [...new Set(cur.concat(lone).map(x => Math.round(Number(x.replace(/^[^\d]+/, '').replace(/,/g, '')))).filter(n => n > 0 && n < 1e8))];
    const foundUtr = utrFound ? utr : (nums[0] || '');
    const foundAmount = amountFound ? amount : (amounts[0] || null);
    if (T.replace(/\s/g, '').length < 25) return { flag: 'orange', note: 'The screenshot could not be read clearly.', foundUtr, foundAmount };
    if (failed) return { flag: 'red', note: 'The screenshot says the payment failed or was cancelled.', foundUtr, foundAmount };
    if (utrFound && amountFound && !pending) return { flag: 'green', note: 'UTR and amount in the screenshot match' + (success ? ', and it shows success.' : '.'), foundUtr, foundAmount };
    if (pending) return { flag: 'orange', note: 'The screenshot shows the payment as pending / processing.', foundUtr, foundAmount };
    if (!utrFound && nums.length) return { flag: 'red', note: `The UTR in the screenshot (${nums.slice(0, 2).join(', ')}) does not match the UTR entered.`, foundUtr, foundAmount };
    if (utrFound && !amountFound && amounts.length) return { flag: 'red', note: `The amount in the screenshot (${amounts.map(inr).join(', ')}) does not match ${inr(amount)}.`, foundUtr, foundAmount };
    if (utrFound) return { flag: 'orange', note: 'UTR matches, but the amount could not be read.', foundUtr, foundAmount };
    if (amountFound) return { flag: 'orange', note: 'Amount matches, but the UTR could not be found in the screenshot.', foundUtr, foundAmount };
    return { flag: 'orange', note: 'Neither the UTR nor the amount could be found in the screenshot.', foundUtr, foundAmount };
  }

  // ---------- OCR (loaded only when needed, ~5 MB the first time)
  let T = null;
  const loadT = () => T || (T = new Promise((res, rej) => { if (window.Tesseract) return res(window.Tesseract); const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js'; s.onload = () => res(window.Tesseract); s.onerror = () => { T = null; rej(new Error('ocr-unavailable')); }; document.head.appendChild(s); }));
  async function read(img, onProgress){
    const Tess = await loadT();
    const r = await Tess.recognize(img, 'eng', { logger: (m) => { if (onProgress && m.status === 'recognizing text') onProgress(Math.round(m.progress * 100)); } });
    return (r && r.data && r.data.text) || '';
  }

  // ---------- image helper: phone screenshot -> JPEG base64 (≤1600 px)
  const toJpeg = (file, max = 1600) => new Promise((res, rej) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => { const s = Math.min(1, max / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      let q = 0.82, out = c.toDataURL('image/jpeg', q); while (out.length > 850000 && q > 0.4) { q -= 0.1; out = c.toDataURL('image/jpeg', q); } res(out); };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('bad-image')); }; img.src = url;
  });

  let qrLib = null;
  const loadQR = () => qrLib || (qrLib = new Promise((res, rej) => { if (window.qrcode) return res(); const s = document.createElement('script'); s.src = 'js/vendor/qrcode.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s); }));
  const FLAG = { green: ['🟢', 'Looks good'], orange: ['🟠', 'Needs a check'], red: ['🔴', 'Does not match'] };

  // ---------- the dialog
  function pay(o){
    const C = window.SITE_CONFIG || {}, accts = o.accounts || C.numerologyUpi || [], main = accts[0];
    return new Promise((resolve, reject) => {
      const d = document.createElement('div');
      d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', 'Pay by UPI');
      d.style.cssText = 'position:fixed;inset:0;z-index:300;background:rgba(6,7,10,.86);display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:24px 14px;';
      const upiUrl = main ? `upi://pay?pa=${encodeURIComponent(main.id)}&pn=${encodeURIComponent(main.name || '')}&am=${Number(o.amount).toFixed(2)}&cu=INR&tn=${encodeURIComponent(o.ref)}` : '';
      d.innerHTML = `<div class="card" style="width:min(560px,100%);padding:22px;background:var(--stage-2);">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;"><div class="eyebrow">Pay by UPI</div><button type="button" data-x class="btn" style="padding:6px 12px;font-size:12px;" aria-label="Close">✕</button></div>
        <h3 style="font-size:24px;margin-top:8px;">Pay ${inr(o.amount)}</h3>
        <p style="font-size:13.5px;color:var(--ivory-dim);margin-top:4px;">${esc(o.title || '')} · Reference <b style="color:var(--ivory)">${esc(o.ref)}</b></p>
        <div style="display:grid;grid-template-columns:150px 1fr;gap:16px;margin-top:14px;align-items:center;">
          <div data-qr style="background:#fff;border-radius:10px;padding:8px;aspect-ratio:1;"></div>
          <div style="font-size:13.5px;">${main ? `<p>Scan with any UPI app. The amount and reference are filled in.</p><p style="margin-top:6px;">UPI ID: <b>${esc(main.id)}</b> (${esc(main.name || '')})</p><a class="btn btn-accent" href="${esc(upiUrl)}" style="margin-top:10px;font-size:12px;">Open UPI app</a>` : '<p>UPI details are not set up. Please WhatsApp us.</p>'}
          ${accts.slice(1).map(a => `<p style="margin-top:8px;font-size:12.5px;color:var(--ivory-dim);">Or pay to <b>${esc(a.id)}</b>${a.qr ? ` · <a href="${esc(a.qr)}" target="_blank" rel="noopener" style="color:var(--shop);">QR</a>` : ''}</p>`).join('')}</div>
        </div>
        <form data-f novalidate style="display:grid;gap:10px;margin-top:16px;">
          <input name="utr" maxlength="30" placeholder="UPI transaction ID / UTR (12 digits) *" autocomplete="off" style="padding:12px 14px;border:1px solid var(--line);background:rgba(255,255,255,.04);border-radius:10px;color:var(--ivory);font:inherit;">
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
            <select name="app" style="padding:12px;border:1px solid var(--line);background:#14161d;border-radius:10px;color:var(--ivory);font:inherit;"><option>Google Pay</option><option>PhonePe</option><option>Paytm</option><option>MobiKwik</option><option>BHIM</option><option>Bank app</option><option>Other</option></select>
            <select name="paidTo" style="padding:12px;border:1px solid var(--line);background:#14161d;border-radius:10px;color:var(--ivory);font:inherit;">${accts.map(a => `<option>${esc(a.id)}</option>`).join('')}</select>
          </div>
          <label style="font-size:13px;color:var(--ivory-dim);">Payment screenshot * (the success screen showing amount and UTR)<input name="shot" type="file" accept="image/*" style="display:block;margin-top:6px;color:var(--ivory);"></label>
          <div data-res style="font-size:13.5px;"></div>
          <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;"><button class="btn btn-accent" type="submit" data-go>Check &amp; submit</button><span data-msg style="font-size:13px;color:var(--shop);"></span></div>
          <p style="font-size:12px;color:var(--ivory-dim);">Your screenshot is read on this device to check the UTR and amount. ${esc(o.note || 'The bid counts once the payment is confirmed in our account, usually within a day.')}</p>
        </form></div>`;
      document.body.appendChild(d); document.body.style.overflow = 'hidden';
      const close = (err) => { d.remove(); document.body.style.overflow = ''; if (err) reject(err); };
      d.querySelector('[data-x]').onclick = () => close(new Error('dismissed'));
      if (main) loadQR().then(() => { const q = window.qrcode(0, 'M'); q.addData(upiUrl); q.make(); d.querySelector('[data-qr]').innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); }).catch(() => {});
      const f = d.querySelector('[data-f]'), msg = d.querySelector('[data-msg]'), res = d.querySelector('[data-res]'), go = d.querySelector('[data-go]');
      let checked = null, shotData = '';
      f.shot.addEventListener('change', () => { checked = null; res.innerHTML = ''; go.textContent = 'Check & submit'; });
      f.utr.addEventListener('input', () => { checked = null; res.innerHTML = ''; go.textContent = 'Check & submit'; });
      f.addEventListener('submit', async (e) => {
        e.preventDefault();
        const utr = f.utr.value.replace(/\s/g, '').toUpperCase(), file = f.shot.files[0];
        if (!/^[A-Z0-9]{10,30}$/.test(utr)) { msg.textContent = 'Please enter the UPI transaction ID / UTR (usually 12 digits).'; return; }
        if (!file || !/^image\//.test(file.type)) { msg.textContent = 'Please add a screenshot of the payment.'; return; }
        if (checked) { close(); resolve({ upi: { amount: o.amount, utr, app: f.app.value, paidTo: f.paidTo.value, check: checked }, shot: shotData.split(',')[1] }); return; }
        go.disabled = true; msg.textContent = 'Preparing screenshot…';
        try {
          shotData = await toJpeg(file);
          msg.textContent = 'Reading your screenshot…';
          let text = '';
          try { text = await read(shotData, (p) => { msg.textContent = 'Reading your screenshot… ' + p + '%'; }); } catch (er) { text = ''; }
          checked = text ? analyse(text, { utr, amount: o.amount }) : { flag: 'orange', note: 'The screenshot could not be read automatically; it will be checked by hand.' };
          const [dot, lab] = FLAG[checked.flag];
          res.innerHTML = `<div style="border:1px solid var(--line);border-radius:10px;padding:10px 12px;">${dot} <b>${lab}</b> — ${esc(checked.note)}${checked.flag === 'red' ? '<br><span style="color:var(--ivory-dim);">Please check the UTR you typed and that the screenshot is the right payment. You can correct it, or submit anyway for a manual check.</span>' : ''}</div>`;
          go.textContent = checked.flag === 'red' ? 'Submit anyway' : 'Submit'; msg.textContent = '';
        } catch (er) { msg.textContent = 'That image could not be used. Please try another screenshot.'; }
        go.disabled = false;
      });
    });
  }
  window.VSUpi = { analyse, read, pay, FLAG, toJpeg };
})();
