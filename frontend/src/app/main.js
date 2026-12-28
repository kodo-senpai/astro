// Astro app controller: onboarding, profiles, routing, core data cache, AI reading orchestration.
import '../styles/app.css';
import {
  getState, getActiveProfile, addProfile, updateProfile, deleteProfile, setActiveProfile, saveState,
  getSettings, updateSettings, resetAll, exportData, importData
} from './store.js';
import {
  $, $$, esc, icon, toast, openModal, confirmDialog, mdToHtml, searchPlaces, placeLabel,
  attachPlacePicker, todayStr, prettyDate
} from './ui.js';
import {
  initEphemeris, computeChart, computePanchang, computeTransits, computeDasha, computeLalKitab,
  buildReadingContext, formatDate
} from './ephemeris.js';
import { generateReading } from './ai.js';
import { speakSynced, stopSpeaking, unlockAudio, showTextImmediately } from './voice.js';
import { playSfx } from './sfx.js';
import { initI18n, getLang, setLang, T, localize } from './i18n.js';
import {
  loadLicense, cachedActive, checkAccess, activateKey, setAccessDeniedHandler
} from './access.js';

import * as dashboardView from './views/dashboard.js';
import * as kundliView from './views/kundli.js';
import * as panchangView from './views/panchang.js';
import * as gocharView from './views/gochar.js';
import * as dashaView from './views/dasha.js';
import * as varshphalView from './views/varshphal.js';
import * as lalkitabView from './views/lalkitab.js';
import * as numerologyView from './views/numerology.js';
import * as tarotView from './views/tarot.js';
import * as milanView from './views/milan.js';
import * as vastuView from './views/vastu.js';
import * as worldView from './views/world.js';
import * as chatView from './views/chat.js';
import * as reportsLife from './views/reports-life.js';
import * as reportsTransit from './views/reports-transit.js';
import * as reportsAstro from './views/reports-astro.js';
import * as vedicNumView from './views/vedic-numerology.js';
import * as vedicNumChartView from './views/vedic-numerology-chart.js';
import * as rashifalView from './views/rashifal.js';
import * as dashaCalcView from './views/dasha-calculator.js';

const ROUTES = {
  home: { label: 'आज', en: 'My Day Today', icon: 'home', view: dashboardView, blurb: 'आज का पंचांग, गोचर, दशा और AI संदेश', group: 'main' },
  chat: { label: 'AI ज्योतिष', en: 'AI Astrologer', icon: 'chat', view: chatView, blurb: 'MyDivineAstro से कुछ भी पूछें — आवाज़ के साथ', group: 'main' },
  kundli: { label: 'जन्म कुंडली', en: 'Birth Chart / Kundli', icon: 'kundli', view: kundliView, blurb: 'D1 · D9 · D10 · ग्रह विश्लेषण · योग', group: 'jyotish' },
  panchang: { label: 'पंचांग', en: 'Panchang', icon: 'panchang', view: panchangView, blurb: 'तिथि, नक्षत्र, योग, राहु काल, मुहूर्त', group: 'jyotish' },
  gochar: { label: 'गोचर', en: 'Gochar Phal (Transit Report)', icon: 'gochar', view: gocharView, blurb: 'साढ़े साती और लाइव ट्रांजिट', group: 'jyotish' },
  dasha: { label: 'दशा', en: 'Dasha Phal Analysis', icon: 'dasha', view: dashaView, blurb: 'विंशोत्तरी महादशा · अंतर्दशा · प्रत्यंतर', group: 'jyotish' },
  varshphal: { label: 'वर्षफल', en: 'Annual Chart', icon: 'varshphal', view: varshphalView, blurb: 'सूर्य प्रत्यागमन · मुंथा · वर्षेश', group: 'jyotish' },
  lalkitab: { label: 'लाल किताब', en: 'Lal Kitab Horoscope', icon: 'lalkitab', view: lalkitabView, blurb: 'स्थिर घर, प्रभाव और सरल उपाय', group: 'jyotish' },
  milan: { label: 'कुंडली मिलान', en: 'Match Horoscope', icon: 'milan', view: milanView, blurb: '36 गुण · मांगलिक · AI विश्लेषण', group: 'jyotish' },
  life: { label: 'जीवन भविष्यफल', en: 'Your Life Predictions', icon: 'report', view: reportsLife.life, blurb: 'स्वभाव, प्रेम और करियर — एक साथ जानें', blurbEn: 'Know about your Nature, Love and Career', group: 'reports' },
  yearly: { label: 'वार्षिक राशिफल', en: 'Yearly Horoscope', icon: 'varshphal', view: reportsTransit.yearly, blurb: 'चरणों के हिसाब से महीने-दर-महीने वार्षिक भविष्यफल', blurbEn: 'Personalised annual horoscope with phase-wise month-by-month predictions', group: 'reports' },
  ascendant: { label: 'लग्न', en: 'Ascendant', icon: 'sun', view: reportsAstro.ascendant, blurb: 'लग्न, नक्षत्र और चंद्र राशि का अर्थ', blurbEn: 'What your Ascendant, Nakshatra and Moon sign tell about you', group: 'reports' },
  nakshatra: { label: 'नक्षत्र', en: 'Nakshatra', icon: 'star', view: reportsAstro.nakshatra, blurb: 'जन्म नक्षत्र, पद, देवता, गण, योनि और नाड़ी', blurbEn: 'Know about your Nakshatra, pada, deity and classical attributes', group: 'reports' },
  mangal: { label: 'मांगलिक दोष', en: 'Mangal Dosha', icon: 'flame', view: reportsTransit.mangal, blurb: 'मंगल दोष, असली प्रभाव और उपाय', blurbEn: 'Do you have Mangal Dosha? Its real impact and remedies', group: 'reports' },
  sadesati: { label: 'साढ़े साती जीवन रिपोर्ट', en: 'Sade Sati Life Report', icon: 'gochar', view: reportsTransit.sadesati, blurb: 'पूरे जीवन की साढ़े साती अवधियाँ, चरण और मार्गदर्शन', blurbEn: 'Know the impact of Shani Sade Sati for your whole life', group: 'reports' },
  kaalsarp: { label: 'कालसर्प दोष / योग', en: 'Kaal Sarp Dosh/Yog', icon: 'dasha', view: reportsTransit.kaalsarp, blurb: 'कालसर्प की स्थिति, प्रकार और संतुलित दृष्टि', blurbEn: 'Know about Kaal Sarp formation, type and balanced view', group: 'reports' },
  gemstones: { label: 'रत्न रिपोर्ट', en: 'Gemstones Report', icon: 'gem', view: reportsAstro.gemstones, blurb: 'जीवन रत्न, भाग्य रत्न और किन रत्नों से बचें', blurbEn: 'Which gemstone will suit you? How to wear it and what to avoid', group: 'reports' },
  love: { label: 'प्रेम', en: 'Love', icon: 'milan', view: reportsLife.love, blurb: 'प्रेम और संबंध की कुंडली', blurbEn: 'Know about your Love and relationship potential', group: 'reports' },
  career: { label: 'करियर', en: 'Career', icon: 'briefcase', view: reportsLife.career, blurb: 'करियर की दिशा, उपयुक्त क्षेत्र और समय', blurbEn: 'Know about your Career direction and suitable fields', group: 'reports' },
  nature: { label: 'स्वभाव', en: 'Nature', icon: 'lotus', view: reportsLife.nature, blurb: 'लग्न, चंद्र, सूर्य और नक्षत्र से स्वभाव', blurbEn: 'Know about your Nature from Lagna, Moon and Sun', group: 'reports' },
  health: { label: 'स्वास्थ्य सूचकांक', en: 'Health Index', icon: 'shield', view: reportsLife.health, blurb: 'पारंपरिक स्वास्थ्य-शैली सूचकांक (चिकित्सकीय जाँच नहीं)', blurbEn: 'Check your traditional wellness index (not a medical test)', group: 'reports' },
  tarot: { label: 'टैरो', en: 'Tarot', icon: 'tarot', view: tarotView, blurb: 'शफल · कार्ड चुनें · पलटें · AI उत्तर', group: 'vishesh' },
  numerology: { label: 'अंक ज्योतिष', en: 'Numerology', icon: 'numerology', view: numerologyView, blurb: 'मूलांक · भाग्यांक · लो शू · नामांक', group: 'vishesh' },
  vedicnum: { label: 'वैदिक अंक ज्योतिष', en: 'Vedic Numerology', icon: 'numerology', view: vedicNumView, blurb: 'मूलांक, भाग्यांक, नामांक और विस्तृत अर्थ', blurbEn: 'Detailed Vedic numerology with meanings, cycles and remedies', group: 'vishesh' },
  vedicnumchart: { label: 'वैदिक अंक चार्ट', en: 'Vedic Numerology Chart', icon: 'numerology', view: vedicNumChartView, blurb: 'सुपर-विस्तृत अंक चार्ट, ग्राफ़ और उपाय', blurbEn: 'Super-detailed Vedic numerology chart, graphs and remedies', group: 'vishesh' },
  dashacalc: { label: 'दशा कैलकुलेटर', en: 'Dasha Calculator', icon: 'dasha', view: dashaCalcView, blurb: 'किसी भी तिथि की विस्तृत दशा और अर्थ', blurbEn: 'Super-detailed dasha calculator and insight for any date', group: 'jyotish' },
  rashifal: { label: 'सामान्य राशिफल', en: 'General Rashifal', icon: 'star', view: rashifalView, blurb: 'सभी 12 राशियों का सामान्य राशिफल', blurbEn: 'General horoscope for all 12 signs from live transits', group: 'vishesh' },
  vastu: { label: 'वास्तु', en: 'Vastu', icon: 'vastu', view: vastuView, blurb: '8 दिशाएँ, कम्पास और सरल सुधार', group: 'vishesh' },
  world: { label: 'विश्व ज्योतिष', en: 'World Astrology', icon: 'world', view: worldView, blurb: 'पश्चिमी ट्रॉपिकल + चीनी राशिचक्र', group: 'vishesh' }
};

