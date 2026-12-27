// Numerology view: Mulank, Bhagyank, Pythagorean core, Chaldean, Lo Shu, personal year, number checks.
import { esc, icon } from '../ui.js';
import { computeNumerology, NUM_CORE_HELP } from '../numerology.js';
import { buildReadingContext } from '../ephemeris.js';
import { aiBlock } from './dashboard.js';
import { T, localize } from '../i18n.js';
import { NUM_CHART_TABS, numChartHtml } from '../num-charts.js';

let extra = { name: '', date: '', phone: '', vehicle: '', house: '' };
let boundProfileId = '';
let chartMode = 'bars';
let renderedNum = null;

export async function render(ctx) {
  const d = await ctx.ensureData();
  const p = d.profile;
  if (boundProfileId !== p.id) {
    boundProfileId = p.id;
    extra = { name: p.name || '', date: p.date, phone: '', vehicle: '', house: '' };
  }
  const name = extra.name || p.name || 'User';
  const date = extra.date || p.date;
  const num = computeNumerology({ name, date, phone: extra.phone, vehicle: extra.vehicle, house: extra.house });
  renderedNum = num;
  ctx.setReadingContext('numerology', {
    mode: 'numerology',
    focus: 'मेरा अंक ज्योतिष प्रोफ़ाइल, इस वर्ष की ऊर्जा और नाम/नंबरों के लिए व्यावहारिक सुझाव क्या हैं?',
    context: buildReadingContext(d.chart, { numerology: num })
  });
  const info = num.core;
  const [driver, conductor, life, chal] = [info[0], info[1], info[2], info[7]];

  return `
  <div class="view-head">
    <div>
      <p class="view-date">अंक ज्योतिष · ${esc(name)} · ${esc(date)}</p>
      <h1 class="view-title">आपके नाम का गणित <span class="title-dot">।</span></h1>
      <p class="view-sub">${esc(localize(NUM_CORE_HELP))} ${T('Moolank, Bhagyank, Life Path and Lo Shu Grid — all from the same birth date.', 'एक ही जन्म तिथि से मूलांक, भाग्यांक, लाइफ पाथ और लो शू ग्रिड — सब साथ में।')}</p>
    </div>
  </div>

  <section class="num-hero-grid">
    ${[driver, conductor, life, chal].map((it, i) => `<article class="num-hero-card card ${['coral', 'teal', 'yellow', 'lav'][i]}">
      <span class="eyebrow dark">${esc(it.label)}</span>
      <div class="num-big">${it.value}</div>
      <h3>${esc(localize(it.info.title))}</h3>
      <p>${esc(localize(it.info.planet))} · ${esc(localize(it.info.traits).split(',')[0])}</p>
    </article>`).join('')}
  </section>

  <section class="card num-charts-card" id="numCharts">
    <div class="card-head">
      <div><span class="eyebrow dark">${esc(T('Graphs', 'ग्राफ़'))}</span><h3>${esc(T('See your numbers from every angle', 'अपने अंकों को हर कोण से देखें'))}</h3></div>
      <span class="pill lav">${esc(T('6 chart options', '6 चार्ट विकल्प'))}</span>
    </div>
    <p class="small-note">${esc(T('Choose a chart type. Every graph is drawn live from the same numbers above — bars for core numbers, radar for planes, donut for name harmony, a 9-year line, the Lo Shu heat grid and plane bars.', 'चार्ट प्रकार चुनें। हर ग्राफ़ ऊपर के उन्हीं अंकों से तुरंत बनता है — मुख्य अंकों के बार, तलों का रेडार, नाम तालमेल का डोनट, 9-वर्ष रेखा, लो शू हीट ग्रिड और तल बार।'))}</p>
    <div class="num-chart-tabs" role="tablist" aria-label="${esc(T('Numerology graph options', 'अंक ज्योतिष ग्राफ़ विकल्प'))}">
      ${NUM_CHART_TABS.map((t) => `<button type="button" class="num-chart-tab ${t.key === chartMode ? 'active' : ''}" role="tab" aria-selected="${t.key === chartMode}" data-num-chart="${t.key}">${esc(T(t.en, t.hi))}</button>`).join('')}
    </div>
    <div id="numChartStage" class="num-chart-stage" role="tabpanel">${numChartHtml(num, chartMode)}</div>
  </section>

  <div class="two-col">
    <section class="card panic-card">
      <div class="card-head"><div><span class="eyebrow dark">लो शू ग्रिड</span><h3>जन्म तिथि के अंकों का घर</h3></div><span class="chip plain">1–9</span></div>
      <div class="loshu-wrap">
        <div class="loshu-grid">
          ${num.loShuRows.flat().map((n) => `<div class="loshu-cell ${num.counts[n] ? 'has' : 'miss'}">
            <span class="loshu-num">${n}</span>
            <span class="loshu-count">${num.counts[n] ? '×'.repeat(Math.min(num.counts[n], 4)) : '—'}</span>
          </div>`).join('')}
        </div>
        <div class="loshu-side">
          <span class="mini-label">अनुपस्थित अंक</span>
          <div class="chip-row">${num.missing.length ? num.missing.map((n) => `<span class="chip pink">${n}</span>`).join('') : '<span class="chip mint">सभी अंक मौजूद</span>'}</div>
          <span class="mini-label">पूर्ण रेखाएँ</span>
          <div class="plane-list">
            ${num.planes.map((pl) => `<div class="plane ${pl.complete ? 'complete' : ''}"><span>${esc(pl.name)}</span><small>${pl.present}/3</small></div>`).join('')}
          </div>
        </div>
      </div>
      <p class="small-note">लो शू ग्रिड में अंकों की संख्या और खाली घर बताते हैं कि कौन-सी ऊर्जा स्वाभाविक रूप से मजबूत है और किस पर जागरूक प्रयास चाहिए।</p>
    </section>

    <section class="card panic-card">
      <div class="card-head"><div><span class="eyebrow dark">व्यक्तिगत वर्ष ${num.currentYear}</span><h3>इस साल की अंक ऊर्जा</h3></div><span class="chip yellow">Personal Year ${num.personalYear}</span></div>
      <div class="personal-grid">
        <div class="personal-box"><span>वर्ष</span><strong>${num.personalYear}</strong><small>${esc(NUM_INFO_SHORT(num.personalYear))}</small></div>
        <div class="personal-box"><span>माह</span><strong>${num.personalMonth}</strong><small>व्यक्तिगत माह अंक</small></div>
        <div class="personal-box"><span>दिन</span><strong>${num.personalDay}</strong><small>व्यक्तिगत दिन अंक</small></div>
        <div class="personal-box"><span>मैच्योरिटी</span><strong>${num.maturity}</strong><small>जीवन के उत्तरार्ध का स्वर</small></div>
      </div>
      <div class="core-list">
        ${info.map((it) => `<div class="core-row"><span class="core-num">${it.value}</span><div><strong>${esc(it.label)}</strong><small>${esc(it.note)}</small></div></div>`).join('')}
      </div>
    </section>
  </div>

  <section class="card panic-card">
    <div class="card-head"><div><span class="eyebrow dark">नाम और नंबर</span><h3>नामांक, मोबाइल, वाहन और घर</h3></div><span class="pill ${num.nameBalance === 'अनुकूल' ? 'mint' : 'yellow'}">नाम संतुलन: ${esc(num.nameBalance)}</span></div>
    <div class="checks-grid">
      <div class="check-card"><span class="mini-label">कैल्डियन नामांक</span><strong>${num.chaldean}</strong><small>कुल योग ${num.chaldeanSum} · ${esc(num.core.find((x) => x.key === 'chaldean')?.info.title || '')}</small></div>
      ${num.checks.length ? num.checks.map((c) => `<div class="check-card"><span class="mini-label">${esc(c.label)} · ${esc(c.raw)}</span><strong>${c.number} <span class="pill ${c.compatible ? 'mint' : 'yellow'}">${c.compatible ? 'अनुकूल' : 'तटस्थ'}</span></strong><small>${esc(c.note)}</small></div>`).join('') : '<div class="check-card"><span class="mini-label">मोबाइल / वाहन / घर</span><strong>—</strong><small>नीचे फॉर्म में नंबर जोड़कर उनका अनुकूलन जाँचें।</small></div>'}
    </div>
  </section>

  <section class="card panic-card">
    <div class="card-head"><div><span class="eyebrow dark">गणना बदलें</span><h3>नाम या नंबर बदलकर तुरंत देखें</h3></div></div>
    <form id="numForm" class="form-grid num-form" autocomplete="off">
      <label class="field"><span>पूरा नाम (अंग्रेज़ी अक्षरों में सटीक नामांक के लिए)</span><input name="name" type="text" value="${esc(name)}" maxlength="80" placeholder="Aarav Sharma"></label>
      <label class="field"><span>जन्म तिथि</span><input name="date" type="date" value="${esc(date)}" required></label>
      <label class="field"><span>मोबाइल नंबर (वैकल्पिक)</span><input name="phone" type="tel" value="${esc(extra.phone)}" maxlength="20" placeholder="9876543210"></label>
      <label class="field"><span>वाहन नंबर (वैकल्पिक)</span><input name="vehicle" type="text" value="${esc(extra.vehicle)}" maxlength="20" placeholder="DL 01 AB 1234"></label>
      <label class="field"><span>घर / फ्लैट नंबर (वैकल्पिक)</span><input name="house" type="text" value="${esc(extra.house)}" maxlength="12" placeholder="B-204"></label>
      <div class="form-action"><button class="btn primary" type="submit">${icon('refresh')} अंक फिर से गिनें</button></div>
    </form>
    <p class="small-note">नामांक अंग्रेज़ी वर्णमाला (A–Z) पर आधारित है। हिंदी नाम का फोनेटिक अंग्रेज़ी रूप लिखें, जैसे "आरव शर्मा" → "Aarav Sharma"।</p>
  </section>

  ${aiBlock('numerology', { title: 'AI अंक ज्योतिष विश्लेषण', btnText: 'अंकों का संदेश पढ़ें', hint: 'मूलांक, भाग्यांक, नामांक, लो शू और इस वर्ष की ऊर्जा — सब एक साथ।' })}
  `;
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

export function mount(ctx, root) {
  const tabs = [...root.querySelectorAll('[data-num-chart]')];
  tabs.forEach((tab) => tab.addEventListener('click', () => {
    chartMode = tab.dataset.numChart || 'bars';
    tabs.forEach((t) => {
      const on = t.dataset.numChart === chartMode;
      t.classList.toggle('active', on);
      t.setAttribute('aria-selected', String(on));
    });
    const stage = root.querySelector('#numChartStage');
    if (stage) stage.innerHTML = numChartHtml(renderedNum, chartMode);
  }));
  const form = root.querySelector('#numForm');
  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    extra = {
      name: String(fd.get('name') || '').trim(),
      date: String(fd.get('date') || '').trim(),
      phone: String(fd.get('phone') || '').trim(),
      vehicle: String(fd.get('vehicle') || '').trim(),
      house: String(fd.get('house') || '').trim()
    };
    ctx.rerender();
  });
}
