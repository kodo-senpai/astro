// Synced voice engine: splits a reply into sentence chunks, fetches TTS ahead,
// reveals text as each chunk starts, and keeps one fixed calm male voice.
import { fetchTTS } from './ai.js';
import { getSettings } from './store.js';
import { T } from './i18n.js';

const SILENT_WAV = '/app/assets/audio/silence.wav';
const ttsCache = new Map();
let audioEl = null;
let unlocked = false;
let speechJob = 0;
let currentSpeechAbort = null;

function ensureAudio() {
  if (!audioEl) {
    audioEl = new Audio();
    audioEl.preload = 'auto';
    audioEl.setAttribute('playsinline', '');
    audioEl.style.display = 'none';
    document.body.appendChild(audioEl);
  }
  return audioEl;
}

export function unlockAudio() {
  if (unlocked) return;
  try {
    const a = ensureAudio();
    a.src = SILENT_WAV;
    const p = a.play();
    if (p && p.then) p.then(() => { a.pause(); }).catch(() => {});
    unlocked = true;
  } catch (_e) { /* ignore */ }
  try {
    if ('speechSynthesis' in window) window.speechSynthesis.getVoices();
  } catch (_e) { /* ignore */ }
}

export function cleanForSpeech(raw) {
  let t = String(raw || '');
  t = t.replace(/```[\s\S]*?```/g, ' ').replace(/`([^`]*)`/g, '$1');
  t = t.replace(/https?:\/\/\S+/g, ' ');
  t = t.replace(/^#{1,6}\s*/gm, '');
  t = t.replace(/\*\*|__|[*_#`>|]/g, ' ');
  t = t.replace(/^\s*[-–—•]\s+/gm, '');
  t = t.replace(/[•·]/g, ', ');
  t = t.replace(/[~〜]/g, ', ');
  t = t.replace(/&/g, ' और ');
  try {
    t = t.replace(/\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic})*/gu, ' ');
    t = t.replace(/[\u{1F1E6}-\u{1F1FF}\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}\u{20E3}]/gu, ' ');
  } catch (_e) {
    t = t.replace(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF\uFE0F\u200D]/gu, ' ');
  }
  t = t.replace(/\s*\n+\s*/g, '। ');
  t = t.replace(/।\s*।+/g, '।');
  t = t.replace(/\s*[:;]\s*।/g, '।');
  t = t.replace(/।\s*([0-9]+[.)])\s*/g, '। ');
  t = t.replace(/^\s*[0-9]+[.)]\s*/, '');
  t = t.replace(/\s+/g, ' ').trim();
  t = t.replace(/^[।,\s]+/, '').replace(/।\s*$/, '।');
  return t;
}

export function splitForSpeech(text, maxLen = 240) {
  const clean = cleanForSpeech(text);
  if (!clean) return [];
  const sentences = clean.split(/(?<=[।.!?।])\s+/).flatMap((s) => {
    if (s.length <= maxLen) return [s];
    // Split long sentences on commas / semicolons / spaces near maxLen.
    const parts = [];
    let rest = s.trim();
    while (rest.length > maxLen) {
      let cut = -1;
      for (const sep of [', ', '; ', ' — ', ' - ', ' ']) {
        const idx = rest.lastIndexOf(sep, maxLen);
        if (idx > maxLen * 0.45) { cut = idx + sep.length; break; }
      }
      if (cut < 0) cut = maxLen;
      parts.push(rest.slice(0, cut).trim());
      rest = rest.slice(cut).trim();
    }
    if (rest) parts.push(rest);
    return parts;
  });
  const chunks = [];
  let cur = '';
  for (const s of sentences) {
    if (!cur) cur = s;
    else if ((cur + ' ' + s).length <= maxLen) cur += ' ' + s;
    else { chunks.push(cur); cur = s; }
  }
  if (cur) chunks.push(cur);
  return chunks.filter(Boolean);
}

function speakFallback(text, job) {
  return new Promise((resolve) => {
    if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') return resolve(false);
    try {
      const synth = window.speechSynthesis;
      const u = new SpeechSynthesisUtterance(text);
      const voices = synth.getVoices() || [];
      const isHi = /[\u0900-\u097F]/.test(text);
      const preferred = [
        voices.find((v) => /hi-IN/i.test(v.lang) && /male|madhur|hemant|ravi|prabhat/i.test(v.name)),
        voices.find((v) => /hi-IN/i.test(v.lang)),
        voices.find((v) => /en-IN/i.test(v.lang) && /male|prabhat|ravi|madhur/i.test(v.name)),
        voices.find((v) => /en-IN/i.test(v.lang)),
        ...(isHi ? [] : [voices.find((v) => /en[-_]US/i.test(v.lang) && /male|guy|david|mark|alex/i.test(v.name))]),
        voices.find((v) => /en[-_]US/i.test(v.lang))
      ].filter(Boolean);
      if (preferred[0]) u.voice = preferred[0];
      u.lang = isHi ? 'hi-IN' : (preferred[0]?.lang || 'en-IN');
      u.rate = 0.9;
      u.pitch = 0.82;
      u.volume = 1;
      let done = false;
      const finish = (ok) => { if (done) return; done = true; resolve(ok); };
      u.onend = () => finish(true);
      u.onerror = () => finish(false);
      synth.speak(u);
      // Safety timeout: some Android WebViews never fire onend.
      setTimeout(() => finish(false), Math.min(60000, Math.max(8000, text.length * 110)));
      if (job !== speechJob) { try { synth.cancel(); } catch (_e) {} finish(false); }
    } catch (_e) { resolve(false); }
  });
}

