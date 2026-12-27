// Dashboard / Aaj — daily overview, panchang snapshot, gochar snapshot and AI daily guidance.
import { esc, icon } from '../ui.js';
import { getLang, T, localize } from '../i18n.js';
import { formatDate } from '../ephemeris.js';

export function aiBlock(mode, { title = 'AI मार्गदर्शन', btnText = 'AI से पढ़ें', hint = '' } = {}) {
  return `<div class="ai-panel card" data-ai-panel="${esc(mode)}">
    <div class="ai-panel-head">
      <div class="ai-mark"><img src="/app/assets/img/astro-avatar.webp" alt="MyDivineAstro" width="40" height="40" loading="lazy"></div>
      <div><h3>${esc(title)}</h3><p>${esc(hint || 'आपकी कुंडली और आज के ग्रहों के आधार पर सटीक, शांत और व्यावहारिक उत्तर।')}</p></div>
    </div>
    <div class="ai-actions">
      <button class="btn primary" type="button" data-ai-mode="${esc(mode)}">${icon('sparkles')} ${esc(btnText)}</button>
      <span class="ai-note">${icon('volume')} आवाज़ के साथ</span>
    </div>
    <div class="ai-box" data-ai-target="${esc(mode)}" aria-live="polite"></div>
  </div>`;
}

