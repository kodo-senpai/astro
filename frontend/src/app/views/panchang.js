// Panchang view: date + place selection, tithi/nakshatra/yoga/karana, sunrise/sunset, rahu kaal, AI reading.
import { esc, icon, attachPlacePicker, placeLabel, todayStr } from '../ui.js';
import { buildReadingContext } from '../ephemeris.js';
import { aiBlock } from './dashboard.js';

let chosenPlace = null;
let chosenDate = '';
let boundProfileId = '';

export async function render(ctx, root) {
  const profile0 = ctx.getProfile();
  if (boundProfileId !== profile0?.id) { boundProfileId = profile0?.id || ''; chosenPlace = null; chosenDate = ''; }
  const place = chosenPlace || ctx.getPanchangPlace();
  const date = chosenDate || todayStr(place.tz);
  const d = await ctx.ensureData({ place, date });
  const { profile: p, chart: c, panchang: pan, transits: tr, dasha: da } = d;
  ctx.setReadingContext('panchang', {
    mode: 'panchang',
    focus: `आज के पंचांग और मुहूर्त के आधार पर दिन की योजना कैसे बनाएँ?`,
    context: buildReadingContext(c, { panchang: pan, transits: tr, dasha: da })
  });
  const tithiPct = pan.tithiEndMs ? Math.min(100, Math.max(0, ((Date.now() - pan.sunriseMs) / Math.max(1, pan.tithiEndMs - pan.sunriseMs)) * 100)) : 0;

  return `
  <div class="view-head">
    <div>
      <p class="view-date">दैनिक पंचांग · ${esc(place.name)}</p>
      <h1 class="view-title">आज का पंचांग <span class="title-dot">।</span></h1>
      <p class="view-sub">सूर्योदय के समय की तिथि, नक्षत्र, योग, करण और मुहूर्त — Swiss Ephemeris से सटीक गणना।</p>
    </div>
  </div>

  <section class="card panic-card filter-card">
    <div class="filter-row">
      <label class="field small"><span>तारीख</span><input type="date" id="panDate" value="${esc(date)}" max="2100-12-31"></label>
      <label class="field small grow"><span>स्थान</span><input type="text" id="panPlace" value="${esc(placeLabel(place))}" placeholder="शहर खोजें…" autocomplete="off"><div class="place-results" id="panPlaceResults"></div></label>
      <button class="btn ghost sm" type="button" id="panToday">${icon('refresh')} आज</button>
    </div>
    <p class="small-note">स्थान बदलने पर सूर्योदय, सूर्यास्त, राहु काल और अभिजित मुहूर्त उसी शहर के अनुसार फिर से गिने जाएँगे।</p>
  </section>

  <section class="card panchang-hero">
    <div class="ph-left">
      <span class="eyebrow dark">${esc(pan.weekdayHi)} · ${esc(pan.weekdayEn)}</span>
      <h2>${esc(pan.pakshaHi)} ${esc(pan.tithiName)}</h2>
      <p class="ph-moon">${icon('moon')} चंद्र ${esc(pan.moonSign)} · ${esc(pan.nakshatraName)} नक्षत्र, पद ${pan.moonPada}</p>
      <div class="tithi-progress" aria-hidden="true"><span style="width:${tithiPct.toFixed(0)}%"></span></div>
      <p class="small-note">तिथि समाप्ति लगभग ${esc(pan.tithiEnd || '—')} · नक्षत्र समाप्ति लगभग ${esc(pan.nakshatraEnd || '—')} (${esc(place.name)} समय)</p>
    </div>
    <div class="ph-right">
      <div class="sun-arc">
        <div class="sun-point rise">${icon('panchang')}<strong>${esc(pan.sunrise)}</strong><small>सूर्योदय</small></div>
        <div class="arc-line"></div>
        <div class="sun-point set">${icon('moon')}<strong>${esc(pan.sunset)}</strong><small>सूर्यास्त</small></div>
      </div>
    </div>
  </section>

  <section class="info-grid">
    <article class="info-card card yellow"><span>तिथि</span><strong>${esc(pan.pakshaHi)} ${esc(pan.tithiName)}</strong><small>${pan.tithiIdx < 15 ? 'शुक्ल पक्ष' : 'कृष्ण पक्ष'} · ${pan.tithiIdx + 1}/30</small></article>
    <article class="info-card card teal"><span>नक्षत्र</span><strong>${esc(pan.nakshatraName)} <small>${esc(pan.nakshatraEn)}</small></strong><small>स्वामी ${esc(pan.nakshatraLord)} · पद ${pan.moonPada}</small></article>
    <article class="info-card card lav"><span>योग</span><strong>${esc(pan.yogaName)}</strong><small>सूर्य + चंद्र का योग</small></article>
    <article class="info-card card coral"><span>करण</span><strong>${esc(pan.karanaName)}</strong><small>तिथि का आधा भाग</small></article>
    <article class="info-card card pink"><span>सूर्य व चंद्र राशि</span><strong>${esc(pan.sunSign)} · ${esc(pan.moonSign)}</strong><small>सूर्योदय के समय</small></article>
    <article class="info-card card mint"><span>राहु काल</span><strong>${esc(pan.rahuKaal.start)} – ${esc(pan.rahuKaal.end)}</strong><small>शुभ कार्य टालें</small></article>
    <article class="info-card card yellow"><span>अभिजित मुहूर्त</span><strong>${esc(pan.abhijit.start)} – ${esc(pan.abhijit.end)}</strong><small>दिन का शुभ मध्य</small></article>
    <article class="info-card card lav"><span>ब्रह्म मुहूर्त</span><strong>${esc(pan.brahmaMuhurta.start)} – ${esc(pan.brahmaMuhurta.end)}</strong><small>ध्यान व अध्ययन के लिए</small></article>
  </section>

  <div class="tip-strip card">
    <span class="tip-icon">${icon('sparkles')}</span>
    <p><strong>सरल नियम:</strong> राहु काल में नई शुरुआत, शुभ कार्य या बड़े निर्णय टालें। अभिजित मुहूर्त में जरूरी काम निपटाना अच्छा माना जाता है। पंचांग मन को स्थिर करने का साधन है, डर का नहीं।</p>
  </div>

  ${aiBlock('panchang', { title: 'AI पंचांग मार्गदर्शन', btnText: 'आज की योजना बनाएँ', hint: 'चुने हुए स्थान व तारीख के पंचांग और आपकी कुंडली के अनुसार दिन की योजना।' })}
  `;
}

export function mount(ctx, root) {
  const dateEl = root.querySelector('#panDate');
  const placeEl = root.querySelector('#panPlace');
  const resEl = root.querySelector('#panPlaceResults');
  dateEl?.addEventListener('change', () => {
    if (dateEl.value) { chosenDate = dateEl.value; ctx.rerender(); }
  });
  const picker = attachPlacePicker(placeEl, resEl, (place) => {
    if (place) { chosenPlace = place; chosenDate = ''; ctx.rerender(); }
  });
  root.querySelector('#panToday')?.addEventListener('click', () => { chosenDate = ''; ctx.rerender(); });
  // If the user typed an exact city and pressed Enter, resolve it.
  placeEl?.addEventListener('keydown', async (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const p = await picker.resolve();
      if (p) { chosenPlace = p; chosenDate = ''; ctx.rerender(); }
    }
  });
}