const GROUPS = [
  { key: 'main', title: 'मुख्य' },
  { key: 'jyotish', title: 'वैदिक ज्योतिष' },
  { key: 'reports', title: 'रिपोर्ट्स', titleEn: 'Reports' },
  { key: 'vishesh', title: 'विशेष द्वार' }
];
const groupLabel = (g) => (g.titleEn ? T(g.titleEn, g.title) : g.title);

const ROUTE_ALIASES = {
  vedicchart: 'vedicnumchart', numchart: 'vedicnumchart', vedicnum2: 'vedicnumchart',
  supervedicnum: 'vedicnumchart', numerologychart: 'vedicnumchart', vedicnumreport: 'vedicnumchart',
  vedicnumchart2: 'vedicnumchart', vedicnumsuper: 'vedicnumchart',
  dashacalculator: 'dashacalc', 'dasha-calc': 'dashacalc', superdasha: 'dashacalc',
  dashainsight: 'dashacalc', dashaanalysis: 'dashacalc', 'dasha-insight': 'dashacalc',
  dashacalc2: 'dashacalc', superdasha: 'dashacalc'
};
let appRoot = null;
let dataCache = null;
let pendingKey = '';
let pendingPromise = null;
let readingContexts = {};
let currentRoute = 'home';
let routeToken = 0;

// ---------- data ----------
function profileToBirth(p) {
  return {
    name: p.name || '', date: p.date, time: p.unknownTime ? '12:00' : (p.time || '12:00'), unknownTime: !!p.unknownTime,
    gender: p.gender || '', lat: p.place.lat, lon: p.place.lon, tz: p.place.tz, place: placeLabel(p.place)
  };
}

function clearDataCache() { dataCache = null; pendingKey = ''; pendingPromise = null; readingContexts = {}; }

async function ensureData(opts = {}) {
  const p = getActiveProfile();
  if (!p) throw new Error('कोई प्रोफ़ाइल नहीं मिली');
  const place = opts.place || p.place;
  const date = opts.date || todayStr(place.tz);
  const key = [p.id, p.updatedAt || p.createdAt, place.lat.toFixed(3), place.lon.toFixed(3), place.tz, date].join('|');
  if (dataCache?.key === key) return dataCache.data;
  if (pendingKey === key && pendingPromise) return pendingPromise;
  pendingKey = key;
  pendingPromise = (async () => {
    await initEphemeris();
    const chart = await computeChart(profileToBirth(p));
    const panchang = await computePanchang(date, { name: placeLabel(place), lat: place.lat, lon: place.lon, tz: place.tz });
    const nowMs = Date.now();
    const transits = await computeTransits(chart, nowMs);
    const dasha = computeDasha(chart, nowMs);
    const lalkitab = computeLalKitab(chart);
    const data = { key, profile: p, place, date, chart, panchang, transits, dasha, lalkitab, computedAt: nowMs };
    dataCache = { key, data };
    pendingKey = ''; pendingPromise = null;
    return data;
  })().catch((e) => { pendingKey = ''; pendingPromise = null; throw e; });
  return pendingPromise;
}

function defaultContext(mode, d) {
  if (!d) return '';
  const base = buildReadingContext(d.chart, { panchang: d.panchang, transits: d.transits, dasha: d.dasha, lalkitab: d.lalkitab });
  return base;
}

function setReadingContext(mode, obj = {}) {
  readingContexts[mode] = {
    mode: obj.mode || mode,
    focus: obj.focus || '',
    context: obj.context || defaultContext(mode, dataCache?.data)
  };
}

function lastData() { return dataCache?.data || null; }

// ---------- shell ----------
function navHtml(group) {
  return GROUPS.find((g) => g.key === group) ? Object.entries(ROUTES).filter(([, r]) => r.group === group).map(([key, r]) => `
    <a class="nav-item" href="#/${key}" data-route-link="${key}">
      <span class="nav-icon">${icon(r.icon)}</span><span class="nav-text"><strong>${esc(T(r.en, r.label))}</strong><small>${esc(T('', r.en))}</small></span>
    </a>`).join('') : '';
}

