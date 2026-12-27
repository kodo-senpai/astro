// Birth-data report views: Ascendant, Nakshatra, Gemstones.
import { esc, icon } from '../ui.js';
import { buildReadingContext } from '../ephemeris.js';
import { aiBlock } from './dashboard.js';
import { T } from '../i18n.js';
import { L, PLANET_NAMES, SIGN_TRAITS, computeAscendantReport, computeNakshatraReport, computeGemstoneReport } from '../reports.js';

function head(dateEn, dateHi, titleEn, titleHi, subEn, subHi) {
  return `<div class="view-head"><div>
    <p class="view-date">${esc(T(dateEn, dateHi))}</p>
    <h1 class="view-title">${esc(T(titleEn, titleHi))} <span class="title-dot">${T('.', ' ।')}</span></h1>
    <p class="view-sub">${esc(T(subEn, subHi))}</p>
  </div></div>`;
}
const pname = (k) => L(PLANET_NAMES[k].en, PLANET_NAMES[k].hi);

// ---------- Ascendant ----------
export const ascendant = {
  async render(ctx) {
    const d = await ctx.ensureData();
    const { chart: c, transits: tr, profile: p } = d;
    const r = computeAscendantReport(c);
    ctx.setReadingContext('ascendant', {
      mode: 'ascendant', focus: T('Explain what my Ascendant, birth nakshatra and Moon sign say about my personality and life path.', 'मेरा लग्न, जन्म नक्षत्र और चंद्र राशि मेरे व्यक्तित्व और जीवन पथ के बारे में क्या कहते हैं?'),
      context: buildReadingContext(c, { ascendant: { summary: r.summary }, transits: tr })
    });
    const lord = r.lord;
    return `
    ${head(`${p.name} · Ascendant`, `${p.name} · लग्न`, 'Ascendant', 'लग्न', 'What does your Ascendant, Nakshatra and Moon Sign tell about you?', 'आपका लग्न, नक्षत्र और चंद्र राशि आपके बारे में क्या बताते हैं?')}
    <section class="card report-hero coral">
      <div class="report-hero-copy">
        <span class="eyebrow dark">${esc(T('Your Ascendant (Lagna)', 'आपका लग्न'))}</span>
        <h2>${esc(L(r.lagnaSignEn, r.lagnaSignHi))} · ${esc(r.asc.dms)}</h2>
        <p>${esc(L(SIGN_TRAITS[r.lagnaSign].en, SIGN_TRAITS[r.lagnaSign].hi))}</p>
        <div class="chip-row">
          <span class="chip teal">${esc(T('Lagna lord', 'लग्नेश'))} ${esc(pname(r.lagnaLordKey))} · ${esc(T('house', 'भाव'))} ${lord.house}</span>
          <span class="chip yellow">${esc(T('Nakshatra', 'नक्षत्र'))} ${esc(L(r.asc.nakshatraEn, r.asc.nakshatraHi))} · ${esc(T('pada', 'पद'))} ${r.asc.pada}</span>
          <span class="chip lav">D9 ${esc(L(r.asc.navamsaSignEn, r.asc.navamsaSignHi))} · D10 ${esc(L(r.asc.dasamsaSignEn, r.asc.dasamsaSignHi))}</span>
        </div>
      </div>
      <div class="r-score coral" style="--p:${r.lagnaScore}"><div class="r-score-in"><strong>${r.lagnaScore}</strong><small>/100</small></div><span>${esc(T('Lagna strength index', 'लग्न बल सूचकांक'))}</span></div>
    </section>
    ${c.birth.unknownTime ? `<div class="tip-strip warn">${icon('alert')}<p><strong>${esc(T('Birth time is unknown.', 'जन्म समय ज्ञात नहीं है।'))}</strong> ${esc(T('The app used 12:00 noon. Moon and Sun signs are reliable, but Lagna, houses and nakshatra pada of the Ascendant are approximate. Update the birth time for an exact Ascendant.', 'ऐप ने दोपहर 12:00 माना है। चंद्र और सूर्य राशि भरोसेमंद हैं, पर लग्न, भाव और लग्न नक्षत्र पद अनुमानित हैं। सटीक लग्न के लिए जन्म समय अपडेट करें।'))}</p></div>` : ''}
    <section class="stat-grid three">
      ${[
        { k: 'Lagna', hi: 'लग्न', sign: L(r.asc.signEn, r.asc.signHi), sub: `${r.asc.dms} · ${L(r.asc.nakshatraEn, r.asc.nakshatraHi)} ${T('pada', 'पद')} ${r.asc.pada}`, lord: pname(SIGN_LORD_KEY(r.lagnaSign)), tr: SIGN_TRAITS[r.lagnaSign], cls: 'coral', ic: 'kundli' },
        { k: 'Moon sign', hi: 'चंद्र राशि', sign: L(c.moon.signEn, c.moon.signHi), sub: `${c.moon.dms} · ${L(c.moon.nakshatraEn, c.moon.nakshatraHi)} ${T('pada', 'पद')} ${c.moon.pada}`, lord: pname(SIGN_LORD_KEY(c.moon.sign)), tr: SIGN_TRAITS[c.moon.sign], cls: 'teal', ic: 'moon' },
        { k: 'Sun sign', hi: 'सूर्य राशि', sign: L(c.sun.signEn, c.sun.signHi), sub: `${c.sun.dms} · ${L(c.sun.nakshatraEn, c.sun.nakshatraHi)} ${T('pada', 'पद')} ${c.sun.pada}`, lord: pname(SIGN_LORD_KEY(c.sun.sign)), tr: SIGN_TRAITS[c.sun.sign], cls: 'yellow', ic: 'panchang' }
      ].map((x) => `<article class="card report-pillar ${x.cls}">
        <span class="eyebrow dark">${icon(x.ic)} ${esc(T(x.k, x.hi))}</span>
        <h3>${esc(x.sign)}</h3>
        <p>${esc(x.tr.en ? L(x.tr.en, x.tr.hi) : '')}</p>
        <p class="small-note">${esc(x.sub)} · ${esc(T('lord', 'स्वामी'))} ${esc(x.lord)}</p>
      </article>`).join('')}
    </section>
    <div class="two-col">
      <section class="card">
        <div class="card-head"><div><span class="eyebrow dark">${esc(T('Lagna lord placement', 'लग्नेश की स्थिति'))}</span><h3>${esc(pname(r.lagnaLordKey))} ${esc(T('in', 'में'))} ${esc(L(lord.signEn, lord.signHi))}</h3></div><span class="pill ${lord.dignity.code === 'debilitated' ? 'pink' : ['exalted', 'own', 'moolatrikona'].includes(lord.dignity.code) ? 'mint' : 'yellow'}">${esc(L(lord.dignity.en, lord.dignity.hi))}</span></div>
        <div class="report-kv">
          <div><span>${esc(T('House', 'भाव'))}</span><strong>${lord.house}</strong></div>
          <div><span>${esc(T('Degree', 'अंश'))}</span><strong>${esc(lord.dms)}</strong></div>
          <div><span>${esc(T('Position strength', 'स्थिति बल'))}</span><strong>${r.lordPower}/100</strong></div>
          <div><span>${esc(T('Motion', 'गति'))}</span><strong>${esc(lord.retro ? T('Retrograde', 'वक्री') : T('Direct', 'मार्गी'))}</strong></div>
        </div>
        <p>${esc(T('The Lagna lord is the chart\'s captain: its house shows where your energy naturally goes, and its dignity shows how smoothly it acts. The Lagna strength index combines the lord\'s dignity and house with benefic and malefic presence in the 1st house.', 'लग्नेश कुंडली का नायक है: उसका भाव बताता है ऊर्जा स्वाभाविक रूप से कहाँ जाती है और उसकी गरिमा बताती है वह कितनी सहजता से काम करती है। लग्न बल सूचकांक लग्नेश की गरिमा, भाव और प्रथम भाव के शुभ-अशुभ ग्रहों को जोड़ता है।'))}</p>
      </section>
      <section class="card">
        <div class="card-head"><div><span class="eyebrow dark">${esc(T('Three pillars of self', 'स्वयं के तीन स्तंभ'))}</span><h3>${esc(T('Lagna, Moon and Sun together', 'लग्न, चंद्र और सूर्य एक साथ'))}</h3></div></div>
        <ul class="report-list">
          <li><span class="dot coral"></span><span><strong>${esc(T('Lagna', 'लग्न'))}:</strong> ${esc(T('how you act and appear; the body and immediate style of life.', 'आप कैसे काम करते और दिखते हैं; शरीर और जीवन की तात्कालिक शैली।'))}</span></li>
          <li><span class="dot teal"></span><span><strong>${esc(T('Moon', 'चंद्र'))}:</strong> ${esc(T('how you feel, nurture and respond emotionally; mental habits.', 'आप कैसे महसूस करते, पालते और भावनात्मक प्रतिक्रिया देते हैं; मानसिक आदतें।'))}</span></li>
          <li><span class="dot yellow"></span><span><strong>${esc(T('Sun', 'सूर्य'))}:</strong> ${esc(T('your purpose, confidence and the direction of inner growth.', 'आपका उद्देश्य, आत्मविश्वास और आंतरिक विकास की दिशा।'))}</span></li>
        </ul>
        <p class="small-note">${esc(T('The Moon sign is the basis for Nakshatra and Vimshottari dasha; the Ascendant is the basis for houses. Check the Nakshatra report for birth-star details.', 'चंद्र राशि नक्षत्र और विंशोत्तरी दशा का आधार है; लग्न भावों का आधार है। जन्म नक्षत्र विवरण के लिए नक्षत्र रिपोर्ट देखें।'))}</p>
      </section>
    </div>
    ${aiBlock('ascendant', { title: T('AI Ascendant Reading', 'AI लग्न विश्लेषण'), btnText: T('Read my Ascendant report', 'मेरी लग्न रिपोर्ट पढ़ें'), hint: T('Personality, strengths and life direction from Lagna, Moon and Sun.', 'लग्न, चंद्र और सूर्य से व्यक्तित्व, शक्तियाँ और जीवन दिशा।') })}
    `;
  }
};
function SIGN_LORD_KEY(signIndex) {
  return ['mars', 'venus', 'mercury', 'moon', 'sun', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'saturn', 'jupiter'][signIndex];
}

