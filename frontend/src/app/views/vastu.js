// Vastu view: 8-direction compass, zone guide, self-check score, AI reading. Device compass supported when available.
import { esc, icon, toast } from '../ui.js';
import { buildReadingContext } from '../ephemeris.js';
import { aiBlock } from './dashboard.js';
import { getLang, T, localize } from '../i18n.js';
const DIR_SHORT = { North: 'N', 'North-East': 'NE', East: 'E', 'South-East': 'SE', South: 'S', 'South-West': 'SW', West: 'W', 'North-West': 'NW' };

const DIRS = [
  { key: 'n', hi: 'उत्तर', en: 'North', angle: 0, deity: 'कुबेर', element: 'जल', color: 'नीला / सफेद', rooms: 'मुख्य द्वार, बैठक, नकद व कीमती सामान', avoid: 'आग, कचरा, भारी भंडारण', remedy: 'उत्तर दिशा खुली, हल्की और साफ रखें। यहाँ जल पात्र या हरा पौधा रखें।' },
  { key: 'ne', hi: 'ईशान (उ०-पू०)', en: 'North-East', angle: 45, deity: 'ईशान / शिव', element: 'जल + आकाश', color: 'हल्का पीला / सफेद', rooms: 'पूजा घर, ध्यान, अध्ययन, जल स्रोत', avoid: 'शौचालय, रसोई, कचरा, भारी सामान', remedy: 'ईशान कोण सबसे हल्का, खुला और पवित्र रखें। यहाँ भगवान की तस्वीर या तुलसी रखें।' },
  { key: 'e', hi: 'पूर्व', en: 'East', angle: 90, deity: 'इंद्र', element: 'वायु', color: 'सफेद / हल्का हरा', rooms: 'प्रवेश द्वार, बैठक, खिड़कियाँ, अध्ययन', avoid: 'भारी सामान, अंधेरा कोना, शौचालय', remedy: 'पूर्व में बड़ी खिड़की या खुला स्थान रखें; सुबह की धूप और हवा आने दें।' },
  { key: 'se', hi: 'आग्नेय (द०-पू०)', en: 'South-East', angle: 135, deity: 'अग्नि', element: 'अग्नि', color: 'लाल / नारंगी', rooms: 'रसोई, इलेक्ट्रिकल, जनरेटर, पानी की व्यवस्था', avoid: 'पूजा घर, पानी का भंडार, शयनकक्ष', remedy: 'रसोई में चूल्हा दक्षिण-पूर्व की ओर और सिंक उत्तर-पश्चिम की ओर रखें; गैस-सिलेंडर सुरक्षित रखें।' },
  { key: 's', hi: 'दक्षिण', en: 'South', angle: 180, deity: 'यम', element: 'अग्नि', color: 'लाल / गुलाबी', rooms: 'शयनकक्ष, कार्यालय, भारी फर्नीचर', avoid: 'मुख्य द्वार, पूजा, जल स्रोत', remedy: 'दक्षिण दीवार पर भारी अलमारी रखें; दक्षिण-पूर्व से दक्षिण-पश्चिम तक भारीपन संतुलन देता है।' },
  { key: 'sw', hi: 'नैऋत्य (द०-प०)', en: 'South-West', angle: 225, deity: 'नैऋत्य / राक्षस', element: 'पृथ्वी', color: 'पीला / भूरा', rooms: 'मास्टर बेडरूम, भारी भंडारण, घर का मुखिया', avoid: 'पूजा घर, जल स्रोत, खाली जगह', remedy: 'नैऋत्य कोण को भारी रखें और वहाँ मुखिया का कमरा या भारी अलमारी रखें।' },
  { key: 'w', hi: 'पश्चिम', en: 'West', angle: 270, deity: 'वरुण', element: 'वायु', color: 'सफेद / हल्का नीला', rooms: 'भोजन कक्ष, बच्चों का कमरा, स्टोर, गेस्ट रूम', avoid: 'कचरा, टूटा सामान, अंधेरा', remedy: 'पश्चिम में भोजन कक्ष रखें; खिड़कियों से शाम की हवा आने दें और रोशनी रखें।' },
  { key: 'nw', hi: 'वायव्य (उ०-प०)', en: 'North-West', angle: 315, deity: 'वायु', element: 'वायु', color: 'सफेद / हल्का नीला', rooms: 'अतिथि कक्ष, स्टोर, दवाइयाँ, बैठक', avoid: 'रसोई, पूजा घर, भारी सामान', remedy: 'वायव्य में हल्का सामान रखें; शौचालय यहाँ हो तो दरवाजा बंद और वेंटिलेशन अच्छा रखें।' }
];
const CHECKS = [
  { key: 'door', text: 'मुख्य द्वार उत्तर, पूर्व या ईशान की ओर है' },
  { key: 'ne', text: 'ईशान (उत्तर-पूर्व) कोना साफ, खुला और हल्का है' },
  { key: 'kitchen', text: 'रसोई दक्षिण-पूर्व (आग्नेय) में है' },
  { key: 'bed', text: 'मुख्य शयनकक्ष दक्षिण-पश्चिम (नैऋत्य) में है' },
  { key: 'heavy', text: 'भारी फर्नीचर दक्षिण या पश्चिम-दक्षिण में है' },
  { key: 'toilet', text: 'शौचालय ईशान या मध्य (ब्रह्मस्थान) में नहीं है' },
  { key: 'center', text: 'घर का मध्य भाग खुला और हल्का है' },
  { key: 'light', text: 'घर में पर्याप्त दिन की रोशनी और हवा आती है' }
];
const state = { dir: 'n', checks: {}, boundProfile: '' };