function buildShell() {
  const p = getActiveProfile();
  const s = getSettings();
  appRoot.innerHTML = `
  <div class="app-shell" id="appShell">
    <aside class="sidebar" aria-label="मुख्य नेविगेशन">
      <a class="brand" href="#/home" aria-label="MyDivineAstro home">
        <span class="brand-mark"><img src="/app/assets/img/astro-avatar.webp" alt="" width="44" height="44"></span>
        <span class="brand-text"><strong>MyDivineAstro<span class="brand-dot">.</span></strong><small>AI ज्योतिष · MyDivineAstro</small></span>
      </a>
      <nav class="side-nav">
        ${GROUPS.map((g) => `<div class="nav-group"><span class="nav-title">${esc(groupLabel(g))}</span>${navHtml(g.key)}</div>`).join('')}
      </nav>
      <div class="side-foot">
        <button type="button" class="profile-mini" data-action="open-profiles">
          <span class="pm-avatar">${esc((p?.name || 'A').trim().charAt(0).toUpperCase())}</span>
          <span class="pm-text"><strong>${esc(p?.name || 'प्रोफ़ाइल')}</strong><small>${esc(p ? prettyDate(p.date) : '')} · प्रोफ़ाइल बदलें</small></span>
          ${icon('chevDown')}
        </button>
        <div class="side-toggles">
          <button type="button" class="side-toggle" id="sideVoiceToggle" aria-pressed="${s.voice}">${icon(s.voice ? 'volume' : 'volumeOff')} <span>आवाज़ ${s.voice ? 'चालू' : 'बंद'}</span></button>
          <button type="button" class="side-toggle" id="sideSfxToggle" aria-pressed="${s.sfx}">${icon(s.sfx ? 'sparkles' : 'volumeOff')} <span>साउंड ${s.sfx ? 'चालू' : 'बंद'}</span></button>
        </div>
        <p class="side-note">${icon('lock')} डेटा आपके फ़ोन में · NVIDIA AI · Swiss Ephemeris</p>
      </div>
    </aside>

    <div class="main-wrap">
      <header class="topbar">
        <button class="icon-btn mobile-menu-btn" type="button" id="mobileMenuBtn" aria-label="मेन्यू खोलें">${icon('menu')}</button>
        <a class="mobile-brand" href="#/home"><span class="brand-mark sm"><img src="/app/assets/img/astro-avatar.webp" alt="" width="34" height="34"></span><strong>MyDivineAstro<span class="brand-dot">.</span></strong></a>
        <div class="topbar-right">
          <button type="button" class="top-chip" data-action="open-profiles" aria-label="प्रोफ़ाइल बदलें">${icon('user')} <span class="top-chip-name">${esc(p?.name || 'प्रोफ़ाइल')}</span> ${icon('chevDown')}</button>
          <button type="button" class="icon-btn lang-btn" id="langToggle" aria-label="${T('Switch language', 'भाषा बदलें')}" title="${T('Switch language', 'भाषा बदलें')}">${T('EN', 'हिं')}</button>
          <button type="button" class="icon-btn" id="voiceToggle" aria-label="आवाज़ चालू या बंद करें" title="आवाज़ चालू/बंद">${icon(s.voice ? 'volume' : 'volumeOff')}</button>
          <button type="button" class="icon-btn" data-action="open-settings" aria-label="सेटिंग्स" title="सेटिंग्स">${icon('settings')}</button>
        </div>
      </header>
      <main class="content" id="viewRoot" tabindex="-1"></main>
    </div>

    <nav class="bottom-nav" aria-label="नीचे का नेविगेशन">
      ${['home', 'chat', 'kundli', 'tarot'].map((key) => `<a class="bn-item" href="#/${key}" data-route-link="${key}">${icon(ROUTES[key].icon)}<span>${esc(T(key === 'kundli' ? 'Kundli' : key === 'home' ? 'Today' : key === 'chat' ? 'AI' : 'Tarot', key === 'kundli' ? 'कुंडली' : key === 'home' ? 'आज' : key === 'chat' ? 'AI' : 'टैरो'))}</span></a>`).join('')}
      <button type="button" class="bn-item" id="moreBtn" aria-label="${T('More sections', 'और विभाग')}">${icon('menu')}<span>${T('More', 'और')}</span></button>
    </nav>
  </div>`;

  $('#mobileMenuBtn', appRoot)?.addEventListener('click', openMoreSheet);
  $('#moreBtn', appRoot)?.addEventListener('click', openMoreSheet);
  $('#voiceToggle', appRoot)?.addEventListener('click', toggleVoice);
  $('#sideVoiceToggle', appRoot)?.addEventListener('click', toggleVoice);
  $('#sideSfxToggle', appRoot)?.addEventListener('click', toggleSfx);
  $('#langToggle', appRoot)?.addEventListener('click', () => switchLanguage(getLang() === 'en' ? 'hi' : 'en'));
}

