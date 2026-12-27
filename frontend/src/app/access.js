// App access key (license) client. The key is bound to this device and checked
// with the Cloudflare Worker. Saved app data (profiles, chats, tarot) is never removed here.
const STORE_KEY = 'astro.access.v1';
const DEVICE_KEY = 'astro.device.v1';

function apiBase() {
  return (window.ASTRO_CONFIG?.apiBase || '').replace(/\/+$/, '');
}
function guard() {
  return window.ASTRO_CONFIG?.clientGuard || 'astro-pwa-v1';
}
function randHex(bytes) {
  const a = new Uint8Array(bytes);
  crypto.getRandomValues(a);
  return [...a].map((b) => b.toString(16).padStart(2, '0')).join('');
}

let memDevice = '';
export function getDeviceId() {
  if (memDevice) return memDevice;
  let id = '';
  try { id = localStorage.getItem(DEVICE_KEY) || ''; } catch (_e) { /* ignore */ }
  if (!/^[a-f0-9]{24,64}$/i.test(id)) {
    id = randHex(16);
    try { localStorage.setItem(DEVICE_KEY, id); } catch (_e) { /* ignore */ }
  }
  memDevice = id;
  return id;
}

function deviceLabel() {
  const ua = (typeof navigator !== 'undefined' && navigator.userAgent) || '';
  const platform = /Android/i.test(ua) ? 'Android' : /iPhone|iPad|iPod/i.test(ua) ? 'iOS' : /Windows/i.test(ua) ? 'Windows' : /Mac OS X/i.test(ua) ? 'Mac' : /Linux/i.test(ua) ? 'Linux' : 'Device';
  const browser = /Edg\//i.test(ua) ? 'Edge' : /OPR\//i.test(ua) ? 'Opera' : /Chrome\//i.test(ua) ? 'Chrome' : /Firefox\//i.test(ua) ? 'Firefox' : /Safari\//i.test(ua) ? 'Safari' : 'Browser';
  return (platform + ' · ' + browser).slice(0, 60);
}

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function normalizeKeyClient(raw) {
  const s = String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  let body = s;
  if (body.length === 15 && body.startsWith('MDA')) body = body.slice(3);
  if (body.length !== 12) return '';
  for (const ch of body) if (!ALPHABET.includes(ch)) return '';
  return `MDA-${body.slice(0, 4)}-${body.slice(4, 8)}-${body.slice(8, 12)}`;
}

export function loadLicense() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return null;
    const l = JSON.parse(raw);
    if (!l || typeof l.key !== 'string' || !l.key) return null;
    return l;
  } catch (_e) { return null; }
}
function saveLicense(l) {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(l)); } catch (_e) { /* ignore */ }
}
export function localNow(l = loadLicense()) {
  return Date.now() + (l?.offset || 0);
}
export function cachedActive(l = loadLicense()) {
  return !!(l && l.key && l.status === 'active' && l.expiresAt && l.expiresAt > localNow(l));
}

export function licenseHeaders() {
  const l = loadLicense();
  if (!l || !l.key) return {};
  return { 'X-Astro-Key': l.key, 'X-Astro-Device': getDeviceId() };
}

async function post(path, body) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 12000);
  let resp;
  try {
    resp = await fetch(apiBase() + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Astro-Client': guard() },
      body: JSON.stringify(body),
      signal: ctrl.signal
    });
  } catch (_e) {
    const err = new Error('network');
    err.code = 'network';
    throw err;
  } finally {
    clearTimeout(timer);
  }
  let j = null;
  try { j = await resp.json(); } catch (_e) { j = null; }
  if (!resp.ok && (!j || !j.error)) {
    const err = new Error(j?.error || 'http_' + resp.status);
    err.code = j?.error || (resp.status === 429 ? 'rate_limited' : 'unavailable');
    throw err;
  }
  if (!j) {
    const err = new Error('unavailable');
    err.code = 'unavailable';
    throw err;
  }
  return j;
}

// First activation on this device. Duration starts now (server time).
export async function activateKey(rawKey) {
  const key = normalizeKeyClient(rawKey);
  if (!key) {
    const err = new Error('invalid_key');
    err.code = 'invalid_key';
    throw err;
  }
  let j;
  try {
    j = await post('/api/access/activate', { key, deviceId: getDeviceId(), deviceLabel: deviceLabel() });
  } catch (e) {
    if (e.code === 'rate_limited') throw e;
    if (e.code === 'network') throw e;
    throw e;
  }
  if (!j.ok) {
    const err = new Error(j.error || 'invalid_key');
    err.code = j.error || 'invalid_key';
    throw err;
  }
  const lic = {
    key,
    status: 'active',
    expiresAt: j.expiresAt,
    offset: (j.serverNow || Date.now()) - Date.now(),
    plan: j.plan || '',
    guestName: j.guestName || '',
    checkedAt: Date.now()
  };
  saveLicense(lic);
  return lic;
}

// Server check. `soft` means a temporary network/rate problem, not a license decision.
export async function checkAccess() {
  const stored = loadLicense();
  if (!stored || !stored.key) return { ok: false, code: 'access_required' };
  try {
    const j = await post('/api/access/check', { key: stored.key, deviceId: getDeviceId() });
    if (j.ok) {
      const next = {
        ...stored,
        status: 'active',
        expiresAt: j.expiresAt,
        offset: (j.serverNow || Date.now()) - Date.now(),
        plan: j.plan || stored.plan,
        guestName: j.guestName || stored.guestName,
        checkedAt: Date.now(),
        lastError: ''
      };
      saveLicense(next);
      return { ok: true, expiresAt: j.expiresAt };
    }
    const code = j.error || 'access_required';
    const next = {
      ...stored,
      status: code === 'access_expired' ? 'expired' : stored.status,
      lastError: code,
      checkedAt: Date.now()
    };
    if (j.expiresAt) next.expiresAt = j.expiresAt;
    saveLicense(next);
    return { ok: false, code, expiresAt: j.expiresAt || stored.expiresAt };
  } catch (e) {
    const code = e.code || 'network';
    if (code === 'network' || code === 'rate_limited' || code === 'unavailable' || /^http_/.test(code)) {
      return { ok: false, code: code === 'rate_limited' ? 'rate_limited' : 'network', soft: true, expiresAt: stored.expiresAt };
    }
    return { ok: false, code };
  }
}

// ---------- denied handler (used by ai.js) ----------
let deniedHandler = null;
export function setAccessDeniedHandler(fn) { deniedHandler = fn; }
const LOCK_CODES = ['access_required', 'access_expired', 'access_revoked', 'device_mismatch', 'not_activated', 'invalid_key'];
export function isAccessErrorCode(code) { return LOCK_CODES.includes(code); }
export function notifyAccessError(code) {
  if (isAccessErrorCode(code) && typeof deniedHandler === 'function') deniedHandler(code);
}
