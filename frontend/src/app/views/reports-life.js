// Report views: Life Predictions, Nature, Love, Career, Health / Wellness Index.
import { esc, icon } from '../ui.js';
import { buildReadingContext } from '../ephemeris.js';
import { aiBlock } from './dashboard.js';
import { T } from '../i18n.js';
import {
  L, PLANET_NAMES, SIGN_TRAITS, HOUSE_THEME, computeLifeReport, computeNatureReport,
  computeLoveReport, computeCareerReport, computeHealthReport
} from '../reports.js';

function scoreCard(score, labelEn, labelHi, tone = 'coral') {
  return `<div class="r-score ${tone}" style="--p:${score}">
    <div class="r-score-in"><strong>${score}</strong><small>/100</small></div>
    <span>${esc(T(labelEn, labelHi))}</span>
  </div>`;
}
function listBlock(items, cls = 'mint') {
  if (!items || !items.length) return `<p class="small-note">${esc(T('No major factor highlighted.', 'कोई प्रमुख कारक चिह्नित नहीं।'))}</p>`;
  return `<ul class="report-list">${items.map((x) => `<li><span class="dot ${cls}"></span><span>${esc(L(x.en, x.hi))}</span></li>`).join('')}</ul>`;
}
function head(dateEn, dateHi, titleEn, titleHi, subEn, subHi) {
  return `<div class="view-head"><div>
    <p class="view-date">${esc(T(dateEn, dateHi))}</p>
    <h1 class="view-title">${esc(T(titleEn, titleHi))} <span class="title-dot">${T('.', ' ।')}</span></h1>
    <p class="view-sub">${esc(T(subEn, subHi))}</p>
  </div></div>`;
}

