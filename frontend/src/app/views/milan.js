// Kundli Milan view: Ashtakoot Guna Milan (36 points), Manglik check, AI interpretation.
import { esc, icon, attachPlacePicker, placeLabel, toast } from '../ui.js';
import { computeChart, computeMilan, buildReadingContext } from '../ephemeris.js';
import { getPartner, setPartner, deleteProfile } from '../store.js';
import { aiBlock } from './dashboard.js';

function partnerToBirth(p) {
  return {
    name: p.name || '', date: p.date, time: p.unknownTime ? '12:00' : (p.time || '12:00'), unknownTime: !!p.unknownTime,
    gender: p.gender || '', lat: p.place.lat, lon: p.place.lon, tz: p.place.tz, place: placeLabel(p.place)
  };
}

function partnerForm(profile, partner, open) {
  const pl = partner || { name: '', date: '', time: '12:00', unknownTime: false, gender: 'female', place: null, swap: false };
  return `<details class="card editor-card" ${open ? 'open' : ''} id="partnerEditor">
    <summary><span><span class="eyebrow dark">दूसरे व्यक्ति की जन्म जानकारी</span><strong>${esc(pl.name || 'जोड़ें')}</strong></span>${icon('chevDown', 'chev')}</summary>
    <form id="partnerForm" class="form-grid" autocomplete="off">
      <label class="field"><span>नाम</span><input name="name" type="text" value="${esc(pl.name)}" required maxlength="40" placeholder="Partner ka naam"></label>
      <label class="field"><span>लिंग</span><select name="gender"><option value="female" ${pl.gender === 'female' ? 'selected' : ''}>स्त्री</option><option value="male" ${pl.gender === 'male' ? 'selected' : ''}>पुरुष</option><option value="other" ${pl.gender === 'other' ? 'selected' : ''}>अन्य</option></select></label>
      <label class="field"><span>जन्म तिथि</span><input name="date" type="date" value="${esc(pl.date)}" required max="2100-12-31"></label>
      <label class="field"><span>जन्म समय</span><input name="time" type="time" value="${esc(pl.time || '12:00')}" ${pl.unknownTime ? 'disabled' : ''}></label>
      <label class="check-line"><input type="checkbox" name="unknownTime" ${pl.unknownTime ? 'checked' : ''}><span>जन्म समय मालूम नहीं (दोपहर 12:00 मान लें)</span></label>
      <label class="field place-field"><span>जन्म स्थान</span><input name="place" id="partnerPlace" type="text" value="${esc(pl.place ? placeLabel(pl.place) : '')}" placeholder="जैसे: Jaipur" required autocomplete="off"><div class="place-results" id="partnerPlaceResults"></div></label>
      <label class="check-line"><input type="checkbox" name="swap" ${pl.swap ? 'checked' : ''}><span>पारंपरिक गणना में वर्तमान प्रोफ़ाइल को वधू और साथी को वर मानें</span></label>
      <div class="form-action"><button class="btn primary" type="submit">${icon('milan')} मिलान निकालें</button></div>
    </form>
    <p class="small-note">गुण मिलान चंद्र राशि, चंद्र नक्षत्र और मंगल भाव पर आधारित है। जन्म समय मुख्य रूप से लग्न/मांगलिक की सटीकता के लिए जरूरी है।</p>
  </details>`;
}

