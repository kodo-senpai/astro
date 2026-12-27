// Vimshottari Dasha view: Mahadasha, Antardasha, Pratyantardasha with full timeline.
import { esc, icon } from '../ui.js';
import { buildReadingContext, formatDate, formatDateTime } from '../ephemeris.js';
import { aiBlock } from './dashboard.js';
import { T, localize } from '../i18n.js';

export async function render(ctx) {
  const d = await ctx.ensureData();
  const { chart: c, dasha: da, transits: tr, profile: p } = d;
  const tz = p.place.tz;
  const cur = da.current;
  const balYears = da.balanceYears;
  const balMonths = Math.floor((balYears % 1) * 12);
  const balDays = Math.floor((((balYears % 1) * 12) % 1) * 30);
  const mdPct = Math.min(100, Math.max(0, ((Date.now() - cur.md.startMs) / (cur.md.endMs - cur.md.startMs)) * 100));
  const adPct = Math.min(100, Math.max(0, ((Date.now() - cur.ad.startMs) / (cur.ad.endMs - cur.ad.startMs)) * 100));
  ctx.setReadingContext('dasha', {
    mode: 'dasha',
    focus: 'मेरी वर्तमान महादशा, अंतर्दशा और प्रत्यंतर दशा का अर्थ और सावधानियाँ क्या हैं?',
    context: buildReadingContext(c, { dasha: da, transits: tr })
  });
  const placementFor = (key) => { const pl = c.byKey[key]; return pl ? `${pl.hi} · ${pl.signHi} भाव ${pl.house}` : ''; };

  return `
  <div class="view-head">
    <div>
      <p class="view-date">विंशोत्तरी दशा · जन्म नक्षत्र ${esc(da.birthNakshatra.hi)}</p>
      <h1 class="view-title">समय की धारा <span class="title-dot">।</span></h1>
      <p class="view-sub">जन्म के समय ${esc(da.nakLord)} दशा का शेष ${balYears.toFixed(2)} वर्ष (${balYears.toFixed(0)} वर्ष ${balMonths} माह ${balDays} दिन) था। नीचे पूरा 120 वर्ष का विंशोत्तरी चक्र है।</p>
    </div>
  </div>

  <section class="dasha-now-grid">
    <article class="card dasha-now coral">
      <span class="eyebrow dark">महादशा · Mahadasha</span>
      <div class="dasha-lord"><span class="lord-symbol">${cur.md.lord.symbol}</span><div><h2>${esc(cur.md.lord.hi)}</h2><small>${esc(cur.md.lord.en)} · ${cur.md.years} वर्ष</small></div></div>
      <p class="dasha-dates">${esc(formatDate(cur.md.startMs, tz))} — ${esc(formatDate(cur.md.endMs, tz))}</p>
      <div class="meter"><span style="width:${mdPct.toFixed(0)}%"></span></div>
      <p class="small-note">${esc(placementFor(cur.md.key))} · ${mdPct.toFixed(0)}% पूर्ण</p>
    </article>
    <article class="card dasha-now teal">
      <span class="eyebrow dark">अंतर्दशा · Antardasha</span>
      <div class="dasha-lord"><span class="lord-symbol">${cur.ad.lord.symbol}</span><div><h2>${esc(cur.ad.lord.hi)}</h2><small>${esc(cur.ad.lord.en)} · ${cur.ad.years.toFixed(2)} वर्ष</small></div></div>
      <p class="dasha-dates">${esc(formatDate(cur.ad.startMs, tz))} — ${esc(formatDate(cur.ad.endMs, tz))}</p>
      <div class="meter"><span style="width:${adPct.toFixed(0)}%"></span></div>
      <p class="small-note">${esc(placementFor(cur.ad.key))} · ${adPct.toFixed(0)}% पूर्ण</p>
    </article>
    <article class="card dasha-now yellow">
      <span class="eyebrow dark">प्रत्यंतर दशा · Pratyantar</span>
      <div class="dasha-lord"><span class="lord-symbol">${cur.pd.lord.symbol}</span><div><h2>${esc(cur.pd.lord.hi)}</h2><small>${esc(cur.pd.lord.en)} · ${cur.pd.years.toFixed(2)} वर्ष</small></div></div>
      <p class="dasha-dates">${esc(formatDate(cur.pd.startMs, tz))} — ${esc(formatDate(cur.pd.endMs, tz))}</p>
      <p class="small-note">${esc(localize(placementFor(cur.pd.key)))}${T(' · Next Mahadasha: ', ' · अगली महादशा: ')}${da.nextMd ? esc(localize(da.nextMd.lord.hi)) + ' (' + esc(T('from ', '')) + esc(formatDate(da.nextMd.startMs, tz)) + esc(T('', ' से')) + ')' : '—'}</p>
    </article>
  </section>

  <section class="card">
    <div class="card-head"><div><span class="eyebrow dark">वर्तमान अंतर्दशा का विस्तार</span><h3>${esc(cur.md.lord.hi)} महादशा में ${esc(cur.ad.lord.hi)} अंतर्दशा</h3></div><span class="chip lav">${esc(formatDate(cur.ad.startMs, tz))} — ${esc(formatDate(cur.ad.endMs, tz))}</span></div>
    <div class="pd-grid">
      ${cur.pds.map((pd) => {
        const active = Date.now() >= pd.startMs && Date.now() < pd.endMs;
        return `<div class="pd-item ${active ? 'active' : ''}"><strong>${esc(cur.md.lord.hi)}–${esc(cur.ad.lord.hi)}–${esc(pd.lord.hi)}</strong><span>${esc(formatDate(pd.startMs, tz))} — ${esc(formatDate(pd.endMs, tz))}</span>${active ? '<span class="pill coral">वर्तमान</span>' : ''}</div>`;
      }).join('')}
    </div>
  </section>

  <section class="card">
    <div class="card-head"><div><span class="eyebrow dark">महादशा टाइमलाइन</span><h3>पूरा विंशोत्तरी चक्र</h3></div><span class="chip plain">${icon('dasha')} 120 वर्ष</span></div>
    <div class="dasha-timeline">
      ${da.periods.map((m, idx) => {
        const active = Date.now() >= m.startMs && Date.now() < m.endMs;
        const past = Date.now() >= m.endMs;
        return `<details class="dasha-item ${active ? 'current' : ''} ${past ? 'past' : ''}" ${active ? 'open' : ''}>
          <summary>
            <span class="dasha-symbol" style="--c:${esc(c.byKey[m.key]?.color || '#FFD84D')}">${m.lord.symbol}</span>
            <span class="dasha-sum"><strong>${esc(m.lord.hi)} <small>${esc(m.lord.en)}</small></strong><small>${esc(formatDate(m.startMs, tz))} — ${esc(formatDate(m.endMs, tz))}</small></span>
            ${active ? '<span class="pill coral">अभी चल रही</span>' : `<span class="pill plain">${m.years} वर्ष</span>`}
            ${icon('chevDown', 'chev')}
          </summary>
          <div class="ad-grid">
            ${m.ads.map((a) => {
              const aActive = Date.now() >= a.startMs && Date.now() < a.endMs;
              return `<div class="ad-item ${aActive ? 'active' : ''}">
                <strong>${esc(m.lord.hi)}–${esc(a.lord.hi)} <small>${esc(a.lord.en)}</small></strong>
                <span>${esc(formatDate(a.startMs, tz))} — ${esc(formatDate(a.endMs, tz))}</span>
                ${aActive ? '<span class="pill coral">वर्तमान</span>' : ''}
              </div>`;
            }).join('')}
          </div>
        </details>`;
      }).join('')}
    </div>
    <p class="small-note">विंशोत्तरी दशा की गणना चंद्र के नक्षत्र व उसके भीतर की प्रगति से; वर्ष लंबाई 365.2425 दिन (उष्णकटिबंधीय वर्ष) रखी गई है। तिथियाँ जन्म स्थान के समय क्षेत्र में।</p>
  </section>

  ${aiBlock('dasha', { title: 'AI दशा विश्लेषण', btnText: 'वर्तमान दशा का अर्थ पढ़ें', hint: 'चल रही महादशा, अंतर्दशा और प्रत्यंतर दशा — क्या करें, किससे बचें।' })}
  `;
}

export function mount() { /* native details + AI handled globally */ }
