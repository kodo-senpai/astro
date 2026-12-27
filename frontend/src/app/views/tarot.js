// Tarot view: 78-card deck, spread selection, shuffle + fan pick + 3D flip animation, auto AI reading with voice.
import { esc, icon, toast } from '../ui.js';
import { SPREADS, drawTarot, tarotContext } from '../tarot-data.js';
import { buildReadingContext } from '../ephemeris.js';
import { addTarotHistory } from '../store.js';
import { playSfx } from '../sfx.js';
import { getLang, T, localize } from '../i18n.js';

const cardImg = (c) => `/app/assets/tarot/${c.id}.webp`;
const SUIT_LABEL = { wands: 'Wands', cups: 'Cups', swords: 'Swords', pentacles: 'Pentacles' };

let S = null;
let boundProfile = '';
let boundLang = '';
function resetState() {
  return { spreadKey: 'ppf', question: '', phase: 'idle', fan: [], selected: [], drawn: [], fanIndex: 0, timer: null };
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const spreadOf = (key) => SPREADS.find((s) => s.key === key) || SPREADS[1];

export async function render(ctx) {
  const d = await ctx.ensureData();
  if (!S || boundProfile !== d.profile.id || boundLang !== getLang()) { boundProfile = d.profile.id; boundLang = getLang(); S = resetState(); }
  const spread = spreadOf(S.spreadKey);
  return `
  <div class="view-head">
    <div>
      <p class="view-date">टैरो · 78 कार्ड डेक · मेजर + माइनर आर्काना</p>
      <h1 class="view-title">MyDivineAstro का टैरो <span class="title-dot">।</span></h1>
      <p class="view-sub">प्रश्न मन में रखें। डेक शफल करें, फैन में से कार्ड चुनें और उन्हें पलटें — हर कार्ड खुलते ही MyDivineAstro आवाज़ में उसका अर्थ पढ़ेगा।</p>
    </div>
  </div>

  <section class="tarot-hero card">
    <div class="tarot-hero-copy">
      <span class="eyebrow dark">${icon('tarot')} मुख्य मार्गदर्शक · MyDivineAstro</span>
      <h2>सवाल साफ रखें।<br><span class="marker">कार्ड आईना हैं।</span></h2>
      <p>टैरो भविष्य की गारंटी नहीं देता — यह आपके भीतर की दिशा और सामने की संभावनाओं को साफ दिखाता है। सही सवाल पूछें, खुले मन से कार्ड चुनें।</p>
      <div class="chip-row">
        <span class="chip yellow">22 मेजर</span><span class="chip teal">56 माइनर</span><span class="chip lav">सीधे + उल्टे अर्थ</span><span class="chip pink">AI + आवाज़</span>
      </div>
    </div>
    <div class="tarot-hero-art"><img src="/app/assets/img/tarot-mage.webp" alt="MyDivineAstro — the tarot mage" width="816" height="692"></div>
  </section>

  <section class="card panic-card tarot-setup">
    <div class="card-head"><div><span class="eyebrow dark">स्प्रेड चुनें</span><h3>किस तरह का उत्तर चाहिए?</h3></div><span class="chip plain">${spread.count} कार्ड</span></div>
    <div class="spread-grid">
      ${SPREADS.map((sp) => `<button type="button" class="spread-btn ${sp.key === S.spreadKey ? 'active' : ''}" data-spread="${sp.key}">
        <span class="spread-icon">${sp.icon}</span><strong>${esc(T(sp.en, sp.name))}</strong><small>${esc(T(sp.count === 1 ? '1 card' : `${sp.count} cards`, `${sp.en} · ${sp.count} कार्ड`))}</small>
      </button>`).join('')}
    </div>
    <label class="field tarot-q"><span>आपका प्रश्न (वैकल्पिक, पर स्पष्ट प्रश्न बेहतर उत्तर देता है)</span><input type="text" id="tarotQuestion" maxlength="160" value="${esc(S.question)}" placeholder="जैसे: मेरे करियर में अगला सही कदम क्या हो?"></label>
  </section>

  <section class="card tarot-stage" id="tarotStage">
    <div class="tarot-stage-head">
      <div><span class="eyebrow dark">टैरो टेबल</span><h3 id="tarotHint">डेक शफल करने के लिए तैयार</h3></div>
      <div class="tarot-step" id="tarotStep">चरण 1 / 3</div>
    </div>
    <div class="tarot-table" id="tarotTable">
      <div class="table-ornament o1">✦</div><div class="table-ornament o2">✧</div><div class="table-ornament o3">✦</div><div class="table-ornament o4">✧</div>
      <div class="tarot-slots" id="tarotSlots"></div>
      <div class="tarot-deck" id="tarotDeck" aria-label="शफल करने के लिए तैयार डेक">
        <div class="deck-card d1"></div><div class="deck-card d2"></div><div class="deck-card d3"></div>
        <div class="deck-glow"></div>
      </div>
      <div class="tarot-fan" id="tarotFan" hidden></div>
    </div>
    <div class="tarot-actions">
      <button class="btn primary" type="button" id="tarotMainBtn">${icon('tarot')} डेक शफल करें</button>
      <button class="btn ghost" type="button" id="tarotResetBtn" hidden>${icon('refresh')} फिर से शुरू</button>
      <span class="ai-note">${icon('volume')} कार्ड खुलते ही AI उत्तर आवाज़ में</span>
    </div>
  </section>

  <div id="tarotReading" class="tarot-reading" hidden></div>
  `;
}

export function mount(ctx, root) {
  if (!S) S = resetState();
  const $ = (sel) => root.querySelector(sel);
  const deck = $('#tarotDeck');
  const fan = $('#tarotFan');
  const slots = $('#tarotSlots');
  const hint = $('#tarotHint');
  const step = $('#tarotStep');
  const mainBtn = $('#tarotMainBtn');
  const resetBtn = $('#tarotResetBtn');
  const questionEl = $('#tarotQuestion');
  const readingEl = $('#tarotReading');
  const spreadBtns = [...root.querySelectorAll('[data-spread]')];

  const spread = () => spreadOf(S.spreadKey);
  const positionsOf = (sp) => (getLang() === 'hi' ? sp.positions : (sp.positionsEn || sp.positions));

  function updateChrome() {
    const sp = spread();
    const ph = S.phase;
    root.querySelectorAll('[data-spread]').forEach((b) => {
      b.classList.toggle('active', b.dataset.spread === S.spreadKey);
      b.disabled = !['idle', 'done'].includes(ph);
    });
    if (questionEl) questionEl.disabled = !['idle', 'done'].includes(ph);
    if (ph === 'idle') {
      hint.textContent = T(`Ready to shuffle the deck · ${sp.en}`, `डेक शफल करने के लिए तैयार · ${sp.name}`);
      step.textContent = T('Step 1 / 3', 'चरण 1 / 3');
      mainBtn.innerHTML = `${icon('tarot')} ${T('Shuffle the deck', 'डेक शफल करें')}`;
      mainBtn.disabled = false;
      resetBtn.hidden = true;
    } else if (ph === 'shuffling') {
      hint.textContent = T('Shuffling the deck…', 'डेक शफल हो रहा है…');
      step.textContent = T('Shuffling…', 'शफल…');
      mainBtn.innerHTML = T('Shuffling…', 'शफल हो रहा है…');
      mainBtn.disabled = true;
      resetBtn.hidden = true;
    } else if (ph === 'choosing') {
      hint.textContent = T(`Pick ${sp.count} cards from the fan (${S.selected.length}/${sp.count})`, `फैन में से ${sp.count} कार्ड चुनें (${S.selected.length}/${sp.count})`);
      step.textContent = T(`Step 2 / 3 · ${S.selected.length}/${sp.count} picked`, `चरण 2 / 3 · ${S.selected.length}/${sp.count} चुने`);
      mainBtn.innerHTML = `${icon('check')} ${T('Pick cards', 'कार्ड चुनें')}`;
      mainBtn.disabled = true;
      resetBtn.hidden = false;
    } else if (ph === 'ready') {
      hint.textContent = T('All cards picked — now turn them over', 'सभी कार्ड चुने गए — अब कार्ड पलटें');
      step.textContent = T('Step 3 / 3 · Ready to reveal', 'चरण 3 / 3 · पलटने के लिए तैयार');
      mainBtn.innerHTML = `${icon('sparkles')} ${T('Turn the cards', 'कार्ड पलटें')}`;
      mainBtn.disabled = false;
      resetBtn.hidden = false;
    } else if (ph === 'revealing') {
      hint.textContent = T('Revealing the cards…', 'कार्ड खुल रहे हैं…');
      step.textContent = T('Step 3 / 3 · Reveal', 'चरण 3 / 3 · रिवील');
      mainBtn.innerHTML = T('Revealing the cards…', 'कार्ड खुल रहे हैं…');
      mainBtn.disabled = true;
      resetBtn.hidden = true;
    } else if (ph === 'done') {
      hint.textContent = T('Your cards are open — read the full meaning below', 'आपके कार्ड खुल गए — नीचे विस्तृत अर्थ पढ़ें');
      step.textContent = T('Done', 'पूर्ण');
      mainBtn.innerHTML = `${icon('refresh')} ${T('New draw', 'नया ड्रॉ करें')}`;
      mainBtn.disabled = false;
      resetBtn.hidden = false;
    }
  }

  function makeSlot(i, count) {
    return `<div class="tarot-slot" data-slot="${i}"><span class="slot-no">${i + 1}</span><span class="slot-pos">${esc(positionsOf(spread())[i] || '')}</span><div class="slot-card-holder"></div></div>`;
  }

  function resetTable() {
    S.selected = []; S.fan = []; S.drawn = []; S.fanIndex = 0;
    fan.hidden = true; fan.innerHTML = '';
    deck.hidden = false; deck.classList.remove('shuffling');
    slots.innerHTML = '';
    readingEl.hidden = true; readingEl.innerHTML = '';
  }

  function startShuffle() {
    ctx.stopVoice();
    clearTimeout(S.timer);
    S.question = questionEl?.value.trim() || '';
    S.phase = 'shuffling';
    resetTable();
    S.drawn = drawTarot(spread().count);
    updateChrome();
    playSfx('shuffle');
    deck.classList.add('shuffling');
    S.timer = setTimeout(() => { showFan(); }, 950);
  }

  async function showFan() {
    deck.classList.remove('shuffling');
    deck.hidden = true;
    S.phase = 'choosing';
    const sp = spread();
    S.fanIndex = 0;
    // Build 11 facedown fan cards. The actual drawn cards are assigned when picked.
    const n = 11;
    S.fan = Array.from({ length: n }, (_, i) => ({ index: i }));
    const tableEl = $('#tarotTable');
    const narrow = window.innerWidth < 600;
    const tiny = window.innerWidth <= 360;
    const cardW = narrow ? (tiny ? 74 : 78) : 96;
    const cardH = narrow ? (tiny ? 118 : 124) : 152;
    const pivot = narrow ? 1.32 : 1.28; // keeps in sync with transform-origin in CSS
    const tableW = tableEl?.clientWidth || 320;
    const cs = tableEl ? getComputedStyle(tableEl) : null;
    const padX = cs ? (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0) : 0;
    const halfLimit = Math.max(90, (tableW - padX) / 2 - 2);
    const half = (n - 1) / 2;
    // Rotated edge cards swing outward around a pivot below the card, so account for that
    // and shrink spacing/rotation until the whole fan fits inside the table.
    const minGap = tiny ? 12.5 : (narrow ? 14 : 20);
    let gapR = tiny ? 1.7 : (narrow ? 2.2 : 5.2);
    let gapX = minGap;
    for (; gapR >= 1.2; gapR -= 0.1) {
      const th = half * gapR * Math.PI / 180;
      const fixed = (pivot - 0.5) * cardH * Math.sin(th) + (cardW * Math.cos(th) + cardH * Math.sin(th)) / 2;
      const gx = (halfLimit - fixed - 1) / half;
      if (gx >= minGap) { gapX = Math.min(27, gx); break; }
    }
    const gapY = narrow ? Math.min(4, gapX * 0.24) : Math.min(7, gapX * 0.26);
    fan.innerHTML = S.fan.map((_, i) => {
      const mid = (n - 1) / 2;
      const x = ((i - mid) * gapX).toFixed(1);
      const y = (Math.abs(i - mid) * gapY).toFixed(1);
      const r = ((i - mid) * gapR).toFixed(1);
      return `<button type="button" class="fan-card" data-fan="${i}" style="--x:${x}px;--y:${y}px;--r:${r}deg;z-index:${i + 1}" aria-label="${esc(T(`Pick card ${i + 1}`, `कार्ड ${i + 1} चुनें`))}"><span class="fan-inner"></span></button>`;
    }).join('');
    fan.hidden = false;
    slots.innerHTML = Array.from({ length: sp.count }, (_, i) => makeSlot(i, sp.count)).join('');
    updateChrome();
  }

  function pickCard(idx) {
    if (S.phase !== 'choosing') return;
    const sp = spread();
    if (S.selected.length >= sp.count) return;
    const btn = fan.querySelector(`[data-fan="${idx}"]`);
    if (!btn || btn.classList.contains('picked')) return;
    const card = S.drawn[S.selected.length];
    if (!card) return;
    S.selected.push({ card, fan: idx });
    playSfx('draw');
    btn.classList.add('picked');
    btn.disabled = true;
    const slot = slots.querySelector(`[data-slot="${S.selected.length - 1}"]`);
    if (slot) {
      slot.classList.add('filled');
      slot.querySelector('.slot-card-holder').innerHTML = slotCardHtml(card);
    }
    setTimeout(() => { btn.style.visibility = 'hidden'; }, 260);
    if (S.selected.length >= sp.count) S.phase = 'ready';
    updateChrome();
  }

  function slotCardHtml(card) {
    const hi = getLang() === 'hi';
    const sub = hi ? card.name : card.reversed ? 'Reversed' : card.isMajor ? 'Major Arcana' : (SUIT_LABEL[card.suit] || '');
    return `<div class="tcard slot-card ${card.reversed ? 'reversed' : ''} suit-${esc(card.suit)}">
      <div class="tcard-inner">
        <div class="tcard-face tcard-back"><span class="back-star">✦</span></div>
        <div class="tcard-face tcard-front">
          <div class="tf-corner"><span>${card.isMajor ? '✦' : card.suit[0].toUpperCase()}</span><span>${card.reversed ? '↓' : '↑'}</span></div>
          <div class="tf-art"><img class="tf-img" src="${cardImg(card)}" alt="${esc(card.name)}" width="360" height="604" loading="eager" decoding="async"></div>
          <div class="tf-name">${esc(hi ? card.nameHi : card.name)}</div>
          <div class="tf-en">${esc(sub)}</div>
        </div>
      </div>
    </div>`;
  }

  async function revealCards() {
    if (S.phase !== 'ready') return;
    S.phase = 'revealing';
    updateChrome();
    const sp = spread();
    const cards = S.selected.map((x) => x.card);
    playSfx('shuffle');
    for (let i = 0; i < cards.length; i++) {
      await wait(i === 0 ? 380 : 520);
      const el = slots.querySelector(`[data-slot="${i}"] .tcard`);
      if (el) el.classList.add('flipped');
      playSfx('reveal');
    }
    await wait(620);
    S.phase = 'done';
    updateChrome();
    showReading(sp, cards);
  }

  function showReading(sp, cards) {
    const hi = getLang() === 'hi';
    const q = S.question || T('General guidance', 'सामान्य मार्गदर्शन');
    const positions = positionsOf(sp);
    readingEl.hidden = false;
    readingEl.innerHTML = `
      <section class="card reading-summary">
        <div class="card-head"><div><span class="eyebrow dark">आपके खुले कार्ड</span><h3>${esc(T(sp.en, sp.name))}</h3></div><span class="chip yellow">${esc(q)}</span></div>
        <div class="tarot-reveal-grid">
          ${cards.map((c, i) => `<article class="tr-card">
            <span class="tr-pos">${i + 1}. ${esc(positions[i])}</span>
            <div class="tr-mini ${c.reversed ? 'rev' : ''} suit-${esc(c.suit)}"><img class="tr-img" src="${cardImg(c)}" alt="${esc(c.name)}" width="360" height="604" loading="lazy" decoding="async"></div>
            <h4>${esc(hi ? c.nameHi : c.name)}${hi ? ` <small>${esc(c.name)}</small>` : ''}</h4>
            <span class="pill ${c.reversed ? 'coral' : 'mint'}">${c.reversed ? T('Reversed', 'उल्टा · Reversed') : T('Upright', 'सीधा · Upright')}</span>
            <p><strong>${c.reversed ? T('Reversed meaning:', 'उल्टा अर्थ:') : T('Upright meaning:', 'सीधा अर्थ:')}</strong> ${esc(localize(c.reversed ? c.reversedKeywords : c.upright))}</p>
          </article>`).join('')}
        </div>
      </section>
      <div class="ai-panel card" data-ai-panel="tarot">
        <div class="ai-panel-head">
          <div class="ai-mark"><img src="/app/assets/img/astro-avatar.webp" alt="MyDivineAstro" width="40" height="40" loading="lazy"></div>
          <div><h3>MyDivineAstro का टैरो संदेश</h3><p>कार्डों को जोड़कर आपके प्रश्न का सीधा, व्यावहारिक उत्तर — आवाज़ के साथ।</p></div>
        </div>
        <div class="ai-actions">
          <button class="btn primary" type="button" data-ai-mode="tarot">${icon('sparkles')} उत्तर दोबारा पढ़ें</button>
          <span class="ai-note">${icon('volume')} आवाज़ के साथ</span>
        </div>
        <div class="ai-box" data-ai-target="tarot" aria-live="polite"></div>
      </div>`;

    const tarotCtx = tarotContext(sp, cards, S.question);
    ctx.setReadingContext('tarot', {
      mode: 'tarot',
      focus: S.question || T('What is the main message of these cards for me?', 'इन कार्डों का मेरे लिए मुख्य संदेश क्या है?'),
      context: buildReadingContext(ctx.lastData().chart, { tarot: tarotCtx, transits: ctx.lastData().transits, dasha: ctx.lastData().dasha })
    });
    try { addTarotHistory({ at: Date.now(), spread: sp.en, question: S.question, cards: cards.map((c) => `${c.name}${c.reversed ? ' (R)' : ''}`) }); } catch (_e) { /* ignore */ }
    readingEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    // Auto-generate the AI reading with voice after reveal.
    const target = readingEl.querySelector('[data-ai-target="tarot"]');
    if (target) setTimeout(() => { ctx.runSectionReading('tarot', target, readingEl.querySelector('[data-ai-mode="tarot"]')); }, 420);
  }

  // Event wiring
  spreadBtns.forEach((btn) => btn.addEventListener('click', () => {
    if (!['idle', 'done'].includes(S.phase)) { toast('पहले चल रहा ड्रॉ पूरा करें।', 'info'); return; }
    if (S.phase === 'done') { S.phase = 'idle'; resetTable(); }
    S.spreadKey = btn.dataset.spread;
    S.question = questionEl?.value.trim() || '';
    playSfx('tap');
    updateChrome();
  }));

  questionEl?.addEventListener('input', () => { S.question = questionEl.value; });

  fan.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-fan]');
    if (btn) pickCard(Number(btn.dataset.fan));
  });

  mainBtn.addEventListener('click', () => {
    if (S.phase === 'idle') startShuffle();
    else if (S.phase === 'ready') revealCards();
    else if (S.phase === 'done') { S.phase = 'idle'; resetTable(); startShuffle(); }
  });

  resetBtn.addEventListener('click', () => {
    clearTimeout(S.timer);
    ctx.stopVoice();
    S.phase = 'idle';
    resetTable();
    updateChrome();
  });

  // Initialize table UI
  updateChrome();
}
