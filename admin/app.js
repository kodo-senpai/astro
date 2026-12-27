// MyDivineAstro Admin Console — talks to the same Cloudflare Worker as the app.
// No credentials or secrets live here. Admin session token stays in sessionStorage only.
(function () {
  'use strict';
  const API = 'https://astro-api.kodo-senpai.workers.dev';
  const TOKEN_KEY = 'mdastro.admin.session';
  const MINUTE = 60000;
  const HOUR = 3600000;
  const DAY = 86400000;
  const MAX_MINUTES = 5256000; // 3650 days

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  let session = null;
  let data = null;
  let skew = 0;
  let filter = 'all';
  let query = '';
  let refreshing = false;
  let seenEvents = new Set();
  let eventsReady = false;
  let pollTimer = null;
  let tickTimer = null;

  // ---------- formatting ----------
  const now = () => Date.now() + skew;
  function fmt(ms) {
    if (!ms) return '—';
    try {
      return new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(ms));
    } catch (_e) { return new Date(ms).toISOString(); }
  }
  function fmtShort(ms) {
    if (!ms) return '—';
    try {
      return new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(ms));
    } catch (_e) { return new Date(ms).toISOString(); }
  }
  function timeOnly(d) {
    try {
      return new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' }).format(new Date(d));
    } catch (_e) { return ''; }
  }
  function fmtINR(n) {
    try { return '₹' + Number(n || 0).toLocaleString('en-IN'); } catch (_e) { return '₹' + (n || 0); }
  }
  function durationMinutes(lic) {
    const m = Number(lic && lic.duration_minutes);
    if (Number.isFinite(m) && m > 0) return Math.floor(m);
    return Math.max(1, Math.floor(Number(lic && lic.duration_days) || 30)) * 1440;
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
  function shortDuration(minutes) {
    const m = Math.max(1, Math.round(Number(minutes) || 0));
    if (m < 60) return m + 'm';
    if (m < 1440) return (m % 60 === 0 ? (m / 60) + 'h' : Math.floor(m / 60) + 'h' + (m % 60) + 'm');
    return (m % 1440 === 0 ? (m / 1440) + 'd' : Math.floor(m / 1440) + 'd' + Math.round((m % 1440) / 60) + 'h');
  }
  function setDurationInputs(minutes, numSel, unitSel) {
    const n = $(numSel); const u = $(unitSel);
    if (!n || !u) return;
    const m = Math.max(1, Math.round(Number(minutes) || 0));
    if (m >= 1440 && m % 1440 === 0) { n.value = String(m / 1440); u.value = 'day'; }
    else if (m >= 60 && m % 60 === 0) { n.value = String(m / 60); u.value = 'hour'; }
    else { n.value = String(m); u.value = 'minute'; }
  }
  function readDurationMinutes(numSel, unitSel) {
    const nEl = $(numSel); const uEl = $(unitSel);
    if (!nEl || !uEl) return null;
    const raw = Number(String(nEl.value).trim());
    if (!Number.isFinite(raw) || !Number.isInteger(raw) || raw < 1) return null;
    const mult = uEl.value === 'minute' ? 1 : uEl.value === 'hour' ? 60 : 1440;
    const minutes = raw * mult;
    if (!Number.isSafeInteger(minutes) || minutes < 1 || minutes > MAX_MINUTES) return null;
    return minutes;
  }
  function errorText(code, fallback) {
    const map = {
      invalid_credentials: 'Wrong username or password.',
      too_many_attempts: 'Too many wrong attempts. Wait 10 minutes and try again.',
      rate_limited: 'Too many requests. Wait a minute and try again.',
      origin_not_allowed: 'This portal is not allowed to reach the admin service. Check the admin origin setting.',
      admin_not_configured: 'Admin login is not configured on the server.',
      network: 'No internet connection. Check your connection and try again.',
      invalid_duration: 'Enter a valid duration (1 minute to 3650 days). Use minutes, hours or days.',
      invalid_amount: 'Enter a valid amount (0 or more).',
      guest_name_required: 'Guest name is required.',
      unauthorized: 'Please sign in again.',
      not_found: 'This key was not found. Refresh the list.',
      server_error: 'Server error. Please try again.'
    };
    return map[code] || fallback || 'Something went wrong. Please try again.';
  }

  // ---------- toasts / modal ----------
  function toast(msg, type, ms) {
    const el = document.createElement('div');
    el.className = 'toast ' + (type || 'info');
    el.textContent = msg;
    $('#toasts').appendChild(el);
    setTimeout(() => { el.remove(); }, ms || 3200);
  }
  function openModal(title, html) {
    $('#modalTitle').textContent = title;
    $('#modalBody').innerHTML = html;
    $('#modalRoot').hidden = false;
    document.body.classList.add('modal-open');
  }
  function closeModal() {
    $('#modalRoot').hidden = true;
    $('#modalBody').innerHTML = '';
    document.body.classList.remove('modal-open');
  }

  // ---------- session ----------
  function loadSession() {
    try {
      const raw = sessionStorage.getItem(TOKEN_KEY);
      if (!raw) return null;
      const s = JSON.parse(raw);
      if (!s || !s.token || !s.expiresAt || s.expiresAt <= Date.now()) { sessionStorage.removeItem(TOKEN_KEY); return null; }
      return s;
    } catch (_e) { return null; }
  }
  function saveSession(s) {
    session = s;
    try { sessionStorage.setItem(TOKEN_KEY, JSON.stringify(s)); } catch (_e) { /* ignore */ }
  }
  function stopPolling() {
    if (pollTimer) clearInterval(pollTimer);
    if (tickTimer) clearInterval(tickTimer);
    pollTimer = null; tickTimer = null;
  }
  function startPolling() {
    stopPolling();
    pollTimer = setInterval(() => { if (!document.hidden && session) refresh(true); }, 15000);
    tickTimer = setInterval(() => {
      if (!session) return;
      if (Date.now() >= session.expiresAt - 1000) { signOut('Your session ended. Please sign in again.', true); return; }
      const sn = $('#sessionNote');
      if (sn) sn.textContent = 'Signed in · session ends ' + timeOnly(session.expiresAt) + ' IST';
      if (data) { renderStats(); renderLicenses(); renderNotifBadge(); }
    }, 5000);
  }
  function signOut(message, isError) {
    const hadSession = !!session;
    session = null;
    data = null;
    seenEvents = new Set();
    eventsReady = false;
    stopPolling();
    try { sessionStorage.removeItem(TOKEN_KEY); } catch (_e) { /* ignore */ }
    closeModal();
    $('#appView').hidden = true;
    $('#loginView').hidden = false;
    $('#loginPass').value = '';
    document.title = 'MyDivineAstro Admin';
    if (message) showLoginError(message); else hideLoginError();
    if (hadSession && isError) toast(message || 'Signed out', 'err');
    setTimeout(() => { const u = $('#loginUser'); if (u) u.focus(); }, 30);
  }
  function showLoginError(msg) { const el = $('#loginError'); el.textContent = msg; el.hidden = false; }
  function hideLoginError() { const el = $('#loginError'); el.hidden = true; el.textContent = ''; }

  // ---------- API ----------
  async function api(method, path, body, opts) {
    opts = opts || {};
    const headers = { Accept: 'application/json' };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (opts.auth !== false && session && session.token) headers.Authorization = 'Bearer ' + session.token;
    let resp;
    try {
      resp = await fetch(API + path, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
        cache: 'no-store'
      });
    } catch (_e) {
      const err = new Error('No internet connection. Check your connection and try again.');
      err.code = 'network';
      throw err;
    }
    let j = null;
    try { j = await resp.json(); } catch (_e) { j = null; }
    if (resp.status === 401 && opts.auth !== false) {
      signOut('Your session ended. Please sign in again.', true);
      const err = new Error('Session ended');
      err.code = 'unauthorized';
      throw err;
    }
    if (!resp.ok || (j && j.ok === false)) {
      const code = (j && j.error) || 'http_' + resp.status;
      const err = new Error(errorText(code, j && j.message));
      err.code = code;
      throw err;
    }
    return j || {};
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(text); return true; }
    } catch (_e) { /* fall back */ }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.className = 'copy-helper';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch (_e) { return false; }
  }

  // ---------- stats / notifications / licenses ----------
  function effectiveStatus(lic) {
    if (lic.status === 'active' && lic.expires_at && lic.expires_at <= now()) return 'expired';
    return lic.status;
  }
  function statusLabel(st) {
    return { active: 'Active', expired: 'Expired', unused: 'Unused', revoked: 'Revoked' }[st] || st;
  }
  function renderStats() {
    if (!data) return;
    const s = data.stats || {};
    const cards = [
      { label: 'Active keys', value: s.active || 0, hint: (s.expiringSoon || 0) + ' ending in 24 hours', cls: 'green' },
      { label: 'Expiring soon', value: s.expiringSoon || 0, hint: 'Within 24 hours', cls: 'amber' },
      { label: 'Expired', value: s.expired || 0, hint: 'Locked, waiting for renewal', cls: 'coral' },
      { label: 'Unused', value: s.unused || 0, hint: 'Not activated yet', cls: 'blue' },
      { label: 'Revoked', value: s.revoked || 0, hint: 'Stopped by admin', cls: 'coral' },
      { label: 'Collected', value: fmtINR(s.collected || 0), hint: 'Recorded payments', cls: 'yellow' }
    ];
    $('#statsGrid').innerHTML = cards.map((c) =>
      '<div class="stat ' + c.cls + '"><div class="label">' + esc(c.label) + '</div><div class="value">' + esc(c.value) + '</div><div class="hint">' + esc(c.hint) + '</div></div>'
    ).join('');
  }
  function renderNotifBadge() {
    const unread = data && data.stats ? (data.stats.unread || 0) : 0;
    const badge = $('#bellBadge');
    badge.hidden = unread <= 0;
    badge.textContent = unread > 99 ? '99+' : String(unread);
    document.title = (unread ? '(' + unread + ') ' : '') + 'MyDivineAstro Admin';
  }
  function renderNotifications() {
    const list = $('#notifList');
    const events = (data && data.events) || [];
    if (!events.length) { list.innerHTML = '<p class="muted">No notifications yet.</p>'; return; }
    const typeLabel = { activated: 'Activated', expired: 'Expired', renewed: 'Renewed', revoked: 'Revoked', device_reset: 'Device reset' };
    list.innerHTML = events.slice(0, 30).map((e) =>
      '<div class="notif ' + esc(e.type) + (e.read ? '' : ' unread') + '">' +
        '<span class="n-dot" aria-hidden="true"></span>' +
        '<div class="n-body">' +
          '<div class="n-top"><span class="n-type">' + esc(typeLabel[e.type] || e.type) + '</span><span>' + esc(fmt(e.created_at)) + '</span></div>' +
          '<div class="n-msg">' + esc(e.message) + '</div>' +
          (e.read ? '' : '<button class="btn ghost xs" type="button" data-read-event="' + esc(e.id) + '">Mark read</button>') +
        '</div>' +
      '</div>'
    ).join('');
  }
  function remainingHtml(lic) {
    const st = effectiveStatus(lic);
    if (st === 'active') {
      const diff = Math.max(0, (lic.expires_at || 0) - now());
      const totalSec = Math.max(0, Math.ceil(diff / 1000));
      const d = Math.floor(totalSec / 86400);
      const h = Math.floor((totalSec % 86400) / 3600);
      const m = Math.floor((totalSec % 3600) / 60);
      const s = totalSec % 60;
      let left;
      if (diff < HOUR) left = m + 'm ' + String(s).padStart(2, '0') + 's left';
      else if (diff < DAY) left = h + 'h ' + m + 'm left';
      else left = d + 'd ' + h + 'h left';
      if (diff <= 0) left = 'Ending now';
      const warn = diff <= DAY && diff > 0;
      return '<span class="valid-main">' + esc(left) + '</span><span class="valid-sub' + (warn ? ' warn' : '') + '">Ends ' + esc(fmt(lic.expires_at)) + '</span>';
    }
    if (st === 'expired') {
      return '<span class="valid-main">Ended ' + esc(fmt(lic.expires_at)) + '</span><span class="valid-sub bad">Renew to unlock</span>';
    }
    if (st === 'unused') {
      return '<span class="valid-main">' + esc(formatDuration(durationMinutes(lic))) + ' from first login</span><span class="valid-sub">Not activated yet</span>';
    }
    return '<span class="valid-main">Stopped</span><span class="valid-sub bad">Revoked by admin</span>';
  }
  function actionsHtml(lic) {
    const st = effectiveStatus(lic);
    const id = esc(lic.id);
    let html = '';
    if (st !== 'unused') {
      html += '<button class="btn primary xs" type="button" data-act="renew" data-id="' + id + '">' + (st === 'active' ? 'Extend' : 'Renew') + '</button>';
    }
    html += '<button class="btn ghost xs" type="button" data-act="history" data-id="' + id + '">History</button>';
    if (st === 'active' || st === 'unused') {
      html += '<button class="btn danger xs" type="button" data-act="revoke" data-id="' + id + '">Revoke</button>';
    }
    if (st === 'expired' || st === 'revoked') {
      html += '<button class="btn ghost xs" type="button" data-act="reset" data-id="' + id + '">Reset device</button>';
    }
    return '<div class="act-group">' + html + '</div>';
  }
  function renderLicenses() {
    if (!data) return;
    const q = query.trim().toLowerCase();
    const all = data.licenses || [];
    const rows = all.filter((lic) => {
      const st = effectiveStatus(lic);
      if (filter === 'expiring') {
        if (st !== 'active' || !lic.expires_at || lic.expires_at - now() > DAY) return false;
      } else if (filter !== 'all' && st !== filter) return false;
      if (q) {
        const hay = [lic.guest_name, lic.phone, lic.key, lic.plan, lic.notes, lic.device_label].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    const tbody = $('#licBody');
    tbody.innerHTML = rows.map((lic) => {
      const st = effectiveStatus(lic);
      const paid = fmtINR(lic.amount || 0);
      const sub = [];
      if (lic.plan) sub.push(lic.plan);
      if (lic.duration_days || lic.duration_minutes) sub.push(shortDuration(durationMinutes(lic)));
      const device = lic.device_label ? esc(lic.device_label) : (st === 'unused' ? '<span class="muted">Not bound</span>' : '<span class="muted">—</span>');
      return '<tr>' +
        '<td><span class="guest-name" title="' + esc(lic.guest_name) + '">' + esc(lic.guest_name) + '</span><span class="guest-sub">' + esc(lic.phone || 'No phone') + (sub.length ? ' · ' + esc(sub.join(' · ')) : '') + '</span></td>' +
        '<td><div class="key-cell"><code>' + esc(lic.key) + '</code><button class="copy-mini" type="button" data-act="copy" data-key="' + esc(lic.key) + '">Copy</button></div></td>' +
        '<td><span class="badge-status st-' + esc(st) + '">' + esc(statusLabel(st)) + '</span></td>' +
        '<td>' + remainingHtml(lic) + '</td>' +
        '<td><span class="guest-sub device-sub">' + device + '</span></td>' +
        '<td><span class="paid">' + esc(paid) + '<small>' + esc(lic.amount ? 'first payment' : 'no amount') + '</small></span></td>' +
        '<td class="right">' + actionsHtml(lic) + '</td>' +
      '</tr>';
    }).join('');
    $('#licEmpty').hidden = rows.length > 0;
    $('#licCount').textContent = all.length + ' key' + (all.length === 1 ? '' : 's') + (rows.length !== all.length ? ' · showing ' + rows.length : '');
  }
  function renderAll() {
    renderStats();
    renderNotifications();
    renderLicenses();
    renderNotifBadge();
  }

  async function refresh(silent) {
    if (refreshing || !session) return;
    refreshing = true;
    try {
      const j = await api('GET', '/api/admin/overview');
      if (!session) return;
      data = j;
      skew = (j.serverNow || Date.now()) - Date.now();
      const fresh = (j.events || []).filter((e) => !e.read && !seenEvents.has(e.id));
      const firstLoad = !eventsReady;
      (j.events || []).forEach((e) => seenEvents.add(e.id));
      eventsReady = true;
      renderAll();
      $('#syncNote').textContent = 'Updated ' + timeOnly(now());
      if (!firstLoad && fresh.length) {
        toast(fresh.length + ' new notification' + (fresh.length > 1 ? 's' : '') + ': ' + fresh[0].message, 'info', 5200);
      }
      if (!silent && firstLoad) {
        // quiet first load
      }
    } catch (e) {
      if (e.code === 'unauthorized') return;
      $('#syncNote').textContent = e.code === 'network' ? 'Offline — retrying' : 'Sync failed — retrying';
      if (!silent) toast(e.message, 'err');
    } finally {
      refreshing = false;
    }
  }

  // ---------- create key ----------
  function showKeyResult(lic) {
    $('#newKeyText').textContent = lic.key;
    $('#newKeyMeta').textContent = lic.guest_name + ' · ' + formatDuration(durationMinutes(lic)) + ' from first login' + (lic.plan ? ' · ' + lic.plan : '') + (lic.amount ? ' · ' + fmtINR(lic.amount) + ' received' : '');
    $('#keyResult').hidden = false;
    $('#copyNewKey').dataset.key = lic.key;
  }
  function resetCreateForm() {
    $('#cfName').value = '';
    $('#cfPhone').value = '';
    setDurationInputs(1440, '#cfDuration', '#cfUnit');
    $('#cfAmount').value = '';
    $('#cfPlan').value = '';
    $('#cfNotes').value = '';
    $('#createError').hidden = true;
    $('#keyResult').hidden = true;
    $('#cfName').focus();
  }
  async function handleCreate(e) {
    e.preventDefault();
    const errEl = $('#createError');
    errEl.hidden = true;
    const guestName = $('#cfName').value.trim();
    const amountRaw = $('#cfAmount').value.trim();
    const phone = $('#cfPhone').value.trim();
    const plan = $('#cfPlan').value.trim();
    const notes = $('#cfNotes').value.trim();
    const durationMinutes = readDurationMinutes('#cfDuration', '#cfUnit');
    const amount = amountRaw === '' ? 0 : Number(amountRaw);
    if (!guestName) { errEl.textContent = 'Guest name is required.'; errEl.hidden = false; return; }
    if (!durationMinutes) { errEl.textContent = errorText('invalid_duration'); errEl.hidden = false; return; }
    if (!Number.isInteger(amount) || amount < 0) { errEl.textContent = errorText('invalid_amount'); errEl.hidden = false; return; }
    const btn = $('#createBtn');
    btn.disabled = true;
    const old = btn.textContent;
    btn.textContent = 'Generating key…';
    try {
      const j = await api('POST', '/api/admin/licenses', { guestName, phone, plan, durationMinutes, amount, notes });
      showKeyResult(j.license);
      toast('Key created for ' + j.license.guest_name, 'ok');
      $('#cfName').value = '';
      $('#cfPhone').value = '';
      $('#cfAmount').value = '';
      $('#cfPlan').value = '';
      $('#cfNotes').value = '';
      refresh(true);
    } catch (err) {
      if (err.code !== 'unauthorized') { errEl.textContent = err.message; errEl.hidden = false; }
    } finally {
      btn.disabled = false;
      btn.textContent = old;
    }
  }

  // ---------- license actions ----------
  function findLicense(id) { return (data && data.licenses || []).find((l) => l.id === id); }

  function openRenew(lic) {
    const st = effectiveStatus(lic);
    const isActive = st === 'active';
    const title = isActive ? 'Extend access' : 'Renew & unlock access';
    openModal(title,
      '<div class="info-grid">' +
        '<div class="ig"><span>Guest</span><strong>' + esc(lic.guest_name) + '</strong></div>' +
        '<div class="ig"><span>Key</span><strong><code>' + esc(lic.key) + '</code></strong></div>' +
        '<div class="ig"><span>Status</span><strong>' + esc(statusLabel(st)) + '</strong></div>' +
        '<div class="ig"><span>' + (isActive ? 'Current expiry' : 'Last expiry') + '</span><strong>' + esc(fmt(lic.expires_at)) + '</strong></div>' +
      '</div>' +
      '<div class="note-box">' +
        (isActive
          ? 'New time is added after the current expiry. The customer keeps using the same key without any break.'
          : 'New time starts from now. The same key starts working again on the customer’s device and the app unlocks by itself on its next check (within about 10 seconds). Their profiles, chats and readings stay saved in the app.') +
      '</div>' +
      '<form id="renewForm" class="form-grid" autocomplete="off" novalidate>' +
        '<div class="row-3">' +
          '<label class="field"><span>Add duration *</span><input id="rnDuration" type="number" min="1" max="5256000" step="1" value="30" required></label>' +
          '<label class="field"><span>Unit</span><select id="rnUnit"><option value="minute">Minutes</option><option value="hour">Hours</option><option value="day" selected>Days</option></select></label>' +
          '<label class="field"><span>Amount received (₹)</span><input id="rnAmount" type="number" min="0" max="100000000" step="1" value="0"></label>' +
        '</div>' +
        '<div class="chips" id="rnChips">' +
          '<button type="button" class="chip" data-rn-minutes="10">10 min</button>' +
          '<button type="button" class="chip" data-rn-minutes="15">15 min</button>' +
          '<button type="button" class="chip" data-rn-minutes="30">30 min</button>' +
          '<button type="button" class="chip" data-rn-minutes="60">1 hour</button>' +
          '<button type="button" class="chip" data-rn-minutes="180">3 hours</button>' +
          '<button type="button" class="chip" data-rn-minutes="360">6 hours</button>' +
          '<button type="button" class="chip" data-rn-minutes="720">12 hours</button>' +
          '<button type="button" class="chip" data-rn-minutes="1440">1 day</button>' +
          '<button type="button" class="chip" data-rn-minutes="10080">7 days</button>' +
          '<button type="button" class="chip" data-rn-minutes="43200">30 days</button>' +
        '</div>' +
        '<label class="field"><span>Payment note</span><input id="rnNote" type="text" maxlength="300" placeholder="UPI reference, cash, remark"></label>' +
        '<p class="form-error" id="rnError" hidden></p>' +
        '<div class="modal-actions"><button class="btn ghost" type="button" data-close-modal>Cancel</button><button class="btn primary" type="submit" id="rnBtn">' + (isActive ? 'Extend access' : 'Renew & unlock') + '</button></div>' +
      '</form>'
    );
    const chips = $('#rnChips');
    chips.addEventListener('click', (e) => {
      const b = e.target.closest('[data-rn-minutes]');
      if (b) setDurationInputs(b.dataset.rnMinutes, '#rnDuration', '#rnUnit');
    });
    $('#renewForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const errEl = $('#rnError');
      errEl.hidden = true;
      const durationMinutes = readDurationMinutes('#rnDuration', '#rnUnit');
      const amount = Number($('#rnAmount').value.trim() || 0);
      const note = $('#rnNote').value.trim();
      if (!durationMinutes) { errEl.textContent = errorText('invalid_duration'); errEl.hidden = false; return; }
      if (!Number.isInteger(amount) || amount < 0) { errEl.textContent = errorText('invalid_amount'); errEl.hidden = false; return; }
      const btn = $('#rnBtn');
      btn.disabled = true;
      const old = btn.textContent;
      btn.textContent = 'Saving…';
      try {
        const j = await api('POST', '/api/admin/licenses/' + encodeURIComponent(lic.id) + '/renew', { durationMinutes, amount, note });
        closeModal();
        toast('Access renewed for ' + j.license.guest_name + ' until ' + fmt(j.license.expires_at), 'ok', 4200);
        refresh(true);
      } catch (err) {
        if (err.code !== 'unauthorized') { errEl.textContent = err.message; errEl.hidden = false; btn.disabled = false; btn.textContent = old; }
      }
    });
  }

  function openConfirm(opts) {
    openModal(opts.title,
      '<div class="note-box ' + (opts.danger ? 'danger' : '') + '">' + esc(opts.text) + '</div>' +
      '<div class="modal-actions"><button class="btn ghost" type="button" data-close-modal>Cancel</button><button class="btn ' + (opts.danger ? 'danger' : 'primary') + '" type="button" id="confirmBtn">' + esc(opts.confirmLabel) + '</button></div>'
    );
    $('#confirmBtn').addEventListener('click', async () => {
      const btn = $('#confirmBtn');
      btn.disabled = true;
      try {
        await opts.onConfirm();
        closeModal();
        refresh(true);
      } catch (err) {
        if (err.code !== 'unauthorized') { btn.disabled = false; toast(err.message, 'err'); }
      }
    });
  }

  async function openHistory(lic) {
    openModal('Key history — ' + lic.guest_name, '<p class="muted">Loading…</p>');
    try {
      const j = await api('GET', '/api/admin/licenses/' + encodeURIComponent(lic.id));
      const l = j.license;
      const st = effectiveStatus(l);
      const renewals = (j.renewals || []).map((r) =>
        '<div class="hist-item">+' + esc(formatDuration(r.duration_minutes != null ? r.duration_minutes : (r.days || 1) * 1440)) + ' · ' + esc(fmtINR(r.amount)) + ' · ' + esc(r.base === 'expiry' ? 'added after old expiry' : 'from payment time') + '<small>' + esc(fmt(r.created_at)) + ' · valid until ' + esc(fmt(r.expires_at_after)) + (r.note ? ' · ' + esc(r.note) : '') + '</small></div>'
      ).join('') || '<p class="muted">No renewals yet.</p>';
      const events = (j.events || []).map((ev) =>
        '<div class="hist-item"><strong>' + esc(ev.type) + '</strong> · ' + esc(fmt(ev.created_at)) + '<small>' + esc(ev.message) + '</small></div>'
      ).join('') || '<p class="muted">No events yet.</p>';
      openModal('Key history — ' + l.guest_name,
        '<div class="info-grid">' +
          '<div class="ig"><span>Access key</span><strong><code>' + esc(l.key) + '</code></strong></div>' +
          '<div class="ig"><span>Status</span><strong>' + esc(statusLabel(st)) + '</strong></div>' +
          '<div class="ig"><span>Guest</span><strong>' + esc(l.guest_name) + '</strong></div>' +
          '<div class="ig"><span>Phone</span><strong>' + esc(l.phone || '—') + '</strong></div>' +
          '<div class="ig"><span>Plan / service</span><strong>' + esc(l.plan || '—') + '</strong></div>' +
          '<div class="ig"><span>Base duration</span><strong>' + esc(formatDuration(durationMinutes(l))) + '</strong></div>' +
          '<div class="ig"><span>First payment</span><strong>' + esc(fmtINR(l.amount)) + '</strong></div>' +
          '<div class="ig"><span>Device</span><strong>' + esc(l.device_label || 'Not bound') + '</strong></div>' +
          '<div class="ig"><span>Created</span><strong>' + esc(fmt(l.created_at)) + '</strong></div>' +
          '<div class="ig"><span>Activated</span><strong>' + esc(fmt(l.activated_at)) + '</strong></div>' +
          '<div class="ig"><span>Expires</span><strong>' + esc(fmt(l.expires_at)) + '</strong></div>' +
          '<div class="ig"><span>Last renewed</span><strong>' + esc(fmt(l.renewed_at)) + '</strong></div>' +
        '</div>' +
        (l.notes ? '<div class="note-box">Notes: ' + esc(l.notes) + '</div>' : '') +
        '<div class="section-label">Renewals & payments</div><div class="hist-list">' + renewals + '</div>' +
        '<div class="section-label">Activity</div><div class="hist-list">' + events + '</div>' +
        '<div class="modal-actions"><button class="btn ghost" type="button" data-close-modal>Close</button></div>'
      );
    } catch (err) {
      if (err.code === 'unauthorized') return;
      $('#modalBody').innerHTML = '<div class="note-box danger">' + esc(err.message) + '</div><div class="modal-actions"><button class="btn ghost" type="button" data-close-modal>Close</button></div>';
    }
  }

  async function handleLicenseAction(e) {
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const act = btn.dataset.act;
    if (act === 'copy') {
      const ok = await copyText(btn.dataset.key || '');
      toast(ok ? 'Key copied' : 'Copy failed. Select the key and copy it.', ok ? 'ok' : 'err');
      return;
    }
    const lic = findLicense(btn.dataset.id);
    if (!lic) return;
    if (act === 'renew') { openRenew(lic); return; }
    if (act === 'history') { openHistory(lic); return; }
    if (act === 'revoke') {
      const st = effectiveStatus(lic);
      openConfirm({
        title: 'Revoke key',
        text: 'Stop ' + lic.guest_name + '’s access now? The app locks on its next check. Their saved data stays on their device. You can renew the same key later to restore access.',
        confirmLabel: st === 'unused' ? 'Revoke key' : 'Revoke access',
        danger: true,
        onConfirm: async () => {
          await api('POST', '/api/admin/licenses/' + encodeURIComponent(lic.id) + '/revoke', {});
          toast('Access revoked for ' + lic.guest_name, 'ok');
        }
      });
      return;
    }
    if (act === 'reset') {
      openConfirm({
        title: 'Reset device binding',
        text: 'Remove the phone binding for ' + lic.guest_name + '? The key becomes unused and can be activated on a new phone. When it is activated there, the full ' + formatDuration(durationMinutes(lic)) + ' duration starts again. Use this only when the guest changes phone.',
        confirmLabel: 'Reset device',
        danger: true,
        onConfirm: async () => {
          await api('POST', '/api/admin/licenses/' + encodeURIComponent(lic.id) + '/reset-device', {});
          toast('Device reset. Key is unused again.', 'ok');
        }
      });
    }
  }

  // ---------- events ----------
  async function handleNotifClick(e) {
    const b = e.target.closest('[data-read-event]');
    if (!b) return;
    try {
      await api('POST', '/api/admin/events/read', { ids: [b.dataset.readEvent] });
      refresh(true);
    } catch (err) { if (err.code !== 'unauthorized') toast(err.message, 'err'); }
  }
  async function markAllRead() {
    if (!data || !data.stats.unread) { toast('All notifications are already read', 'info', 1800); return; }
    try {
      await api('POST', '/api/admin/events/read', { all: true });
      toast('All notifications marked as read', 'ok', 2000);
      refresh(true);
    } catch (err) { if (err.code !== 'unauthorized') toast(err.message, 'err'); }
  }

  // ---------- login ----------
  async function handleLogin(e) {
    e.preventDefault();
    hideLoginError();
    const username = $('#loginUser').value.trim();
    const password = $('#loginPass').value;
    if (!username || !password) { showLoginError('Enter your username and password.'); return; }
    const btn = $('#loginBtn');
    btn.disabled = true;
    const old = btn.textContent;
    btn.textContent = 'Signing in…';
    try {
      const j = await api('POST', '/api/admin/login', { username, password }, { auth: false });
      saveSession({ token: j.token, expiresAt: j.expiresAt });
      $('#loginPass').value = '';
      await enterApp();
    } catch (err) {
      showLoginError(err.message);
    } finally {
      btn.disabled = false;
      btn.textContent = old;
    }
  }

  async function enterApp() {
    $('#loginView').hidden = true;
    $('#appView').hidden = false;
    data = null;
    eventsReady = false;
    seenEvents = new Set();
    const sn = $('#sessionNote');
    if (sn) sn.textContent = 'Signed in · session ends ' + timeOnly(session.expiresAt) + ' IST';
    await refresh(false);
    startPolling();
  }

  // ---------- wiring ----------
  function wire() {
    $('#loginForm').addEventListener('submit', handleLogin);
    $('#pwToggle').addEventListener('click', () => {
      const inp = $('#loginPass');
      const show = inp.type === 'password';
      inp.type = show ? 'text' : 'password';
      $('#pwToggle').textContent = show ? 'Hide' : 'Show';
      $('#pwToggle').setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    });
    $('#logoutBtn').addEventListener('click', () => signOut('', false));
    $('#refreshBtn').addEventListener('click', () => refresh(false));
    $('#bellBtn').addEventListener('click', () => {
      const card = $('.alerts-card');
      if (card) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    $('#markAllRead').addEventListener('click', markAllRead);
    $('#notifList').addEventListener('click', handleNotifClick);
    $('#createForm').addEventListener('submit', handleCreate);
    $('#durationChips').addEventListener('click', (e) => {
      const b = e.target.closest('[data-minutes]');
      if (b) setDurationInputs(b.dataset.minutes, '#cfDuration', '#cfUnit');
    });
    let deferredInstall = null;
    const installBtn = $('#installBtn');
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredInstall = e;
      if (installBtn) installBtn.hidden = false;
    });
    window.addEventListener('appinstalled', () => {
      deferredInstall = null;
      if (installBtn) installBtn.hidden = true;
      toast('Admin app installed on this device', 'ok');
    });
    installBtn?.addEventListener('click', async () => {
      if (!deferredInstall) return;
      try { deferredInstall.prompt(); await deferredInstall.userChoice; } catch (_e) { /* ignore */ }
      deferredInstall = null;
      installBtn.hidden = true;
    });
    $('#copyNewKey').addEventListener('click', async () => {
      const ok = await copyText($('#copyNewKey').dataset.key || '');
      toast(ok ? 'Key copied' : 'Copy failed. Select the key and copy it.', ok ? 'ok' : 'err');
    });
    $('#newKeyDone').addEventListener('click', resetCreateForm);
    $('#licBody').addEventListener('click', handleLicenseAction);
    $('#filterTabs').addEventListener('click', (e) => {
      const tab = e.target.closest('[data-filter]');
      if (!tab) return;
      filter = tab.dataset.filter;
      $$('#filterTabs .tab').forEach((t) => t.classList.toggle('active', t === tab));
      renderLicenses();
    });
    $('#searchInput').addEventListener('input', (e) => { query = e.target.value; renderLicenses(); });
    $('#modalRoot').addEventListener('click', (e) => {
      if (e.target.closest('[data-close-modal]')) closeModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !$('#modalRoot').hidden) closeModal();
    });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && session) refresh(true);
    });
  }

  function init() {
    wire();
    if ('serviceWorker' in navigator && location.protocol === 'https:') {
      navigator.serviceWorker.register('/sw.js').catch(() => null);
    }
    session = loadSession();
    if (session) {
      enterApp();
    } else {
      $('#loginView').hidden = false;
      $('#appView').hidden = true;
      setTimeout(() => { const u = $('#loginUser'); if (u) u.focus(); }, 50);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
