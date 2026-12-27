// Kundli view: D1 / D9 / D10 charts (North & South Indian), planet table, yogas, AI reading.
import { esc, icon } from '../ui.js';
import { northChartSvg, southChartSvg, planetLegend } from '../chart-svg.js';
import { buildVarga, buildReadingContext } from '../ephemeris.js';
import { aiBlock } from './dashboard.js';
import { T } from '../i18n.js';

function computeYogas(c) {
  const out = [];
  const p = c.byKey;
  const moonHouse = (sign) => ((sign - c.moon.sign + 12) % 12) + 1;
  const jupFromMoon = moonHouse(p.jupiter.sign);
  out.push({
    name: 'गजकेसरी योग', en: 'Gajakesari Yoga', present: [1, 4, 7, 10].includes(jupFromMoon),
    detail: T(
      `Jupiter is in house ${jupFromMoon} from the Moon — ${[1, 4, 7, 10].includes(jupFromMoon) ? 'being in a kendra, it increases mental strength, reputation and the ability to make the right decisions.' : 'not being in a kendra, this special Yoga does not form.'}`,
      `गुरु चंद्र से ${jupFromMoon}वें भाव में — ${[1, 4, 7, 10].includes(jupFromMoon) ? 'केंद्र में होने से मानसिक बल, प्रतिष्ठा और सही निर्णय की क्षमता बढ़ती है।' : 'केंद्र में न होने से यह विशेष योग नहीं बनता।'}`
    )
  });
  out.push({
    name: 'बुधादित्य योग', en: 'Budhaditya Yoga', present: p.sun.sign === p.mercury.sign,
    detail: p.sun.sign === p.mercury.sign ? 'सूर्य और बुध एक ही राशि में — तेज बुद्धि, संवाद कौशल और विश्लेषण क्षमता।' : 'सूर्य और बुध अलग राशियों में हैं, इसलिए यह योग नहीं बनता।'
  });
  out.push({
    name: 'चंद्र-मंगल योग', en: 'Chandra-Mangal Yoga', present: p.moon.sign === p.mars.sign,
    detail: p.moon.sign === p.mars.sign ? 'चंद्र और मंगल साथ — भावनात्मक साहस, उत्साह और धन कमाने की तीव्र इच्छा; क्रोध पर संयम रखें।' : 'चंद्र और मंगल अलग राशियों में हैं।'
  });
  const kendra = [1, 4, 7, 10];
  const mahapurusha = [
    ['मंगल', 'रुचक योग', 'Ruchaka', p.mars, ['own', 'exalted']],
    ['बुध', 'भद्र योग', 'Bhadra', p.mercury, ['own', 'exalted']],
    ['गुरु', 'हंस योग', 'Hamsa', p.jupiter, ['own', 'exalted']],
    ['शुक्र', 'मालव्य योग', 'Malavya', p.venus, ['own', 'exalted']],
    ['शनि', 'शश योग', 'Shasha', p.saturn, ['own', 'exalted']]
  ];
  for (const [planetHi, name, en, pl, codes] of mahapurusha) {
    const present = kendra.includes(pl.house) && codes.includes(pl.dignity.code);
    if (present) out.push({ name, en: en + ' Yoga', present, detail: `${planetHi} लग्न से ${pl.house}वें केंद्र में ${pl.dignity.hi} अवस्था में — नेतृत्व, स्थिरता और विशेष प्रतिभा का शुभ संकेत।` });
  }
  return out;
}

