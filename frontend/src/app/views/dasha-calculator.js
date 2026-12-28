// Dedicated super-detailed dasha calculator and insight view.
import { esc, icon } from '../ui.js';
import { computeDasha, buildPratyantardashas, formatDate } from '../ephemeris.js';
import { buildReadingContext } from '../ephemeris.js';
import { aiBlock } from './dashboard.js';
import { T, localize } from '../i18n.js';
import { PLANET_NAMES } from '../reports.js';

const DASHA_INFO = {
  sun: { en: 'Sun', hi: 'सूर्य', themeEn: 'authority, father, status, soul purpose', themeHi: 'अधिकार, पिता, प्रतिष्ठा, आत्म-उद्देश्य' },
  moon: { en: 'Moon', hi: 'चंद्र', themeEn: 'mind, mother, home, emotions, public', themeHi: 'मन, माता, घर, भावनाएँ, जनता' },
  mars: { en: 'Mars', hi: 'मंगल', themeEn: 'courage, action, conflict, brothers, energy', themeHi: 'साहस, कार्य, संघर्ष, भाई, ऊर्जा' },
  rahu: { en: 'Rahu', hi: 'राहु', themeEn: 'desire, foreign, technology, sudden change', themeHi: 'इच्छा, विदेश, तकनीक, अचानक बदलाव' },
  jupiter: { en: 'Jupiter', hi: 'गुरु', themeEn: 'wisdom, teachers, children, dharma, wealth', themeHi: 'ज्ञान, गुरु, संतान, धर्म, धन' },
  saturn: { en: 'Saturn', hi: 'शनि', themeEn: 'discipline, delay, karma, service, structure', themeHi: 'अनुशासन, देरी, कर्म, सेवा, संरचना' },
  mercury: { en: 'Mercury', hi: 'बुध', themeEn: 'speech, business, learning, networking', themeHi: 'वाणी, व्यापार, सीखना, नेटवर्क' },
  ketu: { en: 'Ketu', hi: 'केतु', themeEn: 'spirituality, detachment, past karma, insight', themeHi: 'आध्यात्म, वैराग्य, पूर्व कर्म, अंतर्दृष्टि' },
  venus: { en: 'Venus', hi: 'शुक्र', themeEn: 'love, art, luxury, marriage, comfort', themeHi: 'प्रेम, कला, विलास, विवाह, आराम' }
};

let selectedDate = '';
let boundProfileId = '';

function msFromDate(dateStr) {
  if (!dateStr) return Date.now();
  return Date.parse(dateStr + 'T12:00:00Z');
}

function lordInfo(key) {
  return DASHA_INFO[key] || { en: key, hi: key, themeEn: '', themeHi: '' };
}

function placementLine(chart, key) {
  const pl = chart.byKey[key];
  if (!pl) return '—';
  const pwr = null;
  return `${pl.signEn}/${pl.signHi} · H${pl.house} · ${pl.dignity?.en || ''}${pl.retro ? ' (R)' : ''}`;
}

