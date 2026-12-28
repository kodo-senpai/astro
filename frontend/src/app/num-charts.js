// Pure-SVG chart options for the Numerology view (no external libraries).
import { getLang } from './i18n.js';

const l = (en, hi) => (getLang() === 'hi' ? hi : en);
const C = ['#FF6B5E', '#2EC4B6', '#FFD84D', '#A78BFA', '#FFA7C4', '#22A99C', '#6FB7E8', '#FFA94D', '#8C7A5B'];
const INK = '#1B1A17', MUTED = '#766C5C', PAPER = '#FFFDF8';
const numColor = (n) => C[((Number(n) || 1) - 1 + 9) % 9];
const reduceSingle = (n) => { n = Math.abs(Math.trunc(Number(n) || 0)); while (n > 9) n = String(n).split('').reduce((s, d) => s + Number(d), 0); return n; };

export const NUM_CHART_TABS = [
  { key: 'bars', en: 'Core numbers', hi: 'मुख्य अंक' },
  { key: 'radar', en: 'Radar', hi: 'रेडार' },
  { key: 'donut', en: 'Harmony donut', hi: 'तालमेल डोनट' },
  { key: 'line', en: '9-year line', hi: '9-वर्ष रेखा' },
  { key: 'heat', en: 'Lo Shu heat grid', hi: 'लो शू हीट ग्रिड' },
  { key: 'planes', en: 'Planes bars', hi: 'तल बार' }
];

const CORE_LABELS = [
  ['Driver', 'मूलांक'], ['Conductor', 'भाग्यांक'], ['Life Path', 'लाइफ पाथ'], ['Expression', 'अभिव्यक्ति'],
  ['Soul Urge', 'सोल अर्ज'], ['Personality', 'पर्सनैलिटी'], ['Birthday', 'बर्थडे'], ['Chaldean', 'कैल्डियन']
];
const PLANE_SHORT = [
  ['Mental (4-9-2)', 'मानसिक (4-9-2)'], ['Emotional (3-5-7)', 'भावनात्मक (3-5-7)'], ['Practical (8-1-6)', 'व्यावहारिक (8-1-6)'],
  ['Thought (4-3-8)', 'विचार (4-3-8)'], ['Will (9-5-1)', 'इच्छाशक्ति (9-5-1)'], ['Action (2-7-6)', 'क्रिया (2-7-6)'],
  ['Golden (4-5-6)', 'स्वर्ण योग (4-5-6)'], ['Silver (2-5-8)', 'रजत योग (2-5-8)']
];

function fig(inner, label, caption) {
  return `<figure class="num-chart-fig">
    <svg viewBox="0 0 680 330" role="img" aria-label="${label}" preserveAspectRatio="xMidYMid meet">${inner}</svg>
    <figcaption>${caption}</figcaption>
  </figure>`;
}
function svgText(x, y, text, opts = {}) {
  const { size = 11, weight = 700, fill = INK, anchor = 'middle', cls = '' } = opts;
  return `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}"${cls ? ` class="${cls}"` : ''}>${text}</text>`;
}

