// Lightweight sound effects. Uses the bundled chime (replace sfx.mp3 with your own sound if desired).
import { getSettings } from './store.js';

let audio = null;
let stopTimer = null;
let ctx = null;

const PRESETS = {
  tap: { rate: 1.45, vol: 0.22, stopAt: 240 },
  shuffle: { rate: 1.18, vol: 0.38, stopAt: 700 },
  draw: { rate: 1.02, vol: 0.42, stopAt: 700 },
  reveal: { rate: 0.9, vol: 0.5, stopAt: 1700 },
  success: { rate: 0.82, vol: 0.48, stopAt: 1800 },
  soft: { rate: 1.3, vol: 0.2, stopAt: 320 }
};

function synthFallback(kind) {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = ctx || new AC();
    if (ctx.state === 'suspended') ctx.resume();
    const cfg = PRESETS[kind] || PRESETS.tap;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const base = kind === 'reveal' ? 392 : kind === 'success' ? 523.25 : kind === 'shuffle' ? 293.66 : 440;
    osc.frequency.setValueAtTime(base * cfg.rate, now);
    if (kind === 'shuffle') osc.frequency.exponentialRampToValueAtTime(base * 1.5, now + 0.25);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(cfg.vol * 0.45, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.6);
  } catch (_e) { /* ignore */ }
}

export function playSfx(kind = 'tap') {
  if (!getSettings().sfx) return;
  const cfg = PRESETS[kind] || PRESETS.tap;
  try {
    if (!audio) {
      audio = new Audio('/app/assets/audio/sfx.mp3');
      audio.preload = 'auto';
      audio.setAttribute('playsinline', '');
    }
    clearTimeout(stopTimer);
    audio.pause();
    audio.currentTime = 0;
    audio.volume = cfg.vol;
    audio.playbackRate = cfg.rate;
    const p = audio.play();
    if (p && p.catch) p.catch(() => synthFallback(kind));
    if (cfg.stopAt) {
      stopTimer = setTimeout(() => { try { audio.pause(); } catch (_e) { /* ignore */ } }, cfg.stopAt);
    }
  } catch (_e) { synthFallback(kind); }
}