function updateNavActive(route) {
  if (!appRoot) return;
  $$('[data-route-link]', appRoot).forEach((a) => {
    a.classList.toggle('active', a.dataset.routeLink === route);
    if (a.dataset.routeLink === route) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  $('#moreBtn', appRoot)?.classList.toggle('active', route === 'more');
}

function updateVoiceButtons() {
  const s = getSettings();
  const v = $('#voiceToggle', appRoot); if (v) v.innerHTML = icon(s.voice ? 'volume' : 'volumeOff');
  const sv = $('#sideVoiceToggle', appRoot);
  if (sv) { sv.setAttribute('aria-pressed', String(s.voice)); sv.innerHTML = `${icon(s.voice ? 'volume' : 'volumeOff')} <span>आवाज़ ${s.voice ? 'चालू' : 'बंद'}</span>`; }
  const ss = $('#sideSfxToggle', appRoot);
  if (ss) { ss.setAttribute('aria-pressed', String(s.sfx)); ss.innerHTML = `${icon(s.sfx ? 'sparkles' : 'volumeOff')} <span>साउंड ${s.sfx ? 'चालू' : 'बंद'}</span>`; }
}
function toggleVoice() {
  const s = updateSettings({ voice: !getSettings().voice });
  if (!s.voice) stopSpeaking();
  updateVoiceButtons();
  toast(s.voice ? 'आवाज़ चालू — हर जवाब सुना सकते हैं।' : 'आवाज़ बंद — जवाब लिखकर आएगा।', 'info', 1700);
}
function toggleSfx() {
  const s = updateSettings({ sfx: !getSettings().sfx });
  updateVoiceButtons();
  if (s.sfx) playSfx('tap');
  toast(s.sfx ? 'साउंड इफेक्ट चालू।' : 'साउंड इफेक्ट बंद।', 'info', 1500);
}

// ---------- skeleton ----------
function skeleton() {
  return `<div class="skeleton-view">
    <div class="sk sk-title"></div><div class="sk sk-sub"></div>
    <div class="sk sk-hero"></div>
    <div class="sk-row"><div class="sk sk-card"></div><div class="sk sk-card"></div><div class="sk sk-card"></div><div class="sk sk-card"></div></div>
    <div class="sk-row two"><div class="sk sk-panel"></div><div class="sk sk-panel"></div></div>
  </div>`;
}

// ---------- route rendering ----------
const ctx = {
  ensureData, lastData, setReadingContext, runSectionReading, readAloud,
  getProfile: getActiveProfile, getPanchangPlace: () => getActiveProfile()?.place,
  navigate: (key) => { location.hash = '#/' + key; },
  rerender: () => renderRoute(true),
  stopVoice: stopSpeaking,
  syncChrome: updateVoiceButtons
};

async function renderRoute(sameRoute = false) {
  const token = ++routeToken;
  const viewRoot = $('#viewRoot', appRoot);
  if (!viewRoot) { bootApp(); return; }
  let raw = (location.hash || '#/home').replace(/^#\/?/, '').split('?')[0] || 'home';
  if (ROUTE_ALIASES[raw]) raw = ROUTE_ALIASES[raw];
  if (raw === 'more' || !ROUTES[raw]) raw = raw === 'more' ? 'more' : 'home';
  currentRoute = raw;
  stopSpeaking();
  updateNavActive(raw);
  appRoot.dataset.route = raw;
  const isChat = raw === 'chat';
  viewRoot.className = 'content' + (isChat ? ' content-chat' : '');
  viewRoot.innerHTML = raw === 'more' ? morePageHtml() : skeleton();
  if (!sameRoute) window.scrollTo(0, 0);
  if (raw === 'more') { window.scrollTo(0, 0); return; }

  try {
    const view = ROUTES[raw].view;
    const html = await view.render(ctx);
    if (token !== routeToken) return;
    viewRoot.innerHTML = `<section class="view view-${raw}">${html}</section>`;
    view.mount?.(ctx, viewRoot);
    window.scrollTo(0, 0);
  } catch (e) {
    console.error('Route render failed:', e);
    if (token !== routeToken) return;
    viewRoot.innerHTML = `<div class="error-state card"><div class="error-mark">${icon('alert')}</div><h2>गणना में कुछ रुकावट आई</h2><p>${esc(e?.message || 'कृपया फिर कोशिश करें।')}</p><div class="error-actions"><button class="btn primary" type="button" id="retryBtn">${icon('refresh')} फिर कोशिश करें</button><a class="btn ghost" href="#/home">आज पर जाएँ</a></div></div>`;
    $('#retryBtn', viewRoot)?.addEventListener('click', () => { clearDataCache(); renderRoute(true); });
  }
}

function morePageHtml() {
  return `<section class="view view-more">
    <div class="view-head"><div><p class="view-date">सभी विभाग</p><h1 class="view-title">MyDivineAstro का पूरा नक्शा <span class="title-dot">।</span></h1><p class="view-sub">ज्योतिष के हर मुख्य द्वार पर एक dedicated अनुभव — हर जगह सटीक गणना और AI मार्गदर्शन।</p></div></div>
    ${GROUPS.map((g) => `<div class="section-block"><div class="section-head"><div><span class="eyebrow dark">${esc(groupLabel(g))}</span><h2>${esc(groupLabel(g))}</h2></div></div>
      <div class="more-grid">${Object.entries(ROUTES).filter(([, r]) => r.group === g.key).map(([key, r]) => `<a class="more-tile card" href="#/${key}"><span class="more-icon">${icon(r.icon)}</span><div><strong>${esc(T(r.en, r.label))}</strong><small>${esc(T('', r.en))}</small><p>${esc(r.blurbEn ? T(r.blurbEn, r.blurb) : r.blurb)}</p></div>${icon('arrow', 'more-arrow')}</a>`).join('')}</div></div>`).join('')}
    <div class="tip-strip card"><span class="tip-icon">${icon('sparkles')}</span><p><strong>AI हर जगह:</strong> कुंडली, गोचर, दशा, वर्षफल, लाल किताब, अंक ज्योतिष, टैरो, मिलान, वास्तु और विश्व ज्योतिष — हर विभाग में "AI से पढ़ें" बटन है, और जवाब आवाज़ में भी सुनाया जाता है।</p></div>
  </section>`;
}

// ---------- AI reading orchestration ----------
async function runSectionReading(mode, target, btn) {
  if (!target) return;
  const d = lastData();
  if (!d) { toast('पहले कुंडली की गणना पूरी होने दें।', 'info'); return; }
  const rc = readingContexts[mode] || { mode, focus: '', context: defaultContext(mode, d) };
  unlockAudio();
  stopSpeaking();
  playSfx('tap');
  const oldHtml = btn ? btn.innerHTML : '';
  if (btn) { btn.disabled = true; btn.innerHTML = `<span class="spinner"></span> MyDivineAstro पढ़ रहा है…`; }
  target.dataset.raw = '';
  target.classList.add('loading');
  target.innerHTML = `<div class="ai-loading"><span class="spinner"></span><span>ग्रहों और संकेतों को जोड़ा जा रहा है…</span></div>`;
  target.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  try {
    const res = await generateReading({ mode: rc.mode || mode, context: rc.context, focus: localize(rc.focus || ''), lang: getLang() });
    const reply = String(res.reply || '').trim();
    if (!reply) throw new Error('खाली जवाब मिला — कृपया फिर कोशिश करें।');
    target.dataset.raw = reply;
    target.dataset.model = res.model || 'MyDivineAstro';
    target.classList.remove('loading');
    target.innerHTML = `<div class="ai-tools">
        <span class="ai-by"><img src="/app/assets/img/astro-avatar.webp" alt="" width="22" height="22"> MyDivineAstro · ${esc(res.model || 'NVIDIA')}</span>
        <span class="ai-tool-btns"><button type="button" class="mini-btn" data-replay-reading="${esc(mode)}">${icon('volume')} दोबारा सुनें</button><button type="button" class="mini-btn" data-stop-voice>${icon('stop')} रोकें</button></span>
      </div><div class="ai-text" data-ai-text="${esc(mode)}"></div>`;
    const textEl = target.querySelector('.ai-text');
    target.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    if (getSettings().voice) {
      speakSynced(reply, textEl, { render: mdToHtml, onChunk: () => target.scrollIntoView({ block: 'nearest' }) });
    } else {
      textEl.innerHTML = mdToHtml(reply);
    }
  } catch (e) {
    target.classList.remove('loading');
    target.innerHTML = `<div class="ai-error">${icon('alert')}<div><strong>जवाब नहीं मिल सका</strong><p>${esc(e?.message || 'कृपया फिर कोशिश करें।')}</p></div></div>`;
    playSfx('soft');
  } finally {
    if (btn) { btn.disabled = false; btn.innerHTML = oldHtml; }
  }
}

function readAloud(text, textEl, opts = {}) {
  unlockAudio();
  stopSpeaking();
  return speakSynced(text, textEl, { render: mdToHtml, ...opts });
}

// ---------- profile forms ----------
function profileFormHtml(p = null) {
  const tz = p?.place?.tz || 'Asia/Kolkata';
  return `<form id="profileForm" class="form-grid profile-form" autocomplete="off">
    <div class="form-row two">
      <label class="field"><span>नाम</span><input name="name" id="pfName" type="text" required maxlength="40" value="${esc(p?.name || '')}" placeholder="जैसे: Aarav Sharma"></label>
      <label class="field"><span>लिंग (वैकल्पिक)</span><select name="gender" id="pfGender"><option value="">चुनें</option><option value="male" ${p?.gender === 'male' ? 'selected' : ''}>पुरुष</option><option value="female" ${p?.gender === 'female' ? 'selected' : ''}>स्त्री</option><option value="other" ${p?.gender === 'other' ? 'selected' : ''}>अन्य</option></select></label>
    </div>
    <div class="form-row two">
      <label class="field"><span>जन्म तिथि</span><input name="date" id="pfDate" type="date" required min="1800-01-01" value="${esc(p?.date || '')}"></label>
      <label class="field"><span>जन्म समय</span><input name="time" id="pfTime" type="time" value="${esc(p?.unknownTime ? '12:00' : (p?.time || ''))}" ${p?.unknownTime ? 'disabled' : ''}></label>
    </div>
    <label class="check-line"><input type="checkbox" name="unknownTime" id="pfUnknown" ${p?.unknownTime ? 'checked' : ''}><span>जन्म समय मालूम नहीं (दोपहर 12:00 मान लें)</span></label>
    <label class="field place-field"><span>जन्म स्थान</span><input name="place" id="pfPlace" type="text" required value="${esc(p?.place ? placeLabel(p.place) : '')}" placeholder="शहर खोजें, जैसे: Jaipur" autocomplete="off"><div class="place-results" id="pfPlaceResults"></div></label>
    <p class="form-hint">${icon('lock')} जन्म समय लग्न, दशा और मिलान की सटीकता के लिए जरूरी है। समय मालूम न हो तो दोपहर 12:00 चुनें — ऐप इसकी सीमा साफ बताएगा।</p>
    <div class="form-action"><button class="btn primary" type="submit" id="pfSubmit">${icon('sparkles')} ${p ? 'बदलाव सुरक्षित करें' : 'कुंडली बनाएँ'}</button></div>
  </form>`;
}

function wireProfileForm(root, { existing = null, onSaved = null, close = null } = {}) {
  const form = root.querySelector('#profileForm');
  if (!form) return;
  const unknown = form.querySelector('[name="unknownTime"]');
  const time = form.querySelector('[name="time"]');
  unknown.addEventListener('change', () => {
    time.disabled = unknown.checked;
    if (unknown.checked) time.value = '12:00';
    else if (!time.value) time.value = '10:30';
  });
  const placeInput = form.querySelector('#pfPlace');
  const placeResults = form.querySelector('#pfPlaceResults');
  const picker = attachPlacePicker(placeInput, placeResults, () => {});
  if (existing?.place) picker.setPicked(existing.place);
  placeInput.addEventListener('keydown', async (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (!picker.getPicked()) {
        const p = await picker.resolve();
        if (p) toast('स्थान चुना गया: ' + placeLabel(p), 'ok', 1600);
      }
    }
  });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const name = String(fd.get('name') || '').trim();
    const date = String(fd.get('date') || '').trim();
    const isUnknown = !!fd.get('unknownTime');
    const timeV = isUnknown ? '12:00' : String(fd.get('time') || '').trim();
    if (!name) { toast('कृपया नाम भरें।', 'error'); return; }
    if (!date) { toast('कृपया जन्म तिथि चुनें।', 'error'); return; }
    if (!isUnknown && !timeV) { toast('जन्म समय भरें, या "समय मालूम नहीं" चुनें।', 'error'); return; }
    if (date > todayStr('Asia/Kolkata')) { toast('जन्म तिथि भविष्य की नहीं हो सकती।', 'error'); return; }
    const btn = form.querySelector('#pfSubmit');
    const old = btn.innerHTML;
    btn.disabled = true; btn.innerHTML = `<span class="spinner"></span> स्थान जाँच रहे हैं…`;
    const place = await picker.resolve();
    if (!place) {
      btn.disabled = false; btn.innerHTML = old;
      toast('जन्म स्थान सूची से चुनें — शहर का नाम अंग्रेज़ी में लिखकर सुझाव पर क्लिक करें।', 'error', 3500);
      return;
    }
    btn.innerHTML = `<span class="spinner"></span> कुंडली तैयार हो रही है…`;
    const data = { name, gender: String(fd.get('gender') || ''), date, time: timeV, unknownTime: isUnknown, place };
    let saved;
    try {
      saved = existing ? updateProfile(existing.id, data) : addProfile(data);
    } catch (err) {
      btn.disabled = false; btn.innerHTML = old;
      toast('प्रोफ़ाइल सुरक्षित नहीं हो सकी।', 'error');
      return;
    }
    clearDataCache();
    if (close) close();
    toast(existing ? 'जन्म विवरण अपडेट हो गया — कुंडली फिर से बन रही है।' : 'कुंडली तैयार है। स्वागत है, ' + name + '!', 'ok', 2200);
    if (existing) {
      buildShell();
      history.replaceState(null, '', '#/home');
      renderRoute();
    } else if (onSaved) {
      onSaved(saved);
    }
  });
}

