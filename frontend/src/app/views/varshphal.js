// Varshphal (annual solar return) view.
import { esc, icon } from '../ui.js';
import { computeVarshphal, buildReadingContext } from '../ephemeris.js';
import { northChartSvg, planetLegend } from '../chart-svg.js';
import { aiBlock } from './dashboard.js';

export async function render(ctx) {
  const d = await ctx.ensureData();
  const { chart: c, transits: tr, dasha: da } = d;
  const v = await computeVarshphal(c, Date.now());
  const ac = v.chart;
  ctx.setReadingContext('varshphal', {
    mode: 'varshphal',
    focus: 'इस वर्षफल का मुख्य संदेश, करियर, रिश्ते, धन और आवश्यक प्राथमिकताएँ क्या हैं?',
    context: buildReadingContext(c, { varshphal: v, transits: tr, dasha: da })
  });
  const munthaHouse = ((v.munthaSign - ac.ascSign + 12) % 12) + 1;

  return `
  <div class="view-head">
    <div>
      <p class="view-date">वर्षफल · ${v.year} · सूर्य प्रत्यागमन</p>
      <h1 class="view-title">आपका वार्षिक चक्र <span class="title-dot">।</span></h1>
      <p class="view-sub">जब सूर्य आपकी जन्म सूर्य राशि के उसी अंश पर लौटता है, तब से नया वर्षफल शुरू होता है। यह चार्ट उसी क्षण का है।</p>
    </div>
  </div>

  <section class="card varsh-hero">
    <div>
      <span class="eyebrow dark">वर्ष ${v.year} · आयु ${v.completedYears} वर्ष</span>
      <h2>मुंथा ${esc(v.munthaHi)} <small>(${esc(v.munthaEn)})</small> · वर्षेश ${esc(v.varsheshaHi)}</h2>
      <p>सूर्य प्रत्यागमन: <strong>${esc(v.returnLabel)}</strong>, ${esc(c.birth.place)}</p>
      <div class="chip-row">
        <span class="chip yellow">वार्षिक लग्न ${esc(ac.asc.signHi)}</span>
        <span class="chip teal">मुंथा भाव ${munthaHouse}</span>
        <span class="chip lav">वर्षेश ${esc(v.varshesha)}</span>
      </div>
    </div>
    <div class="varsh-art"><img src="/app/assets/img/cosmic-mage.webp" alt="" width="640" height="360" loading="lazy"></div>
  </section>

  <div class="chart-layout">
    <div class="card chart-card">
      <div class="card-head"><div><span class="eyebrow dark">वार्षिक कुंडली</span><h3>${esc(ac.asc.signHi)} लग्न · ${v.year}</h3></div><span class="pill mint">सूर्य प्रत्यागमन</span></div>
      <div class="chart-wrap">${northChartSvg(ac)}</div>
      ${planetLegend(ac)}
    </div>
    <div class="stack">
      <div class="card mini-info yellow">
        <span class="eyebrow dark">मुंथा</span>
        <h3>${esc(v.munthaHi)} · भाव ${munthaHouse}</h3>
        <p>मुंथा हर वर्ष एक राशि आगे बढ़ती है और वर्ष की मुख्य दिशा बताती है। इस वर्ष यह आपके वार्षिक चार्ट के ${munthaHouse}वें भाव में है।</p>
      </div>
      <div class="card mini-info coral">
        <span class="eyebrow dark">वर्षेश (वर्ष का स्वामी)</span>
        <h3>${esc(v.varsheshaHi)} <small>${esc(v.varshesha)}</small></h3>
        <p>वर्षेश उस राशि का स्वामी है जहाँ मुंथा है। वार्षिक फल में इस ग्रह की स्थिति और दशा को प्रमुखता दी जाती है।</p>
      </div>
      <div class="card mini-info teal">
        <span class="eyebrow dark">वार्षिक चंद्र</span>
        <h3>${esc(ac.moon.signHi)} · ${esc(ac.moon.nakshatraHi)}</h3>
        <p>चंद्र ${esc(ac.moon.dms)} पर, ${esc(ac.moon.pada)} पद में; वार्षिक मन और भावनात्मक लय यहीं से बनती है।</p>
      </div>
    </div>
  </div>

  <section class="card table-card">
    <div class="card-head"><div><span class="eyebrow dark">वार्षिक ग्रह स्पष्ट</span><h3>सूर्य प्रत्यागमन कुंडली के ग्रह</h3></div></div>
    <div class="table-wrap">
      <table class="data-table">
        <thead><tr><th>ग्रह</th><th>राशि</th><th>अंश</th><th>भाव</th><th>नक्षत्र</th><th>स्थिति</th></tr></thead>
        <tbody>
          ${ac.planets.map((p) => `<tr>
            <td><span class="planet-dot" style="background:${esc(p.color)}"></span><strong>${esc(p.hi)}</strong> <small>${esc(p.en)}</small></td>
            <td>${esc(p.signHi)} <small>${esc(p.signEn)}</small></td>
            <td>${esc(p.dms)}</td>
            <td>भाव ${p.house}</td>
            <td>${esc(p.nakshatraHi)} <small>पद ${p.pada}</small></td>
            <td><span class="pill ${p.retro ? 'coral' : 'mint'}">${p.retro ? 'वक्री' : 'मार्गी'}</span> <span class="pill plain">${esc(p.dignity.hi)}</span></td>
          </tr>`).join('')}
        </tbody>
      </table>
    </div>
    <p class="small-note">सूर्य प्रत्यागमन की गणना निरयण लाहिड़ी सूर्य देशांतर से, जन्म स्थान व समय क्षेत्र पर की गई है। कुछ परंपराएँ वर्तमान निवास स्थान से वर्षफल बनाती हैं; यहाँ जन्म स्थान प्रयुक्त है।</p>
  </section>

  ${aiBlock('varshphal', { title: 'AI वर्षफल विश्लेषण', btnText: 'इस वर्ष का मार्गदर्शन पढ़ें', hint: 'वार्षिक लग्न, मुंथा, वर्षेश और ग्रहों से इस साल की प्राथमिकताएँ।' })}
  `;
}

export function mount() { /* AI handled globally */ }