export async function render(ctx) {
  const d = await ctx.ensureData();
  const p = d.profile;
  const partner = getPartner();
  let milan = null;
  let chartB = null;
  let errors = '';
  if (partner && partner.place) {
    try {
      chartB = await computeChart(partnerToBirth(partner));
      const aIsBride = !!partner.swap;
      milan = computeMilan(aIsBride ? chartB : d.chart, aIsBride ? d.chart : chartB);
      const groomName = aIsBride ? (partner.name || 'Partner B') : (p.name || 'Partner A');
      const brideName = aIsBride ? (p.name || 'Partner A') : (partner.name || 'Partner B');
      milan.display = { groomName, brideName };
      ctx.setReadingContext('milan', {
        mode: 'milan',
        focus: 'हमारा गुण मिलान कितना संतुलित है, मजबूत पक्ष और किन बातों पर काम करना चाहिए?',
        context: buildReadingContext(d.chart, { milan, transits: d.transits, dasha: d.dasha })
      });
    } catch (e) {
      errors = e.message || 'गणना नहीं हो सकी';
    }
  }

  return `
  <div class="view-head">
    <div>
      <p class="view-date">कुंडली मिलान · अष्टकूट गुण मिलान</p>
      <h1 class="view-title">दो मन, एक गणित <span class="title-dot">।</span></h1>
      <p class="view-sub">36 गुणों की पारंपरिक अष्टकूट गणना — वर्ण, वश्य, तारा, योनि, ग्रह मैत्री, गण, भकूट और नाड़ी। साथ में मांगलिक स्थिति और AI विश्लेषण।</p>
    </div>
  </div>

  ${errors ? `<div class="tip-strip card warn"><span class="tip-icon">${icon('alert')}</span><p>${esc(errors)}</p></div>` : ''}

  ${milan ? `
  <section class="card milan-result-hero">
    <div class="score-ring" style="--pct:${milan.percent}">
      <div class="score-inner"><strong>${milan.total}</strong><span>/ 36</span></div>
    </div>
    <div class="milan-summary">
      <span class="eyebrow dark">${esc(milan.verdictEn)} · ${milan.percent}%</span>
      <h2>${esc(milan.verdict)}</h2>
      <div class="milan-pair">
        <div><span class="mini-label">वर</span><strong>${esc(milan.display.groomName)}</strong><small>${esc(milan.groom.moonSignHi)} (${esc(milan.groom.moonSignEn)}) · ${esc(milan.groom.nakHi)} पद ${milan.groom.pada}</small></div>
        <span class="pair-heart">${icon('milan')}</span>
        <div><span class="mini-label">वधू</span><strong>${esc(milan.display.brideName)}</strong><small>${esc(milan.bride.moonSignHi)} (${esc(milan.bride.moonSignEn)}) · ${esc(milan.bride.nakHi)} पद ${milan.bride.pada}</small></div>
      </div>
      <div class="milan-manglik">
        <span class="pill ${milan.manglik.groom.manglik ? 'pink' : 'mint'}">वर: ${milan.manglik.groom.manglik ? 'मांगलिक' : 'गैर-मांगलिक'}</span>
        <span class="pill ${milan.manglik.bride.manglik ? 'pink' : 'mint'}">वधू: ${milan.manglik.bride.manglik ? 'मांगलिक' : 'गैर-मांगलिक'}</span>
        <span class="pill ${milan.manglik.balanced ? 'mint' : 'yellow'}">${milan.manglik.balanced ? 'मांगलिक स्थिति संतुलित' : 'मांगलिक स्थिति अलग — चर्चा करें'}</span>
      </div>
    </div>
  </section>

  <section class="koota-grid">
    ${milan.scores.map((s) => `<article class="card koota-card ${s.score === s.max ? 'full' : s.score === 0 ? 'zero' : ''}">
      <div class="koota-head"><div><span class="eyebrow dark">${esc(s.en)}</span><h3>${esc(s.name)}</h3></div><strong class="koota-score">${s.score}<small>/${s.max}</small></strong></div>
      <div class="meter"><span style="width:${(s.score / s.max * 100).toFixed(0)}%"></span></div>
      <p>${esc(s.detail)}</p>
    </article>`).join('')}
  </section>

  <section class="card manglik-card">
    <div class="card-head"><div><span class="eyebrow dark">मांगलिक विचार</span><h3>मंगल की स्थिति</h3></div></div>
    <div class="two-col inner">
      <div class="manglik-box"><h4>${esc(milan.display.groomName)} (वर)</h4><p>मंगल ${esc(milan.manglik.groom.marsSignHi)} राशि में — लग्न से भाव ${milan.manglik.groom.fromLagna}, चंद्र से भाव ${milan.manglik.groom.fromMoon}। ${milan.manglik.groom.manglik ? 'मांगलिक स्थिति बनती है।' : 'मांगलिक दोष नहीं बनता।'}</p>${milan.manglik.groom.cancellations.length ? `<p class="small-note">${esc(milan.manglik.groom.cancellations.join(' '))}</p>` : ''}</div>
      <div class="manglik-box"><h4>${esc(milan.display.brideName)} (वधू)</h4><p>मंगल ${esc(milan.manglik.bride.marsSignHi)} राशि में — लग्न से भाव ${milan.manglik.bride.fromLagna}, चंद्र से भाव ${milan.manglik.bride.fromMoon}। ${milan.manglik.bride.manglik ? 'मांगलिक स्थिति बनती है।' : 'मांगलिक दोष नहीं बनता।'}</p>${milan.manglik.bride.cancellations.length ? `<p class="small-note">${esc(milan.manglik.bride.cancellations.join(' '))}</p>` : ''}</div>
    </div>
    <p class="small-note">शास्त्रीय दृष्टि: 18+ गुण स्वीकार्य माने जाते हैं, 24+ बहुत अच्छे और 28+ उत्तम। गण में Drik Panchang/AstroSage का सममित मानक प्रयुक्त है। यह मार्गदर्शन है, अंतिम निर्णय दोनों व्यक्तियों का है।</p>
  </section>

  ${aiBlock('milan', { title: 'AI मिलान विश्लेषण', btnText: 'मिलान का संतुलित विश्लेषण पढ़ें', hint: 'गुण, दोष और मजबूत पक्ष — भय के बिना, व्यावहारिक भाषा में।' })}
  <div class="center-actions"><button class="btn ghost sm" type="button" id="removePartner">${icon('trash')} साथी की जानकारी हटाएँ</button></div>
  ` : `
  <div class="empty-state card milan-empty">
    <img src="/app/assets/img/cosmic-mage.webp" alt="" width="640" height="360" loading="lazy">
    <h3>साथी की जन्म जानकारी जोड़ें</h3>
    <p>जन्म तिथि, समय और स्थान भरें — 36 गुणों का पूरा मिलान और AI विश्लेषण तुरंत तैयार होगा।</p>
  </div>`}

  ${partnerForm(p, partner, !partner)}
  `;
}