function openProfileModal() {
  const p = getActiveProfile();
  const body = `<p class="modal-text">अपने जन्म विवरण बदलें। कुंडली, दशा, गोचर और सभी विश्लेषण नए विवरण से फिर से बनेंगे।</p>${profileFormHtml(p)}`;
  openModal({
    title: 'जन्म विवरण बदलें', body, wide: true,
    onMount(card, close) { wireProfileForm(card, { existing: p, close }); }
  });
}

function openNewProfileModal() {
  const body = `<p class="modal-text">किसी और के लिए कुंडली बनाएँ। नई प्रोफ़ाइल सक्रिय हो जाएगी; पुरानी प्रोफ़ाइल सुरक्षित रहेगी।</p>${profileFormHtml(null)}`;
  openModal({
    title: 'नई जन्म कुंडली जोड़ें', body, wide: true,
    onMount(card, close) {
      wireProfileForm(card, {
        existing: null, close,
        onSaved: () => { history.replaceState(null, '', '#/home'); buildShell(); renderRoute(); }
      });
    }
  });
}

function openProfilesModal() {
  const st = getState();
  const body = `<div class="profile-list">
    ${st.profiles.map((p) => `<div class="profile-row ${p.id === st.activeProfileId ? 'active' : ''}">
      <span class="pm-avatar">${esc((p.name || 'A').trim().charAt(0).toUpperCase())}</span>
      <div class="profile-row-text"><strong>${esc(p.name)}</strong><small>${esc(prettyDate(p.date))} · ${esc(p.time)} · ${esc(placeLabel(p.place))}</small></div>
      <div class="profile-row-actions">
        ${p.id === st.activeProfileId ? '<span class="pill mint">सक्रिय</span>' : `<button type="button" class="mini-btn" data-switch-profile="${esc(p.id)}">चुनें</button>`}
        <button type="button" class="icon-btn sm" data-edit-profile-id="${esc(p.id)}" aria-label="बदलें">${icon('edit')}</button>
        <button type="button" class="icon-btn sm danger" data-delete-profile-id="${esc(p.id)}" aria-label="हटाएँ">${icon('trash')}</button>
      </div>
    </div>`).join('')}
  </div>
  <div class="modal-actions"><button type="button" class="btn primary" data-new-profile>${icon('plus')} नई प्रोफ़ाइल जोड़ें</button></div>`;
  const m = openModal({ title: 'प्रोफ़ाइल बदलें', body, onMount(card, close) {
    card.addEventListener('click', async (e) => {
      const sw = e.target.closest('[data-switch-profile]');
      if (sw) { setActiveProfile(sw.dataset.switchProfile); clearDataCache(); close(); history.replaceState(null, '', '#/home'); buildShell(); renderRoute(); return; }
      const ed = e.target.closest('[data-edit-profile-id]');
      if (ed) {
        const prof = getState().profiles.find((x) => x.id === ed.dataset.editProfileId);
        if (prof) { close(); setTimeout(() => openEditProfileModal(prof), 200); }
        return;
      }
      const del = e.target.closest('[data-delete-profile-id]');
      if (del) {
        const prof = getState().profiles.find((x) => x.id === del.dataset.deleteProfileId);
        if (!prof) return;
        const ok = await confirmDialog(`"${prof.name}" की प्रोफ़ाइल और उसकी चैट हटा दें?`, { danger: true, okText: 'हटाएँ' });
        if (!ok) return;
        deleteProfile(prof.id);
        clearDataCache();
        close();
        if (!getActiveProfile()) { buildOnboarding(); return; }
        buildShell(); renderRoute();
        return;
      }
      if (e.target.closest('[data-new-profile]')) { close(); setTimeout(openNewProfileModal, 200); }
    });
  } });
  return m;
}

function openEditProfileModal(prof) {
  const body = `<p class="modal-text">जन्म विवरण बदलें — सभी गणनाएँ नए विवरण से फिर बनेंगी।</p>${profileFormHtml(prof)}`;
  openModal({ title: 'जन्म विवरण बदलें', body, wide: true, onMount(card, close) { wireProfileForm(card, { existing: prof, close }); } });
}

// ---------- more sheet, settings ----------
function openMoreSheet() {
  playSfx('tap');
  const s = getSettings();
  const body = `
    <div class="sheet-links">
      ${GROUPS.map((g) => `<span class="nav-title">${esc(groupLabel(g))}</span><div class="sheet-grid">${Object.entries(ROUTES).filter(([, r]) => r.group === g.key).map(([key, r]) => `<a class="sheet-link" href="#/${key}">${icon(r.icon)}<span><strong>${esc(T(r.en, r.label))}</strong></span></a>`).join('')}</div>`).join('')}
    </div>
    <div class="sheet-toggles">
      <button type="button" class="sheet-toggle ${s.voice ? 'on' : ''}" id="sheetVoice">${icon(s.voice ? 'volume' : 'volumeOff')} आवाज़ ${s.voice ? 'चालू' : 'बंद'}</button>
      <button type="button" class="sheet-toggle ${s.sfx ? 'on' : ''}" id="sheetSfx">${icon(s.sfx ? 'sparkles' : 'volumeOff')} साउंड ${s.sfx ? 'चालू' : 'बंद'}</button>
      <button type="button" class="sheet-toggle" data-action="open-profiles">${icon('user')} प्रोफ़ाइल</button>
      <button type="button" class="sheet-toggle" data-action="open-settings">${icon('settings')} सेटिंग्स</button>
    </div>`;
  const m = openModal({ title: 'सभी द्वार', body, wide: true, onMount(card, close) {
    card.querySelectorAll('.sheet-link').forEach((a) => a.addEventListener('click', () => close()));
    $('#sheetVoice', card)?.addEventListener('click', () => {
      const ns = updateSettings({ voice: !getSettings().voice });
      if (!ns.voice) stopSpeaking();
      updateVoiceButtons();
      $('#sheetVoice', card).classList.toggle('on', ns.voice);
      $('#sheetVoice', card).innerHTML = `${icon(ns.voice ? 'volume' : 'volumeOff')} आवाज़ ${ns.voice ? 'चालू' : 'बंद'}`;
    });
    $('#sheetSfx', card)?.addEventListener('click', () => {
      const ns = updateSettings({ sfx: !getSettings().sfx });
      updateVoiceButtons();
      if (ns.sfx) playSfx('tap');
      $('#sheetSfx', card).classList.toggle('on', ns.sfx);
      $('#sheetSfx', card).innerHTML = `${icon(ns.sfx ? 'sparkles' : 'volumeOff')} साउंड ${ns.sfx ? 'चालू' : 'बंद'}`;
    });
    card.querySelector('[data-action="open-profiles"]')?.addEventListener('click', () => { close(); setTimeout(openProfilesModal, 180); });
    card.querySelector('[data-action="open-settings"]')?.addEventListener('click', () => { close(); setTimeout(openSettingsModal, 180); });
  } });
  return m;
}

