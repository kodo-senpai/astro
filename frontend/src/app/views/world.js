// World astrology: Western tropical chart (Placidus) + Chinese zodiac year profile.
import { esc, icon } from '../ui.js';
import { computeWestern, computeAspects, computeChinese, buildReadingContext } from '../ephemeris.js';
import { SIGNS } from '../vedic-data.js';
import { westernWheelSvg } from '../chart-svg.js';
import { aiBlock } from './dashboard.js';
import { T, localize } from '../i18n.js';

export async function render(ctx) {
  const d = await ctx.ensureData();
  const { chart: c, profile: p, transits: tr, dasha: da } = d;
  const { chart: w } = await computeWestern(c);
  const aspects = computeAspects(w);
  const chinese = computeChinese(p.date);
  const elementCount = {};
  const qualityCount = {};
  for (const pl of w.planets) {
    const s = SIGNS[pl.sign];
    elementCount[s.elementHi] = (elementCount[s.elementHi] || 0) + 1;
    qualityCount[s.qualityHi] = (qualityCount[s.qualityHi] || 0) + 1;
  }
  const sortedEl = Object.entries(elementCount).sort((a, b) => b[1] - a[1]);
  const sortedQ = Object.entries(qualityCount).sort((a, b) => b[1] - a[1]);
  const aspectText = aspects.slice(0, 12).map((a) => `${a.a.en} ${a.aspect.name} ${a.b.en} (orb ${a.orb.toFixed(1)}°)`).join('; ') || 'No major aspects within orb.';
  const worldContext = `${w.sidereal ? '' : 'WESTERN TROPICAL CHART (Placidus houses, tropical zodiac):\n' + [
    `Sun ${w.sun.signEn}/${w.sun.signHi} ${w.sun.dms} H${w.sun.house}; Moon ${w.moon.signEn}/${w.moon.signHi} ${w.moon.dms} H${w.moon.house}; Rising ${w.asc.signEn}/${w.asc.signHi} ${w.asc.dms}.`,
    ...w.planets.map((pl) => `${pl.en} ${pl.signEn}/${pl.signHi} ${pl.dms} H${pl.house}${pl.retro ? ' R' : ''}`),
    `Element emphasis: ${sortedEl.map(([k, v]) => k + ' ' + v).join(', ')}; modality emphasis: ${sortedQ.map(([k, v]) => k + ' ' + v).join(', ')}.`,
    `Major aspects: ${aspectText}.`
  ].join('\n')}\n\n${chinese.summary}`;
  ctx.setReadingContext('world', {
    mode: 'world',
    focus: 'मेरा पश्चिमी राशिचक्र और चीनी राशि प्रोफ़ाइल क्या बताता है?',
    context: buildReadingContext(c, { world: worldContext, transits: tr, dasha: da })
  });

  return `
  <div class="view-head">
    <div>
      <p class="view-date">विश्व ज्योतिष · पश्चिमी ट्रॉपिकल + चीनी राशिचक्र</p>
      <h1 class="view-title">एक आकाश, कई भाषाएँ <span class="title-dot">।</span></h1>
      <p class="view-sub">वही ग्रह, दो दृष्टियाँ। पश्चिमी ट्रॉपिकल कुंडली (Placidus भाव) और चीनी सौर वर्ष का पशु-तत्व प्रोफ़ाइल।</p>
    </div>
  </div>

  <section class="card world-hero">
    <div class="world-wheel">${westernWheelSvg(w)}</div>
    <div class="world-copy">
      <span class="eyebrow dark">पश्चिमी कुंडली · ट्रॉपिकल</span>
      <h2>सूर्य ${esc(w.sun.signHi)} · चंद्र ${esc(w.moon.signHi)} · लग्न ${esc(w.asc.signHi)}</h2>
      <p>ट्रॉपिकल राशिचक्र में सूर्य आपके ${esc(w.sun.signEn)} राशि में ${esc(w.sun.dms)} पर है; चंद्र ${esc(w.moon.signEn)} में और उदय लग्न ${esc(w.asc.signEn)} है।</p>
      <div class="chip-row">
        ${sortedEl.map(([k, v]) => `<span class="chip yellow">${esc(k)} तत्व × ${v}</span>`).join('')}
        ${sortedQ.map(([k, v]) => `<span class="chip lav">${esc(k)} × ${v}</span>`).join('')}
      </div>
      <div class="world-big-three">
        <div><span>☉ सूर्य</span><strong>${esc(w.sun.signHi)}</strong><small>भाव ${w.sun.house} · ${esc(w.sun.dms)}</small></div>
        <div><span>☽ चंद्र</span><strong>${esc(w.moon.signHi)}</strong><small>भाव ${w.moon.house} · ${esc(w.moon.dms)}</small></div>
        <div><span>ASC लग्न</span><strong>${esc(w.asc.signHi)}</strong><small>${esc(w.asc.dms)}</small></div>
      </div>
    </div>
  </section>

  <section class="card table-card">
    <div class="card-head"><div><span class="eyebrow dark">ग्रह स्थिति</span><h3>ट्रॉपिकल ग्रह व भाव</h3></div><span class="chip plain">Placidus · ${w.planets.length} ग्रह</span></div>
    <div class="table-wrap">
      <table class="data-table">
        <thead><tr><th>ग्रह</th><th>राशि</th><th>अंश</th><th>भाव</th><th>गति</th></tr></thead>
        <tbody>
          ${w.planets.map((pl) => `<tr>
            <td><span class="planet-dot" style="background:${esc(pl.color)}"></span><strong>${esc(pl.hi)}</strong> <small>${esc(pl.en)}</small></td>
            <td>${esc(pl.signHi)} <small>${esc(pl.signEn)}</small></td><td>${esc(pl.dms)}</td><td>भाव ${pl.house}</td>
            <td><span class="pill ${pl.retro ? 'coral' : 'mint'}">${pl.retro ? 'वक्री R' : 'मार्गी'}</span></td>
          </tr>`).join('')}
        </tbody>
      </table>
    </div>
  </section>

  <div class="two-col">
    <section class="card panic-card">
      <div class="card-head"><div><span class="eyebrow dark">प्रमुख पहलू</span><h3>Aspects</h3></div><span class="chip teal">${aspects.length} मुख्य</span></div>
      <div class="aspect-list">
        ${aspects.length ? aspects.slice(0, 14).map((a) => `<div class="aspect-item"><span class="aspect-dot" style="background:${esc(a.a.color)}"></span><span class="aspect-dot second" style="background:${esc(a.b.color)}"></span><div><strong>${esc(a.a.en)} — ${esc(a.aspect.name)} — ${esc(a.b.en)}</strong><small>${esc(a.aspect.hi)} · ${a.orb.toFixed(1)}° orb</small></div></div>`).join('') : '<p class="small-note">6–7° ऑर्ब के भीतर कोई बड़ा पहलू नहीं मिला।</p>'}
      </div>
      <p class="small-note">युति 0°, षट्कोण 60°, वर्ग 90°, त्रिकोण 120°, प्रतियोग 180° — पारंपरिक ऑर्ब सीमा के भीतर।</p>
    </section>

    <section class="card panic-card chinese-card">
      <div class="card-head"><div><span class="eyebrow dark">चीनी राशिचक्र · ${chinese.year}</span><h3>${esc(chinese.label)}</h3></div><span class="chip coral">${esc(chinese.polarityHi)} · ${esc(chinese.polarity)}</span></div>
      <div class="chinese-hero">
        <div class="chinese-badge"><span>${esc(chinese.animalHi)}</span><small>${esc(chinese.animalEn)}</small></div>
        <div>
          <h4>${esc(chinese.elementHi)} ${esc(chinese.animalHi)} <small>${esc(chinese.elementEn)} ${esc(chinese.animalEn)}</small></h4>
          <p><strong>स्वभाव:</strong> ${esc(chinese.animalTraits)}</p>
          <p><strong>तत्व:</strong> ${esc(chinese.elementTraits)}</p>
          <p><strong>ध्रुवता:</strong> ${esc(localize(chinese.polarityHi))} — ${chinese.polarity === 'Yang' ? T('Active, outward-moving energy', 'सक्रिय, बाहर की ओर बढ़ने वाली ऊर्जा') : T('Receptive, inward depth', 'ग्रहणशील, भीतर की ओर गहराई')}</p>
        </div>
      </div>
      <p class="small-note">चीनी सौर वर्ष की शुरुआत लगभग 4 फ़रवरी (ली चुन) से मानी गई है। जन्म 1 जनवरी से 3 फ़रवरी के बीच हो तो पिछले वर्ष का पशु लग सकता है।</p>
    </section>
  </div>

  ${aiBlock('world', { title: 'AI विश्व ज्योतिष विश्लेषण', btnText: 'दोनों दृष्टियों का संदेश पढ़ें', hint: 'पश्चिमी तीन मुख्य संकेत, तत्वों का संतुलन, मुख्य पहलू और चीनी राशि — एक साथ।' })}
  `;
}

export function mount() { /* AI handled globally */ }