// ---------- Your Life Predictions ----------
export const life = {
  async render(ctx) {
    const d = await ctx.ensureData();
    const { chart: c, transits: tr, dasha: da, profile: p } = d;
    const r = computeLifeReport(c, tr, da);
    ctx.setReadingContext('life', {
      mode: 'life', focus: T('Summarise my Nature, Love and Career direction and give 3 practical priorities.', 'मेरा स्वभाव, प्रेम और करियर की दिशा बताइए और 3 व्यावहारिक प्राथमिकताएँ दीजिए।'),
      context: buildReadingContext(c, { life: { summary: r.summary }, transits: tr, dasha: da })
    });
    const n = r.nature;
    return `
    ${head(`${p.name} · Life Predictions`, `${p.name} · जीवन भविष्यफल`, 'Your Life Predictions', 'आपका जीवन भविष्यफल', 'Know about your Nature, Love and Career — all from your real birth chart.', 'अपने स्वभाव, प्रेम और करियर को जानें — आपकी वास्तविक जन्म कुंडली से।')}
    <section class="card report-hero coral">
      <div class="report-hero-copy">
        <span class="eyebrow dark">${esc(T('Overall life direction', 'जीवन की समग्र दिशा'))}</span>
        <h2>${esc(L(n.lagnaTraits.en, n.lagnaTraits.hi))}</h2>
        <p>${esc(L(r.direction.en, r.direction.hi))}</p>
        <div class="chip-row">
          <a class="chip teal" href="#/nature">${icon('star')} ${esc(T('Nature', 'स्वभाव'))}</a>
          <a class="chip pink" href="#/love">${icon('milan')} ${esc(T('Love', 'प्रेम'))}</a>
          <a class="chip yellow" href="#/career">${icon('report')} ${esc(T('Career', 'करियर'))}</a>
        </div>
      </div>
      ${scoreCard(r.overall, 'Life rhythm index', 'जीवन लय सूचकांक')}
    </section>
    <section class="stat-grid three">
      <article class="card report-pillar">
        <span class="eyebrow dark">${esc(T('Nature', 'स्वभाव'))}</span>
        <h3>${esc(L(n.asc.signEn, n.asc.signHi))} · ${esc(L(n.moon.signEn, n.moon.signHi))}</h3>
        <p>${esc(L(n.lagnaTraits.en, n.lagnaTraits.hi))}</p>
        <a class="btn ghost sm" href="#/nature">${esc(T('Open Nature report', 'स्वभाव रिपोर्ट खोलें'))} ${icon('arrow')}</a>
      </article>
      <article class="card report-pillar pink">
        <span class="eyebrow dark">${esc(T('Love', 'प्रेम'))}</span>
        <h3>${esc(L(r.love.band.en, r.love.band.hi))} · ${r.love.score}/100</h3>
        <p>${esc(L((r.love.positives[0]?.en || ''), (r.love.positives[0]?.hi || '')))}</p>
        <a class="btn ghost sm" href="#/love">${esc(T('Open Love report', 'प्रेम रिपोर्ट खोलें'))} ${icon('arrow')}</a>
      </article>
      <article class="card report-pillar yellow">
        <span class="eyebrow dark">${esc(T('Career', 'करियर'))}</span>
        <h3>${esc(L(r.career.band.en, r.career.band.hi))} · ${r.career.score}/100</h3>
        <p>${esc(L((r.career.positives[0]?.en || ''), (r.career.positives[0]?.hi || '')))}</p>
        <a class="btn ghost sm" href="#/career">${esc(T('Open Career report', 'करियर रिपोर्ट खोलें'))} ${icon('arrow')}</a>
      </article>
    </section>
    <section class="two-col">
      <div class="card">
        <div class="card-head"><div><span class="eyebrow dark">${esc(T('Three pillars', 'तीन स्तंभ'))}</span><h3>${esc(T('What shapes this chapter', 'इस अध्याय को क्या आकार देता है'))}</h3></div></div>
        <div class="report-kv">
          <div><span>${esc(T('Lagna', 'लग्न'))}</span><strong>${esc(L(n.asc.signEn, n.asc.signHi))} · ${esc(T('lord', 'स्वामी'))} ${esc(L(n.asc.lord, n.asc.lordHi))}</strong></div>
          <div><span>${esc(T('Moon', 'चंद्र'))}</span><strong>${esc(L(n.moon.signEn, n.moon.signHi))} · ${esc(L(n.nak.en, n.nak.hi))}</strong></div>
          <div><span>${esc(T('Birth star', 'जन्म नक्षत्र'))}</span><strong>${esc(L(n.nak.en, n.nak.hi))} · ${esc(T('Gana', 'गण'))} ${esc(n.nak.gana)}</strong></div>
          <div><span>${esc(T('Current dasha', 'वर्तमान दशा'))}</span><strong>${esc(L(da.current.md.lord.en, da.current.md.lord.hi))} – ${esc(L(da.current.ad.lord.en, da.current.ad.lord.hi))}</strong></div>
        </div>
      </div>
      <div class="card mini-info teal">
        <span class="eyebrow dark">${esc(T('How this is calculated', 'गणना कैसे होती है'))}</span>
        <h3>${esc(T('Real chart factors, no random text', 'वास्तविक कुंडली कारक, कोई अनुमान नहीं'))}</h3>
        <p>${esc(T('Nature comes from Lagna, Moon and Sun. Love uses the 5th and 7th houses, their lords, Venus and D9. Career uses the 10th house, its lord, D10, Saturn/Jupiter/Sun/Mercury and the running dasha. Indexes are transparent rule-based summaries — guidance, not fixed fate.', 'स्वभाव लग्न, चंद्र और सूर्य से बनता है। प्रेम में 5वाँ-7वाँ भाव, उनके स्वामी, शुक्र और D9 देखे जाते हैं। करियर में 10वाँ भाव, उसका स्वामी, D10, शनि/गुरु/सूर्य/बुध और चल रही दशा। सूचकांक पारदर्शी नियम-आधारित मार्गदर्शन हैं, निश्चित भाग्य नहीं।'))}</p>
      </div>
    </section>
    ${aiBlock('life', { title: T('AI Life Guidance', 'AI जीवन मार्गदर्शन'), btnText: T('Read my life direction', 'मेरी जीवन दिशा पढ़ें'), hint: T('Nature, love, career and the running dasha joined into one calm, practical reading.', 'स्वभाव, प्रेम, करियर और चल रही दशा — एक शांत, व्यावहारिक पाठ में।') })}
    `;
  }
};