// ---------- Nakshatra ----------
export const nakshatra = {
  async render(ctx) {
    const d = await ctx.ensureData();
    const { chart: c, transits: tr, profile: p } = d;
    const r = computeNakshatraReport(c);
    ctx.setReadingContext('nakshatra', {
      mode: 'nakshatra', focus: T('Explain my Janma Nakshatra, its pada, lord, deity, gana, yoni and nadi and what they mean for me.', 'मेरा जन्म नक्षत्र, उसका पद, स्वामी, देवता, गण, योनि और नाड़ी और उनका मेरे लिए अर्थ बताइए।'),
      context: buildReadingContext(c, { nakshatra: { summary: r.summary }, transits: tr })
    });
    return `
    ${head(`${p.name} · Nakshatra`, `${p.name} · नक्षत्र`, 'Nakshatra', 'नक्षत्र', 'Know about your Nakshatra — birth star, pada, deity, gana, yoni and nadi.', 'अपना नक्षत्र जानें — जन्म तारा, पद, देवता, गण, योनि और नाड़ी।')}
    <section class="card report-hero lav">
      <div class="report-hero-copy">
        <span class="eyebrow dark">${esc(T('Janma Nakshatra', 'जन्म नक्षत्र'))}</span>
        <h2>${esc(L(r.nak.en, r.nak.hi))} · ${esc(T('Pada', 'पद'))} ${r.pada}</h2>
        <p>${esc(L(r.extra.themeEn, r.extra.themeHi))}.</p>
        <div class="chip-row">
          <span class="chip yellow">${esc(T('Moon sign', 'चंद्र राशि'))} ${esc(L(r.moonSignName.en, r.moonSignName.hi))}</span>
          <span class="chip teal">${esc(T('Lord', 'स्वामी'))} ${esc(L(PLANET_NAMES[r.lordKey].en, PLANET_NAMES[r.lordKey].hi))}</span>
          <span class="chip lav">${esc(T('Deity', 'देवता'))} ${esc(L(r.extra.deity, r.extra.deityHi))}</span>
          <span class="chip pink">${esc(T('Symbol', 'प्रतीक'))} ${esc(L(r.extra.symbol, r.extra.symbolHi))}</span>
        </div>
      </div>
      <div class="mini-mars"><span>✦</span><strong>${esc(L(r.nak.en, r.nak.hi))}</strong><small>${esc(L(r.extra.deity, r.extra.deityHi))}</small></div>
    </section>
    <section class="card">
      <div class="card-head"><div><span class="eyebrow dark">${esc(T('Birth star attributes', 'जन्म नक्षत्र गुण'))}</span><h3>${esc(T('Classical classifications', 'शास्त्रीय वर्गीकरण'))}</h3></div><span class="pill ${r.gana === 'Deva' ? 'mint' : r.gana === 'Manushya' ? 'yellow' : 'coral'}">${esc(r.gana)}</span></div>
      <div class="info-grid">
        <div class="info-card"><span class="stat-label">${esc(T('Gana', 'गण'))}</span><strong>${esc(r.gana)}</strong><p>${esc(r.gana === 'Deva' ? T('gentle, idealistic, service-oriented', 'सौम्य, आदर्शवादी, सेवाभावी') : r.gana === 'Manushya' ? T('balanced, practical, relationship-oriented', 'संतुलित, व्यावहारिक, संबंध-प्रिय') : T('intense, determined, protective', 'तीव्र, दृढ़, रक्षात्मक'))}</p></div>
        <div class="info-card"><span class="stat-label">${esc(T('Yoni', 'योनि'))}</span><strong>${esc(r.yoni)}</strong><p>${esc(T('instinct and compatibility archetype', 'सहज वृत्ति और अनुकूलता का प्रतीक'))}</p></div>
        <div class="info-card"><span class="stat-label">${esc(T('Nadi', 'नाड़ी'))}</span><strong>${esc(r.nadi)}</strong><p>${esc(T('constitution and matching channel', 'शारीरिक प्रकृति और मिलान का सूत्र'))}</p></div>
        <div class="info-card"><span class="stat-label">${esc(T('Varna', 'वर्ण'))}</span><strong>${esc(r.varna)}</strong><p>${esc(T('from Moon sign', 'चंद्र राशि से'))}</p></div>
      </div>
      <div class="report-kv">
        <div><span>${esc(T('Deity', 'देवता'))}</span><strong>${esc(L(r.extra.deity, r.extra.deityHi))}</strong></div>
        <div><span>${esc(T('Symbol', 'प्रतीक'))}</span><strong>${esc(L(r.extra.symbol, r.extra.symbolHi))}</strong></div>
        <div><span>${esc(T('Nakshatra lord', 'नक्षत्र स्वामी'))}</span><strong>${esc(L(PLANET_NAMES[r.lordKey].en, PLANET_NAMES[r.lordKey].hi))}</strong></div>
        <div><span>${esc(T('Moon degree', 'चंद्र अंश'))}</span><strong>${esc(r.moon.dms)} ${esc(L(r.moonSignName.en, r.moonSignName.hi))}</strong></div>
      </div>
    </section>
    <section class="card table-card">
      <div class="card-head"><div><span class="eyebrow dark">${esc(T('Four padas', 'चार पद'))}</span><h3>${esc(T('Navamsa sign for each pada', 'प्रत्येक पद की नवांश राशि'))}</h3></div><span class="pill coral">${esc(T('Active pada', 'सक्रिय पद'))}: ${r.pada}</span></div>
      <div class="table-wrap">
        <table class="data-table compact">
          <thead><tr><th>${esc(T('Pada', 'पद'))}</th><th>${esc(T('Navamsa sign', 'नवांश राशि'))}</th><th>${esc(T('Navamsa lord', 'नवांश स्वामी'))}</th><th>${esc(T('Span', 'अंतराल'))}</th></tr></thead>
          <tbody>
            ${r.padaSigns.map((x) => `<tr class="${x.pada === r.pada ? 'active-row' : ''}">
              <td><strong>${x.pada}</strong> ${x.pada === r.pada ? `<span class="pill coral">${esc(T('Your pada', 'आपका पद'))}</span>` : ''}</td>
              <td>${esc(L(x.signEn, x.signHi))}</td>
              <td>${esc(L(x.lord.en, x.lord.hi))}</td>
              <td>${esc(T('3°20′', '3°20′'))}</td>
            </tr>`).join('')}
          </tbody>
        </table>
      </div>
      <p class="small-note">${esc(T('Each nakshatra spans 13°20′ and has four padas of 3°20′. The Moon\'s pada at birth is used for finer Navamsa-based reading and name-syllable traditions.', 'प्रत्येक नक्षत्र 13°20′ का होता है और उसके चार पद 3°20′ के। जन्म के समय चंद्र का पद सूक्ष्म नवांश आधारित फल और नाम-अक्षर परंपरा में प्रयोग होता है।'))}</p>
    </section>
    <section class="stat-grid three">
      <article class="card report-pillar teal"><span class="eyebrow dark">${icon('moon')} ${esc(T('Moon nakshatra', 'चंद्र नक्षत्र'))}</span><h3>${esc(L(r.nak.en, r.nak.hi))} · ${esc(T('pada', 'पद'))} ${r.pada}</h3><p>${esc(T('Your Janma Nakshatra — the basis of Vimshottari dasha and daily transit sensitivity.', 'आपका जन्म नक्षत्र — विंशोत्तरी दशा और दैनिक गोचर संवेदनशीलता का आधार।'))}</p></article>
      <article class="card report-pillar yellow"><span class="eyebrow dark">${icon('panchang')} ${esc(T('Sun nakshatra', 'सूर्य नक्षत्र'))}</span><h3>${esc(L(r.sunNak.nak.en, r.sunNak.nak.hi))} · ${esc(T('pada', 'पद'))} ${r.sunNak.pada}</h3><p>${esc(T('Shows the inner purpose and the nakshatra through which the Sun shines.', 'आंतरिक उद्देश्य और वह नक्षत्र जिससे सूर्य चमकता है।'))}</p></article>
      <article class="card report-pillar coral"><span class="eyebrow dark">${icon('kundli')} ${esc(T('Lagna nakshatra', 'लग्न नक्षत्र'))}</span><h3>${esc(L(r.lagnaNak.nak.en, r.lagnaNak.nak.hi))} · ${esc(T('pada', 'पद'))} ${r.lagnaNak.pada}</h3><p>${esc(T('The Ascendant nakshatra adds nuance to your outer style and first impressions.', 'लग्न नक्षत्र आपकी बाहरी शैली और पहली छवि में सूक्ष्मता जोड़ता है।'))}</p></article>
    </section>
    ${aiBlock('nakshatra', { title: T('AI Nakshatra Reading', 'AI नक्षत्र विश्लेषण'), btnText: T('Read my Nakshatra report', 'मेरी नक्षत्र रिपोर्ट पढ़ें'), hint: T('Your birth star, pada, deity and classical attributes in simple language.', 'आपका जन्म नक्षत्र, पद, देवता और शास्त्रीय गुण सरल भाषा में।') })}
    `;
  }
};

