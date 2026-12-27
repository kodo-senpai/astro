// Lal Kitab view: fixed-house chart, planet-house effects, status and simple upay.
import { esc, icon } from '../ui.js';
import { computeLalKitab, buildReadingContext } from '../ephemeris.js';
import { aiBlock } from './dashboard.js';
import { T, localize } from '../i18n.js';

export async function render(ctx) {
  const d = await ctx.ensureData();
  const { chart: c, transits: tr, dasha: da } = d;
  const lal = computeLalKitab(c);
  ctx.setReadingContext('lalkitab', {
    mode: 'lalkitab',
    focus: 'मेरी लाल किताब में मुख्य घर-प्रभाव, सयंत ग्रह और सबसे उपयोगी सरल उपाय क्या हैं?',
    context: buildReadingContext(c, { lalkitab: lal, transits: tr, dasha: da })
  });
  return `
  <div class="view-head">
    <div>
      <p class="view-date">लाल किताब · स्थिर घर पद्धति</p>
      <h1 class="view-title">लाल किताब अध्ययन <span class="title-dot">।</span></h1>
      <p class="view-sub">लाल किताब में घर राशि से तय होते हैं — मेष = घर 1, वृषभ = घर 2 … मीन = घर 12। ग्रह अपनी राशि के अनुसार ही घर में बैठता है, लग्न से नहीं।</p>
    </div>
  </div>

  <div class="tip-strip card yellow-soft">
    <span class="tip-icon">${icon('lalkitab')}</span>
    <p><strong>कैसे पढ़ें:</strong> पहले देखें कौन ग्रह किस स्थिर घर में है और उसका स्वभाव क्या है। फिर उस घर का जीवन-क्षेत्र समझें। नीचे हर ग्रह का प्रभाव और एक सरल, कम खर्च वाला उपाय दिया है — महँगे रत्न या डर की जरूरत नहीं।</p>
  </div>

  <section class="card">
    <div class="card-head"><div><span class="eyebrow dark">लाल किताब चार्ट</span><h3>12 स्थिर घर</h3></div><span class="chip plain">मेष 1 से मीन 12</span></div>
    <div class="lal-grid">
      ${lal.houses.map((h) => `<div class="lal-house ${h.planets.length ? 'filled' : ''}">
        <div class="lal-house-head"><span>घर ${h.n}</span><strong>${esc(localize(h.name))}</strong></div>
        <small>${esc(localize(h.theme))}</small>
        <div class="lal-planets">
          ${h.planets.length ? h.planets.map((p) => `<span class="lal-planet" style="border-color:${esc(p.color)}"><i style="background:${esc(p.color)}"></i>${esc(p.hi)} <small>${esc(p.signHi)}</small></span>`).join('') : '<span class="lal-empty">खाली</span>'}
        </div>
      </div>`).join('')}
    </div>
  </section>

  <section class="card">
    <div class="card-head"><div><span class="eyebrow dark">ग्रह अध्ययन</span><h3>प्रभाव, स्थिति और सरल उपाय</h3></div></div>
    <div class="lal-list">
      ${lal.planets.map((p, i) => `<details class="lal-item" ${i < 2 ? 'open' : ''}>
        <summary>
          <span class="lal-symbol" style="background:${esc(p.color)}">${esc(p.symbol)}</span>
          <span class="lal-sum"><strong>${esc(localize(p.hi))} <small>${esc(p.en)}</small></strong><small>${esc(localize(p.signHi))} = ${esc(T('House ' + p.lalHouse, 'घर ' + p.lalHouse))} · ${esc(localize(p.houseName))}</small></span>
          <span class="pill ${p.status.includes('जागृत') ? 'mint' : p.status.includes('सुप्त') ? 'pink' : p.status.includes('सयंत') ? 'yellow' : 'plain'}">${esc(localize(p.status))}</span>
          ${icon('chevDown', 'chev')}
        </summary>
        <div class="lal-body">
          <div><span class="mini-label">प्रभाव</span><p>${esc(localize(p.effect))}</p></div>
          <div class="upay-box"><span class="mini-label">${icon('sparkles')} सरल उपाय</span><p>${esc(localize(p.upay))}</p></div>
        </div>
      </details>`).join('')}
    </div>
    <p class="small-note">स्थिति वर्गीकरण: स्वराशि/उच्च/मूलत्रिकोण = जागृत; नीच = सुप्त; घर 6/8/12 में = सयंत। यह सरल अध्ययन-दृष्टि है; पारंपरिक लाल किताब में घर-वार विस्तृत नियम होते हैं।</p>
  </section>

  ${aiBlock('lalkitab', { title: 'AI लाल किताब विश्लेषण', btnText: 'लाल किताब का संदेश पढ़ें', hint: 'आपके स्थिर घरों, ग्रह-प्रभावों और सरल उपायों का व्यावहारिक सार।' })}
  `;
}

export function mount() { /* native details + AI globally */ }
