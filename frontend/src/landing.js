// Landing page: language (English default / Hindi), mobile nav, PWA install prompt, reveal on scroll.
import './styles/landing.css';
import './styles/landing2.css';
import { translateTree, setTranslatorEnabled } from './i18n-core.js';

const LS_LANG = 'astro.lang';
const STATE_KEY = 'astro.v1.state';
const META = {
  en: {
    title: 'MyDivineAstro — AI Jyotish',
    desc: 'MyDivineAstro — your calm AI Vedic astrologer. Birth chart, Panchang, transits, Dasha, Varshphal, Lal Kitab, numerology, tarot, kundli matching, Vastu and world astrology — every answer with voice.',
    og: 'The math of the planets, your clear direction. Exact Vedic calculations + NVIDIA AI + voice.'
  },
  hi: {
    title: 'MyDivineAstro — AI ज्योतिष',
    desc: 'MyDivineAstro — आपका शांत AI ज्योतिष मार्गदर्शक। जन्म कुंडली, पंचांग, गोचर, दशा, वर्षफल, लाल किताब, अंक ज्योतिष, टैरो, कुंडली मिलान, वास्तु और विश्व ज्योतिष — हर उत्तर आवाज़ के साथ।',
    og: 'ग्रहों का गणित, आपकी स्पष्ट दिशा। सटीक वैदिक गणना + NVIDIA AI + आवाज़।'
  }
};

function readLang() {
  try {
    const st = JSON.parse(localStorage.getItem(STATE_KEY) || 'null');
    if (st?.settings?.lang === 'hi' || st?.settings?.lang === 'en') return st.settings.lang;
  } catch (_e) { /* ignore */ }
  try { if (localStorage.getItem(LS_LANG) === 'hi') return 'hi'; } catch (_e) { /* ignore */ }
  return 'en';
}

function saveLang(lang) {
  try { localStorage.setItem(LS_LANG, lang); } catch (_e) { /* ignore */ }
  try {
    const st = JSON.parse(localStorage.getItem(STATE_KEY) || 'null');
    if (st && st.settings) {
      st.settings.lang = lang;
      localStorage.setItem(STATE_KEY, JSON.stringify(st));
    }
  } catch (_e) { /* ignore */ }
}

let lang = readLang();
const langBtn = document.getElementById('lpLangBtn');

function setMeta(selector, content) {
  const m = document.querySelector(selector);
  if (m) m.setAttribute('content', content);
}

function applyLandingLang() {
  document.documentElement.lang = lang === 'hi' ? 'hi' : 'en';
  document.title = META[lang].title;
  setMeta('meta[name="description"]', META[lang].desc);
  setMeta('meta[property="og:title"]', META[lang].title);
  setMeta('meta[property="og:description"]', META[lang].og);
  if (lang === 'en') {
    setTranslatorEnabled(true);
    translateTree(document.body);
  } else {
    setTranslatorEnabled(false);
  }
  if (langBtn) {
    langBtn.textContent = lang === 'en' ? 'Hindi' : 'English';
    langBtn.setAttribute('aria-label', lang === 'en' ? 'Switch to Hindi' : 'Switch to English');
  }
  document.documentElement.classList.remove('lang-loading');
}
applyLandingLang();

langBtn?.addEventListener('click', () => {
  saveLang(lang === 'en' ? 'hi' : 'en');
  location.reload();
});

const nav = document.getElementById('lpNav');
const toggle = document.getElementById('lpNavToggle');
const links = document.getElementById('lpNavLinks');

if (toggle && links) {
  toggle.addEventListener('click', () => {
    const open = links.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(open));
    toggle.innerHTML = open ? '✕' : '☰';
  });
  links.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => {
    links.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.innerHTML = '☰';
  }));
}
window.addEventListener('scroll', () => { nav?.classList.toggle('scrolled', window.scrollY > 12); }, { passive: true });

// PWA install prompt
let installPrompt = null;
const installBtns = [...document.querySelectorAll('[data-install-pwa]')];
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  installPrompt = e;
  installBtns.forEach((b) => { b.hidden = false; });
});
installBtns.forEach((btn) => btn.addEventListener('click', async () => {
  if (!installPrompt) return;
  installPrompt.prompt();
  try { await installPrompt.userChoice; } catch (_e) { /* ignore */ }
  installPrompt = null;
  installBtns.forEach((b) => { b.hidden = true; });
}));
window.addEventListener('appinstalled', () => { installBtns.forEach((b) => { b.hidden = true; }); });

// Reveal-on-scroll (cheap: IntersectionObserver + opacity/transform only)
const revealEls = document.querySelectorAll('.lp-reveal');
if ('IntersectionObserver' in window && revealEls.length) {
  const io = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) { entry.target.classList.add('in'); io.unobserve(entry.target); }
    }
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
  revealEls.forEach((el) => io.observe(el));
} else {
  revealEls.forEach((el) => el.classList.add('in'));
}
const yearEl = document.getElementById('lpYear');
if (yearEl) yearEl.textContent = String(new Date().getFullYear());
