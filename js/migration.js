'use strict';
// Google Authenticator "Transfer accounts" format: otpauth-migration://offline?data=<base64 protobuf MigrationPayload>.
// MigrationPayload { repeated OtpParameters otp_parameters = 1; int32 version = 2; int32 batch_size = 3; int32 batch_index = 4; int32 batch_id = 5; }
// OtpParameters { bytes secret = 1; string name = 2; string issuer = 3; Algorithm algorithm = 4; DigitCount digits = 5; OtpType type = 6; int64 counter = 7; }
const Migration = (() => {
  const ALG = { 0: 'SHA1', 1: 'SHA1', 2: 'SHA256', 3: 'SHA512', 4: 'MD5' };
  const ALG_REV = { SHA1: 1, SHA256: 2, SHA512: 3 };
  const td = new TextDecoder();
  const te = new TextEncoder();

  function readVarint(buf, pos) {
    let result = 0, shift = 0, b;
    do {
      if (pos.i >= buf.length) throw new Error(t('Corrupted export data'));
      b = buf[pos.i++];
      result += (b & 0x7f) * Math.pow(2, shift);
      shift += 7;
    } while (b & 0x80);
    return result;
  }

  function parse(buf) {
    const fields = [];
    const pos = { i: 0 };
    while (pos.i < buf.length) {
      const tag = readVarint(buf, pos);
      const no = Math.floor(tag / 8), wt = tag % 8;
      if (wt === 0) fields.push({ no, wt, val: readVarint(buf, pos) });
      else if (wt === 2) {
        const len = readVarint(buf, pos);
        if (pos.i + len > buf.length) throw new Error(t('Corrupted export data'));
        fields.push({ no, wt, val: buf.subarray(pos.i, pos.i + len) });
        pos.i += len;
      } else if (wt === 1) pos.i += 8;
      else if (wt === 5) pos.i += 4;
      else throw new Error(t('Unknown export data format'));
    }
    return fields;
  }

  function decode(uri) {
    const m = /^otpauth-migration:\/\/offline\?(?:[^#]*&)?data=([^&#\s]+)/i.exec(String(uri).trim());
    if (!m) throw new Error(t('This is not a Google Authenticator export link'));
    const bytes = Otp.b64ToBytes(decodeURIComponent(m[1]).replace(/ /g, '+'));
    const res = { accounts: [], errors: [], batchSize: 1, batchIndex: 0, batchId: 0 };
    for (const f of parse(bytes)) {
      if (f.no === 1 && f.wt === 2) {
        const p = { secret: null, name: '', issuer: '', algorithm: 1, digits: 1, type: 2, counter: 0 };
        for (const g of parse(f.val)) {
          if (g.no === 1) p.secret = g.val;
          else if (g.no === 2) p.name = td.decode(g.val);
          else if (g.no === 3) p.issuer = td.decode(g.val);
          else if (g.no === 4) p.algorithm = g.val;
          else if (g.no === 5) p.digits = g.val;
          else if (g.no === 6) p.type = g.val;
          else if (g.no === 7) p.counter = g.val;
        }
        let name = p.name, issuer = p.issuer;
        // Google often stores "Issuer:account" inside name.
        const c = name.indexOf(':');
        if (c >= 0) {
          const pre = name.slice(0, c).trim();
          if (!issuer || pre === issuer) { issuer = issuer || pre; name = name.slice(c + 1).trim(); }
        }
        try {
          if (!p.secret || !p.secret.length) throw new Error(t('no secret'));
          res.accounts.push(Otp.normalize({
            type: p.type === 1 ? 'hotp' : 'totp',
            issuer, name,
            secret: Otp.base32Encode(p.secret),
            algorithm: ALG[p.algorithm] || 'SHA1',
            digits: p.digits === 2 ? 8 : 6,
            period: 30,
            counter: p.counter,
          }));
        } catch (e) {
          res.errors.push(`${issuer || name || t('Account')}: ${e.message}`);
        }
      } else if (f.no === 3 && f.wt === 0) res.batchSize = f.val;
      else if (f.no === 4 && f.wt === 0) res.batchIndex = f.val;
      else if (f.no === 5 && f.wt === 0) res.batchId = f.val;
    }
    return res;
  }

  function putVarint(arr, n) {
    while (n >= 128) { arr.push((n % 128) | 128); n = Math.floor(n / 128); }
    arr.push(n);
  }
  function putVarintField(arr, no, n) { putVarint(arr, no * 8); putVarint(arr, n); }
  function putBytes(arr, no, bytes) {
    putVarint(arr, no * 8 + 2);
    putVarint(arr, bytes.length);
    for (const b of bytes) arr.push(b);
  }

  // Google Authenticator only knows 30-second TOTP and 6/8 digits.
  const isCompatible = a => (a.type === 'hotp' || a.period === 30) && (a.digits === 6 || a.digits === 8);

  function encode(accounts, batchSize = 1, batchIndex = 0, batchId = 0) {
    const out = [];
    for (const a of accounts) {
      const p = [];
      putBytes(p, 1, Otp.base32Decode(a.secret));
      putBytes(p, 2, te.encode(a.name || a.issuer || 'account'));
      if (a.issuer) putBytes(p, 3, te.encode(a.issuer));
      putVarintField(p, 4, ALG_REV[a.algorithm] || 1);
      putVarintField(p, 5, a.digits === 8 ? 2 : 1);
      putVarintField(p, 6, a.type === 'hotp' ? 1 : 2);
      if (a.type === 'hotp') putVarintField(p, 7, a.counter || 0);
      putBytes(out, 1, p);
    }
    putVarintField(out, 2, 1);
    putVarintField(out, 3, batchSize);
    putVarintField(out, 4, batchIndex);
    putVarintField(out, 5, batchId);
    return 'otpauth-migration://offline?data=' + encodeURIComponent(Otp.bytesToB64(Uint8Array.from(out)));
  }

  // Splits accounts into QR-sized batches.
  function encodeBatches(accounts, perQr = 8) {
    const batchId = crypto.getRandomValues(new Uint32Array(1))[0] & 0x7fffffff;
    const chunks = [];
    for (let i = 0; i < accounts.length; i += perQr) chunks.push(accounts.slice(i, i + perQr));
    return chunks.map((c, i) => encode(c, chunks.length, i, batchId));
  }

  return { decode, encode, encodeBatches, isCompatible };
})();
