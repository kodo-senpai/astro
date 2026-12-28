import { esc, icon } from '../ui.js';
import { L } from '../reports.js';
import { computeGeneralRashifal } from '../general-rashifal.js';
import { T } from '../i18n.js';

export async function render(ctx) {
  const r = await computeGeneralRashifal();
  return `
  <div class="view-head">
    <div>
      <p class="view-date">${esc(T('General Rashifal', 'सामान्य राशिफल'))} · ${esc(r.atLabel)}</p>
      <h1 class="view-title">${esc(T('All signs, one detailed reading', 'सभी राशियाँ, एक विस्तृत राशिफल'))} <span class="title-dot">.</span></h1>
      <p class="view-sub">${esc(T('General sidereal horoscope for every Moon sign, calculated from live planetary transits. No profile change needed.', 'लाइव ग्रह गोचर से हर चंद्र राशि का सामान्य निरयण राशिफल। प्रोफ़ाइल बदलने की ज़रूरत नहीं।'))}</p>
    </div>
  </div>

  <section class="card panic-card">
    <div class="card-head"><div><span class="eyebrow dark">${esc(T('Current transits', 'वर्तमान गोचर'))}</span><h3>${esc(T('Planetary positions now', 'अभी ग्रहों की स्थिति'))}</h3></div><span class="chip plain">${esc(r.atLabel)}</span></div>
    <div class="table-wrap">
      <table class="data-table">
        <thead><tr><th>${esc(T('Planet', 'ग्रह'))}</th><th>${esc(T('Sign', 'राशि'))}</th><th>${esc(T('Degree', 'अंश'))}</th><th>${esc(T('Retrograde', 'वक्री'))}</th></tr></thead>
        <tbody>
          ${r.planets.map((t) => `<tr>
            <td><span class="planet-dot" style="background:${esc(t.color)}"></span><strong>${esc(t.hi)}</strong> <small>${esc(t.en)}</small></td>
            <td>${esc(L(t.signEn, t.signHi))}</td>
            <td>${esc(t.dms)}</td>
            <td>${t.retro ? esc(T('Yes', 'हाँ')) : esc(T('No', 'नहीं'))}</td>
          </tr>`).join('')}
        </tbody>
      </table>
    </div>
    <p class="small-note">${esc(T('Houses are counted from each Moon sign. Read the sign that matches your Moon sign; the forecast is general, not a personal chart reading.', 'भाव हर चंद्र राशि से गिने जाते हैं। अपनी चंद्र राशि वाला भाग पढ़ें; यह सामान्य राशिफल है, व्यक्तिगत कुंडली विश्लेषण नहीं।'))}</p>
  </section>

  <div class="rashifal-grid">
    ${r.signs.map((sg) => `
      <article class="card rashifal-card">
        <div class="rashifal-head">
          <div><span class="eyebrow dark">${esc(sg.symbol)} ${esc(L(sg.signEn, sg.signHi))}</span><h3>${esc(L(sg.signEn, sg.signHi))} <small>· ${esc(L(sg.lord, sg.lordHi))}</small></h3></div>
          <span class="pill ${sg.score >= 60 ? 'mint' : sg.score >= 45 ? 'yellow' : 'coral'}">${sg.score}/100 · ${esc(L(sg.band.en, sg.band.hi))}</span>
        </div>
        <div class="rashifal-section"><span class="mini-label">${esc(T('Career', 'करियर'))}</span><p>${esc(L(sg.career.en, sg.career.hi))}</p></div>
        <div class="rashifal-section"><span class="mini-label">${esc(T('Love', 'प्रेम'))}</span><p>${esc(L(sg.love.en, sg.love.hi))}</p></div>
        <div class="rashifal-section"><span class="mini-label">${esc(T('Money', 'धन'))}</span><p>${esc(L(sg.money.en, sg.money.hi))}</p></div>
        <div class="rashifal-section"><span class="mini-label">${esc(T('Health', 'स्वास्थ्य'))}</span><p>${esc(L(sg.health.en, sg.health.hi))}</p></div>
        <div class="rashifal-section"><span class="mini-label">${esc(T('Advice', 'सलाह'))}</span><p>${esc(L(sg.advice.en, sg.advice.hi))}</p></div>
        <div class="rashifal-lucky">
          <span class="mini-label">${esc(T('Lucky', 'शुभ'))}</span>
          <span class="chip plain">${esc(T('Number', 'अंक'))} ${sg.lucky.num}</span>
          <span class="chip plain">${esc(T('Colour', 'रंग'))} ${esc(L(sg.lucky.colorEn, sg.lucky.colorHi))}</span>
          <span class="chip plain">${esc(T('Day', 'दिन'))} ${esc(L(sg.lucky.dayEn, sg.lucky.dayHi))}</span>
        </div>
        <div class="rashifal-houses">
          <small>${esc(T('Jupiter', 'गुरु'))} ${sg.jupiterHouse} · ${esc(T('Saturn', 'शनि'))} ${sg.saturnHouse} · ${esc(T('Venus', 'शुक्र'))} ${sg.venusHouse} · ${esc(T('Mars', 'मंगल'))} ${sg.marsHouse} · ${esc(T('Rahu', 'राहु'))} ${sg.rahuHouse}</small>
        </div>
      </article>
    `).join('')}
  </div>
  `;
}

export function mount(ctx, root) { /* no extra bindings */ }