// 1. Vertical bars for core numbers.
function barsChart(num) {
  const vals = num.core.slice(0, 8).map((c) => c.value);
  const slot = 76, left = 28, baseY = 252, topY = 48, maxV = Math.max(33, ...vals);
  let s = '';
  for (let g = 0; g <= 3; g++) {
    const gy = baseY - (g / 3) * (baseY - topY);
    s += `<line x1="${left}" y1="${gy}" x2="${660}" y2="${gy}" stroke="rgba(27,26,23,.12)" stroke-width="1.2" stroke-dasharray="4 5"/>`;
  }
  vals.forEach((v, i) => {
    const cx = left + slot * (i + 0.5);
    const h = 12 + (v / maxV) * (baseY - topY - 10);
    const x = cx - 21, y = baseY - h;
    const lab = CORE_LABELS[i];
    s += `<rect x="${x}" y="${y}" width="42" height="${h}" rx="9" fill="${numColor(v)}" stroke="${INK}" stroke-width="2.2"/>`;
    s += svgText(cx, y - 7, v, { size: 16 });
    s += `<text x="${cx}" y="${baseY + 20}" font-size="11" font-weight="700" fill="${INK}" text-anchor="middle">${lab[0].split(' ').map((w, k) => `<tspan x="${cx}" dy="${k === 0 ? 0 : 13}">${w}</tspan>`).join('')}</text>`;
  });
  return fig(s, l('Bar chart of core numerology numbers', 'मुख्य अंक ज्योतिष अंकों का बार चार्ट'),
    l('Bar chart — Driver, Conductor, Life Path, Name and Birthday numbers. Taller bar means a higher raw number (11/22/33 master numbers are shown as-is).',
      'बार चार्ट — मूलांक, भाग्यांक, लाइफ पाथ, नामांक और बर्थडे अंक। ऊँची छड़ बड़े मूल अंक को दिखाती है (11/22/33 मास्टर नंबर वैसे ही दिखाए गए हैं)।'));
}

// 2. Radar chart for the six Lo Shu planes.
function radarChart(num) {
  const cx = 340, cy = 166, R = 102;
  const vals = num.planes.map((p) => p.present);
  const N = vals.length || 8;
  const step = 360 / N;
  const pt = (i, r) => {
    const a = (-90 + i * step) * Math.PI / 180;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  };
  let s = '';
  [1, 2, 3].forEach((ring) => {
    const pts = Array.from({ length: N }, (_, i) => pt(i, (R * ring) / 3).join(',')).join(' ');
    s += `<polygon points="${pts}" fill="${ring === 3 ? '#FFFBF4' : 'none'}" stroke="rgba(27,26,23,.18)" stroke-width="1.4" ${ring < 3 ? 'stroke-dasharray="3 4"' : ''}/>`;
  });
  Array.from({ length: N }, (_, i) => i).forEach((i) => {
    const [x, y] = pt(i, R);
    s += `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="rgba(27,26,23,.18)" stroke-width="1.3"/>`;
  });
  const poly = vals.map((v, i) => pt(i, (R * Math.max(v, 0.12)) / 3).join(',')).join(' ');
  s += `<polygon points="${poly}" fill="rgba(46,196,182,.35)" stroke="${INK}" stroke-width="2.4"/>`;
  vals.forEach((v, i) => {
    const [x, y] = pt(i, (R * Math.max(v, 0.12)) / 3);
    s += `<circle cx="${x}" cy="${y}" r="5.5" fill="${v === 3 ? '#FF6B5E' : v === 0 ? PAPER : '#2EC4B6'}" stroke="${INK}" stroke-width="2"/>`;
    const [lx, ly] = pt(i, R + 34);
    const anchor = Math.abs(lx - cx) < 8 ? 'middle' : lx > cx ? 'start' : 'end';
    const label = l(PLANE_SHORT[i][0], PLANE_SHORT[i][1]);
    s += svgText(lx, ly - 2, label, { size: 10, anchor });
    s += svgText(lx, ly + 12, `${v}/3${v === 3 ? ' ✓' : ''}`, { size: 10, fill: v === 3 ? '#1E8D82' : MUTED, anchor });
  });
  s += `<circle cx="${cx}" cy="${cy}" r="3.5" fill="${INK}"/>`;
  return fig(s, l('Radar chart of Lo Shu planes', 'लो शू तलों का रडार चार्ट'),
    l('Radar chart — 0 to 3 for each Lo Shu plane. A filled outer corner means the plane is complete; a point near the centre is a growth area.',
      'रेडार चार्ट — हर लो शू तल के लिए 0 से 3। बाहरी कोना भरा होना तल पूर्ण होने का संकेत है; केंद्र के पास बिंदु विकास क्षेत्र है।'));
}

