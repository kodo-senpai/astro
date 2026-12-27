// Transit-driven report views: Mangal Dosha, Sade Sati life, Kaal Sarp, Yearly forecast.
import { esc, icon } from '../ui.js';
import { buildReadingContext, formatDate } from '../ephemeris.js';
import { aiBlock } from './dashboard.js';
import { T } from '../i18n.js';
import {
  L, PLANET_NAMES, SIGN_TRAITS, computeManglikReport, computeKaalSarpReport,
  computeSadeSatiLife, computeYearlyForecast
} from '../reports.js';

function head(dateEn, dateHi, titleEn, titleHi, subEn, subHi) {
  return `<div class="view-head"><div>
    <p class="view-date">${esc(T(dateEn, dateHi))}</p>
    <h1 class="view-title">${esc(T(titleEn, titleHi))} <span class="title-dot">${T('.', ' ।')}</span></h1>
    <p class="view-sub">${esc(T(subEn, subHi))}</p>
  </div></div>`;
}
const pname = (k) => L(PLANET_NAMES[k].en, PLANET_NAMES[k].hi);
const toneCls = (tone) => (tone === 'good' ? 'mint' : tone === 'okay' ? 'yellow' : 'pink');

// ---------- Mangal Dosha ----------
export const mangal = {
  async render(ctx) {
    const d = await ctx.ensureData();
    const { chart: c, transits: tr, profile: p } = d;
    const r = computeManglikReport(c);
    ctx.setReadingContext('mangal', {
      mode: 'mangal', focus: T('Explain my Mangal Dosha status, the exact Mars houses, reducing factors and practical remedies without fear.', 'मेरा मांगलिक दोष, मंगल के भाव, अपवाद और व्यावहारिक उपाय बिना डर के समझाइए।'),
      context: buildReadingContext(c, { mangal: { summary: r.summary }, transits: tr })
    });
    const statusCls = r.statusKey === 'none' ? 'mint' : r.statusKey === 'partial' ? 'yellow' : 'coral';
    return `
    ${head(`${p.name} · Mangal Dosha`, `${p.name} · मांगलिक दोष`, 'Mangal Dosha', 'मांगलिक दोष', 'Do you have Mangal Dosha? What are the remedies and what is the real impact?', 'क्या आपको मांगलिक दोष है? उपाय क्या हैं और वास्तविक प्रभाव क्या है?')}
    <section class="card report-hero ${r.statusKey === 'none' ? 'teal' : 'coral'}">
      <div class="report-hero-copy">
        <span class="eyebrow dark">${esc(T('Mangal Dosha status', 'मांगलिक दोष स्थिति'))}</span>
        <h2>${esc(L(r.statusEn, r.statusHi))}</h2>
        <p>${esc(T('Mars is checked from Lagna, Moon and Venus in houses 1, 2, 4, 7, 8 and 12. Classical cancellation rules are applied before declaring a dosha.', 'मंगल को लग्न, चंद्र और शुक्र से भाव 1, 2, 4, 7, 8 और 12 में देखा जाता है। दोष कहने से पहले शास्त्रीय अपवाद नियम लागू किए जाते हैं।'))}</p>
        <div class="chip-row"><span class="pill ${statusCls}">${esc(T('Severity', 'गंभीरता'))}: ${r.severity}/3</span><span class="chip plain">${esc(T('Mars', 'मंगल'))}: ${esc(L(r.mars.signEn, r.mars.signHi))} · ${esc(T('house', 'भाव'))} ${r.mars.house}</span></div>
      </div>
      <div class="mini-mars"><span>♂</span><strong>${esc(L(r.mars.signEn, r.mars.signHi))}</strong><small>${esc(r.mars.dms)} · ${esc(L(r.mars.dignity.en, r.mars.dignity.hi))}</small></div>
    </section>
    <section class="stat-grid three">
      ${[
        { label: T('From Lagna', 'लग्न से'), house: r.fromLagna, flag: r.lagnaFlag },
        { label: T('From Moon', 'चंद्र से'), house: r.fromMoon, flag: r.moonFlag },
        { label: T('From Venus', 'शुक्र से'), house: r.fromVenus, flag: r.venusFlag }
      ].map((x) => `<article class="card report-pillar ${x.flag ? 'coral' : 'teal'}">
        <span class="eyebrow dark">${esc(x.label)}</span>
        <h3>${esc(T('House', 'भाव'))} ${x.house}</h3>
        <p>${esc(x.flag ? T('Mars is in a Manglik house from this reference.', 'इस संदर्भ से मंगल मांगलिक भाव में है।') : T('Mars is not in a Manglik house from this reference.', 'इस संदर्भ से मंगल मांगलिक भाव में नहीं है।'))}</p>
        <span class="pill ${x.flag ? 'coral' : 'mint'}">${esc(x.flag ? T('Flagged', 'चिह्नित') : T('Clear', 'स्पष्ट'))}</span>
      </article>`).join('')}
    </section>
    <div class="two-col">
      <section class="card">
        <div class="card-head"><div><span class="eyebrow dark">${esc(T('Reducing factors', 'कम करने वाले कारक'))}</span><h3>${esc(T('Classical cancellations', 'शास्त्रीय अपवाद'))}</h3></div><span class="pill ${r.cancellations.length ? 'mint' : 'plain'}">${r.cancellations.length}</span></div>
        ${r.cancellations.length ? `<ul class="report-list">${r.cancellations.map((x) => `<li><span class="dot mint"></span><span>${esc(L(x.en, x.hi))}</span></li>`).join('')}</ul>` : `<p class="small-note">${esc(T('No classical cancellation factor is present in this chart.', 'इस कुंडली में कोई शास्त्रीय अपवाद कारक नहीं है।'))}</p>`}
        <div class="report-kv">
          <div><span>${esc(T('Mars own/exalted', 'मंगल स्वराशि/उच्च'))}</span><strong>${esc(r.ownOrExalted ? T('Yes', 'हाँ') : T('No', 'नहीं'))}</strong></div>
          <div><span>${esc(T('Jupiter aspect/join', 'गुरु दृष्टि/युति'))}</span><strong>${esc(r.jupAspectsMars ? T('Yes', 'हाँ') : T('No', 'नहीं'))}</strong></div>
          <div><span>${esc(T('Manglik houses checked', 'जाँचे गए भाव'))}</span><strong>1, 2, 4, 7, 8, 12</strong></div>
        </div>
      </section>
      <section class="card">
        <div class="card-head"><div><span class="eyebrow dark">${esc(T('Simple remedies', 'सरल उपाय'))}</span><h3>${esc(T('Traditional and practical', 'पारंपरिक और व्यावहारिक'))}</h3></div></div>
        <ul class="report-list">${r.remedies.map((x) => `<li><span class="dot yellow"></span><span>${esc(L(x.en, x.hi))}</span></li>`).join('')}</ul>
      </section>
    </div>
    <section class="card disclaimer-card">
      <span class="eyebrow dark">${icon('alert')} ${esc(T('Balanced view', 'संतुलित दृष्टि'))}</span>
      <p>${esc(T('Mangal Dosha is a traditional compatibility factor, not a curse. Many astrologers give it weight only when other marriage factors also show stress. Match the complete charts of both people and never make a life decision from this one flag alone.', 'मांगलिक दोष एक पारंपरिक मिलान कारक है, कोई श्राप नहीं। कई ज्योतिषी इसे तभी महत्व देते हैं जब विवाह के अन्य कारक भी तनाव दिखाएँ। दोनों की पूरी कुंडली मिलाएँ और केवल इस एक संकेत से जीवन का निर्णय न लें।'))}</p>
      <div class="chip-row"><a class="chip teal" href="#/milan">${icon('milan')} ${esc(T('Open Kundli Milan', 'कुंडली मिलान खोलें'))}</a></div>
    </section>
    ${aiBlock('mangal', { title: T('AI Mangal Dosha Guidance', 'AI मांगलिक दोष मार्गदर्शन'), btnText: T('Read my Mangal Dosha report', 'मेरी मांगलिक रिपोर्ट पढ़ें'), hint: T('Exact Mars houses, cancellation factors and practical remedies without fear.', 'सटीक मंगल भाव, अपवाद कारक और बिना डर व्यावहारिक उपाय।') })}
    `;
  }
};

