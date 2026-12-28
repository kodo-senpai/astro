// Super-detailed Vedic numerology chart view: core numbers, all 6 graphs, Lo Shu, cycles, letter breakdown, remedies.
import { esc, icon } from '../ui.js';
import { computeNumerology, NUM_INFO, reduceSingle, computeVedicGrid } from '../numerology.js';
import { buildReadingContext } from '../ephemeris.js';
import { aiBlock } from './dashboard.js';
import { T, localize } from '../i18n.js';
import { NUM_CHART_TABS, numChartHtml } from '../num-charts.js';

const PYTH = { a:1,j:1,s:1,b:2,k:2,t:2,c:3,l:3,u:3,d:4,m:4,v:4,e:5,n:5,w:5,f:6,o:6,x:6,g:7,p:7,y:7,h:8,q:8,z:8,i:9,r:9 };
const CHAL = { a:1,i:1,j:1,q:1,y:1,b:2,k:2,r:2,c:3,g:3,l:3,s:3,d:4,m:4,t:4,e:5,h:5,n:5,x:5,u:6,v:6,w:6,o:7,z:7,f:8,p:8 };
const VOWELS = new Set(['a','e','i','o','u']);
function lettersOnly(s){ return String(s||'').toLowerCase().replace(/[^a-z]/g,''); }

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
  const vgrid = computeVedicGrid(date);
  renderedNum = num;
  ctx.setReadingContext('numerology', { mode: 'numerology', focus: 'विस्तृत वैदिक अंक ज्योतिष चार्ट, ग्राफ़ और उपाय', context: buildReadingContext(d.chart, { numerology: num }) });

  const info = (n) => NUM_INFO[n] || NUM_INFO[reduceSingle(n)] || {};
  const letterRows = lettersOnly(name).split('').map((ch) => {
    return `<tr><td>${esc(ch.toUpperCase())}</td><td>${PYTH[ch] || 0}</td><td>${CHAL[ch] || 0}</td><td>${VOWELS.has(ch) ? T('Vowel', 'स्वर') : T('Consonant', 'व्यंजन')}</td></tr>`;
  }).join('');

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
      </ul>
    </article>`;
  }).join('');

  const missingHtml = num.missing.length
    ? num.missing.map((n) => `<div class="check-card"><span class="mini-label">${esc(T('Missing number', 'अनुपस्थित अंक'))} ${n}</span><strong>${esc(T('Remedy', 'उपाय'))}</strong><small>${esc(T('Strengthen this number with its planet: ' + (NUM_INFO[n]?.planet || ''), 'इस अंक को उसके ग्रह से मजबूत करें: ' + (NUM_INFO[n]?.planet || '')))}</small></div>`).join('')
    : `<div class="check-card"><span class="mini-label">${esc(T('Lo Shu', 'लो शू'))}</span><strong>${esc(T('All 1–9 present', 'सभी 1–9 उपस्थित'))}</strong><small>${esc(T('No missing number; strengthen your strongest planes.', 'कोई अनुपस्थित अंक नहीं; सबसे मजबूत तलों को और बल दें।'))}</small></div>`;

  return `
  <div class="view-head">
    <div>
      <p class="view-date">${esc(T('Vedic Numerology Chart', 'वैदिक अंक ज्योतिष चार्ट'))} · ${esc(name)} · ${esc(date)}</p>
      <h1 class="view-title">${esc(T('Your complete number chart', 'आपका पूरा अंक चार्ट'))} <span class="title-dot">.</span></h1>
      <p class="view-sub">${esc(T('Super-detailed Vedic numerology: every core number, all 6 graphs, Lo Shu grid, personal cycles, letter breakdown and remedies in one place.', 'सुपर-विस्तृत वैदिक अंक ज्योतिष: हर मुख्य अंक, सभी 6 ग्राफ़, लो शू ग्रिड, व्यक्तिगत चक्र, अक्षर विश्लेषण और उपाय — एक ही जगह।'))}</p>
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

  <section class="card num-charts-card" id="numCharts">
    <div class="card-head">
      <div><span class="eyebrow dark">${esc(T('Graphs', 'ग्राफ़'))}</span><h3>${esc(T('See your numbers from every angle', 'अपने अंकों को हर कोण से देखें'))}</h3></div>
      <span class="pill lav">${esc(T('6 chart options', '6 चार्ट विकल्प'))}</span>
    </div>
    <div class="num-chart-tabs" role="tablist">
      ${NUM_CHART_TABS.map((t) => `<button type="button" class="num-chart-tab ${t.key === chartMode ? 'active' : ''}" role="tab" aria-selected="${t.key === chartMode}" data-num-chart="${t.key}">${esc(T(t.en, t.hi))}</button>`).join('')}
    </div>
    <div id="numChartStage" class="num-chart-stage" role="tabpanel">${numChartHtml(num, chartMode)}</div>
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
        <div class="personal-box"><span>${esc(T('Year', 'वर्ष'))}</span><strong>${num.personalYear}</strong></div>
        <div class="personal-box"><span>${esc(T('Month', 'माह'))}</span><strong>${num.personalMonth}</strong></div>
        <div class="personal-box"><span>${esc(T('Day', 'दिन'))}</span><strong>${num.personalDay}</strong></div>
        <div class="personal-box"><span>${esc(T('Maturity', 'परिपक्वता'))}</span><strong>${num.maturity}</strong></div>
      </div>
    </section>
    <section class="card panic-card">
      <div class="card-head"><div><span class="eyebrow dark">${esc(T('Name balance', 'नाम संतुलन'))}</span><h3>${esc(T('Mulank and name number', 'मूलांक और नामांक'))}</h3></div><span class="pill ${num.nameBalance === 'अनुकूल' ? 'mint' : 'yellow'}">${esc(num.nameBalance)}</span></div>
      <div class="checks-grid">
        <div class="check-card"><span class="mini-label">${esc(T('Chaldean name number', 'कैल्डियन नामांक'))}</span><strong>${num.chaldean}</strong><small>${esc(T('Total', 'योग'))} ${num.chaldeanSum}</small></div>
        <div class="check-card"><span class="mini-label">${esc(T('Friendly numbers', 'अनुकूल अंक'))}</span><strong>${(num.friendly || []).join(', ') || '—'}</strong></div>
        <div class="check-card"><span class="mini-label">${esc(T('Expression', 'अभिव्यक्ति'))}</span><strong>${num.expression}</strong></div>
        <div class="check-card"><span class="mini-label">${esc(T('Soul urge', 'सोल अर्ज'))}</span><strong>${num.soulUrge}</strong></div>
      </div>
    </section>
  </section>

  <section class="card panic-card">
    <div class="card-head"><div><span class="eyebrow dark">${esc(T('Letter breakdown', 'अक्षर विश्लेषण'))}</span><h3>${esc(T('Pythagorean and Chaldean values', 'पाइथागोरियन और कैल्डियन मान'))}</h3></div></div>
    <div class="table-wrap">
      <table class="num-letter-table">
        <thead><tr><th>${esc(T('Letter', 'अक्षर'))}</th><th>${esc(T('Pythagorean', 'पाइथागोरियन'))}</th><th>${esc(T('Chaldean', 'कैल्डियन'))}</th><th>${esc(T('Type', 'प्रकार'))}</th></tr></thead>
        <tbody>${letterRows || `<tr><td colspan="4">${esc(T('Add a Roman name to see the breakdown.', 'विश्लेषण के लिए रोमन नाम जोड़ें।'))}</td></tr>`}</tbody>
      </table>
    </div>
  </section>

  <section class="card panic-card">
    <div class="card-head"><div><span class="eyebrow dark">${esc(T('Number checks', 'अंक जाँच'))}</span><h3>${esc(T('Mobile, vehicle and house numbers', 'मोबाइल, वाहन और घर नंबर'))}</h3></div></div>
    <div class="checks-grid">
      ${num.checks.length ? num.checks.map((c) => `<div class="check-card"><span class="mini-label">${esc(c.label)} · ${esc(c.raw)}</span><strong>${c.number} <span class="pill ${c.compatible ? 'mint' : 'yellow'}">${c.compatible ? esc(T('Favourable', 'अनुकूल')) : esc(T('Neutral', 'तटस्थ'))}</span></strong><small>${esc(c.note)}</small></div>`).join('') : `<div class="check-card"><span class="mini-label">${esc(T('Numbers', 'नंबर'))}</span><strong>—</strong><small>${esc(T('Add numbers in the form below.', 'नीचे फॉर्म में नंबर जोड़ें।'))}</small></div>`}
    </div>
  </section>

  <section class="card panic-card">
    <div class="card-head"><div><span class="eyebrow dark">${esc(T('Change inputs', 'इनपुट बदलें'))}</span><h3>${esc(T('Recalculate instantly', 'तुरंत फिर गिनें'))}</h3></div></div>
    <form id="numForm" class="form-grid num-form" autocomplete="off">
      <label class="field"><span>${esc(T('Full name (Roman letters)', 'पूरा नाम (रोमन अक्षर)'))}</span><input name="name" type="text" value="${esc(name)}" maxlength="80" placeholder="Aarav Sharma"></label>
      <label class="field"><span>${esc(T('Birth date', 'जन्म तिथि'))}</span><input name="date" type="date" value="${esc(date)}" required></label>
      <label class="field"><span>${esc(T('Mobile (optional)', 'मोबाइल (वैकल्पिक)'))}</span><input name="phone" type="tel" value="${esc(extra.phone)}" maxlength="20"></label>
      <label class="field"><span>${esc(T('Vehicle (optional)', 'वाहन (वैकल्पिक)'))}</span><input name="vehicle" type="text" value="${esc(extra.vehicle)}" maxlength="20"></label>
      <label class="field"><span>${esc(T('House (optional)', 'घर (वैकल्पिक)'))}</span><input name="house" type="text" value="${esc(extra.house)}" maxlength="12"></label>
      <div class="form-action"><button class="btn primary" type="submit">${icon('refresh')} ${esc(T('Recalculate', 'फिर गिनें'))}</button></div>
    </form>
  </section>

  ${aiBlock('numerology', { title: T('AI Vedic numerology reading', 'AI वैदिक अंक ज्योतिष विश्लेषण'), btnText: T('Read your number chart', 'अंक चार्ट पढ़ें'), hint: T('Core numbers, Lo Shu, cycles and remedies together.', 'मुख्य अंक, लो शू, चक्र और उपाय — सब एक साथ।') })}
  `;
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
