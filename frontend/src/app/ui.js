// Shared UI helpers: escaping, lightweight markdown, icons, modals, toasts, geocoding.
import { CITY_FALLBACK } from './vedic-data.js';
import { getLang, T } from './i18n.js';

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export function esc(v) {
  return String(v ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

const ICONS = {
  home: '<path d="M3 10.8 12 3l9 7.8"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/>',
  chat: '<path d="M21 11.5a8.4 8.4 0 0 1-8.5 8.3 9 9 0 0 1-3.7-.8L3 21l1.8-5A8.1 8.1 0 0 1 4 11.5 8.4 8.4 0 0 1 12.5 3 8.4 8.4 0 0 1 21 11.5Z"/><path d="M8.5 10.5h.01M12 10.5h.01M15.5 10.5h.01"/>',
  kundli: '<rect x="3" y="3" width="18" height="18" rx="2.5"/><path d="M3 12h18M12 3v18M3 3l18 18M21 3 3 21"/>',
  panchang: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2v2.5M12 19.5V22M4.2 4.2l1.8 1.8M18 18l1.8 1.8M2 12h2.5M19.5 12H22M4.2 19.8 6 18M18 6l1.8-1.8"/>',
  gochar: '<circle cx="12" cy="12" r="2.6"/><ellipse cx="12" cy="12" rx="10" ry="4.4"/><path d="M5.5 5.5c2 1.4 5 2.3 6.5 2.3s4.5-.9 6.5-2.3"/>',
  dasha: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2.2"/><path d="M12 2.5V3M21.5 12H21"/>',
  varshphal: '<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M8 3v4M16 3v4M3 10h18"/><path d="M8 14h2M14 14h2M8 17.5h2"/>',
  lalkitab: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5Z"/><path d="M4 19V5.5A2.5 2.5 0 0 1 6.5 3H20"/><path d="M8 7.5h8M8 11h6"/>',
  numerology: '<path d="M9.5 3 7 21M17 3l-2.5 18M4 8.5h16M3 15.5h16"/>',
  tarot: '<rect x="7" y="3" width="11" height="16" rx="2" transform="rotate(8 12.5 11)"/><rect x="4" y="5" width="11" height="16" rx="2"/><path d="M9.5 10.5v3M8 12h3"/>',
  milan: '<path d="M20.8 5.8a5.2 5.2 0 0 0-7.4 0L12 7.2l-1.4-1.4a5.2 5.2 0 0 0-7.4 7.4L12 22l8.8-8.8a5.2 5.2 0 0 0 0-7.4Z"/>',
  vastu: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5Z"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2"/>',
  world: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  sparkles: '<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8Z"/><path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8Z"/>',
  mic: '<rect x="9" y="2.5" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/>',
  send: '<path d="M21.5 2.5 10.5 13.5M21.5 2.5 14.5 21l-4-7.5-7.5-4Z"/>',
  volume: '<path d="M4 9.5v5h3.5l4.5 4V5.5l-4.5 4Z"/><path d="M15.5 9a4.4 4.4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>',
  volumeOff: '<path d="M4 9.5v5h3.5l4.5 4V5.5l-4.5 4Z"/><path d="m16 9.5 5 5M21 9.5l-5 5"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 4.6 8.9a1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13M10 11v5M14 11v5"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  chevron: '<path d="m9 5 7 7-7 7"/>',
  chevDown: '<path d="m5 9 7 7 7-7"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  download: '<path d="M12 3v12M7 10l5 5 5-5M4 20h16"/>',
  share: '<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="m8.2 10.8 7.6-4.4M8.2 13.2l7.6 4.4"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.5-4.5L4 8M4 4v4h4M4 13a8 8 0 0 0 14.5 4.5L20 16M20 20v-4h-4"/>',
  check: '<path d="m4.5 12.5 5 5 10-11"/>',
  alert: '<path d="M12 3 2.5 20h19ZM12 9v5M12 17h.01"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  edit: '<path d="M4 20h4l11-11a2.8 2.8 0 0 0-4-4L4 16Z"/><path d="m13.5 6.5 4 4"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
  play: '<path d="m8 5 11 7-11 7Z"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  lock: '<rect x="4.5" y="10" width="15" height="11" rx="2.5"/><path d="M8 10V7.5a4 4 0 0 1 8 0V10"/>',
  external: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 19V8a1.5 1.5 0 0 1 1.5-1.5H10"/>',
  star: '<path d="m12 3 2.6 6 6.4.6-4.8 4.2 1.4 6.2L12 16.8 6.4 20l1.4-6.2L3 9.6 9.4 9Z"/>',
  moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z"/>',
  phone: '<path d="M6.5 3h3l1.5 4.5-2 1.5a12 12 0 0 0 6 6l1.5-2L21 14.5v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.5 5.2 2 2 0 0 1 6.5 3Z"/>',
  report: '<path d="M6 3h9l4 4v14H6Z"/><path d="M14 3v5h5M9 12h7M9 16h5"/>',
  gem: '<path d="m12 3 7 5-7 13L5 8Z"/><path d="M5 8h14M9.5 8 12 21M14.5 8 12 21M9 3.8 5 8M15 3.8 19 8"/>',
  briefcase: '<rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 12.5h18M11 12.5h2v3h-2Z"/>',
  shield: '<path d="M12 3 4.5 6v6c0 4.4 3.1 7.7 7.5 9 4.4-1.3 7.5-4.6 7.5-9V6Z"/><path d="m8.5 12 2.4 2.4 4.6-4.8"/>',
  sun: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2v2.5M12 19.5V22M4.2 4.2l1.8 1.8M18 18l1.8 1.8M2 12h2.5M19.5 12H22M4.2 19.8 6 18M18 6l1.8-1.8"/>',
  flame: '<path d="M12 3c1.5 3.5 5.5 5.6 5.5 10a5.5 5.5 0 0 1-11 0c0-2.3 1.2-4 2.7-5.5.2 2 1 3.1 2 3.5C10.7 8 11 5.4 12 3Z"/>',
  lotus: '<path d="M12 20c-4.5 0-8-3-8-6.5 2 0 3.8.7 5.2 2C8 12.3 9.7 9 12 7c2.3 2 4 5.3 2.8 8.5 1.4-1.3 3.2-2 5.2-2C20 17 16.5 20 12 20Z"/><path d="M12 20V9.5M7.5 14.5C8.2 11 10 8.5 12 7c-3.2.6-6 3-7 6M16.5 14.5C15.8 11 14 8.5 12 7c3.2.6 6 3 7 6"/>'
};

export function icon(name, cls = '') {
  const p = ICONS[name] || ICONS.sparkles;
  return `<svg class="icon ${cls}" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
}

// ---------- markdown ----------
function inlineMd(s) {
  return esc(s)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/__([^_]+)__/g, '<strong>$1</strong>')
    .replace(/\*([^*\n]+)\*/g, '<em>$1</em>');
}

export function mdToHtml(raw) {
  const text = String(raw || '').replace(/\r\n?/g, '\n').trim();
  if (!text) return '';
  const lines = text.split('\n');
  const out = [];
  let mode = '';
  const closeList = () => { if (mode) { out.push(mode === 'ul' ? '</ul>' : '</ol>'); mode = ''; } };
  for (let rawLine of lines) {
    const line = rawLine.trim();
    if (!line) { closeList(); continue; }
    if (/^[-*_]{3,}$/.test(line)) { closeList(); out.push('<hr>'); continue; }
    const h = line.match(/^#{1,5}\s+(.+)$/);
    if (h) { closeList(); out.push(`<h4>${inlineMd(h[1])}</h4>`); continue; }
    const ul = line.match(/^[-*•]\s+(.+)$/);
    if (ul) {
      if (mode !== 'ul') { closeList(); out.push('<ul>'); mode = 'ul'; }
      out.push(`<li>${inlineMd(ul[1])}</li>`);
      continue;
    }
    const ol = line.match(/^(\d{1,2})[.)]\s+(.+)$/);
    if (ol) {
      if (mode !== 'ol') { closeList(); out.push('<ol>'); mode = 'ol'; }
      out.push(`<li>${inlineMd(ol[2])}</li>`);
      continue;
    }
    closeList();
    // Short line ending with colon that looks like a heading.
    if (line.length <= 72 && /[:：]$/.test(line) && !/[.!?।]$/.test(line)) {
      out.push(`<h4>${inlineMd(line.replace(/[:：]$/, ''))}</h4>`);
    } else {
      out.push(`<p>${inlineMd(line)}</p>`);
    }
  }
  closeList();
  return out.join('');
}

// ---------- toast ----------
let toastTimer = null;
export function toast(message, type = 'info', ms = 3200) {
  let box = document.getElementById('toastBox');
  if (!box) {
    box = document.createElement('div');
    box.id = 'toastBox';
    box.className = 'toast-box';
    box.setAttribute('role', 'status');
    document.body.appendChild(box);
  }
  box.innerHTML = `<div class="toast ${type}">${icon(type === 'error' ? 'alert' : type === 'ok' ? 'check' : 'sparkles')}<span>${esc(message)}</span></div>`;
  box.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => box.classList.remove('show'), ms);
}

// ---------- modal ----------
export function openModal({ title = '', body = '', wide = false, onMount = null }) {
  const root = document.createElement('div');
  root.className = 'modal-backdrop';
  root.innerHTML = `<div class="modal-card ${wide ? 'wide' : ''}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
    <div class="modal-head"><h3>${esc(title)}</h3><button class="icon-btn" type="button" data-close aria-label="बंद करें">${icon('close')}</button></div>
    <div class="modal-body">${body}</div>
  </div>`;
  document.body.appendChild(root);
  requestAnimationFrame(() => root.classList.add('open'));
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  function close() {
    root.classList.remove('open');
    document.removeEventListener('keydown', onKey);
    setTimeout(() => root.remove(), 180);
  }
  document.addEventListener('keydown', onKey);
  root.addEventListener('click', (e) => {
    if (e.target === root || e.target.closest('[data-close]')) close();
  });
  const card = root.querySelector('.modal-card');
  if (onMount) onMount(card, close);
  return { root, card, close };
}

export function confirmDialog(message, { okText = 'हाँ', cancelText = 'रद्द', danger = false } = {}) {
  return new Promise((resolve) => {
    const m = openModal({
      title: 'पुष्टि करें',
      body: `<p class="modal-text">${esc(message)}</p><div class="modal-actions"><button class="btn ghost" data-cancel>${esc(cancelText)}</button><button class="btn ${danger ? 'danger' : 'primary'}" data-ok>${esc(okText)}</button></div>`,
      onMount(card, close) {
        card.querySelector('[data-cancel]').addEventListener('click', () => { close(); resolve(false); });
        card.querySelector('[data-ok]').addEventListener('click', () => { close(); resolve(true); });
      }
    });
    m.root.addEventListener('click', (e) => { if (e.target === m.root) resolve(false); });
  });
}

// ---------- place search / geocoding ----------
export function placeLabel(p) {
  if (!p) return '';
  return [p.name, p.admin, p.country].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(', ');
}

const localPlaces = CITY_FALLBACK.map((p) => ({ ...p, label: placeLabel(p) }));

export async function searchPlaces(query) {
  const q = String(query || '').trim().toLowerCase();
  if (q.length < 2) return [];
  const local = localPlaces.filter((p) => p.label.toLowerCase().includes(q) || p.name.toLowerCase().startsWith(q)).slice(0, 5);
  let remote = [];
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 5500);
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=7&language=en&format=json`;
    const resp = await fetch(url, { signal: ctrl.signal });
    clearTimeout(timer);
    if (resp.ok) {
      const data = await resp.json();
      remote = (data.results || []).map((r) => ({
        name: r.name, admin: r.admin1 || '', country: r.country || '', lat: Number(r.latitude), lon: Number(r.longitude),
        tz: r.timezone || 'UTC', pop: r.population || 0
      }));
    }
  } catch (_e) { /* offline fallback */ }
  const all = [...remote, ...local];
  const seen = new Set();
  const out = [];
  for (const p of all) {
    const key = `${p.name.toLowerCase()}|${Math.round(p.lat * 20)}|${Math.round(p.lon * 20)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    p.label = placeLabel(p);
    out.push(p);
    if (out.length >= 8) break;
  }
  return out;
}

export function attachPlacePicker(input, resultsEl, onPick) {
  let items = [];
  let picked = null;
  let timer = null;
  let seq = 0;
  const close = () => { resultsEl.innerHTML = ''; resultsEl.classList.remove('open'); };
  const render = () => {
    if (!items.length) {
      resultsEl.innerHTML = `<div class="place-empty">कोई स्थान नहीं मिला। शहर का नाम अंग्रेज़ी में लिखें।</div>`;
      resultsEl.classList.add('open');
      return;
    }
    resultsEl.innerHTML = items.map((p, i) => `<button type="button" class="place-item" data-idx="${i}">
      <span class="place-pin">${icon('compass')}</span><span><strong>${esc(p.name)}</strong><small>${esc([p.admin, p.country].filter(Boolean).join(', '))} · ${Number(p.lat).toFixed(2)}, ${Number(p.lon).toFixed(2)}</small></span>
    </button>`).join('');
    resultsEl.classList.add('open');
  };
  const run = async () => {
    const q = input.value.trim();
    if (q.length < 2) { close(); return; }
    const my = ++seq;
    resultsEl.innerHTML = `<div class="place-empty">खोज रहे हैं…</div>`;
    resultsEl.classList.add('open');
    const res = await searchPlaces(q);
    if (my !== seq) return;
    items = res;
    render();
  };
  input.addEventListener('input', () => {
    if (picked && input.value !== placeLabel(picked)) { picked = null; onPick?.(null); }
    clearTimeout(timer);
    timer = setTimeout(run, 300);
  });
  input.addEventListener('focus', () => { if (!picked && input.value.trim().length >= 2) run(); });
  resultsEl.addEventListener('mousedown', (e) => {
    const btn = e.target.closest('[data-idx]');
    if (!btn) return;
    e.preventDefault();
    picked = items[Number(btn.dataset.idx)];
    input.value = placeLabel(picked);
    close();
    onPick?.(picked);
  });
  input.addEventListener('blur', () => setTimeout(close, 160));
  return {
    getPicked: () => picked,
    setPicked(p) { picked = p; input.value = placeLabel(p); },
    async resolve() {
      if (picked) return picked;
      const q = input.value.trim();
      if (q.length < 2) return null;
      const res = await searchPlaces(q);
      if (res[0]) { picked = res[0]; input.value = placeLabel(picked); onPick?.(picked); return picked; }
      return null;
    }
  };
}

// ---------- misc ----------
export function todayStr(tz) {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  } catch (_e) {
    return new Date().toISOString().slice(0, 10);
  }
}

export function prettyDate(dateStr, opts = {}) {
  try {
    const d = new Date(dateStr + 'T12:00:00Z');
    return new Intl.DateTimeFormat(getLang() === 'hi' ? 'hi-IN' : 'en-IN', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric', ...opts }).format(d);
  } catch (_e) { return dateStr; }
}

export function spinner(label = T('Calculating…', 'गणना हो रही है…')) {
  return `<div class="loading-inline"><span class="spinner"></span><span>${esc(label)}</span></div>`;
}

export function emptyProfileCta(ctx, note = 'सटीक गणना के लिए अपनी जन्म कुंडली बनाएँ।') {
  return `<div class="empty-state card"><div class="empty-art">${icon('user')}</div><h3>पहले अपनी जन्म जानकारी जोड़ें</h3><p>${esc(note)}</p><button class="btn primary" data-action="new-profile">${icon('plus')} कुंडली बनाएँ</button></div>`;
}