// ---------- Kaal Sarp ----------
export const kaalsarp = {
  async render(ctx) {
    const d = await ctx.ensureData();
    const { chart: c, transits: tr, profile: p } = d;
    const r = computeKaalSarpReport(c);
    ctx.setReadingContext('kaalsarp', {
      mode: 'kaalsarp', focus: T('Explain whether Kaal Sarp is formed in my chart, the exact planet sides and balanced remedies.', 'मेरी कुंडली में काल सर्प योग है या नहीं, ग्रहों की स्थिति और संतुलित उपाय बताइए।'),
      context: buildReadingContext(c, { kaalsarp: { summary: r.summary }, transits: tr })
    });
    return `
    ${head(`${p.name} · Kaal Sarp`, `${p.name} · काल सर्प`, 'Kalsarp Dosh / Yog', 'कालसर्प दोष / योग', 'Know about the formation, type and traditional view of Kaal Sarp in your chart.', 'आपकी कुंडली में कालसर्प की स्थिति, प्रकार और पारंपरिक दृष्टि जानें।')}
    <section class="card report-hero ${r.formed ? 'coral' : 'teal'}">
      <div class="report-hero-copy">
        <span class="eyebrow dark">${esc(T('Kaal Sarp check', 'कालसर्प जाँच'))}</span>
        <h2>${esc(r.formed ? T(`Kaal Sarp formed — ${r.typeEn}`, `कालसर्प योग — ${r.typeHi}`) : T('Kaal Sarp is not formed', 'कालसर्प योग नहीं बना है'))}</h2>
        <p>${esc(r.formed
          ? T(`All seven classical planets lie on one side of the Rahu–Ketu axis (${r.sideEn}). The type is ${r.typeEn}, based on Rahu in house ${r.rahu.house}.`, `सातों मुख्य ग्रह राहु–केतु अक्ष के एक ही ओर हैं (${r.sideHi})। राहु भाव ${r.rahu.house} में होने से प्रकार ${r.typeHi} है।`)
          : T(`Planets are present on both sides of the Rahu–Ketu axis (${r.onRahuSide} on one side, ${r.onKetuSide} on the other), so the single-hemisphere Kaal Sarp formation is not present.`, `ग्रह राहु–केतु अक्ष के दोनों ओर हैं (${r.onRahuSide} एक ओर, ${r.onKetuSide} दूसरी ओर), इसलिए एक-अर्ध कालसर्प योग नहीं बनता।`))}</p>
        <div class="chip-row">
          <span class="chip ${r.formed ? 'pink' : 'mint'}">${esc(T('Rahu', 'राहु'))}: ${esc(L(r.rahu.signEn, r.rahu.signHi))} · ${esc(T('house', 'भाव'))} ${r.rahu.house}</span>
          <span class="chip ${r.formed ? 'pink' : 'mint'}">${esc(T('Ketu', 'केतु'))}: ${esc(L(r.ketu.signEn, r.ketu.signHi))} · ${esc(T('house', 'भाव'))} ${r.ketu.house}</span>
          ${r.formed ? `<span class="chip yellow">${esc(T('Side', 'ओर'))}: ${esc(L(r.sideEn, r.sideHi))}</span>` : ''}
        </div>
      </div>
      <div class="mini-mars"><span>${r.formed ? '☊' : '✓'}</span><strong>${r.formed ? esc(L(r.typeEn, r.typeHi)) : esc(T('Clear', 'स्पष्ट'))}</strong><small>${esc(T('Rahu–Ketu axis', 'राहु–केतु अक्ष'))}</small></div>
    </section>
    <section class="card table-card">
      <div class="card-head"><div><span class="eyebrow dark">${esc(T('Exact positions', 'सटीक स्थितियाँ'))}</span><h3>${esc(T('Which side of the axis each planet sits', 'प्रत्येक ग्रह अक्ष के किस ओर है'))}</h3></div><span class="pill plain">${esc(T('Closest', 'निकटतम'))}: ${esc(pname(r.tightest.key))} · ${r.tightest.distAxis}°</span></div>
      <div class="table-wrap">
        <table class="data-table compact">
          <thead><tr><th>${esc(T('Planet', 'ग्रह'))}</th><th>${esc(T('Sign', 'राशि'))}</th><th>${esc(T('House', 'भाव'))}</th><th>${esc(T('Side of axis', 'अक्ष की ओर'))}</th><th>${esc(T('Distance from axis', 'अक्ष से दूरी'))}</th></tr></thead>
          <tbody>
            ${r.items.map((x) => `<tr>
              <td><strong>${esc(L(x.planet.en, x.planet.hi))}</strong></td>
              <td>${esc(L(x.signEn, x.signHi))} <small>${esc(x.deg)}</small></td>
              <td>${x.house}</td>
              <td><span class="pill ${x.side === 'rahuToKetu' ? 'lav' : 'yellow'}">${esc(x.side === 'rahuToKetu' ? T('Rahu → Ketu', 'राहु → केतु') : T('Ketu → Rahu', 'केतु → राहु'))}</span></td>
              <td class="num">${x.distAxis}°</td>
            </tr>`).join('')}
          </tbody>
        </table>
      </div>
      <p class="small-note">${esc(T('Earth is taken as the reference for "one side" using the shorter Rahu→Ketu arc. A planet very close to the axis is marked as tightest; in some traditions a very tight axis can behave like a partial formation even without all planets on one side.', 'एक ओर का संदर्भ पृथ्वी से राहु→केतु के छोटे चाप से लिया गया है। अक्ष के बहुत निकट ग्रह को निकटतम चिह्नित किया है; कुछ परंपराओं में अत्यंत निकट अक्ष को आंशिक योग माना जाता है।'))}</p>
    </section>
    <div class="two-col">
      <section class="card mini-info yellow">
        <span class="eyebrow dark">${esc(T('Traditional meaning', 'पारंपरिक अर्थ'))}</span>
        <h3>${esc(T('Effort, timing and inner growth', 'प्रयास, समय और आंतरिक विकास'))}</h3>
        <p>${esc(T('In modern popular astrology, Kaal Sarp is described as delayed results with a rise after persistent effort. It is a regional/modern concept and is not listed as a standalone dosha in classical Parashari texts. It never guarantees suffering; the whole chart, dasha and your actions matter far more.', 'आधुनिक लोकप्रिय ज्योतिष में कालसर्प को देरी के बाद निरंतर प्रयास से उन्नति के रूप में बताया जाता है। यह एक क्षेत्रीय/आधुनिक सिद्धांत है और शास्त्रीय पराशरी ग्रंथों में अलग दोष नहीं है। यह कष्ट की गारंटी नहीं है; पूरी कुंडली, दशा और आपके कर्म अधिक महत्व रखते हैं।'))}</p>
      </section>
      <section class="card">
        <div class="card-head"><div><span class="eyebrow dark">${esc(T('Simple remedies', 'सरल उपाय'))}</span><h3>${esc(T('Calm and steady practices', 'शांत और स्थिर अभ्यास'))}</h3></div></div>
        <ul class="report-list">${r.remedies.map((x) => `<li><span class="dot yellow"></span><span>${esc(L(x.en, x.hi))}</span></li>`).join('')}</ul>
      </section>
    </div>
    ${aiBlock('kaalsarp', { title: T('AI Kaal Sarp Guidance', 'AI कालसर्प मार्गदर्शन'), btnText: T('Read my Kaal Sarp report', 'मेरी कालसर्प रिपोर्ट पढ़ें'), hint: T('Formation, type and balanced, non-fearful guidance.', 'स्थिति, प्रकार और बिना डर संतुलित मार्गदर्शन।') })}
    `;
  }
};

