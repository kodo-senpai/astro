// Local-first state: profiles, chats, tarot history and settings in localStorage.
const KEY = 'astro.v1.state';

const DEFAULTS = {
  profiles: [],
  activeProfileId: '',
  chats: {},
  partner: null,
  settings: { voice: true, sfx: true, autoRead: true },
  tarotHistory: [],
  recentSearches: [],
  lastRoute: 'home',
  onboarded: false
};

let state = null;

function load() {
  if (state) return state;
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    state = { ...structuredClone(DEFAULTS), ...(parsed || {}) };
    state.settings = { ...DEFAULTS.settings, ...(state.settings || {}) };
    if (!Array.isArray(state.profiles)) state.profiles = [];
  } catch (_e) {
    state = structuredClone(DEFAULTS);
  }
  return state;
}

export function getState() { return load(); }

export function saveState() {
  try { localStorage.setItem(KEY, JSON.stringify(load())); } catch (_e) { /* quota */ }
}

export function uid() {
  try { return crypto.randomUUID(); } catch (_e) { return 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
}

export function getActiveProfile() {
  const s = load();
  return s.profiles.find((p) => p.id === s.activeProfileId) || s.profiles[0] || null;
}

export function addProfile(profile) {
  const s = load();
  const p = { id: uid(), createdAt: Date.now(), updatedAt: Date.now(), ...profile };
  s.profiles.push(p);
  s.activeProfileId = p.id;
  s.onboarded = true;
  saveState();
  return p;
}

export function updateProfile(id, patch) {
  const s = load();
  const i = s.profiles.findIndex((p) => p.id === id);
  if (i >= 0) { s.profiles[i] = { ...s.profiles[i], ...patch, id, updatedAt: Date.now() }; saveState(); return s.profiles[i]; }
  return null;
}

export function deleteProfile(id) {
  const s = load();
  s.profiles = s.profiles.filter((p) => p.id !== id);
  delete s.chats[id];
  if (s.activeProfileId === id) s.activeProfileId = s.profiles[0]?.id || '';
  if (!s.profiles.length) s.onboarded = false;
  saveState();
}

export function setActiveProfile(id) {
  const s = load();
  if (s.profiles.some((p) => p.id === id)) { s.activeProfileId = id; saveState(); return true; }
  return false;
}

export function chatKey(profile) { return profile?.id || 'general'; }

export function getChat(profile) {
  const s = load();
  const key = chatKey(profile);
  if (!s.chats[key]) s.chats[key] = { messages: [], updatedAt: Date.now() };
  return s.chats[key];
}

export function saveChat(profile, chat) {
  const s = load();
  s.chats[chatKey(profile)] = { messages: chat.messages.slice(-40), updatedAt: Date.now() };
  saveState();
}

export function clearChat(profile) {
  const s = load();
  s.chats[chatKey(profile)] = { messages: [], updatedAt: Date.now() };
  saveState();
}

export function getSettings() { return load().settings; }
export function updateSettings(patch) {
  const s = load();
  s.settings = { ...s.settings, ...patch };
  saveState();
  return s.settings;
}

export function getPartner() { return load().partner || null; }
export function setPartner(partner) { load().partner = partner; saveState(); }

export function addTarotHistory(entry) {
  const s = load();
  s.tarotHistory.unshift(entry);
  s.tarotHistory = s.tarotHistory.slice(0, 20);
  saveState();
}

export function exportData() {
  return JSON.stringify(load(), null, 2);
}

export function importData(json) {
  const parsed = JSON.parse(json);
  if (!parsed || !Array.isArray(parsed.profiles)) throw new Error('Invalid backup file');
  state = { ...structuredClone(DEFAULTS), ...parsed };
  state.settings = { ...DEFAULTS.settings, ...(parsed.settings || {}) };
  saveState();
}

export function resetAll() {
  state = structuredClone(DEFAULTS);
  try { localStorage.removeItem(KEY); } catch (_e) { /* ignore */ }
}