// 3. Donut chart for name-number harmony with Driver.
function harmonyOf(num) {
  const hasName = (num.chaldeanSum || 0) > 0;
  if (!hasName) return { pct: 0, label: l('Add a Roman name', 'रोमन नाम जोड़ें'), tone: MUTED };
  if (num.friendly.includes(num.chaldean)) return { pct: 100, label: l('Friendly', 'अनुकूल'), tone: '#22A99C' };
  if (num.friendly.includes(reduceSingle(num.chaldeanSum + 1)) || num.friendly.includes(reduceSingle(num.chaldeanSum - 1))) return { pct: 68, label: l('Nearly friendly', 'लगभग अनुकूल'), tone: '#FFA94D' };
  return { pct: 35, label: l('Needs balancing', 'संतुलन आवश्यक'), tone: '#FF6B5E' };
}
function donutChart(num) {
  const h = harmonyOf(num);
  const cx = 190, cy = 170, r = 86, sw = 30;
  const circ = 2 * Math.PI * r;
  const dash = (h.pct / 100) * circ;
  let s = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#F1E5D4" stroke-width="${sw}"/>`;
  s += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${h.tone}" stroke-width="${sw}" stroke-linecap="round" stroke-dasharray="${dash.toFixed(1)} ${circ.toFixed(1)}" transform="rotate(-90 ${cx} ${cy})"/>`;
  s += `<circle cx="${cx}" cy="${cy}" r="${r - sw / 2 - 6}" fill="${PAPER}" stroke="${INK}" stroke-width="2"/>`;
  s += svgText(cx, cy - 4, h.pct ? `${h.pct}%` : '—', { size: 30 });
  s += svgText(cx, cy + 18, l('Harmony', 'तालमेल'), { size: 11, fill: MUTED });
  s += `<rect x="360" y="34" width="288" height="262" rx="16" fill="${PAPER}" stroke="${INK}" stroke-width="2.2"/>`;
  s += svgText(380, 66, l('Name–birth harmony', 'नाम–जन्म तालमेल'), { size: 14, anchor: 'start' });
  const rows = [
    [l('Driver (Mulank)', 'मूलांक'), num.driver],
    [l('Conductor', 'भाग्यांक'), num.conductor],
    [l('Chaldean name', 'कैल्डियन नामांक'), num.chaldeanSum ? num.chaldean : '—'],
    [l('Harmony', 'तालमेल'), h.label]
  ];
  rows.forEach((row, i) => {
    const y = 104 + i * 44;
    s += svgText(380, y, row[0], { size: 11.5, fill: MUTED, anchor: 'start', weight: 600 });
    if (i < 3) {
      s += `<circle cx="602" cy="${y + 12}" r="15" fill="${i === 2 && !num.chaldeanSum ? '#EFE7DA' : numColor(row[1])}" stroke="${INK}" stroke-width="2"/>`;
      s += svgText(602, y + 17, row[1], { size: 13 });
    } else {
      s += svgText(380, y + 19, row[1], { size: 13, anchor: 'start' });
    }
  });
  return fig(s, l('Donut chart of name and birth number harmony', 'नाम और जन्म अंक तालमेल का डोनट चार्ट'),
    l('Donut chart — compares your Chaldean name number with the friendly numbers for your Driver (birth number). 100% means the name number is friendly, 68% close, 35% needs balancing.',
      'डोनट चार्ट — आपके कैल्डियन नामांक की तुलना मूलांक के अनुकूल अंकों से। 100% अनुकूल, 68% निकट, 35% संतुलन की ज़रूरत।'));
}