// ---------- Sade Sati Life Report ----------
function fmtSpan(pair, tz) {
  if (!pair) return '—';
  return `${formatDate(pair.startMs, tz)} — ${formatDate(pair.endMs, tz)}`;
}
function remainingText(ms) {
  const days = Math.max(0, Math.round(ms / 86400000));
  const y = Math.floor(days / 365.2425), rem = days - Math.floor(y * 365.2425);
  const mo = Math.floor(rem / 30.44);
  return T(`${y > 0 ? y + ' year' + (y > 1 ? 's ' : ' ') : ''}${mo} month${mo === 1 ? '' : 's'} remaining`, `${y > 0 ? y + ' वर्ष ' : ''}${mo} माह शेष`);
}
export const sadesati = {
  async render(ctx) {
    const d = await ctx.ensureData();
    const { chart: c, transits: tr, profile: p } = d;
    const tz = p.place.tz;
    const r = await computeSadeSatiLife(c, Date.now());
    ctx.setReadingContext('sadesati', {
      mode: 'sadesati', focus: T('Explain my current or next Sade Sati phase, the whole-life timeline and practical, calm guidance.', 'मेरी वर्तमान या आगामी साढ़े साती दशा, पूरे जीवन की समयरेखा और शांत व्यावहारिक मार्गदर्शन बताइए।'),
      context: buildReadingContext(c, { sadesati: { summary: r.summary }, transits: tr })
    });
    const cur = r.current;
    const curSegRel = r.currentSaturnRel;
    const relLabel = curSegRel === 11 ? T('Rising (12th from Moon)', 'प्रथम चरण (चंद्र से 12वाँ)') : curSegRel === 0 ? T('Peak (over natal Moon)', 'शिखर (जन्म चंद्र पर)') : curSegRel === 1 ? T('Setting (2nd from Moon)', 'अंतिम चरण (चंद्र से 2रा)') : '';
    return `
    ${head(`${p.name} · Sade Sati`, `${p.name} · साढ़े साती`, 'Sade Sati Life Report', 'साढ़े साती जीवन रिपोर्ट', 'Know the impact of Shani Sade Sati for your whole life — exact periods, phases and guidance.', 'पूरे जीवन पर शनि साढ़े साती का प्रभाव जानें — सटीक कालखंड, चरण और मार्गदर्शन।')}
    <section class="card report-hero ${cur ? 'lav' : 'teal'}">
      <div class="report-hero-copy">
        <span class="eyebrow dark">${esc(T('Current status', 'वर्तमान स्थिति'))}</span>
        <h2>${esc(cur ? L(cur.phaseEn, cur.phaseHi) : T('Sade Sati is not active now', 'अभी साढ़े साती सक्रिय नहीं है'))}</h2>
        ${cur
          ? `<p>${esc(T('Current Sade Sati', 'वर्तमान साढ़े साती'))}: <strong>${esc(formatDate(cur.startMs, tz))} — ${esc(formatDate(cur.endMs, tz))}</strong> · ${esc(T('Age', 'आयु'))} ${cur.ageStart}–${cur.ageEnd} · ${esc(remainingText(cur.endMs - Date.now()))}</p>
             <div class="chip-row"><span class="chip lav">${esc(T('Saturn', 'शनि'))}: ${esc(relLabel)}</span><span class="chip plain">${esc(T('Moon sign', 'चंद्र राशि'))}: ${esc(L(c.moon.signEn, c.moon.signHi))}</span>${r.activePanoti ? `<span class="chip yellow">${esc(L(r.activePanoti.labelEn, r.activePanoti.labelHi))}</span>` : ''}</div>`
          : `<p>${esc(T('Saturn is not transiting the 12th, 1st or 2nd sign from your natal Moon right now.', 'शनि इस समय आपके जन्म चंद्र से 12वीं, 1ली या 2री राशि में नहीं हैं।'))} ${r.next ? `${esc(T('Next Sade Sati starts', 'अगली साढ़े साती शुरू'))}: <strong>${esc(formatDate(r.next.startMs, tz))}</strong> (${esc(T('age', 'आयु'))} ${r.next.ageStart}).` : ''} ${r.last ? `${esc(T('Last completed', 'पिछली समाप्त'))}: ${esc(formatDate(r.last.startMs, tz))} — ${esc(formatDate(r.last.endMs, tz))}.` : ''}</p>
             <div class="chip-row"><span class="chip plain">${esc(T('Moon sign', 'चंद्र राशि'))}: ${esc(L(c.moon.signEn, c.moon.signHi))}</span>${r.activePanoti ? `<span class="chip yellow">${esc(L(r.activePanoti.labelEn, r.activePanoti.labelHi))}</span>` : ''}</div>`}
      </div>
      <div class="mini-mars"><span>♄</span><strong>${esc(L(r.moonSign.en, r.moonSign.hi))}</strong><small>${esc(T('Natal Moon', 'जन्म चंद्र'))}</small></div>
    </section>

    <section class="card">
      <div class="card-head"><div><span class="eyebrow dark">${esc(T('Life timeline', 'जीवन समयरेखा'))}</span><h3>${esc(T('Every Sade Sati period in your computed life span', 'आपके परिकलित जीवन काल की सभी साढ़े साती अवधियाँ'))}</h3></div><span class="chip plain">${r.periods.length} ${esc(T('periods', 'अवधियाँ'))}</span></div>
      <div class="sade-timeline">
        ${r.periods.map((x, i) => `<article class="sade-period ${x.status} ${x.active ? 'active' : ''}">
          <header>
            <div><span class="eyebrow dark">${esc(T('Period', 'अवधि'))} ${i + 1} · ${esc(T('Age', 'आयु'))} ${x.ageStart}–${x.ageEnd}</span><h4>${esc(formatDate(x.startMs, tz))} — ${esc(formatDate(x.endMs, tz))}</h4></div>
            <span class="pill ${x.active ? 'coral' : x.status === 'past' ? 'plain' : 'mint'}">${esc(x.active ? T('Active now', 'अभी सक्रिय') : x.status === 'past' ? T('Completed', 'समाप्त') : T('Upcoming', 'आगामी'))}</span>
          </header>
          <div class="sade-phases">
            <div class="sade-phase ${x.phaseKey === 'rising' ? 'on' : ''}"><span class="dot lav"></span><strong>${esc(T('Rising', 'उदय'))}</strong><small>${esc(fmtSpan(x.rising, tz))}</small><em>${esc(T('12th from Moon', 'चंद्र से 12वाँ'))}</em></div>
            <div class="sade-phase ${x.phaseKey === 'peak' ? 'on' : ''}"><span class="dot coral"></span><strong>${esc(T('Peak', 'शिखर'))}</strong><small>${esc(fmtSpan(x.peak, tz))}</small><em>${esc(T('Over natal Moon', 'जन्म चंद्र पर'))}</em></div>
            <div class="sade-phase ${x.phaseKey === 'setting' ? 'on' : ''}"><span class="dot teal"></span><strong>${esc(T('Setting', 'अस्त'))}</strong><small>${esc(fmtSpan(x.setting, tz))}</small><em>${esc(T('2nd from Moon', 'चंद्र से 2रा'))}</em></div>
          </div>
        </article>`).join('')}
      </div>
      <p class="small-note">${esc(T('Calculated from Lahiri sidereal Saturn sign ingresses relative to your natal Moon, including retrograde re-entries, from 1920 to 2120. Dates are sign-entry boundaries (accurate to about a day); the Moon-sign basis is the classical Sade Sati definition.', 'जन्म चंद्र के सापेक्ष लाहिड़ी निरयण शनि की राशि-प्रवेश गणना से, वक्री पुनःप्रवेश सहित, 1920 से 2120 तक। तिथियाँ राशि-प्रवेश सीमाएँ हैं (लगभग एक दिन सटीक); चंद्र-राशि आधार शास्त्रीय साढ़े साती परिभाषा है।'))}</p>
    </section>

    <div class="two-col">
      <section class="card">
        <div class="card-head"><div><span class="eyebrow dark">${esc(T('Small Panoti', 'छोटी पनौती'))}</span><h3>${esc(T('Saturn in 4th or 8th from Moon', 'चंद्र से चौथे या आठवें भाव में शनि'))}</h3></div></div>
        ${r.activePanoti ? `<div class="mini-info yellow"><strong>${esc(L(r.activePanoti.labelEn, r.activePanoti.labelHi))}</strong><p>${esc(formatDate(r.activePanoti.startMs, tz))} — ${esc(formatDate(r.activePanoti.endMs, tz))}</p><p>${esc(T('Keep routines steady, avoid sudden financial or emotional decisions, and give extra time to rest.', 'दिनचर्या स्थिर रखें, अचानक आर्थिक या भावनात्मक निर्णयों से बचें और विश्राम को अतिरिक्त समय दें।'))}</p></div>`
          : `<p class="small-note">${esc(T('No small panoti (4th or 8th Saturn) is active at present.', 'अभी कोई छोटी पनौती (चौथा या आठवाँ शनि) सक्रिय नहीं है।'))}${r.nextPanoti ? ` ${esc(T('Next', 'अगली'))}: ${esc(L(r.nextPanoti.labelEn, r.nextPanoti.labelHi))} · ${esc(formatDate(r.nextPanoti.startMs, tz))} — ${esc(formatDate(r.nextPanoti.endMs, tz))}.` : ''}</p>`}
        ${r.panotiPeriods.filter((x) => !x.active).slice(0, 2).map((x) => `<div class="report-kv"><div><span>${esc(L(x.labelEn, x.labelHi))}</span><strong>${esc(formatDate(x.startMs, tz))} — ${esc(formatDate(x.endMs, tz))}</strong></div></div>`).join('')}
      </section>
      <section class="card">
        <div class="card-head"><div><span class="eyebrow dark">${esc(T('Phase-wise care', 'चरण-अनुसार देखभाल'))}</span><h3>${esc(T('What helps in each phase', 'हर चरण में क्या मदद करता है'))}</h3></div></div>
        <ul class="report-list">
          <li><span class="dot lav"></span><span><strong>${esc(T('Rising', 'उदय'))}:</strong> ${esc(T('Watch expenses and sleep; finish pending work and keep commitments light.', 'खर्च और नींद का ध्यान रखें; लंबित काम पूरे करें और प्रतिबद्धताएँ हल्की रखें।'))}</span></li>
          <li><span class="dot coral"></span><span><strong>${esc(T('Peak', 'शिखर'))}:</strong> ${esc(T('Protect health routine, take responsibility without overloading, and avoid ego clashes.', 'स्वास्थ्य दिनचर्या बचाएँ, बिना अति-भार लिए ज़िम्मेदारी निभाएँ और अहंकार की टकराहट से बचें।'))}</span></li>
          <li><span class="dot teal"></span><span><strong>${esc(T('Setting', 'अस्त'))}:</strong> ${esc(T('Be measured with money, family and speech; consolidate the lessons and gains.', 'धन, परिवार और वाणी में संयम रखें; सीख और लाभ को सुदृढ़ करें।'))}</span></li>
        </ul>
        <p class="small-note">${esc(T('Sade Sati is a maturing transit, not a punishment. Its actual effect depends on Saturn\'s house, aspects and strength in your birth chart and the running dasha.', 'साढ़े साती परिपक्वता देने वाला गोचर है, दंड नहीं। इसका वास्तविक प्रभाव जन्म कुंडली में शनि के भाव, दृष्टि व बल और चल रही दशा पर निर्भर करता है।'))}</p>
      </section>
    </div>
    ${aiBlock('sadesati', { title: T('AI Sade Sati Guidance', 'AI साढ़े साती मार्गदर्शन'), btnText: T('Read my Sade Sati report', 'मेरी साढ़े साती रिपोर्ट पढ़ें'), hint: T('Timeline, current phase and calm practical guidance.', 'समयरेखा, वर्तमान चरण और शांत व्यावहारिक मार्गदर्शन।') })}
    `;
  }
};