// ---------- Gemstones ----------
export const gemstones = {
  async render(ctx) {
    const d = await ctx.ensureData();
    const { chart: c, transits: tr, profile: p } = d;
    const r = computeGemstoneReport(c);
    ctx.setReadingContext('gemstones', {
      mode: 'gemstones', focus: T('Tell me which gemstone suits my chart, why, how to wear it and which stones to avoid.', 'मेरी कुंडली के लिए कौन सा रत्न उपयुक्त है, क्यों, कैसे धारण करें और किन रत्नों से बचें?'),
      context: buildReadingContext(c, { gemstones: { summary: r.summary }, transits: tr })
    });
    const pr = r.primary;
    const sec = r.secondary;
    const gemCard = (g, tagEn, tagHi, cls) => `<section class="card gem-card ${cls}">
      <span class="eyebrow dark">${esc(T(tagEn, tagHi))}</span>
      <h3>${esc(L(g.gem.gemEn, g.gem.gemHi))}</h3>
      <p>${esc(T('For', 'लिए'))} ${esc(pname(g.key))} · ${esc(L(g.planet.en, g.planet.hi))} · ${esc(T('house', 'भाव'))} ${g.house} · ${esc(L(g.dignityEn, g.dignityHi))} · ${esc(T('power', 'बल'))} ${g.power}/100</p>
      <div class="report-kv">
        <div><span>${esc(T('Metal', 'धातु'))}</span><strong>${esc(L(g.gem.metalEn, g.gem.metalHi))}</strong></div>
        <div><span>${esc(T('Finger', 'अंगुली'))}</span><strong>${esc(L(g.gem.fingerEn, g.gem.fingerHi))}</strong></div>
        <div><span>${esc(T('Day', 'दिन'))}</span><strong>${esc(L(g.gem.dayEn, g.gem.dayHi))}</strong></div>
        <div><span>${esc(T('Mantra', 'मंत्र'))}</span><strong>${esc(g.gem.mantra)}</strong></div>
      </div>
    </section>`;
    return `
    ${head(`${p.name} · Gemstones`, `${p.name} · रत्न`, 'Gemstones Report', 'रत्न रिपोर्ट', 'Which gemstone will suit you? Which gem should you wear? How to wear it?', 'आपके लिए कौन सा रत्न उपयुक्त है? कौन सा धारण करें? कैसे धारण करें?')}
    <div class="two-col gem-top">
      ${pr ? gemCard(pr, 'Primary life stone', 'मुख्य जीवन रत्न', 'mint') : ''}
      ${sec ? gemCard(sec, 'Secondary / lucky stone', 'सहायक / भाग्य रत्न', 'yellow') : ''}
    </div>
    <section class="card mini-info teal">
      <span class="eyebrow dark">${esc(T('How the recommendation is made', 'सुझाव कैसे बनता है'))}</span>
      <h3>${esc(T('Lagna lord first, then 5th, 9th and 10th lords', 'पहले लग्नेश, फिर 5ठे, 9वें और 10वें भाव के स्वामी'))}</h3>
      <p>${esc(T('Your Lagna is', 'आपका लग्न है'))} ${esc(L(c.asc.signEn, c.asc.signHi))}, ${esc(T('so the life stone comes from its lord', 'इसलिए जीवन रत्न उसके स्वामी से आता है'))} ${esc(pname(['mars', 'venus', 'mercury', 'moon', 'sun', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'saturn', 'jupiter'][c.ascSign]))}. ${esc(T('The 9th lord gives the lucky stone and the 10th lord gives the career stone. A stone for a planet owning 6th, 8th or 12th houses is flagged as "avoid unless prescribed".', '9वाँ स्वामी भाग्य रत्न और 10वाँ स्वामी करियर रत्न देता है। 6ठे, 8वें या 12वें भाव का स्वामी ग्रह का रत्न "योग्य ज्योतिषी की सलाह के बिना न लें" चिह्नित होता है।'))}</p>
    </section>
    <section class="card table-card">
      <div class="card-head"><div><span class="eyebrow dark">${esc(T('All nine gemstones', 'सभी नौ रत्न'))}</span><h3>${esc(T('Suitability for your chart', 'आपकी कुंडली के लिए उपयुक्तता'))}</h3></div></div>
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>${esc(T('Planet', 'ग्रह'))}</th><th>${esc(T('Gemstone', 'रत्न'))}</th><th>${esc(T('Owns houses', 'भाव स्वामी'))}</th><th>${esc(T('Placement', 'स्थिति'))}</th><th>${esc(T('Suitability', 'उपयुक्तता'))}</th></tr></thead>
          <tbody>
            ${r.all.map((x) => `<tr>
              <td><span class="planet-dot" style="background:${esc(c.byKey[x.key]?.color || '#FFD84D')}"></span><strong>${esc(L(x.planet.en, x.planet.hi))}</strong></td>
              <td>${esc(L(x.gem.gemEn, x.gem.gemHi))}</td>
              <td>${x.housesOwned.length ? x.housesOwned.join(', ') : '—'}</td>
              <td>${esc(L(x.signEn, x.signHi))} · ${esc(T('house', 'भाव'))} ${x.house} · ${x.power}/100</td>
              <td><span class="pill ${x.cls}">${esc(L(x.verdict, x.verdictHi))}</span></td>
            </tr>`).join('')}
          </tbody>
        </table>
      </div>
    </section>
    <section class="card disclaimer-card">
      <span class="eyebrow dark">${icon('alert')} ${esc(T('Important', 'महत्वपूर्ण'))}</span>
      <p>${esc(T('Gemstone astrology is a traditional belief system, not a scientific or medical treatment. Recommendations here use classical functional-lord rules only; different schools may differ. Never wear Blue Sapphire, Hessonite or Cat\'s Eye without testing and a qualified jyotishi\'s guidance. Gemstones do not replace medical care, therapy, legal or financial advice.', 'रत्न ज्योतिष एक पारंपरिक आस्था प्रणाली है, वैज्ञानिक या चिकित्सकीय उपचार नहीं। यहाँ केवल शास्त्रीय कार्यात्मक स्वामी नियम प्रयुक्त हैं; अलग परंपराएँ भिन्न हो सकती हैं। नीलम, गोमेद या लहसुनिया बिना परीक्षण और योग्य ज्योतिषी की सलाह के कभी न धारण करें। रत्न चिकित्सा, थेरेपी, कानूनी या वित्तीय सलाह का विकल्प नहीं हैं।'))}</p>
    </section>
    ${aiBlock('gemstones', { title: T('AI Gemstone Guidance', 'AI रत्न मार्गदर्शन'), btnText: T('Read my gemstone report', 'मेरी रत्न रिपोर्ट पढ़ें'), hint: T('Life stone, lucky stone and stones to avoid, with clear reasoning.', 'जीवन रत्न, भाग्य रत्न और किनसे बचें, स्पष्ट कारण के साथ।') })}
    `;
  }
};