// 4. 9-year personal-year cycle line chart.
function lineChart(num) {
  const [y, m, d] = String(num.date || '').split('-').map(Number);
  if (!y || !m || !d) return fig('', l('Line chart', 'रेखा चार्ट'), '');
  const startYear = num.currentYear;
  const years = Array.from({ length: 9 }, (_, i) => startYear + i);
  const vals = years.map((yy) => reduceSingle(reduceSingle(d) + reduceSingle(m) + reduceSingle(yy)));
  const x0 = 54, x1 = 642, yTop = 44, yBot = 252;
  const X = (i) => x0 + (i * (x1 - x0)) / (years.length - 1);
  const Y = (v) => yBot - ((v - 1) / 8) * (yBot - yTop);
  let s = '';
  [1, 3, 5, 7, 9].forEach((g) => {
    s += `<line x1="${x0}" y1="${Y(g)}" x2="${x1}" y2="${Y(g)}" stroke="rgba(27,26,23,.13)" stroke-width="1.2" stroke-dasharray="4 5"/>`;
    s += svgText(x0 - 12, Y(g) + 4, g, { size: 11, fill: MUTED });
  });
  const pts = vals.map((v, i) => `${X(i)},${Y(v)}`).join(' ');
  s += `<polyline points="${pts}" fill="none" stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`;
  vals.forEach((v, i) => {
    const x = X(i), yy = Y(v);
    if (i === 0) s += `<circle cx="${x}" cy="${yy}" r="11" fill="none" stroke="#FF6B5E" stroke-width="2.5" stroke-dasharray="3 3"/>`;
    s += `<circle cx="${x}" cy="${yy}" r="6.5" fill="${numColor(v)}" stroke="${INK}" stroke-width="2.2"/>`;
    s += svgText(x, yy - 14, v, { size: 13 });
    s += svgText(x, yBot + 22, String(years[i]).slice(2), { size: 11, fill: i === 0 ? INK : MUTED });
  });
  s += `<rect x="${x0 - 22}" y="282" width="12" height="12" rx="3" fill="#FF6B5E" stroke="${INK}" stroke-width="1.5"/>`;
  s += svgText(x0 + 0, 293, l(`Now: ${years[0]} · next 9 personal years`, `अभी: ${years[0]} · अगले 9 व्यक्तिगत वर्ष`), { size: 11, anchor: 'start', fill: MUTED, weight: 600 });
  return fig(s, l('Line chart of nine personal years', 'नौ व्यक्तिगत वर्षों का रेखा चार्ट'),
    l('Line chart — your personal-year cycle from this year to the next eight years, computed from your birth day and month. Values repeat 1 to 9.',
      'रेखा चार्ट — इस वर्ष से अगले आठ वर्षों का व्यक्तिगत वर्ष चक्र, जन्म दिन और माह से। मान 1 से 9 तक दोहराते हैं।'));
}

// 5. Lo Shu heat grid.
function heatChart(num) {
  const grid = num.loShuRows.flat();
  const cell = 90, gap = 8, gx = 44, gy = 30;
  const fillFor = (c) => (c === 0 ? '#F3E8D8' : c === 1 ? '#DDF8EC' : c === 2 ? '#9BE7D2' : c === 3 ? '#FFE38A' : '#FFB4AB');
  let s = '';
  grid.forEach((n, i) => {
    const r = Math.floor(i / 3), col = i % 3;
    const x = gx + col * (cell + gap), y = gy + r * (cell + gap);
    const c = num.counts[n] || 0;
    s += `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" rx="16" fill="${fillFor(c)}" stroke="${INK}" stroke-width="2.4"/>`;
    s += svgText(x + cell / 2, y + 50, n, { size: 32, fill: c === 0 ? '#B8AB96' : INK });
    s += svgText(x + cell / 2, y + 74, c ? `×${c}` : '—', { size: 12, fill: c === 0 ? '#A79D8C' : '#3B352B', weight: 700 });
  });
  // Side panel
  s += `<rect x="372" y="30" width="272" height="286" rx="16" fill="${PAPER}" stroke="${INK}" stroke-width="2.2"/>`;
  s += svgText(392, 62, l('Lo Shu heat map', 'लो शू हीट मैप'), { size: 14, anchor: 'start' });
  [['#F3E8D8', l('0 repeat', '0 बार')], ['#DDF8EC', l('1 repeat', '1 बार')], ['#9BE7D2', l('2 repeats', '2 बार')], ['#FFE38A', l('3 repeats', '3 बार')], ['#FFB4AB', l('4+ repeats', '4+ बार')]].forEach((row, i) => {
    s += `<rect x="394" y="${82 + i * 23}" width="15" height="15" rx="4" fill="${row[0]}" stroke="${INK}" stroke-width="1.5"/>`;
    s += svgText(418, 94 + i * 23, row[1], { size: 11, anchor: 'start', fill: MUTED, weight: 600 });
  });
  const strong = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((n) => (num.counts[n] || 0) >= 2);
  s += svgText(392, 226, l('Strong (2+):', 'प्रबल (2+):'), { size: 11, anchor: 'start', fill: MUTED, weight: 700 });
  s += svgText(392, 247, strong.length ? strong.join(' · ') : '—', { size: 14, anchor: 'start' });
  s += svgText(392, 279, l('Missing:', 'अनुपस्थित:'), { size: 11, anchor: 'start', fill: MUTED, weight: 700 });
  s += svgText(392, 300, num.missing.length ? num.missing.join(' · ') : l('none', 'कोई नहीं'), { size: 14, anchor: 'start' });
  return fig(s, l('Lo Shu heat grid of birth digits', 'जन्म अंकों का लो शू हीट ग्रिड'),
    l('Heat grid — the 3×3 Lo Shu square from your birth date digits. Brighter cells repeat more often and show naturally strong energies; empty cells are growth areas.',
      'हीट ग्रिड — जन्म तिथि के अंकों से 3×3 लो शू वर्ग। गहरे रंग अधिक पुनरावृत्ति और स्वाभाविक रूप से प्रबल ऊर्जा दिखाते हैं; खाली घर विकास क्षेत्र हैं।'));
}