function openSettingsModal() {
  const s = getSettings();
  const body = `
    <div class="settings-block">
      <h4>${T('Language', 'भाषा')}</h4>
      <div class="lang-choice" role="group" aria-label="${T('App language', 'ऐप की भाषा')}">
        <button type="button" class="lang-opt ${getLang() === 'en' ? 'active' : ''}" data-set-lang="en">English</button>
        <button type="button" class="lang-opt ${getLang() === 'hi' ? 'active' : ''}" data-set-lang="hi">${T('Hindi', 'हिंदी')}</button>
      </div>
      <p class="modal-text">${T('The app is in English by default. Choose Hindi to see every label, AI reply and voice prompt in Hindi.', 'ऐप डिफ़ॉल्ट रूप से English में है। हिंदी चुनने पर हर टेक्स्ट, जवाब और आवाज़ हिंदी में आएगी।')}</p>
    </div>
    <div class="settings-block">
      <h4>आवाज़ और ध्वनि</h4>
      <label class="switch-row"><span><strong>AI आवाज़</strong><small>हर जवाब अपने-आप सुनाया जाएगा। MyDivineAstro की आवाज़ स्थिर पुरुष स्वर — हिंदी, Hinglish और English में एक जैसी।</small></span><input type="checkbox" id="setVoice" ${s.voice ? 'checked' : ''}><i></i></label>
      <label class="switch-row"><span><strong>साउंड इफेक्ट</strong><small>टैरो शफल, कार्ड ड्रॉ, रिवील और बटन टैप पर हल्की ध्वनि।</small></span><input type="checkbox" id="setSfx" ${s.sfx ? 'checked' : ''}><i></i></label>
      <div class="voice-info"><img src="/app/assets/img/astro-avatar.webp" alt="" width="38" height="38"><div><strong>MyDivineAstro · वीर स्वर</strong><small>शांत · गंभीर · भरोसेमंद · hi-IN-Madhur (गहरा, धीमा, स्थिर)</small></div></div>
    </div>
    <div class="settings-block">
      <h4>आपका डेटा</h4>
      <p class="modal-text">सभी प्रोफ़ाइल, कुंडली, चैट और टैरो इतिहास इसी डिवाइस के localStorage में रहते हैं। कोई सर्वर पर सेव नहीं होते।</p>
      <div class="settings-actions">
        <button type="button" class="btn ghost sm" id="setExport">${icon('download')} बैकअप डाउनलोड</button>
        <label class="btn ghost sm file-btn">${icon('refresh')} बैकअप इम्पोर्ट<input type="file" id="setImport" accept="application/json,.json" hidden></label>
        <button type="button" class="btn ghost sm danger" id="setReset">${icon('trash')} सब कुछ मिटाएँ</button>
      </div>
      <p class="small-note" id="importNote"></p>
    </div>
    <div class="settings-block">
      <h4>ऐप के बारे में</h4>
      <div class="about-rows">
        <div><span>संस्करण</span><strong>${esc(window.ASTRO_CONFIG?.version || '1.0.0')}</strong></div>
        <div><span>गणना</span><strong>Swiss Ephemeris WASM · Lahiri · Whole Sign</strong></div>
        <div><span>AI</span><strong>NVIDIA NIM (प्राथमिक) · Cloudflare fallback</strong></div>
        <div><span>आवाज़</span><strong>Edge TTS · एक स्थिर स्वर</strong></div>
      </div>
      <div class="settings-actions">
        <a class="btn ghost sm" href="https://github.com/kodo-senpai/astro" target="_blank" rel="noopener">${icon('external')} GitHub</a>
        <a class="btn ghost sm" href="/">${icon('home')} लैंडिंग पेज</a>
      </div>
    </div>
    <p class="modal-foot">MyDivineAstro केवल मार्गदर्शन देता है। स्वास्थ्य, कानूनी, वित्तीय या मानसिक संकट में योग्य विशेषज्ञ/हेल्पलाइन की मदद लें।</p>`;

  openModal({ title: 'सेटिंग्स', body, wide: true, onMount(card, close) {
    $$('[data-set-lang]', card).forEach((b) => b.addEventListener('click', () => {
      const next = b.dataset.setLang;
      if (next === getLang()) return;
      close();
      setTimeout(() => switchLanguage(next), 160);
    }));
    $('#setVoice', card)?.addEventListener('change', (e) => {
      updateSettings({ voice: e.target.checked });
      if (!e.target.checked) stopSpeaking();
      updateVoiceButtons();
    });
    $('#setSfx', card)?.addEventListener('change', (e) => {
      updateSettings({ sfx: e.target.checked });
      updateVoiceButtons();
      if (e.target.checked) playSfx('tap');
    });
    $('#setExport', card)?.addEventListener('click', () => {
      try {
        const blob = new Blob([exportData()], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'astro-backup-' + new Date().toISOString().slice(0, 10) + '.json';
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 3000);
        toast('बैकअप डाउनलोड हो रहा है।', 'ok');
      } catch (_e) { toast('बैकअप नहीं बन सका।', 'error'); }
    });
    $('#setImport', card)?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        importData(text);
        clearDataCache();
        close();
        if (getActiveProfile()) { buildShell(); history.replaceState(null, '', '#/home'); renderRoute(); toast('बैकअप वापस आ गया।', 'ok'); }
        else { buildOnboarding(); toast('बैकअप खाली था — नई कुंडली बनाएँ।', 'info'); }
      } catch (err) { $('#importNote', card).textContent = 'फ़ाइल मान्य बैकअप नहीं है।'; }
    });
    $('#setReset', card)?.addEventListener('click', async () => {
      const ok = await confirmDialog('सारी प्रोफ़ाइल, चैट, सेटिंग्स और टैरो इतिहास हमेशा के लिए मिटा दें? यह वापस नहीं आएगा।', { danger: true, okText: 'सब मिटाएँ' });
      if (!ok) return;
      stopSpeaking(); resetAll(); clearDataCache(); close(); buildOnboarding();
    });
  } });
}

// ---------- onboarding ----------
function onboardingHtml() {
  return `<div class="onboarding">
    <div class="onboard-visual">
      <div class="onboard-dots"></div>
      <div class="onboard-brand"><span class="brand-mark"><img src="/app/assets/img/astro-avatar.webp" alt="" width="46" height="46"></span><div><strong>MyDivineAstro<span class="brand-dot">.</span></strong><small>AI ज्योतिष · आपका शांत मार्गदर्शक</small></div></div>
      <div class="onboard-copy">
        <span class="eyebrow"><span class="pulse-dot"></span> Swiss Ephemeris · NVIDIA AI · Voice</span>
        <h1>ग्रहों का गणित.<br><span class="marker">आपकी स्पष्ट दिशा.</span></h1>
        <p>एक ही जगह — जन्म कुंडली, पंचांग, गोचर, दशा, वर्षफल, लाल किताब, अंक ज्योतिष, टैरो, कुंडली मिलान, वास्तु और पश्चिमी ज्योतिष। हर उत्तर MyDivineAstro की शांत आवाज़ में।</p>
        <div class="onboard-features">
          <span>${icon('check')} सटीक गणना, ऑफ़लाइन</span><span>${icon('check')} 78 कार्ड टैरो ड्रॉ</span><span>${icon('check')} हर जवाब आवाज़ में</span><span>${icon('check')} डेटा सिर्फ आपके फ़ोन में</span>
        </div>
      </div>
      <div class="onboard-art">
        <div class="hero-glow"></div>
        <img src="/app/assets/img/tarot-mage.webp" alt="MyDivineAstro — the tarot mage" width="816" height="692">
        <div class="onboard-art-cosmic"><img src="/app/assets/img/cosmic-mage.webp" alt="" width="640" height="360" loading="lazy"></div>
      </div>
    </div>
    <div class="onboard-form-wrap">
      <div class="onboard-card card">
        <div class="onboard-head"><span class="eyebrow dark">पहला कदम</span><button type="button" class="lang-pill" id="onboardLangBtn" aria-label="${T('Switch language', 'भाषा बदलें')}">${T('Hindi', 'English')}</button></div>
        <h2>अपनी जन्म कुंडली से शुरुआत करें</h2>
        <p class="onboard-sub">सिर्फ तीन चीज़ें चाहिए — नाम, जन्म तिथि-समय और जन्म स्थान। बाकी गणना हम करेंगे।</p>
        ${profileFormHtml(null)}
        <div class="onboard-divider"><span>या बिना फ़ॉर्म भरे देखें</span></div>
        <button type="button" class="btn yellow full" id="sampleBtn">${icon('sparkles')} उदाहरण कुंडली से ऐप देखें</button>
        <p class="onboard-privacy">${icon('lock')} आपकी जन्म जानकारी और चैट इसी डिवाइस में सुरक्षित रहती हैं। AI उत्तर के लिए केवल गणना का सार Cloudflare Worker के ज़रिए NVIDIA को भेजा जाता है।</p>
      </div>
    </div>
  </div>`;
}