function scoreOf() {
  const yes = CHECKS.filter((c) => state.checks[c.key]).length;
  const bonus = ['n', 'ne', 'e'].includes(state.dir) ? 20 : 12;
  const base = Math.round((yes / CHECKS.length) * 80);
  return Math.min(100, base + bonus);
}
function zoneLabel(score) {
  if (score >= 80) return 'संतुलित और खुला घर';
  if (score >= 60) return 'अच्छा — कुछ सुधार लाभ देंगे';
  if (score >= 40) return 'मध्यम — मुख्य कोनों पर ध्यान दें';
  return 'बुनियादी सुधारों से शुरुआत करें';
}
function vastuContext(c, dir, score) {
  const yes = CHECKS.filter((c) => state.checks[c.key]);
  const no = CHECKS.filter((c) => !state.checks[c.key]);
  return `VASTU PROFILE: Selected entrance/main direction: ${dir.hi} (${dir.en}); element ${dir.element}; deity ${dir.deity}. Simple self-check score: ${score}/100 (${zoneLabel(score)}). Positive checks: ${yes.map((c) => c.text).join('; ') || 'none'}. Missing checks: ${no.map((c) => c.text).join('; ') || 'none'}. Direction guide — supportive rooms: ${dir.rooms}; avoid: ${dir.avoid}; remedy: ${dir.remedy}. Note: this is a simple directional self-check, not a full site survey.`;
}