export function mount(ctx, root) {
  const form = root.querySelector('#partnerForm');
  if (form) {
    const unknown = form.querySelector('[name="unknownTime"]');
    const time = form.querySelector('[name="time"]');
    unknown?.addEventListener('change', () => { time.disabled = unknown.checked; if (unknown.checked) time.value = '12:00'; });
    const placeInput = form.querySelector('#partnerPlace');
    const placeResults = form.querySelector('#partnerPlaceResults');
    const picker = attachPlacePicker(placeInput, placeResults, () => {});
    const saved = getPartner();
    if (saved?.place) picker.setPicked(saved.place);
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      const nameV = String(fd.get('name') || '').trim();
      const dateV = String(fd.get('date') || '').trim();
      const tV = String(fd.get('time') || '12:00').trim();
      const unknownV = !!fd.get('unknownTime');
      if (!nameV || !dateV) { toast('नाम और जन्म तिथि भरें।', 'error'); return; }
      const place = await picker.resolve();
      if (!place) { toast('जन्म स्थान चुनें — सूची से शहर पर क्लिक करें।', 'error'); return; }
      const btn = form.querySelector('button[type="submit"]');
      if (btn) { btn.disabled = true; btn.textContent = 'गणना हो रही है…'; }
      setPartner({ name: nameV, gender: String(fd.get('gender') || 'female'), date: dateV, time: unknownV ? '12:00' : tV, unknownTime: unknownV, place, swap: !!fd.get('swap') });
      ctx.rerender();
    });
  }
  const rm = root.querySelector('#removePartner');
  rm?.addEventListener('click', () => {
    // Use global confirm modal via dynamic import to keep this view light.
    import('../ui.js').then(async ({ confirmDialog }) => {
      if (await confirmDialog('साथी की जानकारी हटा दें?', { danger: true, okText: 'हटाएँ' })) { setPartner(null); ctx.rerender(); }
    });
  });
}
