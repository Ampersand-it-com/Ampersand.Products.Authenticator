'use strict';
// Account storage in localStorage, optionally sealed with a password (PBKDF2-SHA256 -> AES-GCM-256).
const Vault = (() => {
  const STORAGE_KEY = 'ampersand.authenticator.v1';
  const ITERATIONS = 310000;
  const FORMAT = 'ampersand-authenticator';
  const te = new TextEncoder();
  const td = new TextDecoder();
  let key = null, salt = null, iterations = ITERATIONS;

  function raw() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY)); } catch { return null; }
  }
  function write(obj) { localStorage.setItem(STORAGE_KEY, JSON.stringify(obj)); }

  async function deriveKey(password, saltBytes, iter) {
    const base = await crypto.subtle.importKey('raw', te.encode(password), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: saltBytes, iterations: iter, hash: 'SHA-256' },
      base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  async function seal(k, text) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, te.encode(text));
    return { iv: Otp.bytesToB64(iv), data: Otp.bytesToB64(new Uint8Array(ct)) };
  }
  async function unseal(k, iv, data) {
    try {
      const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: Otp.b64ToBytes(iv) }, k, Otp.b64ToBytes(data));
      return td.decode(pt);
    } catch {
      throw new Error(t('Wrong password'));
    }
  }

  function status() {
    const r = raw();
    if (!r) return 'empty';
    if (r.encrypted) return key ? 'unlocked' : 'locked';
    return 'plain';
  }

  function loadPlain() {
    const r = raw();
    return r && !r.encrypted && Array.isArray(r.accounts) ? r.accounts : [];
  }

  async function unlock(password) {
    const r = raw();
    const s = Otp.b64ToBytes(r.salt);
    const k = await deriveKey(password, s, r.iterations || ITERATIONS);
    const payload = JSON.parse(await unseal(k, r.iv, r.data));
    key = k; salt = s; iterations = r.iterations || ITERATIONS;
    return payload.accounts || [];
  }

  async function save(accounts) {
    if (key) {
      const sealed = await seal(key, JSON.stringify({ accounts }));
      write({ version: 1, encrypted: true, iterations, salt: Otp.bytesToB64(salt), ...sealed });
    } else {
      write({ version: 1, encrypted: false, accounts });
    }
  }

  async function setPassword(password, accounts) {
    if (password) {
      salt = crypto.getRandomValues(new Uint8Array(16));
      iterations = ITERATIONS;
      key = await deriveKey(password, salt, iterations);
    } else {
      key = null; salt = null;
    }
    await save(accounts);
  }

  const isEncrypted = () => !!key;
  function lock() { key = null; salt = null; }
  function wipe() { localStorage.removeItem(STORAGE_KEY); key = null; salt = null; }

  async function encryptBackup(payload, password) {
    const s = crypto.getRandomValues(new Uint8Array(16));
    const k = await deriveKey(password, s, ITERATIONS);
    const sealed = await seal(k, JSON.stringify(payload));
    return { format: FORMAT, version: 1, encrypted: true, kdf: 'PBKDF2-SHA256', cipher: 'AES-GCM-256', iterations: ITERATIONS, salt: Otp.bytesToB64(s), ...sealed };
  }

  async function decryptBackup(file, password) {
    const k = await deriveKey(password, Otp.b64ToBytes(file.salt), file.iterations || ITERATIONS);
    return JSON.parse(await unseal(k, file.iv, file.data));
  }

  return { FORMAT, status, loadPlain, unlock, save, setPassword, isEncrypted, lock, wipe, encryptBackup, decryptBackup };
})();
