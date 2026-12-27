// MyDivineAstro access control + admin console backend.
// Secrets (never in frontend or repo): ADMIN_USERNAME, ADMIN_PASSWORD_HASH (PBKDF2), ADMIN_ORIGINS.
// Bindings: DB (D1), RATE (KV).
const MIN = 60000;
const DAY = 86400000;
const MAX_MINUTES = 5256000; // 3650 days
const ADMIN_SESSION_TTL = 12 * 3600000;
const KEY_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 32 chars, no I/O/0/1
const enc = new TextEncoder();

// ---------- helpers ----------
function json(data, status, cors = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...cors }
  });
}

function clientIp(request) {
  return String(request.headers.get('cf-connecting-ip') || request.headers.get('x-forwarded-for') || 'anon').split(',')[0].trim();
}

function randomHex(bytes = 16) {
  const a = new Uint8Array(bytes);
  crypto.getRandomValues(a);
  return [...a].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function bytesToHex(bytes) {
  return [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function hexToBytes(hex) {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}

function b64url(bytes) {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function timingSafeEqualStr(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  let diff = a.length ^ b.length;
  const n = Math.max(a.length, b.length);
  for (let i = 0; i < n; i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}

async function sha256hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', enc.encode(String(text)));
  return bytesToHex(new Uint8Array(buf));
}

function cleanText(v, max) {
  return String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
}

function toInt(v, min, max) {
  const n = Number(v);
  if (!Number.isFinite(n)) return null;
  const i = Math.floor(n);
  if (i < min || i > max) return null;
  return i;
}

function validDevice(deviceId) {
  return /^[A-Za-z0-9_-]{16,80}$/.test(String(deviceId || ''));
}

export function normalizeKey(raw) {
  const s = String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  let body = s;
  if (body.length === 15 && body.startsWith('MDA')) body = body.slice(3);
  if (body.length !== 12) return '';
  for (const ch of body) if (!KEY_ALPHABET.includes(ch)) return '';
  return `MDA-${body.slice(0, 4)}-${body.slice(4, 8)}-${body.slice(8, 12)}`;
}

function generateKey() {
  let out = '';
  const buf = new Uint8Array(32);
  while (out.length < 12) {
    crypto.getRandomValues(buf);
    for (const b of buf) {
      if (b >= 160) continue; // 5 * 32 = 160, rejection sampling for zero bias
      out += KEY_ALPHABET[b & 31];
      if (out.length === 12) break;
    }
  }
  return `MDA-${out.slice(0, 4)}-${out.slice(4, 8)}-${out.slice(8, 12)}`;
}

function formatDuration(minutes) {
  const m = Math.max(1, Math.round(Number(minutes) || 0));
  if (m < 60) return m + ' minute' + (m === 1 ? '' : 's');
  const totalH = Math.floor(m / 60);
  const remM = m % 60;
  if (totalH < 24) return totalH + ' hour' + (totalH === 1 ? '' : 's') + (remM ? ' ' + remM + ' minute' + (remM === 1 ? '' : 's') : '');
  const d = Math.floor(totalH / 24);
  const h = totalH % 24;
  return d + ' day' + (d === 1 ? '' : 's') + (h ? ' ' + h + ' hour' + (h === 1 ? '' : 's') : '');
}

function licenseMinutes(row) {
  const m = Number(row && row.duration_minutes);
  if (Number.isFinite(m) && m > 0) return Math.floor(m);
  const d = Number(row && row.duration_days);
  return Math.max(1, Math.floor(Number.isFinite(d) && d > 0 ? d : 30)) * 1440;
}

// Accepts { durationMinutes } (preferred) or legacy { days }.
function durationInput(body) {
  if (body && body.durationMinutes !== undefined && body.durationMinutes !== null) {
    const m = toInt(body.durationMinutes, 1, MAX_MINUTES);
    return m ? { minutes: m } : null;
  }
  const d = toInt(body && body.days, 1, 3650);
  return d ? { minutes: d * 1440 } : null;
}

function fmtIST(ms) {
  try {
    return new Date(ms).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  } catch (_e) {
    return new Date(ms).toISOString();
  }
}

// ---------- password / session ----------
async function derivePassword(password, saltHex, iterations) {
  const key = await crypto.subtle.importKey('raw', enc.encode(String(password)), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: hexToBytes(saltHex), iterations, hash: 'SHA-256' }, key, 256);
  return bytesToHex(new Uint8Array(bits));
}

async function verifyAdminCredentials(env, username, password) {
  if (!env.ADMIN_USERNAME || !env.ADMIN_PASSWORD_HASH) return false;
  const uGiven = await sha256hex(String(username));
  const uWant = await sha256hex(String(env.ADMIN_USERNAME));
  const userOk = timingSafeEqualStr(uGiven, uWant);
  const parts = String(env.ADMIN_PASSWORD_HASH).split('$');
  if (parts.length !== 5 || parts[0] !== 'pbkdf2' || parts[1] !== 'sha256') return false;
  const iterations = parseInt(parts[2], 10);
  if (!(iterations >= 10000 && iterations <= 100000)) return false;
  if (!/^[0-9a-f]+$/i.test(parts[3]) || parts[3].length < 16 || !/^[0-9a-f]+$/i.test(parts[4])) return false;
  const derived = await derivePassword(password, parts[3], iterations);
  return userOk && timingSafeEqualStr(derived, parts[4].toLowerCase());
}

async function getAdminSession(request, env) {
  const h = request.headers.get('Authorization') || '';
  const m = /^Bearer\s+([A-Za-z0-9_-]{20,200})$/.exec(h);
  if (!m) return null;
  const hash = await sha256hex(m[1]);
  const now = Date.now();
  const row = await env.DB.prepare('SELECT token_hash, expires_at FROM admin_sessions WHERE token_hash = ?').bind(hash).first();
  if (!row) return null;
  if (row.expires_at <= now) {
    await env.DB.prepare('DELETE FROM admin_sessions WHERE token_hash = ?').bind(hash).run();
    return null;
  }
  return { hash, expiresAt: row.expires_at };
}

// ---------- events / expiry ----------
async function addEvent(env, e, now = Date.now()) {
  await env.DB.prepare('INSERT INTO events (id, type, license_id, guest_name, message, created_at, read) VALUES (?,?,?,?,?,?,?)')
    .bind('ev_' + randomHex(8), e.type, e.license_id || null, e.guest_name || '', e.message, now, e.read ? 1 : 0)
    .run();
}

async function ensureExpired(env, row, now) {
  if (!row) return row;
  if (row.status === 'active' && row.expires_at && row.expires_at <= now) {
    const res = await env.DB.prepare("UPDATE licenses SET status = 'expired', updated_at = ? WHERE id = ? AND status = 'active'")
      .bind(now, row.id).run();
    if (res.meta && res.meta.changes > 0) {
      await addEvent(env, {
        type: 'expired',
        license_id: row.id,
        guest_name: row.guest_name,
        message: `${row.guest_name}'s access ended (${formatDuration(licenseMinutes(row))} key). Renew it to unlock the app.`,
        read: 0
      }, now);
    }
    row.status = 'expired';
  }
  return row;
}

export async function syncExpired(env, now = Date.now()) {
  if (!env.DB) return 0;
  const { results } = await env.DB.prepare("SELECT id, guest_name, status, expires_at, duration_days, duration_minutes FROM licenses WHERE status = 'active' AND expires_at IS NOT NULL AND expires_at <= ?")
    .bind(now).all();
  let n = 0;
  for (const row of results || []) {
    await ensureExpired(env, row, now);
    n++;
  }
  return n;
}

// ---------- license validation ----------
async function validateLicense(env, keyRaw, deviceId) {
  const key = normalizeKey(keyRaw);
  if (!key) return { ok: false, code: 'invalid_key' };
  if (!validDevice(deviceId)) return { ok: false, code: 'device_mismatch' };
  const now = Date.now();
  let row = await env.DB.prepare('SELECT * FROM licenses WHERE key = ?').bind(key).first();
  if (!row) return { ok: false, code: 'invalid_key' };
  await ensureExpired(env, row, now);
  if (row.status === 'revoked') return { ok: false, code: 'access_revoked', expiresAt: row.expires_at };
  if (!row.device_id) return { ok: false, code: 'not_activated', expiresAt: row.expires_at };
  if (row.device_id !== deviceId) return { ok: false, code: 'device_mismatch', expiresAt: row.expires_at };
  if (row.status === 'expired' || !row.expires_at || row.expires_at <= now) return { ok: false, code: 'access_expired', expiresAt: row.expires_at };
  if (row.status !== 'active') return { ok: false, code: 'access_required', expiresAt: row.expires_at };
  return { ok: true, license: row, key };
}

// Used by /api/chat and /api/tts so an expired or revoked key cannot use the AI even directly.
export async function requireLicense(request, env) {
  const rawKey = request.headers.get('X-Astro-Key') || '';
  const deviceId = request.headers.get('X-Astro-Device') || '';
  if (!rawKey) return { ok: false, code: 'access_required' };
  if (!env.DB) return { ok: false, code: 'access_unavailable' };
  try {
    return await validateLicense(env, rawKey, deviceId);
  } catch (e) {
    console.log('requireLicense error:', String(e?.message || e).slice(0, 160));
    return { ok: false, code: 'access_unavailable' };
  }
}

export function accessErrorMessage(code) {
  switch (code) {
    case 'access_required': return 'Enter your access key to use MyDivineAstro.';
    case 'access_expired': return 'Your access period has ended. Contact the admin to renew it. Your saved data is safe.';
    case 'access_revoked': return 'This access key has been stopped. Contact the admin.';
    case 'device_mismatch': return 'This key is active on another device. Contact the admin to reset the device.';
    case 'not_activated': return 'Activate your key inside the MyDivineAstro app first.';
    case 'invalid_key': return 'This access key is not valid.';
    case 'access_unavailable': return 'Access service is not available right now. Please try again shortly.';
    default: return 'Access denied.';
  }
}

// ---------- public app endpoints: /api/access/activate | /api/access/check ----------
export async function handleAccess(request, env, pathname, cors) {
  if (request.method !== 'POST') return json({ ok: false, error: 'method_not_allowed' }, 405, cors);
  let body;
  try { body = await request.json(); } catch (_e) { return json({ ok: false, error: 'bad_request' }, 400, cors); }
  if (!env.DB) return json({ ok: false, error: 'access_unavailable' }, 503, cors);
  const keyRaw = body.key;
  const deviceId = cleanText(body.deviceId, 80);
  const deviceLabel = cleanText(body.deviceLabel, 60);
  const now = Date.now();

  try {
    if (pathname === '/api/access/activate') {
      const key = normalizeKey(keyRaw);
      if (!key) return json({ ok: false, error: 'invalid_key' }, 404, cors);
      if (!validDevice(deviceId)) return json({ ok: false, error: 'bad_request' }, 400, cors);
      let row = await env.DB.prepare('SELECT * FROM licenses WHERE key = ?').bind(key).first();
      if (!row) return json({ ok: false, error: 'invalid_key' }, 404, cors);
      await ensureExpired(env, row, now);
      if (row.status === 'revoked') return json({ ok: false, error: 'access_revoked', serverNow: now }, 403, cors);
      if (row.device_id && row.device_id !== deviceId) return json({ ok: false, error: 'device_mismatch', serverNow: now }, 403, cors);

      if (!row.device_id) {
        if (row.status !== 'unused') return json({ ok: false, error: row.status === 'expired' ? 'access_expired' : 'access_required', expiresAt: row.expires_at, serverNow: now }, 403, cors);
        const expiresAt = now + licenseMinutes(row) * MIN;
        const res = await env.DB.prepare("UPDATE licenses SET device_id = ?, device_label = ?, activated_at = ?, expires_at = ?, status = 'active', updated_at = ? WHERE id = ? AND device_id IS NULL AND status = 'unused'")
          .bind(deviceId, deviceLabel, now, expiresAt, now, row.id).run();
        if (res.meta && res.meta.changes > 0) {
          await addEvent(env, {
            type: 'activated',
            license_id: row.id,
            guest_name: row.guest_name,
            message: `${row.guest_name} activated ${row.key} on ${deviceLabel || 'a device'} (${formatDuration(licenseMinutes(row))}).`,
            read: 0
          }, now);
        }
        row = await env.DB.prepare('SELECT * FROM licenses WHERE id = ?').bind(row.id).first();
        if (row.device_id !== deviceId) return json({ ok: false, error: 'device_mismatch', serverNow: now }, 403, cors);
        await ensureExpired(env, row, now);
      }

      if (row.status === 'expired' || !row.expires_at || row.expires_at <= now) {
        return json({ ok: false, error: 'access_expired', expiresAt: row.expires_at, serverNow: now }, 403, cors);
      }
      if (row.status !== 'active') return json({ ok: false, error: 'access_required', serverNow: now }, 403, cors);
      return json({ ok: true, status: 'active', expiresAt: row.expires_at, serverNow: now, plan: row.plan, guestName: row.guest_name }, 200, cors);
    }

    if (pathname === '/api/access/check') {
      if (!normalizeKey(keyRaw)) return json({ ok: false, error: rawKey ? 'invalid_key' : 'access_required', serverNow: now }, 200, cors);
      const r = await validateLicense(env, keyRaw, deviceId);
      if (!r.ok) return json({ ok: false, error: r.code, expiresAt: r.expiresAt || null, serverNow: now }, 200, cors);
      return json({ ok: true, status: 'active', expiresAt: r.license.expires_at, serverNow: now, plan: r.license.plan, guestName: r.license.guest_name }, 200, cors);
    }

    return json({ ok: false, error: 'not_found' }, 404, cors);
  } catch (e) {
    console.log('handleAccess error:', String(e?.message || e).slice(0, 200));
    return json({ ok: false, error: 'access_unavailable' }, 503, cors);
  }
}

// ---------- admin endpoints ----------
function publicLicense(row) {
  return row || null;
}

export async function handleAdmin(request, env, url, cors) {
  const path = url.pathname;
  if (!env.DB) return json({ ok: false, error: 'admin_not_configured' }, 503, cors);

  if (path === '/api/admin/login') {
    if (request.method !== 'POST') return json({ ok: false, error: 'method_not_allowed' }, 405, cors);
    let body;
    try { body = await request.json(); } catch (_e) { return json({ ok: false, error: 'bad_request' }, 400, cors); }
    const username = cleanText(body.username, 64);
    const password = String(body.password || '').slice(0, 200);
    if (!username || !password) return json({ ok: false, error: 'bad_request' }, 400, cors);
    if (!env.ADMIN_USERNAME || !env.ADMIN_PASSWORD_HASH) return json({ ok: false, error: 'admin_not_configured' }, 503, cors);

    const ip = clientIp(request);
    const failKey = 'adminfail:' + (await sha256hex(ip + '|' + username.toLowerCase())).slice(0, 40);
    const ipFailKey = 'adminfailip:' + (await sha256hex(ip)).slice(0, 40);
    if (env.RATE) {
      try {
        const fails = parseInt((await env.RATE.get(failKey)) || '0', 10);
        const ipFails = parseInt((await env.RATE.get(ipFailKey)) || '0', 10);
        if (fails >= 8 || ipFails >= 25) return json({ ok: false, error: 'too_many_attempts' }, 429, cors);
      } catch (_e) { /* ignore KV errors */ }
    }
    const okCreds = await verifyAdminCredentials(env, username, password);
    if (!okCreds) {
      if (env.RATE) {
        try {
          const cur = parseInt((await env.RATE.get(failKey)) || '0', 10);
          await env.RATE.put(failKey, String(cur + 1), { expirationTtl: 900 });
          const curIp = parseInt((await env.RATE.get(ipFailKey)) || '0', 10);
          await env.RATE.put(ipFailKey, String(curIp + 1), { expirationTtl: 900 });
        } catch (_e) { /* ignore */ }
      }
      await new Promise((r) => setTimeout(r, 400));
      return json({ ok: false, error: 'invalid_credentials' }, 401, cors);
    }
    if (env.RATE) {
      try { await env.RATE.delete(failKey); await env.RATE.delete(ipFailKey); } catch (_e) { /* ignore */ }
    }

    const token = b64url(crypto.getRandomValues(new Uint8Array(32)));
    const now = Date.now();
    const expiresAt = now + ADMIN_SESSION_TTL;
    const tokenHash = await sha256hex(token);
    await env.DB.prepare('DELETE FROM admin_sessions WHERE expires_at <= ?').bind(now).run();
    await env.DB.prepare('INSERT INTO admin_sessions (token_hash, created_at, expires_at, ip, ua) VALUES (?,?,?,?,?)')
      .bind(tokenHash, now, expiresAt, cleanText(ip, 64), cleanText(request.headers.get('User-Agent') || '', 160)).run();
    return json({ ok: true, token, expiresAt, serverNow: now }, 200, cors);
  }

  // Everything below needs a valid admin session.
  const session = await getAdminSession(request, env);
  if (path === '/api/admin/logout') {
    if (request.method !== 'POST') return json({ ok: false, error: 'method_not_allowed' }, 405, cors);
    if (session) await env.DB.prepare('DELETE FROM admin_sessions WHERE token_hash = ?').bind(session.hash).run();
    return json({ ok: true }, 200, cors);
  }
  if (!session) return json({ ok: false, error: 'unauthorized' }, 401, cors);

  try {
    if (path === '/api/admin/overview') {
      if (request.method !== 'GET') return json({ ok: false, error: 'method_not_allowed' }, 405, cors);
      const now = Date.now();
      await syncExpired(env, now);
      const counts = { active: 0, expired: 0, unused: 0, revoked: 0 };
      const st = await env.DB.prepare('SELECT status, COUNT(*) AS c FROM licenses GROUP BY status').all();
      for (const row of st.results || []) counts[row.status] = row.c;
      const unread = await env.DB.prepare('SELECT COUNT(*) AS c FROM events WHERE read = 0').first();
      const soon = await env.DB.prepare("SELECT COUNT(*) AS c FROM licenses WHERE status = 'active' AND expires_at IS NOT NULL AND expires_at <= ?").bind(now + DAY).first();
      const lic = await env.DB.prepare('SELECT * FROM licenses ORDER BY created_at DESC LIMIT 500').all();
      const events = await env.DB.prepare('SELECT * FROM events ORDER BY created_at DESC LIMIT 120').all();
      const sum1 = await env.DB.prepare('SELECT COALESCE(SUM(amount), 0) AS s FROM licenses').first();
      const sum2 = await env.DB.prepare('SELECT COALESCE(SUM(amount), 0) AS s FROM renewals').first();
      return json({
        ok: true,
        serverNow: now,
        stats: {
          active: counts.active || 0,
          expired: counts.expired || 0,
          unused: counts.unused || 0,
          revoked: counts.revoked || 0,
          unread: unread?.c || 0,
          expiringSoon: soon?.c || 0,
          collected: (sum1?.s || 0) + (sum2?.s || 0)
        },
        licenses: (lic.results || []).map(publicLicense),
        events: events.results || []
      }, 200, cors);
    }

    if (path === '/api/admin/licenses' && request.method === 'POST') {
      let body;
      try { body = await request.json(); } catch (_e) { return json({ ok: false, error: 'bad_request' }, 400, cors); }
      const guestName = cleanText(body.guestName, 80);
      if (!guestName) return json({ ok: false, error: 'guest_name_required' }, 400, cors);
      const dur = durationInput(body);
      if (!dur) return json({ ok: false, error: 'invalid_duration' }, 400, cors);
      const minutes = dur.minutes;
      const days = Math.max(1, Math.round(minutes / 1440));
      const amount = toInt(body.amount ?? 0, 0, 100000000);
      if (amount === null) return json({ ok: false, error: 'invalid_amount' }, 400, cors);
      const phone = cleanText(body.phone, 30);
      const plan = cleanText(body.plan, 60);
      const notes = cleanText(body.notes, 500);
      let key = '';
      for (let i = 0; i < 8; i++) {
        const k = generateKey();
        const exists = await env.DB.prepare('SELECT 1 AS x FROM licenses WHERE key = ?').bind(k).first();
        if (!exists) { key = k; break; }
      }
      if (!key) return json({ ok: false, error: 'key_generation_failed' }, 500, cors);
      const id = 'lic_' + randomHex(8);
      const now = Date.now();
      await env.DB.prepare('INSERT INTO licenses (id, key, guest_name, phone, plan, notes, duration_days, duration_minutes, amount, status, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)')
        .bind(id, key, guestName, phone, plan, notes, days, minutes, amount, 'unused', now, now).run();
      const row = await env.DB.prepare('SELECT * FROM licenses WHERE id = ?').bind(id).first();
      return json({ ok: true, license: publicLicense(row), serverNow: now }, 201, cors);
    }

    const detailMatch = /^\/api\/admin\/licenses\/([A-Za-z0-9_]+)$/.exec(path);
    if (detailMatch && request.method === 'GET') {
      const id = detailMatch[1];
      const row = await env.DB.prepare('SELECT * FROM licenses WHERE id = ?').bind(id).first();
      if (!row) return json({ ok: false, error: 'not_found' }, 404, cors);
      await syncExpired(env, Date.now());
      const fresh = await env.DB.prepare('SELECT * FROM licenses WHERE id = ?').bind(id).first();
      const renewals = await env.DB.prepare('SELECT * FROM renewals WHERE license_id = ? ORDER BY created_at DESC LIMIT 50').bind(id).all();
      const events = await env.DB.prepare('SELECT * FROM events WHERE license_id = ? ORDER BY created_at DESC LIMIT 50').bind(id).all();
      return json({ ok: true, license: fresh, renewals: renewals.results || [], events: events.results || [] }, 200, cors);
    }

    const actionMatch = /^\/api\/admin\/licenses\/([A-Za-z0-9_]+)\/(renew|revoke|reset-device)$/.exec(path);
    if (actionMatch && request.method === 'POST') {
      const id = actionMatch[1];
      const action = actionMatch[2];
      let body;
      try { body = await request.json(); } catch (_e) { body = {}; }
      const now = Date.now();
      let row = await env.DB.prepare('SELECT * FROM licenses WHERE id = ?').bind(id).first();
      if (!row) return json({ ok: false, error: 'not_found' }, 404, cors);
      await ensureExpired(env, row, now);

      if (action === 'renew') {
        const dur = durationInput(body);
        if (!dur) return json({ ok: false, error: 'invalid_duration' }, 400, cors);
        const minutes = dur.minutes;
        const days = Math.max(1, Math.round(minutes / 1440));
        const amount = toInt(body.amount ?? 0, 0, 100000000);
        if (amount === null) return json({ ok: false, error: 'invalid_amount' }, 400, cors);
        const note = cleanText(body.note, 300);
        const fromExpiry = row.status === 'active' && row.expires_at && row.expires_at > now;
        const base = fromExpiry ? row.expires_at : now;
        const expiresAt = base + minutes * MIN;
        await env.DB.prepare("UPDATE licenses SET status = 'active', expires_at = ?, renewed_at = ?, updated_at = ?, revoked_at = NULL WHERE id = ?")
          .bind(expiresAt, now, now, id).run();
        await env.DB.prepare('INSERT INTO renewals (id, license_id, days, duration_minutes, amount, note, base, created_at, expires_at_after) VALUES (?,?,?,?,?,?,?,?,?)')
          .bind('ren_' + randomHex(8), id, days, minutes, amount, note, fromExpiry ? 'expiry' : 'now', now, expiresAt).run();
        await addEvent(env, {
          type: 'renewed',
          license_id: id,
          guest_name: row.guest_name,
          message: `${row.guest_name}'s access renewed for ${formatDuration(minutes)} (valid until ${fmtIST(expiresAt)}). Key ${row.key} works again.`,
          read: 1
        }, now);
        const fresh = await env.DB.prepare('SELECT * FROM licenses WHERE id = ?').bind(id).first();
        return json({ ok: true, license: publicLicense(fresh), serverNow: now }, 200, cors);
      }

      if (action === 'revoke') {
        await env.DB.prepare("UPDATE licenses SET status = 'revoked', revoked_at = ?, updated_at = ? WHERE id = ?").bind(now, now, id).run();
        await addEvent(env, {
          type: 'revoked',
          license_id: id,
          guest_name: row.guest_name,
          message: `Access revoked for ${row.guest_name} (${row.key}).`,
          read: 1
        }, now);
        const fresh = await env.DB.prepare('SELECT * FROM licenses WHERE id = ?').bind(id).first();
        return json({ ok: true, license: publicLicense(fresh), serverNow: now }, 200, cors);
      }

      if (action === 'reset-device') {
        if (row.status === 'active') {
          return json({ ok: false, error: 'revoke_first', message: 'Revoke this key before resetting the device. Then renew it for the new phone.' }, 409, cors);
        }
        await env.DB.prepare("UPDATE licenses SET device_id = NULL, device_label = NULL, activated_at = NULL, expires_at = NULL, status = 'unused', updated_at = ? WHERE id = ?")
          .bind(now, id).run();
        await addEvent(env, {
          type: 'device_reset',
          license_id: id,
          guest_name: row.guest_name,
          message: `Device binding reset for ${row.guest_name} (${row.key}). The key can be activated on a new device.`,
          read: 1
        }, now);
        const fresh = await env.DB.prepare('SELECT * FROM licenses WHERE id = ?').bind(id).first();
        return json({ ok: true, license: publicLicense(fresh), serverNow: now }, 200, cors);
      }
    }

    if (path === '/api/admin/events/read' && request.method === 'POST') {
      let body;
      try { body = await request.json(); } catch (_e) { body = {}; }
      if (body.all === true) {
        await env.DB.prepare('UPDATE events SET read = 1 WHERE read = 0').run();
      } else if (Array.isArray(body.ids)) {
        const ids = body.ids.filter((x) => typeof x === 'string' && /^ev_[a-f0-9]{8,32}$/.test(x)).slice(0, 200);
        for (const id of ids) await env.DB.prepare('UPDATE events SET read = 1 WHERE id = ?').bind(id).run();
      }
      return json({ ok: true }, 200, cors);
    }

    return json({ ok: false, error: 'not_found' }, 404, cors);
  } catch (e) {
    console.log('handleAdmin error:', String(e?.message || e).slice(0, 220));
    return json({ ok: false, error: 'server_error' }, 500, cors);
  }
}
