// Gochar (transits) view: live sidereal transits, Sade Sati, houses from Moon & Lagna, sign ingress.
import { esc, icon } from '../ui.js';
import { buildReadingContext, formatDate } from '../ephemeris.js';
import { aiBlock } from './dashboard.js';
import { T } from '../i18n.js';

export async function render(ctx) {
  const d = await ctx.ensureData();
  const { chart: c, transits: tr, dasha: da, profile: p } = d;
  const sat = tr.byKey.saturn, jup = tr.byKey.jupiter, rahu = tr.byKey.rahu, ketu = tr.byKey.ketu;
  const sade = tr.sadeSati;
  ctx.setReadingContext('gochar', {
    mode: 'gochar',
    focus: 'अभी के गोचर का मेरे करियर, धन, रिश्तों और मन पर क्या प्रभाव है?',
    context: buildReadingContext(c, { transits: tr, dasha: da })
  });

  return `
  <div class="view-head">
    <div>
      <p class="view-date">गोचर · ${esc(tr.atLabel)} · ${esc(p.place.name)}</p>
      <h1 class="view-title">आकाश की चाल <span class="title-dot">।</span></h1>
      <p class="view-sub">सभी ग्रहों की वर्तमान स्थिति — आपके जन्म चंद्र और लग्न से भाव, तथा आगामी राशि परिवर्तन।</p>
    </div>
  </div>

  <section class="sade-banner card ${sade.active ? 'warn' : 'calm'}">
    <div class="sade-icon">${icon(sade.active ? 'alert' : 'check')}</div>
    <div>
      <span class="eyebrow dark">शनि गोचर · साढ़े साती</span>
      <h2>${sade.active ? sade.phaseHi : 'साढ़े साती सक्रिय नहीं'}</h2>
      <p>${esc(sade.note)}${tr.kantak ? ' ' + esc(tr.kantak) : ''}</p>
    </div>
  </section>

  <section class="stat-grid three">
    <article class="stat-card yellow"><div class="stat-icon">${icon('gochar')}</div><span class="stat-label">शनि · ${esc(sat.signEn)}</span><strong>${esc(sat.signHi)} <small>${esc(sat.dms)}</small></strong><p>चंद्र से भाव ${sat.houseMoon} · लग्न से भाव ${sat.houseLagna} · ${sat.retro ? 'वक्री' : 'मार्गी'}</p>${sat.nextSign ? `<p class="next-sign">अगली राशि: ${esc(sat.nextSign.signHi)} · ${esc(formatDate(sat.nextSign.ms, p.place.tz))}</p>` : ''}</article>
    <article class="stat-card teal"><div class="stat-icon">${icon('star')}</div><span class="stat-label">गुरु · ${esc(jup.signEn)}</span><strong>${esc(jup.signHi)} <small>${esc(jup.dms)}</small></strong><p>चंद्र से भाव ${jup.houseMoon} · लग्न से भाव ${jup.houseLagna} · ${jup.retro ? 'वक्री' : 'मार्गी'}</p>${jup.nextSign ? `<p class="next-sign">अगली राशि: ${esc(jup.nextSign.signHi)} · ${esc(formatDate(jup.nextSign.ms, p.place.tz))}</p>` : ''}</article>
    <article class="stat-card lav"><div class="stat-icon">${icon('dasha')}</div><span class="stat-label">राहु–केतु अक्ष</span><strong>${esc(rahu.signHi)} – ${esc(ketu.signHi)}</strong><p>चंद्र से भाव ${rahu.houseMoon}/${ketu.houseMoon} · लग्न से ${rahu.houseLagna}/${ketu.houseLagna}</p></article>
  </section>

  <section class="card table-card">
    <div class="card-head"><div><span class="eyebrow dark">लाइव ट्रांजिट तालिका</span><h3>नौ ग्रहों का गोचर</h3></div><span class="chip plain">${icon('gochar')} ${esc(tr.atLabel)}</span></div>
    <div class="table-wrap">
      <table class="data-table">
        <thead><tr><th>ग्रह</th><th>राशि</th><th>अंश</th><th>नक्षत्र</th><th>चंद्र से</th><th>लग्न से</th><th>अगला राशि परिवर्तन</th></tr></thead>
        <tbody>
          ${tr.transits.map((t) => `<tr>
            <td><span class="planet-dot" style="background:${esc(t.color)}"></span><strong>${esc(t.hi)}</strong> <small>${esc(t.en)}</small>${t.retro ? ' <span class="pill coral">वक्री</span>' : ''}</td>
            <td>${esc(t.signHi)} <small>${esc(t.signEn)}</small></td>
            <td>${esc(t.dms)}</td>
            <td>${esc(t.nakshatraHi)} <small>पद ${t.pada}</small></td>
            <td><strong>भाव ${t.houseMoon}</strong></td>
            <td>भाव ${t.houseLagna}</td>
            <td>${t.nextSign ? `${esc(t.nextSign.signHi)} <small>${esc(formatDate(t.nextSign.ms, p.place.tz))}${t.nextSign.retroMove ? T(' · Back', ' · वापसी') : ''}</small>` : '—'}</td>
          </tr>`).join('')}
        </tbody>
      </table>
    </div>
    <p class="small-note">गोचर की गणना लाहिड़ी निरयण पद्धति से; भाव आपकी जन्म चंद्र राशि (${esc(c.moon.signHi)}) और जन्म लग्न (${esc(c.asc.signHi)}) से। राशि परिवर्तन का समय आपके जन्म स्थान के समय क्षेत्र में।</p>
  </section>

  ${aiBlock('gochar', { title: 'AI गोचर विश्लेषण', btnText: 'गोचर का प्रभाव पढ़ें', hint: 'साढ़े साती, शनि-गुरु की स्थिति और भावों के आधार पर व्यावहारिक मार्गदर्शन।' })}
  `;
}

export function mount() { /* no extra binding */ }