// ---------- Yearly forecast with phases and month-by-month predictions ----------
let selectedYear = null;
export const yearly = {
  async render(ctx) {
    const d = await ctx.ensureData();
    const { chart: c, transits: tr, dasha: da, profile: p } = d;
    const baseYear = Number(new Date().getFullYear());
    if (selectedYear == null) selectedYear = baseYear;
    const year = selectedYear;
    const tz = p.place.tz;
    const f = await computeYearlyForecast(c, year, tz, Date.now());
    const yearOptions = [baseYear, baseYear + 1, baseYear + 2];
    ctx.setReadingContext('yearly', {
      mode: 'yearly', focus: T(`Explain my ${year} yearly horoscope phase by phase with the most important months and practical priorities.`, `मेरा ${year} वार्षिक राशिफल चरण-दर-चरण, सबसे महत्वपूर्ण महीने और व्यावहारिक प्राथमिकताएँ बताइए।`),
      context: buildReadingContext(c, { yearly: { summary: f.summary }, transits: tr, dasha: da })
    });
    const now = new Date();
    const scoreCls = (s) => (s >= 6.6 ? 'mint' : s >= 5.2 ? 'yellow' : s >= 4 ? 'plain' : 'pink');
    return `
    ${head(`${p.name} · ${year} Personalised Horoscope`, `${p.name} · ${year} व्यक्तिगत वार्षिक राशिफल`, `${year} Personalized Horoscope`, `${year} व्यक्तिगत वार्षिक राशिफल`, 'Your annual horoscope in four phases, with month-by-month predictions from real transits and dasha.', 'चार चरणों में आपका वार्षिक राशिफल, वास्तविक गोचर और दशा से महीने-दर-महीने भविष्यफल।')}
    <section class="card report-hero lav">
      <div class="report-hero-copy">
        <span class="eyebrow dark">${esc(T('Annual overview', 'वार्षिक सार'))}</span>
        <h2>${esc(T('Year support index', 'वर्ष समर्थन सूचकांक'))} ${f.avgYear}/10</h2>
        <p>${esc(T('Muntha', 'मुंथा'))}: <strong>${esc(L(f.muntha.signEn, f.muntha.signHi))}</strong> (${esc(T('lord', 'स्वामी'))} ${esc(L(f.muntha.lordEn, f.muntha.lordHi))}, ${esc(T('house', 'भाव'))} ${f.muntha.houseFromLagna} ${esc(T('from Lagna', 'लग्न से'))}) · ${esc(T('Numerology personal year', 'अंक ज्योतिष व्यक्तिगत वर्ष'))}: <strong>${f.personalYear}</strong></p>
        <p>${esc(T('Running dasha at the start of the year', 'वर्ष के आरंभ में चल रही दशा'))}: <strong>${esc(L(f.months[0].dasha.mdEn, f.months[0].dasha.mdHi))} – ${esc(L(f.months[0].dasha.adEn, f.months[0].dasha.adHi))}</strong></p>
        <div class="year-switch" role="group" aria-label="${esc(T('Choose year', 'वर्ष चुनें'))}">
          ${yearOptions.map((y) => `<button type="button" class="year-btn ${y === year ? 'active' : ''}" data-year-btn="${y}" aria-pressed="${y === year}">${y}</button>`).join('')}
        </div>
      </div>
      <div class="r-score lav" style="--p:${Math.round(f.avgYear * 10)}"><div class="r-score-in"><strong>${f.avgYear}</strong><small>/10</small></div><span>${esc(T('Year index', 'वर्ष सूचकांक'))}</span></div>
    </section>

    <section class="phase-overview">
      ${f.phases.map((ph, i) => `<button type="button" class="card phase-mini" data-phase-jump="yearPhase${i + 1}">
        <span class="eyebrow dark">${esc(T('Phase', 'चरण'))} ${i + 1} · ${esc(L(ph.startMonthEn, ph.startMonthHi))}–${esc(L(ph.endMonthEn, ph.endMonthHi))}</span>
        <strong>${esc(L(ph.band.en, ph.band.hi))}</strong>
        <span class="pill ${scoreCls(ph.avgScore)}">${ph.avgScore}/10</span>
      </button>`).join('')}
    </section>

    ${f.phases.map((ph, i) => `
    <section class="card phase-card" id="yearPhase${i + 1}">
      <div class="card-head">
        <div><span class="eyebrow dark">${esc(T('Phase', 'चरण'))} ${i + 1} · ${esc(L(ph.startMonthEn, ph.startMonthHi))} — ${esc(L(ph.endMonthEn, ph.endMonthHi))} ${f.year}</span><h3>${esc(L(ph.band.en, ph.band.hi))}</h3></div>
        <span class="pill ${scoreCls(ph.avgScore)}">${esc(T('Avg', 'औसत'))} ${ph.avgScore}/10</span>
      </div>
      <p class="phase-summary">${esc(L(ph.summaryEn, ph.summaryHi))}</p>
      <div class="chip-row">
        <span class="chip mint">${icon('sparkles')} ${esc(T('Best month', 'श्रेष्ठ माह'))}: ${esc(L(ph.bestMonth.nameEn, ph.bestMonth.nameHi))} (${ph.bestMonth.score}/10)</span>
        <span class="chip pink">${esc(T('Care month', 'ध्यान माह'))}: ${esc(L(ph.watchMonth.nameEn, ph.watchMonth.nameHi))} (${ph.watchMonth.score}/10)</span>
        <span class="chip plain">${esc(T('Dasha', 'दशा'))}: ${esc(L(ph.dasha.mdEn, ph.dasha.mdHi))}–${esc(L(ph.dasha.adEn, ph.dasha.adHi))}</span>
      </div>
      <p class="phase-guidance"><strong>${esc(T('Phase focus', 'चरण फोकस'))}:</strong> ${esc(L(ph.guidanceEn, ph.guidanceHi))}</p>
      <div class="month-grid">
        ${ph.months.map((mm) => {
          const m = f.months[mm.m - 1];
          const isCurrent = year === now.getFullYear() && m.m === now.getMonth() + 1;
          return `<article class="month-card ${isCurrent ? 'current' : ''}" data-month="${m.m}">
            <header>
              <div><span class="month-kicker">${esc(T('Month', 'माह'))} ${m.m}${isCurrent ? ` · ${esc(T('Now', 'अभी'))}` : ''}</span><h4>${esc(L(m.nameEn, m.nameHi))}</h4></div>
              <span class="score-badge ${scoreCls(m.score)}">${m.score}<small>/10</small></span>
            </header>
            <div class="meter"><span style="width:${m.score * 10}%"></span></div>
            <p class="month-theme"><strong>${esc(T('Focus', 'फोकस'))}:</strong> ${esc(L(m.themeEn, m.themeHi))}</p>
            <div class="chip-row transit-chips">
              ${m.keyTransits.map((t) => `<span class="chip ${toneCls(t.tone)}" title="${esc(T('House from Lagna', 'लग्न से भाव'))}: ${t.houseLagna}">${esc(L(t.planet.en, t.planet.hi))} ${esc(L(t.signEn, t.signHi))} · H${t.houseMoon}</span>`).join('')}
            </div>
            <p class="month-text">${esc(L(m.textEn, m.textHi))}</p>
            <div class="month-dodont">
              <p><strong>${esc(T('Do', 'करें'))}:</strong> ${esc(L(m.doEn, m.doHi))}</p>
              <p><strong>${esc(T('Care', 'सावधानी'))}:</strong> ${esc(L(m.careEn, m.careHi))}</p>
            </div>
            <p class="small-note">${esc(T('Dasha', 'दशा'))}: ${esc(L(m.dasha.mdEn, m.dasha.mdHi))}–${esc(L(m.dasha.adEn, m.dasha.adHi))}${m.dasha.changed ? ` · ${esc(T('dasha changes this month', 'इस माह दशा बदलती है'))}` : ''}</p>
          </article>`;
        }).join('')}
      </div>
    </section>`).join('')}

    <section class="card disclaimer-card">
      <span class="eyebrow dark">${icon('panchang')} ${esc(T('How this forecast is calculated', 'यह भविष्यफल कैसे निकाला गया'))}</span>
      <p>${esc(T('Month readings use real Lahiri sidereal positions at 12:00 local time on the 15th of each month, whole-sign transits counted from your natal Moon, and the Vimshottari Mahadasha–Antardasha running that month. The monthly score applies classical gochar rules (Jupiter, Saturn, Rahu, Ketu, Sun, Mars, Venus, Mercury) plus the functional role of the dasha lords, with an extra load for Sade Sati. Phases are quarters of the year with their own averaged score and slow-planet theme. Values are traditional guidance — planets set themes and timing windows, not guaranteed events.', 'मासिक फल प्रत्येक माह की 15 तारीख को स्थानीय समय 12:00 बजे की वास्तविक लाहिड़ी निरयण स्थितियों, जन्म चंद्र से पूर्ण-राशि गोचर और उस माह चल रही विंशोत्तरी महादशा–अंतर्दशा से बनते हैं। मासिक अंक में शास्त्रीय गोचर नियम (गुरु, शनि, राहु, केतु, सूर्य, मंगल, शुक्र, बुध) और दशा स्वामियों की कार्यात्मक भूमिका जुड़ती है, साढ़े साती पर अतिरिक्त भार। चरण वर्ष के चार भाग हैं, हर चरण का औसत अंक और धीमे ग्रहों का विषय। मान पारंपरिक मार्गदर्शन हैं — ग्रह विषय और समय-खिड़की बताते हैं, निश्चित घटनाएँ नहीं।'))}</p>
      <p class="small-note">${esc(T('A slow planet can change sign inside a month; read the month as a window and check the exact transit date in Gochar for important decisions.', 'कोई धीमा ग्रह माह के भीतर राशि बदल सकता है; माह को समय-खिड़की मानें और महत्वपूर्ण निर्णय के लिए गोचर में सटीक तिथि देखें।'))}</p>
    </section>
    ${aiBlock('yearly', { title: T(`AI ${year} Yearly Reading`, `AI ${year} वार्षिक विश्लेषण`), btnText: T('Read my yearly forecast', 'मेरा वार्षिक राशिफल पढ़ें'), hint: T('Phase-wise guidance, important months and practical priorities for the year.', 'चरण-अनुसार मार्गदर्शन, महत्वपूर्ण महीने और वर्ष की व्यावहारिक प्राथमिकताएँ।') })}
    `;
  },
  mount(ctx, root) {
    root.querySelectorAll('[data-year-btn]').forEach((btn) => btn.addEventListener('click', () => {
      const y = Number(btn.dataset.yearBtn);
      if (Number.isFinite(y)) { selectedYear = y; ctx.rerender(); }
    }));
    root.querySelectorAll('[data-phase-jump]').forEach((btn) => btn.addEventListener('click', () => {
      const el = root.querySelector('#' + btn.dataset.phaseJump);
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }));
  }
};