// 6. Horizontal bars for six plane completeness scores.
function planesChart(num) {
  const x0 = 208, w = 300, h = 22;
  let s = '';
  num.planes.forEach((p, i) => {
    const y = 38 + i * 45;
    const lab = l(PLANE_SHORT[i][0], PLANE_SHORT[i][1]);
    s += svgText(24, y + 16, lab, { size: 11.5, anchor: 'start' });
    s += `<rect x="${x0}" y="${y}" width="${w}" height="${h}" rx="11" fill="#F3E8D8" stroke="${INK}" stroke-width="2"/>`;
    const fw = (p.present / 3) * w;
    if (fw > 0) s += `<rect x="${x0}" y="${y}" width="${Math.max(fw, 14)}" height="${h}" rx="11" fill="${p.complete ? '#8BE0C0' : p.present === 2 ? '#FFD84D' : '#FFA7C4'}" stroke="${INK}" stroke-width="2"/>`;
    s += svgText(x0 + w + 16, y + 16, `${p.present}/3`, { size: 12, anchor: 'start' });
    if (p.complete) {
      s += `<rect x="${x0 + w + 54}" y="${y - 1}" width="88" height="24" rx="12" fill="#FFD84D" stroke="${INK}" stroke-width="1.8"/>`;
      s += svgText(x0 + w + 98, y + 15, l('Complete', 'पूर्ण'), { size: 10.5 });
    }
  });
  s += svgText(24, 316, l('Bonus: complete planes become stronger lines in the Lo Shu grid.', 'बोनस: पूर्ण तल लो शू ग्रिड में मजबूत रेखाएँ बनाते हैं।'), { size: 11, anchor: 'start', fill: MUTED, weight: 600 });
  return fig(s, l('Bars of Lo Shu plane completeness', 'लो शू तल पूर्णता के बार'),
    l('Planes bars — how many of the three numbers are present in each Lo Shu plane: Mind, Will, Action, Success, Resolve and Plan. 3/3 is a complete plane.',
      'तल बार — हर लो शू तल में तीन में से कितने अंक मौजूद हैं: मन, संकल्प, क्रिया, सफलता, निश्चय और योजना। 3/3 पूर्ण तल है।'));
}

export function numChartHtml(num, mode = 'bars') {
  if (!num) return '';
  switch (mode) {
    case 'radar': return radarChart(num);
    case 'donut': return donutChart(num);
    case 'line': return lineChart(num);
    case 'heat': return heatChart(num);
    case 'planes': return planesChart(num);
    default: return barsChart(num);
  }
}
