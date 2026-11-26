'use strict';
// OTP core: Base32, HOTP/TOTP (RFC 4226 / 6238) via WebCrypto, otpauth:// parse/build.
const Otp = (() => {
  const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const HASHES = { SHA1: 'SHA-1', SHA256: 'SHA-256', SHA512: 'SHA-512' };
  const keyCache = new Map();

  function base32Decode(input) {
    const clean = String(input || '').toUpperCase().replace(/[\s=-]/g, '');
    let bits = 0, value = 0;
    const out = [];
    for (const ch of clean) {
      const idx = B32.indexOf(ch);
      if (idx < 0) throw new Error(t('Invalid character in the secret: “{ch}”', { ch }));
      value = ((value << 5) | idx) & 0xffff;
      bits += 5;
      if (bits >= 8) { bits -= 8; out.push((value >>> bits) & 0xff); }
    }
    if (!out.length) throw new Error(t('Empty or too short secret'));
    return new Uint8Array(out);
  }

  function base32Encode(bytes) {
    let bits = 0, value = 0, out = '';
    for (const b of bytes) {
      value = ((value << 8) | b) & 0xffff;
      bits += 8;
      while (bits >= 5) { bits -= 5; out += B32[(value >>> bits) & 31]; }
    }
    if (bits > 0) out += B32[(value << (5 - bits)) & 31];
    return out;
  }

  function bytesToB64(bytes) {
    let s = '';
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(s);
  }

  function b64ToBytes(s) {
    s = String(s).replace(/-/g, '+').replace(/_/g, '/').replace(/\s/g, '');
    while (s.length % 4) s += '=';
    const bin = atob(s);
    return Uint8Array.from(bin, c => c.charCodeAt(0));
  }

  function newId() {
    return crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2);
  }

  // Validates and canonicalizes an account; throws a human-readable error.
  function normalize(a) {
    const type = String(a.type || 'totp').toLowerCase();
    if (type !== 'totp' && type !== 'hotp') throw new Error(t('Unsupported type: {type}', { type }));
    const algorithm = String(a.algorithm || 'SHA1').toUpperCase().replace('-', '');
    if (!HASHES[algorithm]) throw new Error(t('Unsupported algorithm: {alg}', { alg: algorithm }));
    const digits = parseInt(a.digits || 6, 10);
    if (![6, 7, 8].includes(digits)) throw new Error(t('Digits must be 6–8, not {d}', { d: a.digits }));
    const period = parseInt(a.period || 30, 10);
    if (!(period >= 1 && period <= 3600)) throw new Error(t('Period must be 1–3600 seconds'));
    const counter = Math.max(0, parseInt(a.counter || 0, 10) || 0);
    const secret = base32Encode(base32Decode(a.secret));
    return {
      id: a.id || newId(),
      type,
      issuer: String(a.issuer || '').trim(),
      name: String(a.name || '').trim(),
      secret, algorithm, digits, period, counter,
      createdAt: a.createdAt || Date.now(),
    };
  }

  function safeDecode(s) {
    try { return decodeURIComponent(s); } catch { return s; }
  }

  function parseUri(uri) {
    const m = /^otpauth:\/\/(totp|hotp)\/([^?#]*)(?:\?([^#]*))?/i.exec(String(uri).trim());
    if (!m) throw new Error(t('This is not an otpauth:// link'));
    const label = safeDecode(m[2]);
    const params = new URLSearchParams(m[3] || '');
    let issuer = '', name = label;
    const colon = label.indexOf(':');
    if (colon >= 0) { issuer = label.slice(0, colon).trim(); name = label.slice(colon + 1).trim(); }
    if (params.get('issuer')) issuer = params.get('issuer').trim();
    return normalize({
      type: m[1], issuer, name,
      secret: params.get('secret'),
      algorithm: params.get('algorithm'),
      digits: params.get('digits'),
      period: params.get('period'),
      counter: params.get('counter'),
    });
  }

  function buildUri(a) {
    const label = (a.issuer ? encodeURIComponent(a.issuer) + ':' : '') + encodeURIComponent(a.name || a.issuer || 'account');
    const p = new URLSearchParams({ secret: a.secret });
    if (a.issuer) p.set('issuer', a.issuer);
    p.set('algorithm', a.algorithm);
    p.set('digits', String(a.digits));
    if (a.type === 'hotp') p.set('counter', String(a.counter)); else p.set('period', String(a.period));
    return `otpauth://${a.type}/${label}?${p.toString().replace(/\+/g, '%20')}`;
  }

  function hmacKey(secret, algorithm) {
    const id = algorithm + ':' + secret;
    let k = keyCache.get(id);
    if (!k) {
      k = crypto.subtle.importKey('raw', base32Decode(secret), { name: 'HMAC', hash: HASHES[algorithm] }, false, ['sign']);
      keyCache.set(id, k);
    }
    return k;
  }

  async function hotp(a, counter) {
    const key = await hmacKey(a.secret, a.algorithm || 'SHA1');
    const msg = new ArrayBuffer(8);
    const dv = new DataView(msg);
    dv.setUint32(0, Math.floor(counter / 0x100000000));
    dv.setUint32(4, counter >>> 0);
    const mac = new Uint8Array(await crypto.subtle.sign('HMAC', key, msg));
    const o = mac[mac.length - 1] & 0x0f;
    const bin = ((mac[o] & 0x7f) << 24) | (mac[o + 1] << 16) | (mac[o + 2] << 8) | mac[o + 3];
    const digits = a.digits || 6;
    return String(bin % 10 ** digits).padStart(digits, '0');
  }

  const totpStep = (a, now = Date.now()) => Math.floor(now / 1000 / (a.period || 30));
  const secondsLeft = (a, now = Date.now()) => (a.period || 30) - (now / 1000) % (a.period || 30);

  function format(code) {
    if (!code) return '';
    if (code.length === 6) return code.slice(0, 3) + ' ' + code.slice(3);
    if (code.length === 8) return code.slice(0, 4) + ' ' + code.slice(4);
    return code.slice(0, 3) + ' ' + code.slice(3);
  }

  const sameSecret = (x, y) => x.secret === y.secret && x.type === y.type;

  return { base32Decode, base32Encode, bytesToB64, b64ToBytes, newId, normalize, parseUri, buildUri, hotp, totpStep, secondsLeft, format, sameSecret };
})();