function buildOnboarding() {
  appRoot = document.getElementById('app');
  appRoot.dataset.route = 'onboarding';
  appRoot.innerHTML = onboardingHtml();
  wireProfileForm(appRoot, {
    existing: null,
    onSaved: () => { history.replaceState(null, '', '#/home'); bootApp(); renderRoute(); }
  });
  $('#onboardLangBtn', appRoot)?.addEventListener('click', () => switchLanguage(getLang() === 'en' ? 'hi' : 'en'));
  $('#sampleBtn', appRoot)?.addEventListener('click', () => {
    const delhi = { name: 'New Delhi', admin: 'Delhi', country: 'India', lat: 28.6139, lon: 77.209, tz: 'Asia/Kolkata' };
    addProfile({ name: T('Arjun (Sample)', 'अर्जुन (उदाहरण)'), gender: 'male', date: '1990-08-15', time: '10:30', unknownTime: false, place: delhi });
    clearDataCache();
    history.replaceState(null, '', '#/home');
    bootApp();
    renderRoute();
    toast('उदाहरण कुंडली तैयार है — प्रोफ़ाइल से अपनी असली जानकारी भी जोड़ सकते हैं।', 'ok', 3200);
  });
}

function bootApp() {
  appRoot = document.getElementById('app');
  if (!getActiveProfile()) { buildOnboarding(); return; }
  buildShell();
  updateVoiceButtons();
}

// ---------- access key gate (licence) ----------
let locked = false;
let lockCode = '';
let lookWatchTimer = null;
let lockPollTimer = null;

function stopLookWatch() {
  if (lookWatchTimer) { clearInterval(lookWatchTimer); lookWatchTimer = null; }
}
function startLookWatch() {
  stopLookWatch();
  lookWatchTimer = setInterval(async () => {
    if (document.hidden || locked) return;
    if (!cachedActive()) { showLock('access_expired'); return; }
    const r = await checkAccess();
    if (r.ok || r.soft) return;
    showLock(r.code);
  }, 15000);
}

function lockCopy(code, stored) {
  const dateStr = stored?.expiresAt
    ? new Date(stored.expiresAt).toLocaleString(getLang() === 'hi' ? 'hi-IN' : 'en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : '';
  if (code === 'network') return {
    titleEn: 'Connection needed', titleHi: 'इंटरनेट ज़रूरी है',
    descEn: 'We could not check your access right now. Go online and try again. Your saved data is safe.',
    descHi: 'अभी आपका एक्सेस जाँचा नहीं जा सका। ऑनलाइन होकर फिर कोशिश करें। आपका डेटा सुरक्षित है।'
  };
  if (code === 'access_expired' || code === 'expired') return {
    titleEn: 'Your access has ended', titleHi: 'आपका एक्सेस समाप्त हो गया है',
    descEn: 'Your access period is over. After payment, the admin will renew your key, and the app unlocks by itself. Or enter a new key below. Your saved data is safe.',
    descHi: 'आपकी अवधि पूरी हो गई है। भुगतान के बाद एडमिन आपकी की नवीनीकृत करेगा और ऐप अपने आप खुल जाएगा। या नीचे नई की डालें। आपका डेटा सुरक्षित है।',
    metaEn: dateStr ? 'Access ended: ' + dateStr : '',
    metaHi: dateStr ? 'एक्सेस समाप्त: ' + dateStr : ''
  };
  if (code === 'access_revoked') return {
    titleEn: 'Access stopped', titleHi: 'एक्सेस रोक दिया गया है',
    descEn: 'This key was stopped by the admin. Contact the admin to restore access. Your saved data is safe.',
    descHi: 'यह की एडमिन ने रोक दी है। एक्सेस वापस पाने के लिए एडमिन से संपर्क करें। आपका डेटा सुरक्षित है।'
  };
  if (code === 'device_mismatch') return {
    titleEn: 'Key is active on another device', titleHi: 'यह की दूसरे डिवाइस पर चालू है',
    descEn: 'This key is already active on a different device. Ask the admin to reset the device, then activate it here again.',
    descHi: 'यह की किसी दूसरे डिवाइस पर चालू है। एडमिन से डिवाइस रीसेट करवाएँ, फिर यहाँ दोबारा एक्टिवेट करें।'
  };
  if (code === 'not_activated' || code === 'invalid_key') return {
    titleEn: 'Activate your key', titleHi: 'अपनी की एक्टिवेट करें',
    descEn: 'This key is not active yet. Enter your access key below to activate it.',
    descHi: 'यह की अभी चालू नहीं है। नीचे अपनी एक्सेस की डालकर इसे एक्टिवेट करें।'
  };
  return {
    titleEn: 'Access key needed', titleHi: 'एक्सेस की ज़रूरी है',
    descEn: 'Enter the access key you received after payment to open MyDivineAstro. The timer starts on first login.',
    descHi: 'MyDivineAstro खोलने के लिए भुगतान के बाद मिली एक्सेस की डालें। समय पहली बार लॉगिन करने पर शुरू होता है।'
  };
}

function lockErrorText(code) {
  if (code === 'invalid_key') return T('This key is not valid. Check the key and try again.', 'यह की सही नहीं है। की जाँचकर फिर कोशिश करें।');
  if (code === 'access_expired' || code === 'expired') return T('This key expired. Contact the admin to renew it.', 'यह की समाप्त हो गई है। नवीनीकरण के लिए एडमिन से संपर्क करें।');
  if (code === 'access_revoked') return T('This key has been stopped. Contact the admin.', 'यह की रोक दी गई है। एडमिन से संपर्क करें।');
  if (code === 'device_mismatch') return T('This key is already used on another device. Ask the admin to reset the device.', 'यह की दूसरे डिवाइस पर इस्तेमाल हो चुकी है। एडमिन से डिवाइस रीसेट करवाएँ।');
  if (code === 'rate_limited') return T('Too many tries. Wait a minute and try again.', 'बहुत बार कोशिश हुई। एक मिनट रुककर फिर कोशिश करें।');
  if (code === 'network') return T('No internet connection. Check your connection and try again.', 'इंटरनेट कनेक्शन नहीं है। कनेक्शन जाँचकर फिर कोशिश करें।');
  if (code === 'access_unavailable' || code === 'unavailable' || /^http_/.test(String(code))) return T('Access service is not available right now. Try again shortly.', 'एक्सेस सेवा अभी उपलब्ध नहीं है। थोड़ी देर बाद कोशिश करें।');
  return T('Could not activate this key. Check it and try again.', 'यह की चालू नहीं हो सकी। जाँचकर फिर कोशिश करें।');
}

function renderLock(code) {
  const a = appRoot || (appRoot = document.getElementById('app'));
  const stored = loadLicense();
  const copy = lockCopy(code, stored);
  document.title = T('MyDivineAstro — Access', 'MyDivineAstro — एक्सेस');
  a.dataset.route = 'lock';
  a.classList.add('is-locked');
  a.innerHTML = `<div class="lock-screen">
    <div class="lock-card">
      <div class="lock-head">
        <div class="lock-brand"><span class="lock-mark"><img src="/app/assets/img/astro-avatar.webp" alt="" width="42" height="42"></span><div><strong>MyDivineAstro<span class="brand-dot">.</span></strong><small>${T('AI Jyotish', 'AI ज्योतिष')}</small></div></div>
        <button type="button" class="lang-pill" id="lockLangBtn" aria-label="${T('Switch language', 'भाषा बदलें')}">${T('Hindi', 'English')}</button>
      </div>
      <div class="lock-icon">${icon('lock')}</div>
      <h1>${T(copy.titleEn, copy.titleHi)}</h1>
      <p class="lock-desc">${T(copy.descEn, copy.descHi)}</p>
      ${(copy.metaEn || copy.metaHi) ? `<p class="lock-meta">${T(copy.metaEn, copy.metaHi)}</p>` : ''}
      <form id="lockForm" class="lock-form" autocomplete="off" novalidate>
        <label for="lockKey">${T('Access key', 'एक्सेस की')}</label>
        <input id="lockKey" type="text" inputmode="text" autocapitalize="characters" autocomplete="off" spellcheck="false" maxlength="24" placeholder="MDA-XXXX-XXXX-XXXX" aria-label="${T('Access key', 'एक्सेस की')}">
        <p class="lock-err" id="lockErr" role="alert" hidden></p>
        <button class="btn primary full" id="lockBtn" type="submit">${icon('sparkles')} <span>${T('Activate access', 'एक्सेस चालू करें')}</span></button>
      </form>
      <p class="lock-safe">${icon('lock')} <span>${T('Your profiles, chats and readings stay saved on this device. They come back right after activation.', 'आपकी प्रोफ़ाइल, चैट और रीडिंग इसी डिवाइस में सुरक्षित रहती हैं। एक्टिवेशन के बाद वापस आ जाती हैं।')}</span></p>
      ${stored?.key ? `<p class="lock-poll" id="lockPoll">${(code === 'access_expired' || code === 'expired') ? T('Checking for renewal automatically…', 'नवीनीकरण अपने आप जाँचा जा रहा है…') : ''}</p>` : ''}
    </div>
  </div>`;

  $('#lockLangBtn', a)?.addEventListener('click', () => {
    const next = getLang() === 'en' ? 'hi' : 'en';
    setLang(next);
    clearDataCache();
    renderLock(lockCode);
  });
  const form = $('#lockForm', a);
  const input = $('#lockKey', a);
  const errEl = $('#lockErr', a);
  const btn = $('#lockBtn', a);
  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    errEl.hidden = true;
    const raw = String(input.value || '').trim();
    if (!raw) { errEl.textContent = T('Enter your access key first.', 'पहले अपनी एक्सेस की डालें।'); errEl.hidden = false; input.focus(); return; }
    btn.disabled = true;
    const old = btn.innerHTML;
    btn.innerHTML = `<span class="spinner"></span> <span>${T('Activating…', 'चालू हो रहा है…')}</span>`;
    try {
      await activateKey(raw);
      locked = false;
      lockCode = '';
      if (lockPollTimer) { clearInterval(lockPollTimer); lockPollTimer = null; }
      a.classList.remove('is-locked');
      toast(T('Access activated. Welcome to MyDivineAstro!', 'एक्सेस चालू हो गया। MyDivineAstro में स्वागत है!'), 'ok', 2400);
      startApp();
    } catch (err) {
      errEl.textContent = lockErrorText(err.code || 'invalid_key');
      errEl.hidden = false;
      btn.disabled = false;
      btn.innerHTML = old;
      input.select();
    }
  });
  if (!stored?.key) setTimeout(() => { try { input?.focus(); } catch (_e) { /* ignore */ } }, 40);
}