export function stopSpeaking() {
  speechJob++;
  currentSpeechAbort = null;
  try { if (audioEl) { audioEl.pause(); audioEl.onended = null; audioEl.onerror = null; audioEl.removeAttribute('src'); audioEl.load(); } } catch (_e) { /* ignore */ }
  try { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); } catch (_e) { /* ignore */ }
  document.querySelectorAll('.is-speaking').forEach((el) => el.classList.remove('is-speaking'));
}

export function isVoiceOn() { return !!getSettings().voice; }

async function getAudioUrl(text) {
  if (ttsCache.has(text)) return ttsCache.get(text);
  const blob = await fetchTTS(text);
  const url = URL.createObjectURL(blob);
  if (ttsCache.size > 60) {
    const first = ttsCache.keys().next().value;
    const old = ttsCache.get(first);
    ttsCache.delete(first);
    try { URL.revokeObjectURL(old); } catch (_e) { /* ignore */ }
  }
  ttsCache.set(text, url);
  return url;
}

function playUrl(url, job) {
  return new Promise((resolve) => {
    const a = ensureAudio();
    if (job !== speechJob) return resolve(false);
    let done = false;
    const finish = (ok) => {
      if (done) return; done = true;
      a.onended = null; a.onerror = null;
      resolve(ok);
    };
    a.onended = () => finish(true);
    a.onerror = () => finish(false);
    const onAbort = () => { try { a.pause(); } catch (_e) {} finish(false); };
    currentSpeechAbort = onAbort;
    a.src = url;
    a.currentTime = 0;
    const p = a.play();
    if (p && p.catch) p.catch(() => finish(false));
    setTimeout(() => finish(false), 45000);
    if (job !== speechJob) onAbort();
  });
}

/**
 * Show text in sync with voice.
 * targetEl gets plain text chunk by chunk while speaking, then rich HTML at the end.
 * opts: { onChunk, onDone, onError, htmlAtEnd: true, reveal: true, cleanFallback }
 * Returns { ok, spoken, cancelled }.
 */
export async function speakSynced(text, targetEl, opts = {}) {
  const job = ++speechJob;
  currentSpeechAbort = null;
  const full = String(text || '');
  const chunks = splitForSpeech(full);
  if (!chunks.length) {
    if (targetEl) targetEl.textContent = full;
    opts.onDone?.({ cancelled: false, spoken: false });
    return { ok: true, spoken: false, cancelled: false };
  }
  let revealed = '';
  let spokenAny = false;
  let cancelled = false;
  if (targetEl) {
    targetEl.textContent = opts.placeholder || T('Preparing voice…', 'आवाज़ तैयार हो रही है…');
    targetEl.classList.add('is-speaking');
  }
  const reveal = (chunk) => {
    if (!targetEl) return;
    revealed += (revealed ? ' ' : '') + chunk;
    targetEl.textContent = revealed;
    targetEl.classList.add('is-speaking');
    opts.onChunk?.(revealed);
  };
  const finishAll = (ok, err) => {
    if (targetEl) {
      targetEl.classList.remove('is-speaking');
      if (opts.htmlAtEnd !== false) {
        if (typeof opts.render === 'function') targetEl.innerHTML = opts.render(full);
        else targetEl.textContent = full;
      }
    }
    opts.onDone?.({ cancelled, spoken: spokenAny, error: err || '' });
    return { ok, spoken: spokenAny, cancelled, error: err || '' };
  };

  // Fetch first chunk; prefetch next while playing.
  let nextFetch = getAudioUrl(chunks[0]).catch((e) => ({ error: e }));
  for (let i = 0; i < chunks.length; i++) {
    if (job !== speechJob) { cancelled = true; break; }
    const cur = nextFetch;
    nextFetch = i + 1 < chunks.length ? getAudioUrl(chunks[i + 1]).catch((e) => ({ error: e })) : null;
    let urlOrErr;
    try { urlOrErr = await cur; } catch (e) { urlOrErr = { error: e }; }
    if (job !== speechJob) { cancelled = true; break; }
    let played = false;
    if (typeof urlOrErr === 'string') {
      reveal(chunks[i]);
      played = await playUrl(urlOrErr, job);
      if (played) spokenAny = true;
    }
    if (job !== speechJob) { cancelled = true; break; }
    if (!played) {
      // TTS unavailable for this chunk → reveal and use browser speechSynthesis.
      if (typeof urlOrErr !== 'string') reveal(chunks[i]);
      const ok = await speakFallback(chunks[i], job);
      if (ok) spokenAny = true;
      if (job !== speechJob) { cancelled = true; break; }
    }
  }
  if (job !== speechJob) cancelled = true;
  return finishAll(!cancelled, '');
}

export function showTextImmediately(text, targetEl, render) {
  if (!targetEl) return;
  if (typeof render === 'function') targetEl.innerHTML = render(text);
  else targetEl.textContent = text;
}