export async function render(ctx) {
  const d = await ctx.ensureData();
  if (state.boundProfile !== d.profile.id) { state.boundProfile = d.profile.id; state.dir = 'n'; state.checks = {}; }
  const dir = DIRS.find((x) => x.key === state.dir) || DIRS[0];
  const score = scoreOf();
  ctx.setReadingContext('vastu', {
    mode: 'vastu',
    focus: 'मेरे घर की दिशा और वास्तु स्व-जाँच के आधार पर सबसे उपयोगी सुधार क्या हैं?',
    context: buildReadingContext(d.chart, { vastu: vastuContext(d.chart, dir, score), transits: d.transits })
  });
  return `
  <div class="view-head">
    <div>
      <p class="view-date">वास्तु शास्त्र · 8 दिशाएँ · 5 तत्व</p>
      <h1 class="view-title">दिशा और संतुलन <span class="title-dot">।</span></h1>
      <p class="view-sub">घर का मुख्य द्वार या जिस दिशा पर विशेष ध्यान देना है उसे चुनें। साथ में आठ सरल प्रश्नों की स्व-जाँच से अपने घर का संतुलन समझें।</p>
    </div>
  </div>

  <div class="vastu-grid">
    <section class="card compass-card">
      <div class="card-head"><div><span class="eyebrow dark">दिशा चुनें</span><h3>${esc(T(dir.en, dir.hi))}${getLang() === 'hi' ? ` <small>${esc(dir.en)}</small>` : ''}</h3></div><span class="chip yellow">${esc(localize(dir.element))}</span></div>
      <div class="compass-wrap">
        <svg class="compass" viewBox="0 0 260 260" role="img" aria-label="Vastu compass">
          <circle cx="130" cy="130" r="116" class="compass-bg"/>
          <circle cx="130" cy="130" r="92" class="compass-ring"/>
          <circle cx="130" cy="130" r="58" class="compass-ring inner"/>
          ${DIRS.map((dd) => {
            const a = (dd.angle - 90) * Math.PI / 180;
            const x = 130 + Math.cos(a) * 101, y = 130 + Math.sin(a) * 101;
            return `<text x="${x.toFixed(1)}" y="${(y + 5).toFixed(1)}" class="compass-dir ${dd.key === dir.key ? 'active' : ''}">${esc(T(DIR_SHORT[dd.en] || dd.en, dd.hi.split(' ')[0]))}</text>`;
          }).join('')}
          <g style="transform: rotate(${dir.angle}deg); transform-origin: 130px 130px; transition: transform .4s cubic-bezier(.2,.9,.3,1.2)">
            <path d="M130 48 142 130 130 118 118 130Z" fill="#FF6B5E" stroke="#1B1A17" stroke-width="2.5" stroke-linejoin="round"/>
            <path d="M130 212 142 130 130 142 118 130Z" fill="#FFFDF8" stroke="#1B1A17" stroke-width="2.5" stroke-linejoin="round"/>
            <circle cx="130" cy="130" r="7" fill="#FFD84D" stroke="#1B1A17" stroke-width="2.5"/>
          </g>
        </svg>
        <button class="btn ghost sm compass-device-btn" type="button" id="vastuDeviceBtn">${icon('compass')} फोन का कंपास</button>
      </div>
      <div class="dir-buttons">
        ${DIRS.map((dd) => `<button type="button" class="dir-btn ${dd.key === dir.key ? 'active' : ''}" data-dir="${dd.key}">${esc(T(dd.en, dd.hi))}${getLang() === 'hi' ? `<small>${esc(dd.en)}</small>` : ''}</button>`).join('')}
      </div>
      <p class="small-note">कम्पास बटन केवल सहायक है — फोन की दिशा हमेशा सटीक नहीं होती। भरोसे के लिए घर का नक्शा या असली कम्पास देखें।</p>
    </section>

    <section class="stack">
      <div class="card mini-info coral">
        <span class="eyebrow dark">${esc(T(dir.en, dir.en + ' · ' + dir.hi))}</span>
        <h3>${esc(localize(dir.deity))} · ${esc(localize(dir.element))} ${T('element', 'तत्व')}</h3>
        <p>${esc(localize(dir.remedy))}</p>
      </div>
      <div class="card mini-info teal">
        <span class="eyebrow dark">उपयुक्त कमरे / उपयोग</span>
        <p>${esc(localize(dir.rooms))}</p>
        <span class="eyebrow dark">इस दिशा में टालें</span>
        <p>${esc(localize(dir.avoid))}</p>
        <p class="small-note">रंग संकेत: ${esc(localize(dir.color))}</p>
      </div>
    </section>
  </div>

  <section class="card panic-card">
    <div class="card-head"><div><span class="eyebrow dark">वास्तु स्व-जाँच</span><h3>आपके घर का सरल संतुलन स्कोर</h3></div><div class="vastu-score"><strong>${score}</strong><span>/ 100</span></div></div>
    <div class="meter big"><span style="width:${score}%"></span></div>
    <p class="vastu-zone">${esc(zoneLabel(score))}</p>
    <div class="vastu-checks">
      ${CHECKS.map((c) => `<label class="vastu-check ${state.checks[c.key] ? 'yes' : ''}"><input type="checkbox" data-check="${c.key}" ${state.checks[c.key] ? 'checked' : ''}><span class="check-box">${state.checks[c.key] ? icon('check') : ''}</span><span>${esc(c.text)}</span></label>`).join('')}
    </div>
    <p class="small-note">यह केवल दिशा-आधारित सरल स्व-जाँच है, पूरा साइट सर्वे नहीं। स्कोर सुधार की दिशा बताने के लिए है, घर को "अशुभ" कहने के लिए नहीं।</p>
  </section>

  ${aiBlock('vastu', { title: 'AI वास्तु मार्गदर्शन', btnText: 'सरल वास्तु सुझाव पढ़ें', hint: 'चुनी हुई दिशा और आपकी स्व-जाँच के आधार पर 3–5 व्यावहारिक सुधार।' })}
  `;
}

