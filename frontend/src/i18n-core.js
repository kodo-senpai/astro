// English translation engine. The app source is authored in Hindi; when the UI language is
// English (default), rendered DOM text and key attributes are translated with EN_EXACT and
// EN_PATTERNS. When the user selects Hindi, the translator is disabled and the source shows as-is.
import { EN_EXACT, EN_PATTERNS } from './i18n-en.js';

const DEV = /[\u0900-\u097F]/;
const norm = (s) => String(s || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();

function escapeRx(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const EXACT = new Map();
for (const [k, v] of Object.entries(EN_EXACT || {})) EXACT.set(norm(k), v);

function compilePattern(hi, en) {
  const src = norm(hi);
  let rx = '';
  let last = 0;
  let m;
  const groups = [];
  const re = /\{(\d+)\}/g;
  while ((m = re.exec(src))) {
    rx += escapeRx(src.slice(last, m.index)) + '(.+?)';
    groups.push(m[1]);
    last = m.index + m[0].length;
  }
  rx += escapeRx(src.slice(last));
  return { re: new RegExp('^' + rx + '$'), groups, en, len: src.length };
}
const PATTERNS = (EN_PATTERNS || []).map(([hi, en]) => compilePattern(hi, en)).sort((a, b) => b.len - a.len);

function fillPattern(p, caps) {
  return String(p.en).replace(/\{(\d+)\}/g, (all, n) => {
    const i = p.groups.indexOf(String(n));
    return i >= 0 ? (caps[i] ?? '') : '';
  });
}

// Glossary fallback: standalone short Hindi terms (weekdays, months, signs, planets, etc.)
// that can appear inside otherwise composite/unmatched sentences.
const GLOSSARY = new Map();
for (const [k, v] of EXACT.entries()) {
  if (typeof v !== 'string') continue;
  if (k.length < 2 || k.length > 28) continue;
  if (/[{}\[\]<>|"“”]/.test(k)) continue;
  if (!/^[\u0900-\u097F\s]+$/.test(k)) continue;
  if (!v || DEV.test(v)) continue;
  GLOSSARY.set(k, v);
}
const GLOSSARY_KEYS = [...GLOSSARY.keys()].sort((a, b) => b.length - a.length);
const GLOSSARY_RE = (() => {
  if (!GLOSSARY_KEYS.length) return null;
  try {
    return new RegExp(GLOSSARY_KEYS.map(escapeRx).join('|'), 'g');
  } catch (_e) { return null; }
})();

let enabled = false;
let observer = null;
let applying = false;
const ATTRS = ['placeholder', 'aria-label', 'title', 'alt'];
const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'CODE', 'PRE']);
const SKIP_SELECTOR = '[data-i18n-skip],[translate="no"],script,style,noscript,textarea,code,pre,.bubble,.ai-text,.msg.user';

function missing(text) {
  try {
    const box = window.__i18nMissing || (window.__i18nMissing = {});
    const key = text.length > 140 ? text.slice(0, 140) + '…' : text;
    box[key] = (box[key] || 0) + 1;
  } catch (_e) { /* ignore */ }
}

/** Translate a Hindi string to English. Returns the input unchanged if it has no Devanagari or no match. */
export function translateHindi(raw) {
  if (typeof raw !== 'string' || !raw || !DEV.test(raw)) return raw;
  const t = norm(raw);
  if (!t) return raw;
  let out = EXACT.get(t);
  if (out == null) {
    for (let i = 0; i < PATTERNS.length; i++) {
      const p = PATTERNS[i];
      const m = p.re.exec(t);
      if (m) { out = fillPattern(p, m.slice(1)); break; }
    }
  }
  if (out == null && GLOSSARY_RE) {
    const g = t.replace(GLOSSARY_RE, (mm) => GLOSSARY.get(mm) ?? mm);
    if (g !== t && !DEV.test(g)) out = g;
    else if (g !== t) out = g;
  }
  if (out == null) { missing(t); return raw; }
  const lead = raw.match(/^\s*/)[0];
  const trail = raw.match(/\s*$/)[0];
  return lead + out + trail;
}

function isSkippedElement(el) {
  if (!el || el.nodeType !== 1) return false;
  if (SKIP_TAGS.has(el.tagName)) return true;
  if (el.classList?.contains('top-chip-name')) return true;
  if (el.tagName === 'STRONG' && el.parentElement && (el.parentElement.classList.contains('pm-text') || el.parentElement.classList.contains('profile-row-text'))) return true;
  if (el.closest && el.closest(SKIP_SELECTOR)) return true;
  return false;
}

function translateTextNode(node) {
  if (!node || node.nodeType !== 3) return;
  const parent = node.parentElement;
  if (parent && isSkippedElement(parent)) return;
  const raw = node.nodeValue;
  if (!raw || !DEV.test(raw)) return;
  const next = translateHindi(raw);
  if (next !== raw) node.nodeValue = next;
}

const ATTR_SKIP = '.bubble,.ai-text,.msg.user,[data-i18n-skip],[translate="no"]';
function translateAttr(el, name) {
  if (!el || el.nodeType !== 1 || !ATTRS.includes(name)) return;
  if (SKIP_TAGS.has(el.tagName) && el.tagName !== 'TEXTAREA') return;
  if (el.classList?.contains('top-chip-name')) return;
  if (el.closest && el.closest(ATTR_SKIP)) return;
  const raw = el.getAttribute(name);
  if (!raw || !DEV.test(raw)) return;
  const next = translateHindi(raw);
  if (next !== raw) el.setAttribute(name, next);
}

/** Translate all text nodes and translatable attributes inside root (inclusive). */
export function translateTree(root) {
  if (!enabled || !root) return;
  applying = true;
  try {
    if (root.nodeType === 3) { translateTextNode(root); return; }
    if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
    if (root.nodeType === 1) {
      if (isSkippedElement(root)) return;
      for (const name of ATTRS) translateAttr(root, name);
    }
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (node.nodeType === 1) {
          if (isSkippedElement(node)) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_SKIP;
        }
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    for (const node of nodes) translateTextNode(node);
    // attributes on all descendants (walker skipped elements for text filtering)
    const all = root.querySelectorAll ? root.querySelectorAll('[placeholder],[aria-label],[title],[alt]') : [];
    for (const el of all) for (const name of ATTRS) translateAttr(el, name);
  } finally {
    applying = false;
  }
}

function onMutations(muts) {
  if (!enabled || applying) return;
  applying = true;
  try {
    for (const m of muts) {
      if (m.type === 'characterData') translateTextNode(m.target);
      else if (m.type === 'childList') {
        for (const n of m.addedNodes) {
          if (n.nodeType === 1) translateTree(n);
          else if (n.nodeType === 3) translateTextNode(n);
        }
      } else if (m.type === 'attributes') translateAttr(m.target, m.attributeName);
    }
  } finally {
    applying = false;
  }
}

export function setTranslatorEnabled(on) {
  enabled = !!on;
}

export function startTranslator(root = document.body) {
  if (observer || !root) return;
  observer = new MutationObserver(onMutations);
  observer.observe(root, {
    subtree: true, childList: true, characterData: true, attributes: true,
    attributeFilter: ATTRS
  });
  translateTree(root);
}

export function refreshTranslator(root = document.body) {
  translateTree(root);
}

export function catalogStats() {
  return { exact: EXACT.size, patterns: PATTERNS.length, glossary: GLOSSARY_KEYS.length };
}