// ---------- Nature ----------
export const nature = {
  async render(ctx) {
    const d = await ctx.ensureData();
    const { chart: c, transits: tr, profile: p } = d;
    const r = computeNatureReport(c);
    ctx.setReadingContext('nature', {
      mode: 'nature', focus: T('Describe my nature, strengths and one growth practice from my Lagna, Moon and Sun.', 'मेरे लग्न, चंद्र और सूर्य से मेरा स्वभाव, शक्तियाँ और एक विकास अभ्यास बताइए।'),
      context: buildReadingContext(c, { nature: { summary: r.summary }, transits: tr })
    });
    const el = r.elementLabels;
    const maxEl = Math.max(1, ...Object.values(r.elements));
    return `
    ${head(`${p.name} · Nature`, `${p.name} · स्वभाव`, 'Nature', 'स्वभाव', 'Know about your Nature — from Lagna, Moon, Sun and birth nakshatra.', 'अपने स्वभाव को जानें — लग्न, चंद्र, सूर्य और जन्म नक्षत्र से।')}
    <section class="stat-grid three">
      ${[
        { k: 'Lagna', hi: 'लग्न', sign: r.asc, tr: r.lagnaTraits, icon: 'kundli', cls: 'coral' },
        { k: 'Moon', hi: 'चंद्र', sign: r.moon, tr: r.moonTraits, icon: 'moon', cls: 'teal' },
        { k: 'Sun', hi: 'सूर्य', sign: r.sun, tr: r.sunTraits, icon: 'panchang', cls: 'yellow' }
      ].map((x) => `<article class="card report-pillar ${x.cls}">
        <span class="eyebrow dark">${icon(x.icon)} ${esc(T(x.k, x.hi))}</span>
        <h3>${esc(L(x.sign.signEn, x.sign.signHi))}</h3>
        <p>${esc(L(x.tr.en, x.tr.hi))}</p>
      </article>`).join('')}
    </section>
    <div class="two-col">
      <section class="card">
        <div class="card-head"><div><span class="eyebrow dark">${esc(T('Element balance', 'तत्व संतुलन'))}</span><h3>${esc(T('Fire, Earth, Air, Water', 'अग्नि, पृथ्वी, वायु, जल'))}</h3></div><span class="pill lav">${esc(T('Dominant', 'प्रमुख'))}: ${esc(L(el[r.dominant].en, el[r.dominant].hi))}</span></div>
        <div class="bar-list">
          ${Object.keys(r.elements).map((k) => `<div class="bar-row"><span>${esc(L(el[k].en, el[k].hi))}</span><div class="meter"><span style="width:${(r.elements[k] / maxEl) * 100}%"></span></div><strong>${r.elements[k]}/3</strong></div>`).join('')}
        </div>
        <p class="small-note">${esc(T('Counted from your Lagna, Moon and Sun signs. A dominant element shows your natural style; a missing element is a growth area, not a weakness.', 'लग्न, चंद्र और सूर्य राशि से गिना गया। प्रमुख तत्व आपकी स्वाभाविक शैली बताता है; अनुपस्थित तत्व विकास क्षेत्र है, कमज़ोरी नहीं।'))}</p>
      </section>
      <section class="card">
        <div class="card-head"><div><span class="eyebrow dark">${esc(T('Birth nakshatra', 'जन्म नक्षत्र'))}</span><h3>${esc(L(r.nak.en, r.nak.hi))} · ${esc(T('Pada', 'पद'))} ${r.moon.pada}</h3></div><span class="pill mint">${esc(r.nak.gana)}</span></div>
        <div class="report-kv">
          <div><span>${esc(T('Theme', 'विषय'))}</span><strong>${esc(L(r.extra.themeEn, r.extra.themeHi))}</strong></div>
          <div><span>${esc(T('Gana', 'गण'))}</span><strong>${esc(r.nak.gana)}</strong></div>
          <div><span>${esc(T('Yoni', 'योनि'))}</span><strong>${esc(r.nak.yoni)}</strong></div>
          <div><span>${esc(T('Nadi', 'नाड़ी'))}</span><strong>${esc(r.nak.nadi)}</strong></div>
          <div><span>${esc(T('Varna', 'वर्ण'))}</span><strong>${esc(r.varna)}</strong></div>
          <div><span>${esc(T('Nakshatra lord', 'नक्षत्र स्वामी'))}</span><strong>${esc(r.nak.lord)}</strong></div>
        </div>
        <p class="small-note">${esc(T('For deeper birth-star details, open the Nakshatra report.', 'जन्म नक्षत्र के विस्तृत विवरण के लिए नक्षत्र रिपोर्ट खोलें।'))}</p>
        <a class="btn ghost sm" href="#/nakshatra">${esc(T('Open Nakshatra report', 'नक्षत्र रिपोर्ट खोलें'))} ${icon('arrow')}</a>
      </section>
    </div>
    <section class="card mini-info yellow">
      <span class="eyebrow dark">${esc(T('Balanced reading', 'संतुलित दृष्टि'))}</span>
      <p>${esc(T('Use your dominant element as your fuel and borrow the missing element deliberately — for example, Fire adds initiative, Earth adds routine, Air adds perspective, Water adds listening. Your Sun sign shows purpose, Moon shows emotional needs, and Lagna shows how you meet the world.', 'प्रमुख तत्व को ऊर्जा बनाइए और अनुपस्थित तत्व को सचेत रूप से अपनाइए — जैसे अग्नि पहल देती है, पृथ्वी दिनचर्या, वायु दृष्टि और जल सुनना सिखाता है। सूर्य उद्देश्य, चंद्र भावनात्मक ज़रूरत और लग्न दुनिया से मिलने का तरीका बताता है।'))}</p>
    </section>
    ${aiBlock('nature', { title: T('AI Nature Reading', 'AI स्वभाव विश्लेषण'), btnText: T('Read my nature', 'मेरा स्वभाव पढ़ें'), hint: T('Your temperament, strengths and growth direction from the birth chart.', 'जन्म कुंडली से आपका स्वभाव, शक्तियाँ और विकास की दिशा।') })}
    `;
  }
};