export async function render(ctx) {
  const d = await ctx.ensureData();
  const p = d.profile;
  if (boundProfileId !== p.id) {
    boundProfileId = p.id;
    selectedDate = new Date().toISOString().slice(0, 10);
  }
  const chart = d.chart;
  const tz = p.place.tz;
  const ms = msFromDate(selectedDate);
  const da = computeDasha(chart, ms);
  const cur = da.current;
  const sookshmas = buildPratyantardashas(cur.pd, cur.pd.startMs, cur.pd.years);

  ctx.setReadingContext('dasha', {
    mode: 'dasha',
    focus: `दशा कैलकुलेटर: ${selectedDate} पर चल रही महादशा/अंतर्दशा/प्रत्यंतर और उसका अर्थ`,
    context: buildReadingContext(chart, { dasha: da, transits: d.transits })
  });

  const mdPct = cur.md.startMs <= ms && ms < cur.md.endMs
    ? ((ms - cur.md.startMs) / (cur.md.endMs - cur.md.startMs)) * 100
    : (ms < cur.md.startMs ? 0 : 100);
  const adPct = cur.ad.startMs <= ms && ms < cur.ad.endMs
    ? ((ms - cur.ad.startMs) / (cur.ad.endMs - cur.ad.startMs)) * 100
    : (ms < cur.ad.startMs ? 0 : 100);

  const lordCard = (titleEn, titleHi, lord, startMs, endMs, pct, tone) => {
    const li = lordInfo(lord.key);
    return `<article class="card dasha-now ${tone}">
      <span class="eyebrow dark">${esc(T(titleEn, titleHi))}</span>
      <div class="dasha-lord"><span class="lord-symbol">${lord.symbol}</span><div><h2>${esc(T(li.en, li.hi))}</h2><small>${esc(T(li.en, li.hi))} · ${lord.years} ${esc(T('years', 'वर्ष'))}</small></div></div>
      <p class="dasha-dates">${esc(formatDate(startMs, tz))} — ${esc(formatDate(endMs, tz))}</p>
      <div class="meter"><span style="width:${Math.min(100, Math.max(0, pct)).toFixed(0)}%"></span></div>
      <p class="small-note">${esc(T('Natal placement', 'जन्म स्थिति'))}: ${esc(placementLine(chart, lord.key))} · ${Math.min(100, Math.max(0, pct)).toFixed(0)}% ${esc(T('complete', 'पूर्ण'))}</p>
      <p class="small-note">${esc(T(li.themeEn, li.themeHi))}</p>
    </article>`;
  };

  return `
  <div class="view-head">
    <div>
      <p class="view-date">${esc(T('Dasha calculator', 'दशा कैलकुलेटर'))} · ${esc(p.name)} · ${esc(selectedDate)}</p>
      <h1 class="view-title">${esc(T('Calculate dasha for any date', 'किसी भी तिथि की दशा जानें'))} <span class="title-dot">.</span></h1>
      <p class="view-sub">${esc(T('Super-detailed Vimshottari dasha: Mahadasha, Antardasha, Pratyantardasha, Sookshma and full timelines with insight.', 'सुपर-विस्तृत विंशोत्तरी दशा: महादशा, अंतर्दशा, प्रत्यंतर दशा, सूक्ष्म दशा और पूरा टाइमलाइन — अर्थ सहित।'))}</p>
    </div>
  </div>

  <section class="card panic-card">
    <div class="card-head"><div><span class="eyebrow dark">${esc(T('Choose date', 'तिथि चुनें'))}</span><h3>${esc(T('Calculate for any past or future date', 'किसी भी भूत या भविष्य की तिथि की दशा'))}</h3></div></div>
    <form id="dashaDateForm" class="form-grid num-form" autocomplete="off">
      <label class="field"><span>${esc(T('Date', 'तिथि'))}</span><input name="date" type="date" value="${esc(selectedDate)}" required></label>
      <div class="form-action"><button class="btn primary" type="submit">${icon('refresh')} ${esc(T('Calculate', 'गिनें'))}</button></div>
    </form>
    <p class="small-note">${esc(T('Dasha runs on the lunar nakshatra at birth; dates are shown in your birth time zone.', 'दशा जन्म के चंद्र नक्षत्र पर आधारित है; तिथियाँ जन्म समय क्षेत्र में दिखाई गई हैं।'))}</p>
  </section>

  <section class="dasha-now-grid">
    ${lordCard('Mahadasha', 'महादशा', cur.md.lord, cur.md.startMs, cur.md.endMs, mdPct, 'coral')}
    ${lordCard('Antardasha', 'अंतर्दशा', cur.ad.lord, cur.ad.startMs, cur.ad.endMs, adPct, 'teal')}
    ${lordCard('Pratyantardasha', 'प्रत्यंतर दशा', cur.pd.lord, cur.pd.startMs, cur.pd.endMs, 50, 'yellow')}
  </section>

  <section class="card panic-card">
    <div class="card-head"><div><span class="eyebrow dark">${esc(T('Sookshma dasha', 'सूक्ष्म दशा'))}</span><h3>${esc(T('Fine sub-periods inside the Pratyantardasha', 'प्रत्यंतर दशा के भीतर सूक्ष्म उप-चरण'))}</h3></div><span class="chip plain">${cur.pd.lord.hi} · ${esc(formatDate(cur.pd.startMs, tz))} — ${esc(formatDate(cur.pd.endMs, tz))}</span></div>
    <div class="pd-grid">
      ${sookshmas.map((s) => {
        const active = ms >= s.startMs && ms < s.endMs;
        const li = lordInfo(s.lord.key);
        return `<div class="pd-item ${active ? 'active' : ''}"><strong>${esc(cur.md.lord.hi)}–${esc(cur.ad.lord.hi)}–${esc(cur.pd.lord.hi)}–${esc(s.lord.hi)}</strong><span>${esc(formatDate(s.startMs, tz))} — ${esc(formatDate(s.endMs, tz))}</span><small>${esc(T(li.themeEn, li.themeHi))}</small>${active ? '<span class="pill coral">' + esc(T('Current', 'वर्तमान')) + '</span>' : ''}</div>`;
      }).join('')}
    </div>
  </section>

  <section class="card panic-card">
    <div class="card-head"><div><span class="eyebrow dark">${esc(T('Antardasha list', 'अंतर्दशा सूची'))}</span><h3>${esc(T('Inside the current Mahadasha', 'वर्तमान महादशा के भीतर'))}</h3></div><span class="chip plain">${cur.md.lord.hi}</span></div>
    <div class="ad-grid">
      ${cur.md.ads.map((a) => {
        const active = ms >= a.startMs && ms < a.endMs;
        const li = lordInfo(a.lord.key);
        return `<div class="ad-item ${active ? 'active' : ''}">
          <strong>${esc(cur.md.lord.hi)}–${esc(a.lord.hi)} <small>${esc(T(li.en, li.hi))}</small></strong>
          <span>${esc(formatDate(a.startMs, tz))} — ${esc(formatDate(a.endMs, tz))}</span>
          <small>${esc(T(li.themeEn, li.themeHi))}</small>
          ${active ? '<span class="pill coral">' + esc(T('Current', 'वर्तमान')) + '</span>' : ''}
        </div>`;
      }).join('')}
    </div>
  </section>

  <section class="card panic-card">
    <div class="card-head"><div><span class="eyebrow dark">${esc(T('Pratyantardasha list', 'प्रत्यंतर दशा सूची'))}</span><h3>${esc(T('Inside the current Antardasha', 'वर्तमान अंतर्दशा के भीतर'))}</h3></div><span class="chip plain">${cur.ad.lord.hi}</span></div>
    <div class="pd-grid">
      ${cur.pds.map((pd) => {
        const active = ms >= pd.startMs && ms < pd.endMs;
        const li = lordInfo(pd.lord.key);
        return `<div class="pd-item ${active ? 'active' : ''}"><strong>${esc(cur.md.lord.hi)}–${esc(cur.ad.lord.hi)}–${esc(pd.lord.hi)}</strong><span>${esc(formatDate(pd.startMs, tz))} — ${esc(formatDate(pd.endMs, tz))}</span><small>${esc(T(li.themeEn, li.themeHi))}</small>${active ? '<span class="pill coral">' + esc(T('Current', 'वर्तमान')) + '</span>' : ''}</div>`;
      }).join('')}
    </div>
  </section>

  <section class="card panic-card">
    <div class="card-head"><div><span class="eyebrow dark">${esc(T('Mahadasha timeline', 'महादशा टाइमलाइन'))}</span><h3>${esc(T('Full 120-year Vimshottari cycle', 'पूरा 120 वर्ष विंशोत्तरी चक्र'))}</h3></div></div>
    <div class="dasha-timeline">
      ${da.periods.map((m) => {
        const active = ms >= m.startMs && ms < m.endMs;
        const past = ms >= m.endMs;
        const li = lordInfo(m.lord.key);
        return `<details class="dasha-item ${active ? 'current' : ''} ${past ? 'past' : ''}" ${active ? 'open' : ''}>
          <summary>
            <span class="dasha-symbol" style="--c:${esc(chart.byKey[m.lord.key]?.color || '#FFD84D')}">${m.lord.symbol}</span>
            <span class="dasha-sum"><strong>${esc(T(li.en, li.hi))} <small>${esc(T(li.en, li.hi))}</small></strong><small>${esc(formatDate(m.startMs, tz))} — ${esc(formatDate(m.endMs, tz))}</small></span>
            ${active ? '<span class="pill coral">' + esc(T('Selected date', 'चुनी गई तिथि')) + '</span>' : `<span class="pill plain">${m.years} ${esc(T('years', 'वर्ष'))}</span>`}
          </summary>
          <p class="small-note">${esc(T(li.themeEn, li.themeHi))} · ${esc(T('Natal placement', 'जन्म स्थिति'))}: ${esc(placementLine(chart, m.lord.key))}</p>
        </details>`;
      }).join('')}
    </div>
  </section>

  <section class="card panic-card">
    <div class="card-head"><div><span class="eyebrow dark">${esc(T('Lord insight', 'ग्रह अर्थ'))}</span><h3>${esc(T('Natal strength of the active dasha lords', 'चल रही दशा ग्रहों का जन्म बल'))}</h3></div></div>
    <div class="checks-grid">
      ${[cur.md, cur.ad, cur.pd].map((x) => {
        const li = lordInfo(x.lord.key);
        const pl = chart.byKey[x.lord.key];
        return `<div class="check-card"><span class="mini-label">${esc(T(li.en, li.hi))}</span><strong>${esc(pl?.signEn || '')}/${esc(pl?.signHi || '')} · H${pl?.house || ''}</strong><small>${esc(T(li.themeEn, li.themeHi))} · ${esc(pl?.dignity?.en || '')}${pl?.retro ? ' (R)' : ''}</small></div>`;
      }).join('')}
    </div>
  </section>

  ${aiBlock('dasha', { title: T('AI dasha insight', 'AI दशा विश्लेषण'), btnText: T('Read this dasha', 'इस दशा का अर्थ पढ़ें'), hint: T('Active Mahadasha, Antardasha, Pratyantardasha and Sookshma together.', 'चल रही महादशा, अंतर्दशा, प्रत्यंतर दशा और सूक्ष्म दशा — सब एक साथ।') })}
  `;
}

export function mount(ctx, root) {
  const form = root.querySelector('#dashaDateForm');
  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    selectedDate = String(fd.get('date') || '').trim();
    ctx.rerender();
  });
}