export async function render(ctx) {
  const d = await ctx.ensureData();
  const { profile: p, chart: c, panchang: pan, transits: tr, dasha: da } = d;
  const todayLabel = new Intl.DateTimeFormat(getLang() === 'hi' ? 'hi-IN' : 'en-IN', { timeZone: p.place.tz, weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
  const cur = da.current;
  const sade = tr.sadeSati;
  const sat = tr.byKey.saturn;
  const jup = tr.byKey.jupiter;
  ctx.setReadingContext('daily', { mode: 'daily', focus: 'आज का दिन कैसा रहेगा और आज क्या करें?' });

  return `
  <div class="view-head">
    <div>
      <p class="view-date">${esc(todayLabel)} · ${esc(p.place.name)}</p>
      <h1 class="view-title">${T('Hello', 'नमस्ते')}, ${esc(p.name || T('Seeker', 'साधक'))}<span class="title-dot">${T('.', ' ।')}</span></h1>
      <p class="view-sub">आज के ग्रह, पंचांग और आपकी कुंडली — एक शांत दृष्टि।</p>
    </div>
    <div class="view-head-actions">
      <a class="btn ghost sm" href="#/panchang">${icon('panchang')} पंचांग</a>
      <button class="btn yellow sm" type="button" data-action="edit-profile">${icon('edit')} जन्म विवरण</button>
    </div>
  </div>

  <section class="hero-card card">
    <div class="hero-dots"></div>
    <div class="hero-copy">
      <span class="eyebrow"><span class="pulse-dot"></span> आज का विशेष मार्गदर्शन</span>
      <h2>ग्रह आपकी बात सुन रहे हैं।<br><span class="marker">आप सही दिशा चुनें।</span></h2>
      <p>MyDivineAstro आपकी जन्म कुंडली, आज के पंचांग और चल रहे गोचर को जोड़कर सीधी, भरोसेमंद बात कहता है — बिना डर और बिना बढ़ा-चढ़ाकर।</p>
      <div class="hero-actions">
        <button class="btn ink" type="button" data-ai-mode="daily">${icon('sparkles')} आज का AI मार्गदर्शन</button>
        <a class="btn paper" href="#/chat">${icon('chat')} MyDivineAstro से पूछें</a>
      </div>
      <div class="hero-badges">
        <span>${icon('lock')} Swiss Ephemeris</span>
        <span>लाहिड़ी अयनांश</span>
        <span>लाइव गोचर</span>
      </div>
    </div>
    <div class="hero-art" aria-hidden="true">
      <div class="hero-glow"></div>
      <img src="/app/assets/img/tarot-mage.webp" alt="" width="816" height="692" fetchpriority="high">
      <span class="orbit-star s1">✦</span><span class="orbit-star s2">✧</span><span class="orbit-star s3">✦</span>
    </div>
  </section>
  <div class="ai-box hero-ai-box" data-ai-target="daily" aria-live="polite"></div>

  <section class="stat-grid">
    <article class="stat-card coral">
      <div class="stat-icon">${icon('kundli')}</div>
      <span class="stat-label">लग्न</span>
      <strong>${esc(c.asc.signHi)} <small>${esc(c.asc.signEn)}</small></strong>
      <p>${esc(c.asc.dms)} · ${esc(c.asc.nakshatraHi)} पद ${c.asc.pada}</p>
    </article>
    <article class="stat-card teal">
      <div class="stat-icon">${icon('moon')}</div>
      <span class="stat-label">चंद्र राशि</span>
      <strong>${esc(c.moon.signHi)} <small>${esc(c.moon.signEn)}</small></strong>
      <p>${esc(c.moon.nakshatraHi)} · ${esc(c.moon.dms)}</p>
    </article>
    <article class="stat-card lav">
      <div class="stat-icon">${icon('star')}</div>
      <span class="stat-label">जन्म नक्षत्र</span>
      <strong>${esc(c.moon.nakshatraHi)}</strong>
      <p>स्वामी ${esc(c.moon.nakshatraLord)} · पद ${c.moon.pada}</p>
    </article>
    <article class="stat-card yellow">
      <div class="stat-icon">${icon('dasha')}</div>
      <span class="stat-label">चल रही दशा</span>
      <strong>${esc(cur.md.lord.hi)} <small>/ ${esc(cur.ad.lord.hi)}</small></strong>
      <p>${esc(cur.md.lord.en)}–${esc(cur.ad.lord.en)} · ${esc(formatDate(cur.md.endMs, p.place.tz))} तक</p>
    </article>
  </section>

  <div class="two-col">
    <section class="card panic-card">
      <div class="card-head">
        <div><span class="eyebrow dark">आज का पंचांग</span><h3>${esc(pan.weekdayHi)}, ${esc(pan.tithiName)}</h3></div>
        <a class="link-arrow" href="#/panchang">पूरा देखें ${icon('arrow')}</a>
      </div>
      <div class="panchang-mini">
        <div><span>सूर्योदय</span><strong>${esc(pan.sunrise)}</strong></div>
        <div><span>सूर्यास्त</span><strong>${esc(pan.sunset)}</strong></div>
        <div><span>तिथि</span><strong>${esc(pan.pakshaHi)} ${esc(pan.tithiName)}</strong></div>
        <div><span>नक्षत्र</span><strong>${esc(pan.nakshatraName)}</strong></div>
        <div><span>योग</span><strong>${esc(pan.yogaName)}</strong></div>
        <div><span>राहु काल</span><strong>${esc(pan.rahuKaal.start)} – ${esc(pan.rahuKaal.end)}</strong></div>
      </div>
      <div class="chip-row">
        <span class="chip yellow">अभिजित ${esc(pan.abhijit.start)}–${esc(pan.abhijit.end)}</span>
        <span class="chip mint">ब्रह्म मुहूर्त ${esc(pan.brahmaMuhurta.start)}–${esc(pan.brahmaMuhurta.end)}</span>
        <span class="chip lav">सूर्य ${esc(pan.sunSign)} · चंद्र ${esc(pan.moonSign)}</span>
      </div>
    </section>

    <section class="card panic-card">
      <div class="card-head">
        <div><span class="eyebrow dark">गोचर संकेत</span><h3>${sade.active ? 'साढ़े साती सक्रिय' : 'शनि शांत, नई दिशा'}</h3></div>
        <a class="link-arrow" href="#/gochar">गोचर देखें ${icon('arrow')}</a>
      </div>
      <div class="gochar-snap ${sade.active ? 'warn' : 'calm'}">
        <div class="gochar-badge">${icon(sade.active ? 'alert' : 'check')}</div>
        <p>${esc(sade.active ? localize(sade.phaseHi) + ' — ' + localize(sade.note) : T('Sade Sati is not active. Saturn is in house ' + sat.houseMoon + ' from your Moon — patience and consistency are your strength.', 'साढ़े साती सक्रिय नहीं है। शनि आपके चंद्र से ' + sat.houseMoon + 'वें भाव में हैं — धैर्य और निरंतरता आपकी शक्ति है।'))}</p>
      </div>
      <div class="transit-mini">
        <div><span class="planet-dot" style="background:${esc(sat.color)}"></span><span>शनि</span><strong>${esc(sat.signHi)} · चंद्र से भाव ${sat.houseMoon}</strong></div>
        <div><span class="planet-dot" style="background:${esc(jup.color)}"></span><span>गुरु</span><strong>${esc(jup.signHi)} · चंद्र से भाव ${jup.houseMoon}</strong></div>
        <div><span class="planet-dot" style="background:${esc(tr.byKey.rahu.color)}"></span><span>राहु</span><strong>${esc(tr.byKey.rahu.signHi)} · लग्न से भाव ${tr.byKey.rahu.houseLagna}</strong></div>
      </div>
    </section>
  </div>

  ${aiBlock('daily', { title: 'आज का AI संदेश', btnText: 'आज का मार्गदर्शन पढ़ें', hint: 'पंचांग, गोचर, दशा और आपकी कुंडली — सब जोड़कर आज का व्यावहारिक संदेश।' })}

  <section class="section-block">
    <div class="section-head"><div><span class="eyebrow dark">खोजें</span><h2>आपके लिए हर द्वार</h2></div><a class="link-arrow" href="#/more">सभी विभाग ${icon('arrow')}</a></div>
    <div class="quick-grid">
      <a class="quick-tile coral" href="#/kundli"><span class="q-icon">${icon('kundli')}</span><strong>जन्म कुंडली</strong><small>D1 · D9 · D10 · ग्रह विश्लेषण</small></a>
      <a class="quick-tile teal" href="#/tarot"><span class="q-icon">${icon('tarot')}</span><strong>टैरो ड्रॉ</strong><small>डेक शफल करें, कार्ड चुनें, उत्तर पाएँ</small></a>
      <a class="quick-tile lav" href="#/milan"><span class="q-icon">${icon('milan')}</span><strong>कुंडली मिलान</strong><small>36 गुण · मांगलिक · AI विश्लेषण</small></a>
      <a class="quick-tile yellow" href="#/numerology"><span class="q-icon">${icon('numerology')}</span><strong>अंक ज्योतिष</strong><small>मूलांक · भाग्यांक · लो शू · नामांक</small></a>
      <a class="quick-tile pink" href="#/varshphal"><span class="q-icon">${icon('varshphal')}</span><strong>वर्षफल</strong><small>सूर्य प्रत्यागमन · मुंथा · वर्षेश</small></a>
      <a class="quick-tile mint" href="#/lalkitab"><span class="q-icon">${icon('lalkitab')}</span><strong>लाल किताब</strong><small>स्थिर घर · ग्रह स्थिति · सरल उपाय</small></a>
    </div>
  </section>

  <section class="section-block">
    <div class="section-head"><div><span class="eyebrow dark">आपके मार्गदर्शक</span><h2>तीन दृष्टियाँ, एक सच</h2></div></div>
    <div class="guides-grid">
      <article class="guide-card card coral">
        <div class="guide-art cosmic"><img src="/app/assets/img/cosmic-mage.webp" alt="Cosmic guide holding light" width="640" height="360" loading="lazy"></div>
        <div class="guide-copy"><span class="tag">ब्रह्मांडीय दृष्टि</span><h3>ज्योतिष का व्यापक नक्शा</h3><p>कुंडली, गोचर, दशा और वर्षफल — गणित की सटीकता, भाषा की सरलता।</p></div>
      </article>
      <article class="guide-card card yellow">
        <div class="guide-art tarot"><img src="/app/assets/img/tarot-mage.webp" alt="MyDivineAstro — the tarot mage" width="816" height="692" loading="lazy"></div>
        <div class="guide-copy"><span class="tag">MyDivineAstro</span><h3>टैरो और अंतर्ज्ञान</h3><p>जब मन में सवाल हो, कार्ड आईने की तरह साफ दिशा दिखाते हैं।</p></div>
      </article>
      <article class="guide-card card teal">
        <div class="guide-art shika"><img src="/app/assets/img/shikamaru.webp" alt="Shikamaru strategy card" width="360" height="640" loading="lazy"></div>
        <div class="guide-copy"><span class="tag">रणनीति</span><h3>शांत मन, स्पष्ट कदम</h3><p>शिकामारू की तरह — पहले देखो, फिर सोचो, फिर एक सही कदम उठाओ।</p></div>
      </article>
    </div>
  </section>
  `;
}

export function mount() { /* AI buttons and tabs are handled by the central controller and data-ai attributes. */ }