// ---------- Love ----------
export const love = {
  async render(ctx) {
    const d = await ctx.ensureData();
    const { chart: c, transits: tr, profile: p } = d;
    const r = computeLoveReport(c, tr);
    ctx.setReadingContext('love', {
      mode: 'love', focus: T('Read my love and relationship chart: strengths, cautions and practical advice.', 'मेरी प्रेम और संबंध कुंडली पढ़ें: शक्तियाँ, सावधानियाँ और व्यावहारिक सलाह।'),
      context: buildReadingContext(c, { love: { summary: r.summary }, transits: tr })
    });
    return `
    ${head(`${p.name} · Love`, `${p.name} · प्रेम`, 'Love', 'प्रेम', 'Know about your Love — 5th and 7th houses, Venus, Moon and Navamsa (D9).', 'अपने प्रेम को जानें — 5वाँ-7वाँ भाव, शुक्र, चंद्र और नवांश (D9)।')}
    <section class="card report-hero pink">
      <div class="report-hero-copy">
        <span class="eyebrow dark">${esc(T('Relationship harmony', 'संबंध सामंजस्य'))}</span>
        <h2>${esc(L(r.band.en, r.band.hi))}</h2>
        <p>${esc(T('This index combines the 7th house of partnership, the 5th house of romance, their lords, Venus, Moon, Navamsa D9 and current transit support for Venus and Jupiter.', 'यह सूचकांक सप्तम भाव (साझेदारी), पंचम भाव (प्रेम), उनके स्वामी, शुक्र, चंद्र, नवांश D9 और शुक्र-गुरु के वर्तमान गोचर सहयोग को जोड़ता है।'))}</p>
      </div>
      ${scoreCard(r.score, 'Love index', 'प्रेम सूचकांक', 'pink')}
    </section>
    <div class="two-col">
      <section class="card">
        <div class="card-head"><div><span class="eyebrow dark">${esc(T('Strengths', 'शक्तियाँ'))}</span><h3>${esc(T('Supportive factors in your chart', 'कुंडली के सहायक कारक'))}</h3></div><span class="pill mint">${icon('check')}</span></div>
        ${listBlock(r.positives, 'mint')}
      </section>
      <section class="card">
        <div class="card-head"><div><span class="eyebrow dark">${esc(T('Care points', 'ध्यान के बिंदु'))}</span><h3>${esc(T('Where awareness helps', 'जहाँ सजगता मदद करती है'))}</h3></div><span class="pill yellow">${icon('sparkles')}</span></div>
        ${listBlock(r.cautions, 'yellow')}
      </section>
    </div>
    <section class="card table-card">
      <div class="card-head"><div><span class="eyebrow dark">${esc(T('Key chart factors', 'मुख्य कुंडली कारक'))}</span><h3>${esc(T('What the calculation uses', 'गणना किन बातों पर आधारित है'))}</h3></div></div>
      <div class="table-wrap">
        <table class="data-table compact">
          <thead><tr><th>${esc(T('Factor', 'कारक'))}</th><th>${esc(T('Placement', 'स्थिति'))}</th><th>${esc(T('Meaning', 'अर्थ'))}</th></tr></thead>
          <tbody>
            <tr><td><strong>${esc(T('7th lord', 'सप्तमेश'))}</strong></td><td>${esc(L(r.lord7.signEn, r.lord7.signHi))} · ${esc(T('house', 'भाव'))} ${r.lord7.house} · ${esc(L(r.lord7.dignity.en, r.lord7.dignity.hi))}</td><td>${esc(T('Partnership style and commitment', 'साझेदारी शैली और प्रतिबद्धता'))}</td></tr>
            <tr><td><strong>${esc(T('5th lord', 'पंचमेश'))}</strong></td><td>${esc(L(r.lord5.signEn, r.lord5.signHi))} · ${esc(T('house', 'भाव'))} ${r.lord5.house}</td><td>${esc(T('Romance, affection and joy', 'प्रेम, स्नेह और आनंद'))}</td></tr>
            <tr><td><strong>${esc(T('Venus', 'शुक्र'))}</strong></td><td>${esc(L(r.venus.signEn, r.venus.signHi))} · ${esc(T('house', 'भाव'))} ${r.venus.house} · ${esc(L(r.venus.dignity.en, r.venus.dignity.hi))}</td><td>${esc(T('Love language and attraction', 'प्रेम की भाषा और आकर्षण'))}</td></tr>
            <tr><td><strong>${esc(T('Jupiter', 'गुरु'))}</strong></td><td>${esc(L(r.jupiter.signEn, r.jupiter.signHi))} · ${esc(T('house', 'भाव'))} ${r.jupiter.house}</td><td>${esc(T('Trust, values and long-term growth', 'भरोसा, मूल्य और दीर्घकालिक वृद्धि'))}</td></tr>
            <tr><td><strong>${esc(T('D9 7th lord', 'D9 सप्तमेश'))}</strong></td><td>${esc(L(PLANET_NAMES[r.d9Lord7Key].en, PLANET_NAMES[r.d9Lord7Key].hi))} · D9 ${esc(T('house', 'भाव'))} ${r.d9LordHouse}</td><td>${esc(T('Long-term marriage promise', 'दीर्घकालिक विवाह संकेत'))}</td></tr>
          </tbody>
        </table>
      </div>
      <p class="small-note">${esc(T('Placements use Lahiri sidereal whole-sign houses. For matching with a partner, use Kundli Milan (Ashtakoot, 36 points).', 'स्थितियाँ लाहिड़ी निरयण पूर्ण-राशि भावों से हैं। साथी से मिलान के लिए कुंडली मिलान (अष्टकूट, 36 गुण) देखें।'))}</p>
    </section>
    <section class="card mini-info pink">
      <span class="eyebrow dark">${esc(T('Practical guidance', 'व्यावहारिक मार्गदर्शन'))}</span>
      <h3>${esc(T('Build warmth through clear, kind communication', 'स्पष्ट और सौम्य संवाद से निकटता बनाएँ'))}</h3>
      <p>${esc(T('Charts show tendencies, not the other person. Share expectations directly, keep small promises, and give each other space to grow. Compatibility is built daily, not decided by one placement.', 'कुंडली प्रवृत्तियाँ बताती है, दूसरे व्यक्ति का निर्णय नहीं। अपेक्षाएँ सीधे साझा करें, छोटे वचन निभाएँ और एक-दूसरे को बढ़ने की जगह दें। तालमेल रोज़ बनता है, एक स्थिति से तय नहीं होता।'))}</p>
      <div class="chip-row"><a class="chip teal" href="#/milan">${icon('milan')} ${esc(T('Open Kundli Milan', 'कुंडली मिलान खोलें'))}</a></div>
    </section>
    ${aiBlock('love', { title: T('AI Love Reading', 'AI प्रेम विश्लेषण'), btnText: T('Read my love chart', 'मेरी प्रेम कुंडली पढ़ें'), hint: T('Partnership style, strengths and mindful next steps.', 'साझेदारी शैली, शक्तियाँ और सजग अगले कदम।') })}
    `;
  }
};

