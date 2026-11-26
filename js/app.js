'use strict';
// UI: account list with live codes, add/edit, import (QR images, otpauth, Google migration, JSON), export, password lock.
(() => {
  const $ = (sel, root = document) => root.querySelector(sel);
  const SETTINGS_KEY = 'ampersand.authenticator.settings';

  // QR libraries load lazily: local copy in lib/ first (offline), CDN as fallback.
  const LIBS = {
    jsqr: { local: 'lib/jsQR.min.js', cdn: 'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.min.js', global: 'jsQR' },
    qrgen: { local: 'lib/qrcode.min.js', cdn: 'https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js', global: 'qrcode' },
  };

  let accounts = [];
  let filter = '';
  const cards = new Map();
  let settings = loadSettings();
  let lastActivity = Date.now();

  // ---------- helpers ----------
  function h(tag, props, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid);
    return el;
  }

  function loadSettings() {
    try { return { autoLockMin: 0, ...JSON.parse(localStorage.getItem(SETTINGS_KEY)) }; } catch { return { autoLockMin: 0 }; }
  }
  function saveSettings() { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch { /* ignore */ } }

  let toastTimer;
  function toast(msg, bad) {
    const t = $('#toast');
    t.textContent = msg;
    t.className = 'toast show' + (bad ? ' bad' : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.className = 'toast' + (bad ? ' bad' : ''); }, bad ? 4000 : 1800);
  }

  function hue(str) {
    let x = 0;
    for (const ch of str) x = (x * 31 + ch.codePointAt(0)) >>> 0;
    return x % 360;
  }
  function avatar(a) {
    const label = a.issuer || a.name || '?';
    return h('div', { class: 'avatar', style: `background:hsl(${hue(label.toLowerCase())} 50% 45%)` }, [...label][0].toUpperCase());
  }
  const title = a => a.issuer || a.name || t('Untitled');
  const subtitle = a => (a.issuer ? a.name : '');

  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); }
    catch {
      const ta = h('textarea', {}); ta.value = text; document.body.append(ta); ta.select();
      document.execCommand('copy'); ta.remove();
    }
  }

  function download(name, text, type = 'application/json') {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const a = h('a', { href: url, download: name });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const today = () => new Date().toISOString().slice(0, 10);

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src;
      s.onload = resolve;
      s.onerror = () => { s.remove(); reject(new Error(t('Failed to load {src}', { src }))); };
      document.head.append(s);
    });
  }
  const libPromises = {};
  function loadLib(name) {
    const L = LIBS[name];
    if (window[L.global]) return Promise.resolve();
    libPromises[name] ||= loadScript(L.local).catch(() => loadScript(L.cdn))
      .then(() => { if (!window[L.global]) throw new Error(t('QR library failed to load')); })
      .catch(e => { delete libPromises[name]; throw new Error(t('QR library is missing (no internet and no copy in lib/)')); });
    return libPromises[name];
  }

  async function qrImage(text) {
    await loadLib('qrgen');
    const qr = window.qrcode(0, 'M');
    qr.addData(text);
    qr.make();
    const img = new Image();
    img.className = 'qr';
    img.alt = 'QR';
    img.src = qr.createDataURL(6, 4);
    return img;
  }

  async function decodeQrImage(blob) {
    const bmp = await createImageBitmap(blob);
    if ('BarcodeDetector' in window) {
      try {
        const formats = await window.BarcodeDetector.getSupportedFormats();
        if (formats.includes('qr_code')) {
          const found = await new window.BarcodeDetector({ formats: ['qr_code'] }).detect(bmp);
          if (found.length) return found.map(f => f.rawValue);
        }
      } catch { /* fall back to jsQR */ }
    }
    await loadLib('jsqr');
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    for (const maxSide of [Infinity, 1600, 1000, 600]) {
      const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
      const w = Math.max(1, Math.round(bmp.width * scale)), hh = Math.max(1, Math.round(bmp.height * scale));
      canvas.width = w; canvas.height = hh;
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, hh);
      ctx.drawImage(bmp, 0, 0, w, hh);
      const r = window.jsQR(ctx.getImageData(0, 0, w, hh).data, w, hh, { inversionAttempts: 'attemptBoth' });
      if (r && r.data) return [r.data];
    }
    return [];
  }

  // ---------- storage ----------
  async function persist() {
    try { await Vault.save(accounts); }
    catch (e) { toast(t('Failed to save: {msg}', { msg: e.message }), true); }
  }

  // ---------- list ----------
  const RING = '<svg viewBox="0 0 36 36"><circle class="ring-bg" cx="18" cy="18" r="15.9155" fill="none" stroke-width="3"/>' +
    '<circle class="ring-fg" cx="18" cy="18" r="15.9155" fill="none" stroke-width="3" stroke-dasharray="100 100" stroke-linecap="round"/></svg><span></span>';

  function render() {
    const list = $('#list');
    list.replaceChildren();
    cards.clear();
    const q = filter.trim().toLowerCase();
    const shown = accounts.filter(a => !q || (a.issuer + ' ' + a.name).toLowerCase().includes(q));
    $('#empty').hidden = accounts.length > 0;
    $('#noResults').hidden = !(accounts.length && !shown.length);
    for (const a of shown) list.append(card(a));
    tick(true);
  }

  function card(a) {
    const codeEl = h('div', { class: 'code', title: t('Click to copy'), tabindex: '0', role: 'button' }, '··· ···');
    const nextEl = h('div', { class: 'next' });
    let side;
    const ref = { a, codeEl, nextEl, ring: null, secEl: null, lastKey: null, nextFor: null, el: null };
    if (a.type === 'hotp') {
      side = h('button', { class: 'hotp-next', title: t('Next code (counter +1)'), onclick: () => nextHotp(a) }, '↻');
    } else {
      side = h('div', { class: 'timer' });
      side.innerHTML = RING;
      ref.ring = side.querySelector('.ring-fg');
      ref.secEl = side.querySelector('span');
    }
    const el = h('article', { class: 'card', 'data-id': a.id },
      avatar(a),
      h('div', { class: 'info' },
        h('div', { class: 'issuer', text: title(a) }),
        h('div', { class: 'account', text: subtitle(a) }),
        codeEl, nextEl),
      side,
      h('div', { class: 'card-actions' },
        h('button', { class: 'icon-btn', title: t('QR code to move to a phone'), onclick: () => showQr(a) }, 'QR'),
        h('button', { class: 'icon-btn', title: t('Edit'), onclick: () => openAccount(a) }, '✎'),
        h('button', { class: 'icon-btn danger', title: t('Delete'), onclick: () => removeAccount(a) }, '✕')));
    ref.el = el;
    makeDraggable(el);
    codeEl.addEventListener('click', () => copyCode(ref));
    codeEl.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); copyCode(ref); } });
    cards.set(a.id, ref);
    return el;
  }

  function setCode(ref, key, compute) {
    compute().then(code => {
      if (ref.lastKey !== key) return;
      ref.code = code;
      ref.codeEl.classList.remove('err');
      ref.codeEl.textContent = Otp.format(code);
    }).catch(e => {
      ref.codeEl.classList.add('err');
      ref.codeEl.textContent = t('Error: {msg}', { msg: e.message });
    });
  }

  function tick(force) {
    const now = Date.now();
    for (const ref of cards.values()) {
      const a = ref.a;
      if (a.type === 'hotp') {
        const key = 'h' + a.counter;
        if (force || ref.lastKey !== key) { ref.lastKey = key; setCode(ref, key, () => Otp.hotp(a, a.counter)); }
        continue;
      }
      const step = Otp.totpStep(a, now);
      const left = Otp.secondsLeft(a, now);
      const key = 't' + step;
      if (force || ref.lastKey !== key) { ref.lastKey = key; setCode(ref, key, () => Otp.hotp(a, step)); }
      ref.ring.style.strokeDashoffset = String(100 * (1 - left / a.period));
      ref.secEl.textContent = String(Math.ceil(left));
      const expiring = left <= 5;
      ref.el.classList.toggle('expiring', expiring);
      if (left <= 7) {
        if (ref.nextFor !== step) {
          ref.nextFor = step;
          Otp.hotp(a, step + 1).then(c => { if (ref.nextFor === step) ref.nextEl.textContent = t('next {code}', { code: Otp.format(c) }); }).catch(() => {});
        }
      } else if (ref.nextFor !== null) {
        ref.nextFor = null;
        ref.nextEl.textContent = '';
      }
    }
    if (settings.autoLockMin > 0 && Vault.isEncrypted() && now - lastActivity > settings.autoLockMin * 60000) lockNow();
  }

  async function copyCode(ref) {
    const a = ref.a;
    try {
      const code = a.type === 'hotp' ? await Otp.hotp(a, a.counter) : await Otp.hotp(a, Otp.totpStep(a));
      await copyText(code);
      ref.el.classList.add('flash');
      setTimeout(() => ref.el.classList.remove('flash'), 400);
      toast(t('Code for {name} copied', { name: title(a) }));
    } catch (e) { toast(e.message, true); }
  }

  async function nextHotp(a) {
    a.counter += 1;
    await persist();
    tick();
    const ref = cards.get(a.id);
    if (ref) setTimeout(() => copyCode(ref), 50);
  }

  // ---------- drag & drop sorting ----------
  // The card moves live in the DOM while dragging; on drop the DOM order becomes the account order.
  // Disabled while a search filter is active, since only part of the list is visible then.
  let dragEl = null;

  function makeDraggable(el) {
    const enabled = !filter.trim();
    el.draggable = enabled;
    el.title = enabled ? t('Drag to reorder') : t('Sorting is unavailable while searching');
    el.addEventListener('dragstart', e => {
      if (!enabled || e.target !== el) return;
      dragEl = el;
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/x-authenticator-id', el.dataset.id);
      requestAnimationFrame(() => el.classList.add('dragging'));
    });
    el.addEventListener('dragend', finishDrag);
  }

  function onListDragOver(e) {
    if (!dragEl) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    const target = e.target.closest?.('.card');
    if (!target || target === dragEl) return;
    const list = $('#list');
    const rect = target.getBoundingClientRect();
    const oneColumn = getComputedStyle(list).gridTemplateColumns.split(' ').length === 1;
    const after = oneColumn ? e.clientY > rect.top + rect.height / 2 : e.clientX > rect.left + rect.width / 2;
    const ref = after ? target.nextElementSibling : target;
    if (ref !== dragEl && dragEl.nextElementSibling !== ref) list.insertBefore(dragEl, ref);
  }

  async function finishDrag() {
    if (!dragEl) return;
    dragEl.classList.remove('dragging');
    dragEl = null;
    const order = [...$('#list').children].map(c => c.dataset.id);
    const byId = new Map(accounts.map(a => [a.id, a]));
    if (order.length !== accounts.length || order.some(id => !byId.has(id))) { render(); return; }
    if (order.every((id, i) => accounts[i].id === id)) return;
    accounts = order.map(id => byId.get(id));
    await persist();
  }

  async function removeAccount(a) {
    if (!confirm(t('Delete “{name}”?\n\nWithout a backup the key cannot be restored, and you will not be able to sign in to the service with a code.', { name: title(a) + (subtitle(a) ? ' — ' + subtitle(a) : '') }))) return;
    accounts = accounts.filter(x => x !== a);
    await persist();
    render();
    toast(t('Deleted'));
  }

  // ---------- add / edit ----------
  let editing = null;
  function openAccount(a) {
    editing = a || null;
    $('#accTitle').textContent = a ? t('Edit key') : t('New key');
    $('#fIssuer').value = a ? a.issuer : '';
    $('#fName').value = a ? a.name : '';
    $('#fSecret').value = a ? a.secret : '';
    $('#fType').value = a ? a.type : 'totp';
    $('#fAlgorithm').value = a ? a.algorithm : 'SHA1';
    $('#fDigits').value = String(a ? a.digits : 6);
    $('#fPeriod').value = String(a ? a.period : 30);
    $('#fCounter').value = String(a ? a.counter : 0);
    $('#accAdvanced').open = !!a && (a.type !== 'totp' || a.algorithm !== 'SHA1' || a.digits !== 6 || a.period !== 30);
    $('#accErr').textContent = '';
    syncTypeFields();
    $('#dlgAccount').showModal();
    $('#fIssuer').focus();
  }
  function syncTypeFields() {
    const hotp = $('#fType').value === 'hotp';
    $('#fPeriodWrap').hidden = hotp;
    $('#fCounterWrap').hidden = !hotp;
  }

  async function submitAccount(e) {
    e.preventDefault();
    const raw = $('#fSecret').value.trim();
    // Allow pasting a whole otpauth:// link into the secret field.
    if (/^otpauth:/i.test(raw) && !editing) {
      try {
        const parsed = Otp.parseUri(raw);
        $('#dlgAccount').close();
        return addAccounts([parsed]);
      } catch (err) { $('#accErr').textContent = err.message; return; }
    }
    let acc;
    try {
      acc = Otp.normalize({
        id: editing?.id, createdAt: editing?.createdAt,
        type: $('#fType').value, issuer: $('#fIssuer').value, name: $('#fName').value, secret: raw,
        algorithm: $('#fAlgorithm').value, digits: $('#fDigits').value, period: $('#fPeriod').value, counter: $('#fCounter').value,
      });
      if (!acc.issuer && !acc.name) throw new Error(t('Enter a service or an account'));
    } catch (err) { $('#accErr').textContent = err.message; return; }

    if (editing) {
      const i = accounts.indexOf(editing);
      if (i >= 0) accounts[i] = acc;
      await persist();
      $('#dlgAccount').close();
      render();
      toast(t('Saved'));
    } else {
      if (accounts.some(x => Otp.sameSecret(x, acc)) && !confirm(t('A key with this secret already exists. Add it again?'))) return;
      $('#dlgAccount').close();
      addAccounts([acc]);
    }
  }

  async function addAccounts(list) {
    accounts.push(...list);
    await persist();
    render();
    toast(list.length === 1 ? t('Added: {name}', { name: title(list[0]) }) : t('Keys added: {n}', { n: list.length }));
  }

  // ---------- import ----------
  let candidates = [];
  let importErrors = [];

  function openImport() {
    candidates = [];
    importErrors = [];
    camSeen.clear();
    $('#impText').value = '';
    renderPreview();
    if (!$('#dlgImport').open) $('#dlgImport').showModal();
  }

  function tryNorm(x, res) {
    try { res.accounts.push(Otp.normalize({ ...x, id: undefined, createdAt: undefined })); }
    catch (e) { res.errors.push(`${x.issuer || x.name || t('entry')}: ${e.message}`); }
  }

  function parseUriInto(u, res) {
    try {
      if (/^otpauth-migration:/i.test(u)) {
        const m = Migration.decode(u);
        res.accounts.push(...m.accounts);
        res.errors.push(...m.errors);
        if (m.batchSize > 1) res.notes.push(t('Google: QR {i} of {n} — do not forget the rest', { i: m.batchIndex + 1, n: m.batchSize }));
      } else res.accounts.push(Otp.parseUri(u));
    } catch (e) { res.errors.push(e.message); }
  }

  async function parseJson(obj, res) {
    if (Array.isArray(obj)) {
      for (const x of obj) typeof x === 'string' ? parseUriInto(x, res) : tryNorm(x, res);
      return;
    }
    if (obj && obj.format === Vault.FORMAT) {
      if (obj.encrypted) {
        const pw = await askPassword(t('Backup file password'));
        if (pw == null) { res.errors.push(t('Import of the encrypted file was cancelled')); return; }
        try { obj = await Vault.decryptBackup(obj, pw); } catch (e) { res.errors.push(e.message); return; }
      }
      for (const x of obj.accounts || []) tryNorm(x, res);
      return;
    }
    if (obj && obj.db !== undefined) { // Aegis
      if (typeof obj.db === 'string') { res.errors.push(t('Encrypted Aegis export is not supported — export without encryption')); return; }
      for (const e of obj.db.entries || []) {
        tryNorm({ type: e.type, issuer: e.issuer, name: e.name, secret: e.info?.secret, algorithm: e.info?.algo,
          digits: e.info?.digits, period: e.info?.period, counter: e.info?.counter }, res);
      }
      return;
    }
    if (obj && Array.isArray(obj.services)) { // 2FAS
      for (const s of obj.services) {
        tryNorm({ type: s.otp?.tokenType, issuer: s.otp?.issuer || s.name, name: s.otp?.account || '', secret: s.secret,
          algorithm: s.otp?.algorithm, digits: s.otp?.digits, period: s.otp?.period, counter: s.otp?.counter }, res);
      }
      return;
    }
    if (obj && Array.isArray(obj.accounts)) { for (const x of obj.accounts) tryNorm(x, res); return; }
    res.errors.push(t('Unknown JSON format'));
  }

  async function parseImportText(text) {
    const res = { accounts: [], errors: [], notes: [] };
    const t = String(text || '').trim();
    if (!t) return res;
    if (t[0] === '{' || t[0] === '[') {
      let obj;
      try { obj = JSON.parse(t); } catch { obj = undefined; }
      if (obj !== undefined) { await parseJson(obj, res); return res; }
    }
    const uris = t.match(/otpauth(?:-migration)?:\/\/[^\s"'<>]+/gi) || [];
    if (!uris.length) {
      // A bare Base32 secret pasted on its own: open the manual form with it.
      res.errors.push(t('No otpauth:// links found — if this is just a key, add it via “+ Add”'));
    }
    for (const u of uris) parseUriInto(u, res);
    return res;
  }

  function addCandidates(res, source) {
    const prefix = source ? source + ': ' : '';
    for (const e of res.errors) importErrors.push(prefix + e);
    for (const n of res.notes || []) importErrors.push('ℹ ' + prefix + n);
    for (const acc of res.accounts) {
      if (candidates.some(c => Otp.sameSecret(c.acc, acc))) continue;
      const dup = accounts.some(x => Otp.sameSecret(x, acc));
      candidates.push({ acc, dup, checked: !dup });
    }
    renderPreview();
  }

  async function handleFiles(files) {
    for (const f of files) {
      if (!f) continue;
      const name = f.name || t('clipboard');
      try {
        if (f.type.startsWith('image/')) {
          const texts = await decodeQrImage(f);
          if (!texts.length) throw new Error(t('No QR code found in the image'));
          for (const t of texts) addCandidates(await parseImportText(t), name);
        } else {
          addCandidates(await parseImportText(await f.text()), name);
        }
      } catch (e) {
        addCandidates({ accounts: [], errors: [e.message] }, name);
      }
    }
  }

  // ---------- webcam QR scanning ----------
  // Google Authenticator shows its export only as QR codes (and blocks screenshots on Android),
  // so the PC webcam is the main way to bring them in.
  let camStream = null, camTimer = null;
  const camSeen = new Set();
  const camCanvas = document.createElement('canvas');

  async function toggleCam() {
    if (camStream) { stopCam(); return; }
    const status = $('#camStatus');
    try {
      await loadLib('jsqr');
      if (!navigator.mediaDevices?.getUserMedia) throw new Error(t('the browser does not allow camera access'));
      camStream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
    } catch (e) {
      camStream = null;
      toast(t('Camera unavailable: {msg}', { msg: e.name === 'NotAllowedError' ? t('access denied') : e.name === 'NotFoundError' ? t('camera not found') : e.message }), true);
      return;
    }
    const video = $('#camVideo');
    video.srcObject = camStream;
    await video.play().catch(() => {});
    $('#camBox').hidden = false;
    $('#impCam').textContent = t('■ Stop camera');
    status.textContent = camSeen.size ? t('QR codes read: {n}. Show the next one.', { n: camSeen.size }) : t('Looking for a QR code…');
    camTimer = setInterval(scanCamFrame, 200);
  }

  function scanCamFrame() {
    // Release the camera whenever the import dialog is gone, however it was closed.
    if (!$('#dlgImport').open) { stopCam(); return; }
    const video = $('#camVideo');
    if (!camStream || video.readyState < 2 || !video.videoWidth) return;
    const scale = Math.min(1, 960 / video.videoWidth);
    const w = Math.round(video.videoWidth * scale), hh = Math.round(video.videoHeight * scale);
    camCanvas.width = w; camCanvas.height = hh;
    const ctx = camCanvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(video, 0, 0, w, hh);
    const r = window.jsQR(ctx.getImageData(0, 0, w, hh).data, w, hh, { inversionAttempts: 'dontInvert' });
    if (!r || !r.data || camSeen.has(r.data)) return;
    camSeen.add(r.data);
    const box = $('#camBox');
    box.classList.add('hit');
    setTimeout(() => box.classList.remove('hit'), 500);
    parseImportText(r.data).then(res => {
      addCandidates(res, t('camera'));
      const batch = (res.notes || []).find(n => n.startsWith('Google'));
      $('#camStatus').textContent = t('QR codes read: {n}, accounts found: {m}.', { n: camSeen.size, m: candidates.length }) + (batch ? ` ${batch}.` : '');
    });
  }

  function stopCam() {
    clearInterval(camTimer);
    camTimer = null;
    if (camStream) camStream.getTracks().forEach(t => t.stop());
    camStream = null;
    $('#camVideo').srcObject = null;
    $('#camBox').hidden = true;
    $('#impCam').textContent = t('📷 Scan with camera');
  }

  function renderPreview() {
    const box = $('#impPreview');
    box.replaceChildren();
    for (const c of candidates) {
      const cb = h('input', { type: 'checkbox' });
      cb.checked = c.checked;
      cb.addEventListener('change', () => { c.checked = cb.checked; updateImportButton(); });
      box.append(h('label', { class: 'pick' }, cb, avatar(c.acc),
        h('span', { class: 't' }, title(c.acc), h('small', { text: subtitle(c.acc) })),
        c.acc.type === 'hotp' ? h('span', { class: 'badge' }, 'HOTP') : null,
        c.dup ? h('span', { class: 'badge' }, t('already added')) : null));
    }
    const errs = $('#impErrors');
    errs.replaceChildren(...importErrors.map(e => h('div', { text: e })));
    updateImportButton();
  }

  function updateImportButton() {
    const n = candidates.filter(c => c.checked).length;
    const btn = $('#impConfirm');
    btn.disabled = n === 0;
    btn.textContent = n ? t('Import ({n})', { n }) : t('Import');
    $('#impSummary').textContent = candidates.length ? t('Found: {n}', { n: candidates.length }) : '';
  }

  async function confirmImport() {
    const picked = candidates.filter(c => c.checked).map(c => c.acc);
    if (!picked.length) return;
    stopCam();
    $('#dlgImport').close();
    await addAccounts(picked);
  }

  // ---------- export ----------
  let expSelected = new Set();
  let expUris = [], expPage = 0;

  function openExport() {
    expSelected = new Set(accounts.map(a => a.id));
    const list = $('#expList');
    list.replaceChildren();
    for (const a of accounts) {
      const cb = h('input', { type: 'checkbox' });
      cb.checked = true;
      cb.dataset.id = a.id;
      cb.addEventListener('change', () => { cb.checked ? expSelected.add(a.id) : expSelected.delete(a.id); syncExport(); });
      list.append(h('label', { class: 'pick' }, cb, avatar(a), h('span', { class: 't' }, title(a), h('small', { text: subtitle(a) }))));
    }
    $('#expPassword').value = '';
    $('#expQrArea').hidden = true;
    $('#expGoogleWarn').textContent = '';
    syncExport();
    $('#dlgExport').showModal();
  }

  function syncExport() {
    const n = expSelected.size;
    $('#expAll').checked = n === accounts.length && n > 0;
    $('#expAll').indeterminate = n > 0 && n < accounts.length;
    $('#expCount').textContent = t('selected {n} of {total}', { n, total: accounts.length });
    for (const id of ['expJson', 'expGoogle', 'expTxt']) $('#' + id).disabled = n === 0;
    $('#expQrArea').hidden = true;
  }
  const selectedForExport = () => accounts.filter(a => expSelected.has(a.id));

  async function exportJson() {
    const pw = $('#expPassword').value;
    if (!pw && !confirm(t('The file has no password: anyone who opens it will see all keys. Continue?'))) return;
    const payload = { format: Vault.FORMAT, version: 1, exportedAt: new Date().toISOString(), accounts: selectedForExport() };
    const file = pw ? await Vault.encryptBackup(payload, pw) : payload;
    download(`authenticator-backup-${today()}${pw ? '-encrypted' : ''}.json`, JSON.stringify(file, null, 2));
    toast(t('File saved to Downloads'));
  }

  function exportTxt() {
    if (!confirm(t('otpauth:// links store keys in plain text. Continue?'))) return;
    download(`authenticator-otpauth-${today()}.txt`, selectedForExport().map(Otp.buildUri).join('\n') + '\n', 'text/plain');
  }

  async function exportGoogle() {
    const sel = selectedForExport();
    const ok = sel.filter(Migration.isCompatible);
    const bad = sel.filter(a => !Migration.isCompatible(a));
    $('#expGoogleWarn').textContent = bad.length
      ? t('Google Authenticator does not support a period other than 30 s or 7 digits — skipped: {list}. Move them via the QR button on the account into another app.', { list: bad.map(title).join(', ') })
      : '';
    if (!ok.length) { $('#expQrArea').hidden = true; return; }
    expUris = Migration.encodeBatches(ok, 8);
    expPage = 0;
    await showExpPage();
  }

  async function showExpPage() {
    try {
      const img = await qrImage(expUris[expPage]);
      $('#expQrBox').replaceChildren(img);
      $('#expPage').textContent = `${expPage + 1} / ${expUris.length}`;
      $('#expPrev').disabled = expPage === 0;
      $('#expNext').disabled = expPage === expUris.length - 1;
      $('#expQrArea').hidden = false;
    } catch (e) { toast(e.message, true); }
  }

  async function showQr(a) {
    const uri = Otp.buildUri(a);
    $('#qrTitle').textContent = title(a) + (subtitle(a) ? ' — ' + subtitle(a) : '');
    $('#qrUri').value = uri;
    $('#qrSecret').value = a.secret.replace(/(.{4})/g, '$1 ').trim();
    $('#qrBox').replaceChildren(h('div', { class: 'note center' }, t('Preparing QR…')));
    $('#dlgQr').showModal();
    try { $('#qrBox').replaceChildren(await qrImage(uri)); }
    catch (e) { $('#qrBox').replaceChildren(h('div', { class: 'error center', text: t('{msg}. The link and the key below can be copied manually.', { msg: e.message }) })); }
  }

  // ---------- password ----------
  let promptResolve = null;
  function askPassword(text) {
    $('#promptTitle').textContent = text;
    $('#promptInput').value = '';
    $('#dlgPrompt').showModal();
    $('#promptInput').focus();
    return new Promise(resolve => { promptResolve = resolve; });
  }
  function finishPrompt(value) {
    const r = promptResolve;
    promptResolve = null;
    if ($('#dlgPrompt').open) $('#dlgPrompt').close();
    if (r) r(value);
  }

  function openSecurity() {
    const enc = Vault.isEncrypted();
    $('#secStatus').replaceChildren(enc
      ? h('div', { class: 'note' }, t('✅ The vault is encrypted with a password (AES-256). You can change the password.'))
      : h('div', { class: 'warn-box' }, t('There is no password now: keys are stored in the browser in plain text. Set a password so the codes cannot be opened without it.')));
    $('#secPw1').value = '';
    $('#secPw2').value = '';
    $('#secErr').textContent = '';
    $('#secRemove').hidden = !enc;
    $('#secLock').hidden = !enc;
    $('#secAutoLock').value = String(settings.autoLockMin || 0);
    $('#dlgSecurity').showModal();
  }

  async function setPassword() {
    const p1 = $('#secPw1').value, p2 = $('#secPw2').value;
    if (p1.length < 4) { $('#secErr').textContent = t('At least 4 characters'); return; }
    if (p1 !== p2) { $('#secErr').textContent = t('Passwords do not match'); return; }
    await Vault.setPassword(p1, accounts);
    $('#dlgSecurity').close();
    toast(t('Password set'));
  }

  async function removePassword() {
    if (!confirm(t('Remove the password? Keys will be stored unencrypted.'))) return;
    await Vault.setPassword(null, accounts);
    $('#dlgSecurity').close();
    toast(t('Password removed'));
  }

  function lockNow() {
    for (const d of document.querySelectorAll('dialog[open]')) d.close();
    Vault.lock();
    accounts = [];
    render();
    showLock();
  }

  function showLock() {
    $('#lock').hidden = false;
    $('#lockPw').value = '';
    $('#lockErr').textContent = '';
    setTimeout(() => $('#lockPw').focus(), 0);
  }

  async function submitLock(e) {
    e.preventDefault();
    try {
      accounts = await Vault.unlock($('#lockPw').value);
      $('#lock').hidden = true;
      lastActivity = Date.now();
      render();
    } catch (err) {
      $('#lockErr').textContent = err.message;
      $('#lockPw').select();
    }
  }

  function wipeAll() {
    if (!confirm(t('Delete ALL keys from this browser? They can only be restored from a backup.'))) return;
    if (!confirm(t('Are you sure? This cannot be undone.'))) return;
    Vault.wipe();
    accounts = [];
    $('#lock').hidden = true;
    render();
  }

  // ---------- wiring ----------
  function wire() {
    $('#btnAdd').addEventListener('click', () => openAccount());
    $('#btnImport').addEventListener('click', openImport);
    $('#btnExport').addEventListener('click', () => accounts.length ? openExport() : toast(t('Nothing to export')));
    $('#btnSecurity').addEventListener('click', openSecurity);
    document.querySelectorAll('[data-open]').forEach(b => b.addEventListener('click', () => b.dataset.open === 'add' ? openAccount() : openImport()));
    document.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => b.closest('dialog').close()));

    $('#search').addEventListener('input', e => { filter = e.target.value; render(); });
    $('#list').addEventListener('dragover', onListDragOver);
    $('#list').addEventListener('drop', e => { if (dragEl) e.preventDefault(); });
    $('#year').textContent = String(new Date().getFullYear());
    $('#accForm').addEventListener('submit', submitAccount);
    $('#fType').addEventListener('change', syncTypeFields);

    $('#impFiles').addEventListener('change', async e => { await handleFiles([...e.target.files]); e.target.value = ''; });
    $('#impParse').addEventListener('click', async () => addCandidates(await parseImportText($('#impText').value)));
    $('#impConfirm').addEventListener('click', confirmImport);
    $('#impCam').addEventListener('click', toggleCam);
    $('#dlgImport').addEventListener('close', stopCam);
    const dz = $('#dropzone');
    dz.addEventListener('dragover', e => { e.preventDefault(); dz.classList.add('over'); });
    dz.addEventListener('dragleave', () => dz.classList.remove('over'));

    // Drop anywhere: open import with the files.
    window.addEventListener('dragover', e => { if (e.dataTransfer?.types?.includes('Files')) e.preventDefault(); });
    window.addEventListener('drop', async e => {
      if (!e.dataTransfer?.files?.length || !$('#lock').hidden) return;
      e.preventDefault();
      dz.classList.remove('over');
      if (!$('#dlgImport').open) openImport();
      await handleFiles([...e.dataTransfer.files]);
    });

    // Ctrl+V: screenshot of a QR or otpauth link goes straight to import.
    document.addEventListener('paste', async e => {
      if (!$('#lock').hidden) return;
      const items = [...(e.clipboardData?.items || [])];
      const img = items.find(i => i.type.startsWith('image/'));
      if (img) {
        e.preventDefault();
        if (!$('#dlgImport').open) openImport();
        await handleFiles([img.getAsFile()]);
        return;
      }
      if (e.target.matches?.('input, textarea')) return;
      const text = e.clipboardData?.getData('text') || '';
      if (/otpauth/i.test(text) || /^\s*[{[]/.test(text)) {
        e.preventDefault();
        if (!$('#dlgImport').open) openImport();
        addCandidates(await parseImportText(text));
      }
    });

    $('#expAll').addEventListener('change', e => {
      expSelected = e.target.checked ? new Set(accounts.map(a => a.id)) : new Set();
      $('#expList').querySelectorAll('input').forEach(cb => { cb.checked = e.target.checked; });
      syncExport();
    });
    $('#expJson').addEventListener('click', () => exportJson().catch(e => toast(e.message, true)));
    $('#expTxt').addEventListener('click', exportTxt);
    $('#expGoogle').addEventListener('click', () => exportGoogle().catch(e => toast(e.message, true)));
    $('#expPrev').addEventListener('click', () => { if (expPage > 0) { expPage--; showExpPage(); } });
    $('#expNext').addEventListener('click', () => { if (expPage < expUris.length - 1) { expPage++; showExpPage(); } });

    $('#qrCopy').addEventListener('click', async () => { await copyText($('#qrUri').value); toast(t('Link copied')); });
    $('#qrCopySecret').addEventListener('click', async () => { await copyText($('#qrSecret').value.replace(/\s/g, '')); toast(t('Key copied')); });
    $('#dlgQr').addEventListener('close', () => { $('#qrBox').replaceChildren(); $('#qrUri').value = ''; $('#qrSecret').value = ''; });

    $('#secSet').addEventListener('click', () => setPassword().catch(e => { $('#secErr').textContent = e.message; }));
    $('#secRemove').addEventListener('click', () => removePassword().catch(e => toast(e.message, true)));
    $('#secLock').addEventListener('click', lockNow);
    $('#secAutoLock').addEventListener('change', e => { settings.autoLockMin = +e.target.value; saveSettings(); });

    $('#promptForm').addEventListener('submit', e => { e.preventDefault(); finishPrompt($('#promptInput').value); });
    $('#promptCancel').addEventListener('click', () => finishPrompt(null));
    $('#dlgPrompt').addEventListener('close', () => finishPrompt(null));

    $('#lockForm').addEventListener('submit', submitLock);
    $('#lockWipe').addEventListener('click', wipeAll);

    document.addEventListener('keydown', e => {
      if (e.key === '/' && !e.target.matches('input, textarea, select') && !document.querySelector('dialog[open]')) {
        e.preventDefault();
        $('#search').focus();
      }
    });
    for (const ev of ['mousemove', 'keydown', 'click', 'wheel']) document.addEventListener(ev, () => { lastActivity = Date.now(); }, { passive: true });
  }

  function boot() {
    if (!window.crypto?.subtle) {
      document.body.replaceChildren(h('div', { class: 'empty' }, t('The browser does not provide cryptography on this page. Open index.html directly as a file or via https/localhost.')));
      return;
    }
    I18n.apply();
    I18n.bindSelect($('#lang'));
    // Dialogs are modal, so a language switch only happens on the main screen: re-render the live list.
    I18n.onChange(() => render());
    wire();
    if (Vault.status() === 'locked') showLock();
    else { accounts = Vault.loadPlain(); render(); }
    setInterval(() => { if ($('#lock').hidden) tick(); }, 250);
  }

  boot();
})();
