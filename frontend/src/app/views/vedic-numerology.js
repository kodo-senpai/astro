// Detailed Vedic numerology view: Mulank, Bhagyank, name number, Lo Shu, personal cycles.
import { esc, icon } from '../ui.js';
import { computeNumerology, NUM_INFO, reduceSingle, computeVedicGrid } from '../numerology.js';
import { buildReadingContext } from '../ephemeris.js';
import { aiBlock } from './dashboard.js';
import { T, localize } from '../i18n.js';

const MISSING_REMEDY = {
  1: { en: 'Strengthen self-confidence and leadership: greet the sunrise, keep a fixed morning routine, and chant "Om Suryaya Namah" 11 times on Sundays.', hi: 'आत्मविश्वास और नेतृत्व मजबूत करें: सूर्योदय का स्वागत करें, निश्चित सुबह की दिनचर्या रखें, रविवार को "ॐ सूर्याय नमः" 11 बार जपें।' },
  2: { en: 'Build emotional balance and patience: Monday moonlight meditation, silver or white clothing on Mondays, and "Om Somaya Namah".', hi: 'भावनात्मक संतुलन और धैर्य बनाएँ: सोमवार को चंद्र ध्यान, सफेद/चाँदी वस्त्र, और "ॐ सोमाय नमः" जप।' },
  3: { en: 'Nurture creativity and learning: yellow flowers or clothes on Thursdays, study one new skill weekly, and "Om Gurave Namah".', hi: 'रचनात्मकता और सीखना पोषित करें: गुरुवार को पीले फूल/वस्त्र, हर सप्ताह एक नया कौशल, और "ॐ गुरवे नमः" जप।' },
  4: { en: 'Add structure and discipline: organise your workspace, keep accounts, serve the needy on Saturdays, and chant "Om Shanicharaya Namah".', hi: 'संरचना और अनुशासन जोड़ें: कार्यस्थल व्यवस्थित रखें, हिसाब रखें, शनिवार को ज़रूरतमंदों की सेवा, और "ॐ शनिचराय नमः" जप।' },
  5: { en: 'Increase adaptability and clear communication: short walks, reading aloud, green plants at work, and "Om Budhaya Namah" on Wednesdays.', hi: 'अनुकूलन और स्पष्ट संवाद बढ़ाएँ: छोटी सैर, ज़ोर से पढ़ना, कार्यस्थल पर हरा पौधा, और बुधवार को "ॐ बुधाय नमः" जप।' },
  6: { en: 'Balance home and responsibility: help family members, keep the home clean and fragrant, and chant "Om Shukraya Namah" on Fridays.', hi: 'घर और ज़िम्मेदारी संतुलित रखें: परिवार की मदद, घर साफ और सुगंधित रखें, और शुक्रवार को "ॐ शुक्राय नमः" जप।' },
  7: { en: 'Deepen study and intuition: daily meditation, a quiet reading hour, and "Om Ketave Namah" on Mondays.', hi: 'अध्ययन और अंतर्ज्ञान गहरा करें: दैनिक ध्यान, एक शांत पठन घंटा, और सोमवार को "ॐ केतवे नमः" जप।' },
  8: { en: 'Build patience and ethical ambition: finish one task before starting another, avoid harsh speech, and chant "Om Shanicharaya Namah" on Saturdays.', hi: 'धैर्य और नैतिक महत्वाकांक्षा बनाएँ: एक काम पूरा करके दूसरा शुरू करें, कठोर वाणी से बचें, और शनिवार को "ॐ शनिचराय नमः" जप।' },
  9: { en: 'Channel energy and compassion: physical exercise, service to the needy, and "Om Angarakaya Namah" on Tuesdays.', hi: 'ऊर्जा और करुणा संतुलित रखें: शारीरिक व्यायाम, ज़रूरतमंदों की सेवा, और मंगलवार को "ॐ अंगारकाय नमः" जप।' }
};