function planetRows(chart, kind) {
  const key = kind === 'D9' ? 'navamsaSign' : kind === 'D10' ? 'dasamsaSign' : null;
  return chart.planets.filter((p) => chart.sidereal || !['uranus', 'neptune', 'pluto'].includes(p.key)).map((p) => `
    <tr>
      <td><span class="planet-dot" style="background:${esc(p.color)}"></span><strong>${esc(p.hi)}</strong> <small>${esc(p.en)}</small></td>
      <td>${key ? `${esc(p[key + 'En'] || '')} <small>${esc(p[key + 'Hi'] || '')}</small>` : `${esc(p.signHi)} <small>${esc(p.signEn)}</small>`}</td>
      <td>${esc(p.dms)}</td>
      ${key ? '' : `<td>भाव ${p.house}</td>`}
      <td>${esc(p.nakshatraHi)} <small>पद ${p.pada}</small></td>
      ${kind === 'D1' || !kind ? `<td>${esc(p.navamsaSignEn)}</td><td>${esc(p.dasamsaSignEn)}</td>` : ''}
      <td><span class="pill ${p.retro ? 'coral' : 'mint'}">${p.retro ? 'वक्री' : 'मार्गी'}</span>${kind === 'D1' || !kind ? ` <span class="pill ${p.dignity.code === 'exalted' || p.dignity.code === 'own' || p.dignity.code === 'moolatrikona' ? 'yellow' : p.dignity.code === 'debilitated' ? 'pink' : 'plain'}">${esc(p.dignity.hi)}</span>` : ''}</td>
    </tr>`).join('');
}