function startLockPolling() {
  if (lockPollTimer) clearInterval(lockPollTimer);
  if (!loadLicense()?.key) return;
  lockPollTimer = setInterval(async () => {
    if (document.hidden || !locked) return;
    const r = await checkAccess();
    if (r.ok) {
      locked = false;
      lockCode = '';
      if (lockPollTimer) { clearInterval(lockPollTimer); lockPollTimer = null; }
      const a = appRoot || (appRoot = document.getElementById('app'));
      a.classList.remove('is-locked');
      toast(T('Access renewed. Welcome back!', 'एक्सेस नवीनीकृत हो गया। फिर से स्वागत है!'), 'ok', 2400);
      startApp();
    } else if (!r.soft && r.code && r.code !== lockCode) {
      lockCode = r.code;
      renderLock(lockCode);
    }
  }, 10000);
}

function showLock(code) {
  code = code || 'access_required';
  if (locked && lockCode === code) return;
  locked = true;
  lockCode = code;
  stopLookWatch();
  stopSpeaking();
  renderLock(code);
  startLockPolling();
}

function startApp() {
  locked = false;
  lockCode = '';
  if (lockPollTimer) { clearInterval(lockPollTimer); lockPollTimer = null; }
  appRoot = document.getElementById('app');
  appRoot.classList.remove('is-locked');
  document.title = T('MyDivineAstro — AI Jyotish', 'MyDivineAstro — AI ज्योतिष');
  if (!getState().onboarded || !getActiveProfile()) {
    buildOnboarding();
  } else {
    bootApp();
    if (!location.hash) history.replaceState(null, '', '#/home');
    renderRoute();
  }
  startLookWatch();
}

async function startGate() {
  const stored = loadLicense();
  if (!stored?.key) { showLock('access_required'); return; }
  if (cachedActive(stored)) {
    startApp();
    const r = await checkAccess();
    if (!r.ok && !r.soft) showLock(r.code);
    return;
  }
  const r = await checkAccess();
  if (r.ok) { startApp(); return; }
  showLock(r.soft ? 'network' : (r.code || 'access_expired'));
}

setAccessDeniedHandler((code) => { showLock(code); });

// ---------- global events ----------
function onGlobalClick(e) {
  const act = e.target.closest('[data-action]');
  if (act) {
    const a = act.dataset.action;
    if (a === 'open-profiles') { e.preventDefault(); openProfilesModal(); return; }
    if (a === 'open-settings') { e.preventDefault(); openSettingsModal(); return; }
    if (a === 'edit-profile') { e.preventDefault(); openEditProfileModal(getActiveProfile()); return; }
    if (a === 'new-profile') { e.preventDefault(); openNewProfileModal(); return; }
  }
  const replay = e.target.closest('[data-replay-reading]');
  if (replay) {
    const box = replay.closest('.ai-box');
    const textEl = box?.querySelector('.ai-text');
    if (box?.dataset.raw && textEl) {
      unlockAudio(); stopSpeaking(); playSfx('tap');
      speakSynced(box.dataset.raw, textEl, { render: mdToHtml, onChunk: () => box.scrollIntoView({ block: 'nearest' }) });
    }
    return;
  }
  if (e.target.closest('[data-stop-voice]')) {
    stopSpeaking();
    toast('आवाज़ रोक दी।', 'info', 1200);
    return;
  }
  const aiBtn = e.target.closest('[data-ai-mode]');
  if (aiBtn) {
    e.preventDefault();
    const mode = aiBtn.dataset.aiMode;
    const panel = aiBtn.closest('[data-ai-panel]');
    const target = panel?.querySelector(`[data-ai-target="${mode}"]`) || appRoot.querySelector(`[data-ai-target="${mode}"]`);
    if (target) runSectionReading(mode, target, aiBtn);
  }
}

function switchLanguage(lang) {
  if (lang === getLang()) return;
  stopSpeaking();
  setLang(lang);
  document.title = T('MyDivineAstro — AI Jyotish', 'MyDivineAstro — AI ज्योतिष');
  clearDataCache();
  if (locked) { renderLock(lockCode); return; }
  if (!getActiveProfile()) { buildOnboarding(); return; }
  bootApp();
  if (!location.hash) history.replaceState(null, '', '#/home');
  renderRoute();
  toast(T('Language changed to English.', 'भाषा हिंदी में बदल गई है।'), 'ok', 1600);
}

function init() {
  appRoot = document.getElementById('app');
  if (!appRoot) return;
  initI18n();
  document.title = T('MyDivineAstro — AI Jyotish', 'MyDivineAstro — AI ज्योतिष');
  document.addEventListener('click', onGlobalClick);
  window.addEventListener('pointerdown', () => unlockAudio(), { passive: true, once: false });
  window.addEventListener('hashchange', () => {
    if (locked) return;
    if (!getActiveProfile()) { buildOnboarding(); return; }
    if (!$('#viewRoot', appRoot)) { bootApp(); }
    renderRoute();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopSpeaking(); });
  window.addEventListener('pagehide', stopSpeaking);

  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/app/sw.js').catch((err) => console.warn('SW registration failed', err));
    });
  }

  // Access key gate: the app opens only with a valid, device-bound key.
  startGate();
}

init();