export function mount(ctx, root) {
  root.querySelectorAll('[data-dir]').forEach((btn) => btn.addEventListener('click', () => {
    state.dir = btn.dataset.dir;
    ctx.rerender();
  }));
  root.querySelectorAll('[data-check]').forEach((cb) => cb.addEventListener('change', () => {
    state.checks[cb.dataset.check] = cb.checked;
    const dir = DIRS.find((x) => x.key === state.dir) || DIRS[0];
    const score = scoreOf();
    const scoreEl = root.querySelector('.vastu-score strong');
    if (scoreEl) scoreEl.textContent = String(score);
    const meter = root.querySelector('.meter.big span');
    if (meter) meter.style.width = score + '%';
    const zone = root.querySelector('.vastu-zone');
    if (zone) zone.textContent = zoneLabel(score);
    cb.closest('.vastu-check')?.classList.toggle('yes', cb.checked);
    const box = cb.closest('.vastu-check')?.querySelector('.check-box');
    if (box) box.innerHTML = cb.checked ? icon('check') : '';
    ctx.setReadingContext('vastu', {
      mode: 'vastu',
      focus: 'मेरे घर की दिशा और वास्तु स्व-जाँच के आधार पर सबसे उपयोगी सुधार क्या हैं?',
      context: buildReadingContext(ctx.lastData().chart, { vastu: vastuContext(ctx.lastData().chart, dir, score), transits: ctx.lastData().transits })
    });
  }));
  root.querySelector('#vastuDeviceBtn')?.addEventListener('click', async () => {
    try {
      if (typeof DeviceOrientationEvent === 'undefined') { toast('इस डिवाइस पर कम्पास उपलब्ध नहीं है।', 'info'); return; }
      if (typeof DeviceOrientationEvent.requestPermission === 'function') {
        const perm = await DeviceOrientationEvent.requestPermission();
        if (perm !== 'granted') { toast('कम्पास की अनुमति नहीं मिली।', 'info'); return; }
      }
      toast('फोन को सीधा रखकर घर के मुख्य द्वार की ओर देखें…', 'info');
      let got = false;
      const handler = (e) => {
        const heading = typeof e.webkitCompassHeading === 'number' ? e.webkitCompassHeading : (e.alpha != null ? 360 - e.alpha : null);
        if (heading == null) return;
        got = true;
        const idx = Math.round(((heading % 360) / 45)) % 8;
        // heading 0 = North, 45 = NE, 90 = East...
        if (DIRS[idx] && DIRS[idx].key !== state.dir) { state.dir = DIRS[idx].key; ctx.rerender(); }
      };
      window.addEventListener('deviceorientation', handler, { once: false });
      setTimeout(() => {
        window.removeEventListener('deviceorientation', handler);
        if (!got) toast('कम्पास डेटा नहीं मिला — नीचे से दिशा चुनें।', 'info');
      }, 6000);
    } catch (_e) { toast('कम्पास उपलब्ध नहीं है — नीचे से दिशा चुनें।', 'info'); }
  });
}
