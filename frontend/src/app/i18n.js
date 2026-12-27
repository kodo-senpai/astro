// App UI language: English by default, Hindi when the user switches.
import { getSettings, updateSettings } from './store.js';
import { setTranslatorEnabled, startTranslator, translateTree, translateHindi } from '../i18n-core.js';

let current = 'en';

function applyDocLang() {
  try {
    document.documentElement.lang = current === 'hi' ? 'hi' : 'en';
  } catch (_e) { /* ignore */ }
}

export function initI18n() {
  const s = getSettings();
  let saved = s.lang;
  if (saved !== 'hi' && saved !== 'en') {
    try { saved = localStorage.getItem('astro.lang'); } catch (_e) { /* ignore */ }
  }
  current = saved === 'hi' ? 'hi' : 'en';
  if (s.lang !== current) updateSettings({ lang: current });
  applyDocLang();
  setTranslatorEnabled(current === 'en');
  startTranslator(document.body);
  return current;
}

export function getLang() { return current; }

export function setLang(lang) {
  current = lang === 'hi' ? 'hi' : 'en';
  updateSettings({ lang: current });
  try { localStorage.setItem('astro.lang', current); } catch (_e) { /* ignore */ }
  setTranslatorEnabled(current === 'en');
  applyDocLang();
}

/** Pick text for the current UI language: T('English', 'हिंदी'). */
export function T(en, hi) { return current === 'hi' ? hi : en; }

/** Translate arbitrary Hindi data text to the current language (English via catalog, Hindi as-is). */
export function localize(hi) { return current === 'hi' ? hi : translateHindi(hi); }

/** Re-run translation on freshly rendered DOM (MutationObserver also covers dynamic updates). */
export function applyEnglish(root = document.body) {
  if (current === 'en') translateTree(root);
}