const PLANET_GEM = { 1: 'Ruby (Manik)', 2: 'Pearl (Moti)', 3: 'Yellow Sapphire (Pukhraj)', 4: 'Hessonite (Gomed)', 5: 'Emerald (Panna)', 6: 'Diamond / White Sapphire', 7: "Cat's Eye (Lehsunia)", 8: 'Blue Sapphire (Neelam)', 9: 'Red Coral (Moonga)' };

export async function render(ctx) {
  const d = await ctx.ensureData();
  const p = d.profile;
  const name = p.name || 'User';
  const date = p.date;
  const num = computeNumerology({ name, date, phone: '', vehicle: '', house: '' });
  const vgrid = computeVedicGrid(date);
  ctx.setReadingContext('numerology', { mode: 'numerology', focus: 'वैदिक अंक ज्योतिष का विस्तृत विश्लेषण', context: buildReadingContext(d.chart, { numerology: num }) });

  const info = (n) => NUM_INFO[n] || NUM_INFO[reduceSingle(n)] || {};

  const coreCards = num.core.map((c) => {
    const n = reduceSingle(c.value);
    const i = info(n);
    return `<article class="card num-detail-card">
      <div class="card-head"><div><span class="eyebrow dark">${esc(c.label)}</span><h3>${esc(localize(i.title || ''))}</h3></div><div class="num-big small">${c.value}</div></div>
      <p class="small-note">${esc(i.traits ? localize(i.traits) : '')}</p>
      <ul class="num-detail-list">
        <li><strong>${esc(T('Planet', 'ग्रह'))}:</strong> ${esc(localize(i.planet || '—'))}</li>
        <li><strong>${esc(T('Watch', 'सावधानी'))}:</strong> ${esc(localize(i.watch || '—'))}</li>
        <li><strong>${esc(T('Lucky numbers', 'शुभ अंक'))}:</strong> ${(i.lucky || []).join(', ') || '—'}</li>
        <li><strong>${esc(T('Colour', 'रंग'))}:</strong> ${esc(localize(i.color || '—'))}</li>
        <li><strong>${esc(T('Day', 'दिन'))}:</strong> ${esc(localize(i.day || '—'))}</li>
        <li><strong>${esc(T('Gemstone', 'रत्न'))}:</strong> ${esc(PLANET_GEM[n] || '—')}</li>
      </ul>
    </article>`;
  }).join('');

  const missingHtml = num.missing.length
    ? num.missing.map((n) => `<div class="check-card"><span class="mini-label">${esc(T('Missing number', 'अनुपस्थित अंक'))} ${n}</span><strong>${esc(MISSING_REMEDY[n].en.split(':')[0])}</strong><small>${esc(T(MISSING_REMEDY[n].en, MISSING_REMEDY[n].hi))}</small></div>`).join('')
    : `<div class="check-card"><span class="mini-label">${esc(T('Lo Shu', 'लो शू'))}</span><strong>${esc(T('All 1–9 present', 'सभी 1–9 उपस्थित'))}</strong><small>${esc(T('No missing number remedy needed; focus on strengthening your strongest planes.', 'कोई अनुपस्थित अंक नहीं; अपने सबसे मजबूत तलों को और बल दें।'))}</small></div>`;

  return `
  <div class="view-head">
    <div>
      <p class="view-date">${esc(T('Vedic Numerology', 'वैदिक अंक ज्योतिष'))} · ${esc(name)} · ${esc(date)}</p>
      <h1 class="view-title">${esc(T('Your number blueprint', 'आपका अंक खाका'))} <span class="title-dot">.</span></h1>
      <p class="view-sub">${esc(T('Detailed Vedic numerology from birth date and name: Mulank, Bhagyank, name number, Lo Shu grid, personal cycles and remedies.', 'जन्म तिथि और नाम से विस्तृत वैदिक अंक ज्योतिष: मूलांक, भाग्यांक, नामांक, लो शू ग्रिड, व्यक्तिगत चक्र और उपाय।'))}</p>
    </div>
  </div>

  <section class="num-hero-grid">
    ${[
      { label: 'मूलांक', value: num.driver, sub: info(num.driver).title },
      { label: 'भाग्यांक', value: num.conductor, sub: info(num.conductor).title },
      { label: 'लाइफ पाथ', value: num.lifePath, sub: info(reduceSingle(num.lifePath)).title },
      { label: 'कैल्डियन नामांक', value: num.chaldean, sub: num.nameBalance }
    ].map((x, i) => `<article class="num-hero-card card ${['coral', 'teal', 'yellow', 'lav'][i]}">
      <span class="eyebrow dark">${esc(x.label)}</span>
      <div class="num-big">${x.value}</div>
      <h3>${esc(localize(x.sub || ''))}</h3>
    </article>`).join('')}
  </section>

  <section class="card panic-card">
    <div class="card-head"><div><span class="eyebrow dark">${esc(T('Core Vedic numbers', 'मुख्य वैदिक अंक'))}</span><h3>${esc(T('Detailed meaning of each number', 'हर अंक का विस्तृत अर्थ'))}</h3></div></div>
    <div class="num-detail-grid">${coreCards}</div>
  </section>

  <section class="card panic-card">
    <div class="card-head"><div><span class="eyebrow dark">${esc(T('Vedic grid', 'वैदिक ग्रिड'))}</span><h3>${esc(T('Planet-based 3×3 Vedic grid (3-1-9 / 6-7-5 / 2-8-4)', 'ग्रह-आधारित 3×3 वैदिक ग्रिड (3-1-9 / 6-7-5 / 2-8-4)'))}</h3></div><span class="chip plain">9 ${esc(T('seats', 'सीटें'))}</span></div>
    <div class="loshu-wrap">
      <div class="loshu-grid vedic-grid">
        ${vgrid.grid.flat().map((cell) => `<div class="loshu-cell ${cell.count ? 'has' : 'miss'}">
          <span class="loshu-num">${cell.num}</span>
          <span class="loshu-count">${cell.display === '—' ? '—' : cell.display}</span>
          <span class="vedic-planet">${esc(vgrid.planet[cell.num])}</span>
        </div>`).join('')}
      </div>
      <div class="loshu-side">
        <span class="mini-label">${esc(T('Present', 'उपस्थित'))}</span>
        <div class="chip-row">${vgrid.present.map((n) => `<span class="chip mint">${n}</span>`).join('') || '—'}</div>
        <span class="mini-label">${esc(T('Repeated', 'दोहराए'))}</span>
        <div class="chip-row">${vgrid.repeated.length ? vgrid.repeated.map((n) => `<span class="chip yellow">${n}×${vgrid.counts[n]}</span>`).join('') : '—'}</div>
        <span class="mini-label">${esc(T('Missing', 'अनुपस्थित'))}</span>
        <div class="chip-row">${vgrid.missing.length ? vgrid.missing.map((n) => `<span class="chip pink">${n}</span>`).join('') : '<span class="chip mint">' + esc(T('All present', 'सभी उपस्थित')) + '</span>'}</div>
        <span class="mini-label">${esc(T('Bhagyank added', 'भाग्यांक जोड़ा'))}</span>
        <div class="chip-row"><span class="chip lav">${vgrid.bhagyank}</span>${vgrid.mulankAdded ? `<span class="chip lav">${esc(T('Mulank', 'मूलांक'))} ${vgrid.mulank}</span>` : ''}</div>
      </div>
    </div>
    <div class="plane-list" style="margin-top:12px">
      ${vgrid.planes.map((pl) => `<div class="plane ${pl.complete ? 'complete' : ''}"><span>${esc(pl.name)}</span><small>${pl.present}/3</small></div>`).join('')}
    </div>
    <p class="small-note">${esc(T('Layout follows planets: 3 Jupiter, 1 Sun, 9 Mars; 6 Venus, 7 Ketu, 5 Mercury; 2 Moon, 8 Saturn, 4 Rahu. Birth date DD-MM-YY (last two year digits), zeros dropped; Bhagyank always added; Mulank added on compound days (11–19, 21–29, 31).', 'लेआउट ग्रहों के अनुसार: 3 गुरु, 1 सूर्य, 9 मंगल; 6 शुक्र, 7 केतु, 5 बुध; 2 चंद्र, 8 शनि, 4 राहु। जन्म तिथि DD-MM-YY (वर्ष के अंतिम दो अंक), शून्य हटाए; भाग्यांक हमेशा जोड़ा; मूलांक यौगिक दिनों (11–19, 21–29, 31) पर जोड़ा।'))}</p>
  </section>

  <section class="card panic-card">
    <div class="card-head"><div><span class="eyebrow dark">${esc(T('Lo Shu grid', 'लो शू ग्रिड'))}</span><h3>${esc(T('Present and missing energies', 'उपस्थित और अनुपस्थित ऊर्जाएँ'))}</h3></div><span class="chip plain">1–9</span></div>
    <div class="loshu-wrap">
      <div class="loshu-grid">
        ${num.loShuRows.flat().map((n) => `<div class="loshu-cell ${num.counts[n] ? 'has' : 'miss'}">
          <span class="loshu-num">${n}</span>
          <span class="loshu-count">${num.counts[n] ? '×'.repeat(Math.min(num.counts[n], 4)) : '—'}</span>
        </div>`).join('')}
      </div>
      <div class="loshu-side">
        <span class="mini-label">${esc(T('Missing numbers', 'अनुपस्थित अंक'))}</span>
        <div class="chip-row">${num.missing.length ? num.missing.map((n) => `<span class="chip pink">${n}</span>`).join('') : '<span class="chip mint">' + esc(T('All present', 'सभी उपस्थित')) + '</span>'}</div>
        <span class="mini-label">${esc(T('Complete planes', 'पूर्ण तल'))}</span>
        <div class="plane-list">${num.planes.map((pl) => `<div class="plane ${pl.complete ? 'complete' : ''}"><span>${esc(pl.name)}</span><small>${pl.present}/3</small></div>`).join('')}</div>
      </div>
    </div>
    <div class="checks-grid" style="margin-top:14px">${missingHtml}</div>
  </section>

  <section class="two-col">
    <section class="card panic-card">
      <div class="card-head"><div><span class="eyebrow dark">${esc(T('Personal cycles', 'व्यक्तिगत चक्र'))}</span><h3>${esc(T('This year and maturity', 'यह वर्ष और परिपक्वता'))}</h3></div><span class="chip yellow">${esc(T('Personal Year', 'व्यक्तिगत वर्ष'))} ${num.personalYear}</span></div>
      <div class="personal-grid">
        <div class="personal-box"><span>${esc(T('Year', 'वर्ष'))}</span><strong>${num.personalYear}</strong><small>${esc(NUM_INFO_SHORT(num.personalYear))}</small></div>
        <div class="personal-box"><span>${esc(T('Month', 'माह'))}</span><strong>${num.personalMonth}</strong><small>${esc(T('Personal month number', 'व्यक्तिगत माह अंक'))}</small></div>
        <div class="personal-box"><span>${esc(T('Day', 'दिन'))}</span><strong>${num.personalDay}</strong><small>${esc(T('Personal day number', 'व्यक्तिगत दिन अंक'))}</small></div>
        <div class="personal-box"><span>${esc(T('Maturity', 'परिपक्वता'))}</span><strong>${num.maturity}</strong><small>${esc(T('Tone of later life', 'जीवन के उत्तरार्ध का स्वर'))}</small></div>
      </div>
    </section>
    <section class="card panic-card">
      <div class="card-head"><div><span class="eyebrow dark">${esc(T('Name balance', 'नाम संतुलन'))}</span><h3>${esc(T('Mulank and name number', 'मूलांक और नामांक'))}</h3></div><span class="pill ${num.nameBalance === 'अनुकूल' ? 'mint' : 'yellow'}">${esc(num.nameBalance)}</span></div>
      <div class="checks-grid">
        <div class="check-card"><span class="mini-label">${esc(T('Chaldean name number', 'कैल्डियन नामांक'))}</span><strong>${num.chaldean}</strong><small>${esc(T('Total', 'योग'))} ${num.chaldeanSum}</small></div>
        <div class="check-card"><span class="mini-label">${esc(T('Friendly numbers', 'अनुकूल अंक'))}</span><strong>${(num.friendly || []).join(', ') || '—'}</strong><small>${esc(T('Favourable to your Mulank', 'आपके मूलांक के अनुकूल'))}</small></div>
        <div class="check-card"><span class="mini-label">${esc(T('Expression', 'अभिव्यक्ति'))}</span><strong>${num.expression}</strong><small>${esc(T('Destiny number', 'डेस्टिनी अंक'))}</small></div>
        <div class="check-card"><span class="mini-label">${esc(T('Soul urge', 'सोल अर्ज'))}</span><strong>${num.soulUrge}</strong><small>${esc(T('Inner desire', 'भीतर की चाह'))}</small></div>
      </div>
    </section>
  </section>

  <section class="card panic-card">
    <div class="card-head"><div><span class="eyebrow dark">${esc(T('Number checks', 'अंक जाँच'))}</span><h3>${esc(T('Mobile, vehicle and house numbers', 'मोबाइल, वाहन और घर नंबर'))}</h3></div></div>
    <div class="checks-grid">
      ${num.checks.length ? num.checks.map((c) => `<div class="check-card"><span class="mini-label">${esc(c.label)} · ${esc(c.raw)}</span><strong>${c.number} <span class="pill ${c.compatible ? 'mint' : 'yellow'}">${c.compatible ? esc(T('Favourable', 'अनुकूल')) : esc(T('Neutral', 'तटस्थ'))}</span></strong><small>${esc(c.note)}</small></div>`).join('') : `<div class="check-card"><span class="mini-label">${esc(T('Numbers', 'नंबर'))}</span><strong>—</strong><small>${esc(T('Add mobile, vehicle or house numbers in Numerology to check them.', 'जाँच के लिए Numerology में मोबाइल, वाहन या घर नंबर जोड़ें।'))}</small></div>`}
    </div>
  </section>

  ${aiBlock('numerology', { title: T('AI Vedic numerology reading', 'AI वैदिक अंक ज्योतिष विश्लेषण'), btnText: T('Read your number blueprint', 'अंक खाका पढ़ें'), hint: T('Mulank, Bhagyank, name number, Lo Shu and personal cycles together.', 'मूलांक, भाग्यांक, नामांक, लो शू और व्यक्तिगत चक्र — सब एक साथ।') })}
  `;
}

export function mount(ctx, root) {
  // no extra bindings
}

function NUM_INFO_SHORT(n) {
  const map = {
    1: 'नई शुरुआत, नेतृत्व और आत्मविश्वास का वर्ष।',
    2: 'धैर्य, साझेदारी और भावनात्मक संतुलन का वर्ष।',
    3: 'रचनात्मकता, अभिव्यक्ति और सामाजिक जुड़ाव का वर्ष।',
    4: 'मेहनत, अनुशासन और मजबूत नींव का वर्ष।',
    5: 'बदलाव, यात्रा, नए अवसर और लचीलेपन का वर्ष।',
    6: 'परिवार, जिम्मेदारी, सौंदर्य और सेवा का वर्ष।',
    7: 'चिंतन, अध्ययन, अंतर्ज्ञान और आत्म-खोज का वर्ष।',
    8: 'करियर, धन, नेतृत्व और परिणामों का वर्ष।',
    9: 'पूर्णता, विदाई, करुणा और नए चक्र की तैयारी का वर्ष।'
  };
  return map[n] || '';
}