export async function render(ctx) {
  const d = await ctx.ensureData();
  const c = d.chart;
  const p = d.profile;
  const d9 = buildVarga(c, 'D9');
  const d10 = buildVarga(c, 'D10');
  const yogas = computeYogas(c);
  const presentYogas = yogas.filter((y) => y.present);

  ctx.setReadingContext('kundli', {
    mode: 'kundli',
    focus: 'मेरी जन्म कुंडली का विस्तृत और संतुलित विश्लेषण करें।',
    context: buildReadingContext(c, { dasha: d.dasha, transits: d.transits })
  });

  return `
  <div class="view-head">
    <div>
      <p class="view-date">जन्म कुंडली · ${esc(p.birth?.date || p.date)} · ${esc(p.birth?.time || p.time)} · ${esc(p.place.name)}</p>
      <h1 class="view-title">आपकी कुंडली <span class="title-dot">।</span></h1>
      <p class="view-sub">लाहिड़ी अयनांश ${Number(c.ayanamsa).toFixed(2)}° · ${c.birth.unknownTime ? 'जन्म समय अनुमानित (दोपहर 12:00) — लग्न व दशा सीमा को सावधानी से पढ़ें।' : 'सटीक जन्म समय से गणना।'}</p>
    </div>
    <div class="view-head-actions">
      <button class="btn ghost sm" type="button" data-action="edit-profile">${icon('edit')} जन्म विवरण बदलें</button>
    </div>
  </div>

  <section class="stat-grid three">
    <article class="stat-card coral"><div class="stat-icon">${icon('kundli')}</div><span class="stat-label">लग्न</span><strong>${esc(c.asc.signHi)} <small>${esc(c.asc.signEn)}</small></strong><p>${esc(c.asc.dms)} · लग्नेश ${esc(c.asc.lord)}</p></article>
    <article class="stat-card teal"><div class="stat-icon">${icon('moon')}</div><span class="stat-label">चंद्र नक्षत्र</span><strong>${esc(c.moon.nakshatraHi)}</strong><p>${esc(c.moon.signHi)} · पद ${c.moon.pada} · ${esc(c.moon.nakshatraLord)}</p></article>
    <article class="stat-card yellow"><div class="stat-icon">${icon('star')}</div><span class="stat-label">सूर्य व आत्मबल</span><strong>${esc(c.sun.signHi)} <small>भाव ${c.sun.house}</small></strong><p>${esc(c.sun.nakshatraHi)} · ${esc(c.sun.dignity.hi)}</p></article>
  </section>

  <div class="tab-bar" role="tablist" aria-label="कुंडली दृश्य">
    <button class="tab-btn active" type="button" data-tab="d1" role="tab">D1 मुख्य कुंडली</button>
    <button class="tab-btn" type="button" data-tab="d9" role="tab">D9 नवांश</button>
    <button class="tab-btn" type="button" data-tab="d10" role="tab">D10 दशांश</button>
    <button class="tab-btn" type="button" data-tab="planets" role="tab">ग्रह स्थिति</button>
    <button class="tab-btn" type="button" data-tab="yogas" role="tab">योग (${presentYogas.length})</button>
  </div>

  <section class="tab-panel" data-panel="d1">
    <div class="chart-layout">
      <div class="card chart-card">
        <div class="card-head">
          <div><span class="eyebrow dark">D1 राशि चक्र</span><h3>${esc(c.asc.signHi)} लग्न कुंडली</h3></div>
          <div class="seg-toggle" role="group" aria-label="चार्ट शैली">
            <button type="button" class="active" data-chart-style="north">उत्तर भारतीय</button>
            <button type="button" data-chart-style="south">दक्षिण भारतीय</button>
          </div>
        </div>
        <div class="chart-wrap" data-chart-north>${northChartSvg(c)}</div>
        <div class="chart-wrap" data-chart-south hidden>${southChartSvg(c)}</div>
        ${planetLegend(c)}
      </div>
      <div class="stack">
        <div class="card mini-info coral">
          <span class="eyebrow dark">व्यक्तित्व की धुरी</span>
          <h3>${esc(c.asc.signHi)} लग्न, ${esc(c.moon.signHi)} चंद्र</h3>
          <p>लग्न व्यक्तित्व और शरीर की भाषा बताता है; चंद्र मन और भावनाओं की। आपका चंद्र ${esc(c.moon.nakshatraHi)} नक्षत्र में है — ${esc(c.moonNak.gana)} गण, ${esc(c.moonNak.yoni)} योनि।</p>
        </div>
        <div class="card mini-info teal">
          <span class="eyebrow dark">ग्रह बल</span>
          <div class="strength-list">
            ${c.planets.filter((pl) => ['own', 'exalted', 'moolatrikona'].includes(pl.dignity.code)).map((pl) => `<span class="chip dark">${esc(pl.hi)} · ${esc(pl.dignity.hi)}</span>`).join('') || '<span class="chip plain">कोई ग्रह स्वगृही/उच्च नहीं — संतुलन और प्रयास से बल बनता है।</span>'}
          </div>
          <p class="small-note">स्वगृही, उच्च या मूलत्रिकोण में ग्रह अपना स्वाभाविक बल दिखाते हैं।</p>
        </div>
        <div class="card mini-info lav">
          <span class="eyebrow dark">भाव विवरण</span>
          <div class="house-mini-grid">
            ${c.houses.map((h) => `<div class="house-mini"><span>भाव ${h.n}</span><strong>${esc(h.signHi)}</strong><small>${h.planets.length ? h.planets.map((k) => c.byKey[k]?.short || k).join(' ') : '—'}</small></div>`).join('')}
          </div>
        </div>
      </div>
    </div>
  </section>

  <section class="tab-panel" data-panel="d9" hidden>
    <div class="chart-layout">
      <div class="card chart-card">
        <div class="card-head"><div><span class="eyebrow dark">D9 नवांश</span><h3>${esc(d9.ascSignHi)} नवांश लग्न</h3></div><span class="chip lav">विवाह · भीतरी बल</span></div>
        <div class="chart-wrap">${northChartSvg({ ...c, houses: d9.houses, ascSign: d9.ascSign }, { houses: d9.houses })}</div>
        <p class="small-note">नवांश ग्रहों की भीतरी शक्ति, विवाह और उत्तर जीवन की दिशा दिखाता है।</p>
      </div>
      <div class="card table-card">
        <div class="card-head"><div><span class="eyebrow dark">नवांश तालिका</span><h3>D9 ग्रह स्थिति</h3></div></div>
        <div class="table-wrap"><table class="data-table compact"><thead><tr><th>ग्रह</th><th>D9 राशि</th><th>नक्षत्र</th><th>गति</th></tr></thead><tbody>${planetRows(c, 'D9')}</tbody></table></div>
      </div>
    </div>
  </section>

  <section class="tab-panel" data-panel="d10" hidden>
    <div class="chart-layout">
      <div class="card chart-card">
        <div class="card-head"><div><span class="eyebrow dark">D10 दशांश</span><h3>${esc(d10.ascSignHi)} दशांश लग्न</h3></div><span class="chip mint">करियर · कर्मक्षेत्र</span></div>
        <div class="chart-wrap">${northChartSvg({ ...c, houses: d10.houses, ascSign: d10.ascSign }, { houses: d10.houses })}</div>
        <p class="small-note">दशांश करियर, पद-प्रतिष्ठा और पेशेवर जीवन की दिशा दिखाता है।</p>
      </div>
      <div class="card table-card">
        <div class="card-head"><div><span class="eyebrow dark">दशांश तालिका</span><h3>D10 ग्रह स्थिति</h3></div></div>
        <div class="table-wrap"><table class="data-table compact"><thead><tr><th>ग्रह</th><th>D10 राशि</th><th>नक्षत्र</th><th>गति</th></tr></thead><tbody>${planetRows(c, 'D10')}</tbody></table></div>
      </div>
    </div>
  </section>

  <section class="tab-panel" data-panel="planets" hidden>
    <div class="card table-card">
      <div class="card-head"><div><span class="eyebrow dark">ग्रह स्पष्ट</span><h3>सभी ग्रहों की सटीक स्थिति</h3></div><span class="chip plain">Swiss Ephemeris · True Node</span></div>
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>ग्रह</th><th>राशि</th><th>अंश</th><th>भाव</th><th>नक्षत्र</th><th>D9</th><th>D10</th><th>गति / बल</th></tr></thead>
          <tbody>${planetRows(c, 'D1')}</tbody>
        </table>
      </div>
      <p class="small-note">भाव गणना पूर्ण राशि (Whole Sign) पद्धति से, लग्न से की गई है। ℞ का अर्थ वक्री ग्रह है।</p>
    </div>
  </section>

  <section class="tab-panel" data-panel="yogas" hidden>
    <div class="yoga-grid">
      ${yogas.map((y) => `<article class="card yoga-card ${y.present ? 'present' : 'absent'}">
        <div class="yoga-head"><span class="yoga-mark">${y.present ? icon('check') : icon('close')}</span><div><span class="eyebrow dark">${esc(y.en)}</span><h3>${esc(y.name)}</h3></div><span class="pill ${y.present ? 'mint' : 'plain'}">${y.present ? 'बनता है' : 'नहीं बनता'}</span></div>
        <p>${esc(y.detail)}</p>
      </article>`).join('')}
    </div>
    <p class="small-note">योग केवल संकेत हैं, अंतिम निर्णय नहीं। पूरे चार्ट के संतुलन के लिए AI विश्लेषण भी देखें।</p>
  </section>

  ${aiBlock('kundli', { title: 'AI कुंडली विश्लेषण', btnText: 'कुंडली का गहरा विश्लेषण पढ़ें', hint: 'लग्न, चंद्र, सूर्य, ग्रह बल, योग और दशा — सब एक साथ, सरल भाषा में।' })}
  `;
}

export function mount(ctx, root) {
  const tabs = [...root.querySelectorAll('.tab-btn')];
  const panels = [...root.querySelectorAll('.tab-panel')];
  tabs.forEach((btn) => btn.addEventListener('click', () => {
    tabs.forEach((b) => b.classList.toggle('active', b === btn));
    panels.forEach((p) => { p.hidden = p.dataset.panel !== btn.dataset.tab; });
  }));
  root.querySelectorAll('[data-chart-style]').forEach((btn) => btn.addEventListener('click', () => {
    root.querySelectorAll('[data-chart-style]').forEach((b) => b.classList.toggle('active', b === btn));
    const north = root.querySelector('[data-chart-north]');
    const south = root.querySelector('[data-chart-south]');
    if (north && south) { north.hidden = btn.dataset.chartStyle !== 'north'; south.hidden = btn.dataset.chartStyle !== 'south'; }
  }));
}