// ---------- Career ----------
export const career = {
  async render(ctx) {
    const d = await ctx.ensureData();
    const { chart: c, transits: tr, dasha: da, profile: p } = d;
    const r = computeCareerReport(c, da, tr);
    ctx.setReadingContext('career', {
      mode: 'career', focus: T('Read my career chart: suitable fields, strengths, cautions and current dasha direction.', 'मेरी करियर कुंडली पढ़ें: उपयुक्त क्षेत्र, शक्तियाँ, सावधानियाँ और वर्तमान दशा की दिशा।'),
      context: buildReadingContext(c, { career: { summary: r.summary }, transits: tr, dasha: da })
    });
    const adKey = da.current.ad.key;
    return `
    ${head(`${p.name} · Career`, `${p.name} · करियर`, 'Career', 'करियर', 'Know about your Career — 10th house, Dashamsa (D10), key planets and running dasha.', 'अपने करियर को जानें — 10वाँ भाव, दशांश (D10), मुख्य ग्रह और चल रही दशा।')}
    <section class="card report-hero yellow">
      <div class="report-hero-copy">
        <span class="eyebrow dark">${esc(T('Career momentum', 'करियर गति'))}</span>
        <h2>${esc(L(r.band.en, r.band.hi))}</h2>
        <p>${esc(T('Work style', 'कार्य शैली'))}: <strong>${esc(L(SIGN_TRAITS[r.tenthSign].en, SIGN_TRAITS[r.tenthSign].hi))}</strong></p>
        <p>${esc(T('This index uses the 10th house, its lord, Dashamsa D10, Saturn (discipline), Jupiter (growth), Sun (authority), Mercury (skills), and the running Antardasha.', 'यह सूचकांक 10वाँ भाव, उसका स्वामी, दशांश D10, शनि (अनुशासन), गुरु (वृद्धि), सूर्य (अधिकार), बुध (कौशल) और चल रही अंतर्दशा से बनता है।'))}</p>
      </div>
      ${scoreCard(r.score, 'Career index', 'करियर सूचकांक', 'yellow')}
    </section>
    <section class="card mini-info teal">
      <span class="eyebrow dark">${esc(T('Suitable fields', 'उपयुक्त क्षेत्र'))}</span>
      <h3>${esc(T('10th sign', 'दशम राशि'))} ${esc(L(r.tenthSignName.en, r.tenthSignName.hi))} · ${esc(L(r.fields.en, r.fields.hi))}</h3>
      <p>${esc(T('Suggested by the element of your 10th house. Use this as a direction to explore, then combine it with your education, skills and interest.', 'यह आपकी दशम राशि के तत्व से सुझाव है। इसे खोज की दिशा मानें और अपनी शिक्षा, कौशल व रुचि के साथ जोड़ें।'))}</p>
    </section>
    <div class="two-col">
      <section class="card">
        <div class="card-head"><div><span class="eyebrow dark">${esc(T('Strengths', 'शक्तियाँ'))}</span><h3>${esc(T('Supportive career factors', 'सहायक करियर कारक'))}</h3></div><span class="pill mint">${icon('check')}</span></div>
        ${listBlock(r.positives, 'mint')}
      </section>
      <section class="card">
        <div class="card-head"><div><span class="eyebrow dark">${esc(T('Watch points', 'ध्यान के बिंदु'))}</span><h3>${esc(T('Where patience pays', 'जहाँ धैर्य फल देता है'))}</h3></div><span class="pill yellow">${icon('sparkles')}</span></div>
        ${listBlock(r.cautions, 'yellow')}
      </section>
    </div>
    <section class="card table-card">
      <div class="card-head"><div><span class="eyebrow dark">${esc(T('Key chart factors', 'मुख्य कुंडली कारक'))}</span><h3>${esc(T('Career placements used', 'उपयोग की गई करियर स्थितियाँ'))}</h3></div></div>
      <div class="table-wrap">
        <table class="data-table compact">
          <thead><tr><th>${esc(T('Factor', 'कारक'))}</th><th>${esc(T('Placement', 'स्थिति'))}</th></tr></thead>
          <tbody>
            <tr><td><strong>${esc(T('10th house', 'दशम भाव'))}</strong></td><td>${esc(L(r.tenthSignName.en, r.tenthSignName.hi))} · ${esc(T('lord', 'स्वामी'))} ${esc(L(PLANET_NAMES[r.lord10Key].en, PLANET_NAMES[r.lord10Key].hi))}</td></tr>
            <tr><td><strong>${esc(T('10th lord', 'दशमेश'))}</strong></td><td>${esc(L(r.lord10.signEn, r.lord10.signHi))} · ${esc(T('house', 'भाव'))} ${r.lord10.house} · ${esc(L(r.lord10.dignity.en, r.lord10.dignity.hi))}</td></tr>
            <tr><td><strong>${esc(T('D10 ascendant', 'D10 लग्न'))}</strong></td><td>${esc(L(r.d10Asc.en, r.d10Asc.hi))} · ${esc(T('D10 10th', 'D10 दशम'))} ${esc(L(r.d10Tenth.en, r.d10Tenth.hi))}</td></tr>
            <tr><td><strong>${esc(T('D10 10th lord', 'D10 दशमेश'))}</strong></td><td>${esc(L(PLANET_NAMES[r.d10LordKey].en, PLANET_NAMES[r.d10LordKey].hi))} · D10 ${esc(T('house', 'भाव'))} ${r.d10LordHouse}</td></tr>
            <tr><td><strong>${esc(T('Running Antardasha', 'चल रही अंतर्दशा'))}</strong></td><td>${esc(L(PLANET_NAMES[adKey].en, PLANET_NAMES[adKey].hi))} · ${esc(L(da.current.md.lord.en, da.current.md.lord.hi))} ${esc(T('Mahadasha', 'महादशा'))}</td></tr>
          </tbody>
        </table>
      </div>
      <p class="small-note">${esc(T('Saturn in', 'शनि'))} ${esc(L(tr.byKey.saturn.signEn, tr.byKey.saturn.signHi))} (${esc(T('house', 'भाव'))} ${tr.byKey.saturn.houseMoon} ${esc(T('from Moon', 'चंद्र से'))}) · ${esc(T('Jupiter in', 'गुरु'))} ${esc(L(tr.byKey.jupiter.signEn, tr.byKey.jupiter.signHi))} (${esc(T('house', 'भाव'))} ${tr.byKey.jupiter.houseMoon} ${esc(T('from Moon', 'चंद्र से'))}).</p>
    </section>
    <section class="card mini-info yellow">
      <span class="eyebrow dark">${esc(T('Practical step', 'व्यावहारिक कदम'))}</span>
      <h3>${esc(T('One skill, one mentor, one visible result', 'एक कौशल, एक मार्गदर्शक, एक दिखने वाला परिणाम'))}</h3>
      <p>${esc(T('Choose one marketable skill for the next 90 days, ask a senior for honest feedback, and document your results. Dasha changes timing and pressure, but consistent work builds the career.', 'अगले 90 दिनों के लिए एक उपयोगी कौशल चुनें, वरिष्ठ से ईमानदार प्रतिक्रिया लें और अपने परिणाम दर्ज करें। दशा समय और दबाव बदलती है, पर निरंतर काम करियर बनाता है।'))}</p>
    </section>
    ${aiBlock('career', { title: T('AI Career Reading', 'AI करियर विश्लेषण'), btnText: T('Read my career chart', 'मेरी करियर कुंडली पढ़ें'), hint: T('Suitable fields, current dasha and practical next steps.', 'उपयुक्त क्षेत्र, वर्तमान दशा और व्यावहारिक अगले कदम।') })}
    `;
  }
};

// ---------- Health / Wellness Index (non-medical) ----------
export const health = {
  async render(ctx) {
    const d = await ctx.ensureData();
    const { chart: c, transits: tr, profile: p } = d;
    const r = computeHealthReport(c, tr);
    ctx.setReadingContext('health', {
      mode: 'health', focus: T('Explain my traditional wellness index and give general routine suggestions without any medical diagnosis.', 'मेरा पारंपरिक स्वास्थ्य सूचकांक समझाइए और बिना किसी चिकित्सकीय निदान के सामान्य दिनचर्या सुझाव दीजिए।'),
      context: buildReadingContext(c, { health: { summary: r.summary }, transits: tr })
    });
    return `
    ${head(`${p.name} · Health Index`, `${p.name} · स्वास्थ्य सूचकांक`, 'Health Index', 'स्वास्थ्य सूचकांक', 'Traditional wellness index from your birth chart — not a medical test.', 'जन्म कुंडली से पारंपरिक स्वास्थ्य सूचकांक — यह चिकित्सकीय जाँच नहीं है।')}
    <section class="card report-hero teal">
      <div class="report-hero-copy">
        <span class="eyebrow dark">${esc(T('Traditional wellness index', 'पारंपरिक स्वास्थ्य सूचकांक'))}</span>
        <h2>${esc(L(r.band.en, r.band.hi))}</h2>
        <p>${esc(T('This is an astrology-based vitality indicator from the Lagna, Lagna lord, Moon, Sun, Jupiter, 6th and 8th houses and Saturn transit. It does not measure clinical immunity and cannot diagnose or rule out any disease.', 'यह लग्न, लग्नेश, चंद्र, सूर्य, गुरु, 6ठे-8वें भाव और शनि गोचर से बना ज्योतिष-आधारित जीवन-ऊर्जा संकेतक है। यह चिकित्सकीय प्रतिरक्षा नहीं मापता और किसी रोग का निदान या निषेध नहीं कर सकता।'))}</p>
      </div>
      <div class="r-score teal" style="--p:${r.overall}"><div class="r-score-in"><strong>${r.overall}</strong><small>/100</small></div><span>${esc(T('Wellness index', 'स्वास्थ्य सूचकांक'))}</span></div>
    </section>
    <section class="card">
      <div class="card-head"><div><span class="eyebrow dark">${esc(T('Four components', 'चार घटक'))}</span><h3>${esc(T('What the index is built from', 'सूचकांक किन बातों से बना है'))}</h3></div></div>
      <div class="bar-list">
        ${r.parts.map((x) => `<div class="bar-row"><span>${esc(L(x.labelEn, x.labelHi))}</span><div class="meter big"><span style="width:${x.value}%"></span></div><strong>${x.value}/100</strong></div>`).join('')}
      </div>
      <p class="small-note">${esc(T('Constitution: Lagna and Lagna lord. Vitality: Moon, Sun, Jupiter, Venus. Recovery & resistance: 6th and 8th houses. Stress resilience: Saturn, Moon and current Saturn transit. Scores are rule-based indicators, not clinical measurements.', 'संरचना: लग्न और लग्नेश। जीवन-ऊर्जा: चंद्र, सूर्य, गुरु, शुक्र। स्वास्थ्य-लचीलापन: 6ठा-8वाँ भाव। तनाव-सहनशीलता: शनि, चंद्र और वर्तमान शनि गोचर। अंक नियम-आधारित संकेतक हैं, चिकित्सकीय माप नहीं।'))}</p>
    </section>
    <section class="card disclaimer-card">
      <span class="eyebrow dark">${icon('alert')} ${esc(T('Please note', 'कृपया ध्यान दें'))}</span>
      <p>${esc(T('Astrology does not diagnose, treat or cure any medical condition. If you have symptoms, pain, anxiety or any health concern, consult a qualified doctor. Do not start, stop or change any medicine based on this page.', 'ज्योतिष किसी चिकित्सकीय स्थिति का निदान, उपचार या इलाज नहीं करता। यदि आपको लक्षण, दर्द, चिंता या कोई स्वास्थ्य चिंता है तो योग्य चिकित्सक से मिलें। इस पृष्ठ के आधार पर कोई दवा शुरू, बंद या बदलें नहीं।'))}</p>
    </section>
    <section class="card">
      <div class="card-head"><div><span class="eyebrow dark">${esc(T('General routine care', 'सामान्य दिनचर्या देखभाल'))}</span><h3>${esc(T('Simple habits that support everyone', 'सरल आदतें जो सभी को सहारा देती हैं'))}</h3></div></div>
      ${listBlock(r.practices, 'mint')}
    </section>
    ${aiBlock('health', { title: T('AI Wellness Guidance', 'AI स्वास्थ्य-शैली मार्गदर्शन'), btnText: T('Read my wellness index', 'मेरा स्वास्थ्य सूचकांक पढ़ें'), hint: T('General routine and balance guidance only — no medical diagnosis.', 'केवल सामान्य दिनचर्या और संतुलन मार्गदर्शन — कोई चिकित्सकीय निदान नहीं।') })}
    `;
  }
};
