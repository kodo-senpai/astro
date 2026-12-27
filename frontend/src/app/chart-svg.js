// SVG renderers for North Indian and South Indian kundli charts, plus a Western zodiac wheel.
import { SIGNS, PLANET_BY_KEY } from './vedic-data.js';
import { norm360 } from './ephemeris.js';
import { esc } from './ui.js';

const SIGN_NUM = (s) => s + 1; // 1 = Aries ... 12 = Pisces
const NORTH_POS = [
  [180, 64], [92, 40], [48, 94], [90, 180], [48, 266], [92, 320],
  [180, 296], [268, 320], [312, 266], [270, 180], [312, 94], [268, 40]
];

function planetLabel(chart, key) {
  const p = chart.byKey?.[key] || chart.planets.find((x) => x.key === key);
  return p ? p.short + (p.retro ? '℞' : '') : key;
}

export function northChartSvg(chart, opts = {}) {
  const houses = opts.houses || chart.houses;
  const byKey = chart.byKey || Object.fromEntries(chart.planets.map((p) => [p.key, p]));
  const w = 360;
  const parts = [];
  parts.push(`<svg class="kundli-svg" viewBox="0 0 ${w} ${w}" role="img" aria-label="उत्तर भारतीय कुंडली चार्ट">`);
  parts.push(`<rect x="7" y="7" width="346" height="346" rx="11" class="k-bg"/>`);
  // Inner diamond and diagonals
  parts.push(`<path d="M7 7 L353 353 M353 7 L7 353" class="k-line"/>`);
  parts.push(`<path d="M180 7 L353 180 L180 353 L7 180 Z" class="k-line"/>`);
  // Sign numbers
  houses.forEach((h, i) => {
    const [x, y] = NORTH_POS[i];
    const signNo = SIGN_NUM(h.sign);
    // sign number sits near the boundary / corner of the region
    const offsets = [[0, -26], [-30, -6], [-34, 0], [0, -44], [-34, 0], [-30, 8], [0, 28], [30, 8], [34, 0], [0, -44], [34, 0], [30, -6]];
    const [ox, oy] = offsets[i];
    parts.push(`<text x="${x + ox}" y="${y + oy}" class="k-sign">${signNo}</text>`);
    const list = (h.planets || []).map((k) => planetLabel(chart, k));
    const n = list.length;
    const fs = n > 4 ? 9.5 : n > 2 ? 10.5 : 12;
    const gap = n > 4 ? 9.8 : 11.5;
    const startY = y - ((n - 1) * gap) / 2 + 3.5;
    list.forEach((label, j) => {
      const planetKey = h.planets[j];
      const color = byKey[planetKey]?.color || 'var(--ink)';
      parts.push(`<text x="${x}" y="${(startY + j * gap).toFixed(1)}" class="k-planet" style="font-size:${fs}px" fill="${esc(color)}">${esc(label)}</text>`);
    });
    if (!n) parts.push(`<circle cx="${x}" cy="${y}" r="2" class="k-empty"/>`);
  });
  // Lagna marker on house 1
  const [hx, hy] = NORTH_POS[0];
  parts.push(`<text x="${hx - 36}" y="${hy - 12}" class="k-lagna">लग्न</text>`);
  parts.push(`</svg>`);
  return parts.join('');
}

const SOUTH_GRID = [
  // [sign, col, row] in 4x4 grid (0-indexed)
  [11, 0, 0], [0, 1, 0], [1, 2, 0], [2, 3, 0],
  [10, 0, 1], [3, 3, 1],
  [9, 0, 2], [4, 3, 2],
  [8, 0, 3], [7, 1, 3], [6, 2, 3], [5, 3, 3]
];

export function southChartSvg(chart, opts = {}) {
  const houses = opts.houses || chart.houses;
  const byKey = chart.byKey || Object.fromEntries(chart.planets.map((p) => [p.key, p]));
  const ascSign = opts.ascSign ?? chart.ascSign;
  const planetsBySign = {};
  const vargaKey = opts.vargaKey || null;
  if (vargaKey) {
    for (const p of (opts.planets || chart.planets)) {
      const s = p[vargaKey];
      if (!planetsBySign[s]) planetsBySign[s] = [];
      planetsBySign[s].push(p.key);
    }
  } else {
    for (const h of houses) planetsBySign[h.sign] = h.planets || [];
  }
  const cell = 86, pad = 10, size = cell * 4 + pad * 2;
  const parts = [`<svg class="kundli-svg south" viewBox="0 0 ${size} ${size}" role="img" aria-label="दक्षिण भारतीय कुंडली चार्ट">`];
  parts.push(`<rect x="4" y="4" width="${size - 8}" height="${size - 8}" rx="10" class="k-bg"/>`);
  for (const [sign, col, row] of SOUTH_GRID) {
    const x = pad + col * cell, y = pad + row * cell;
    parts.push(`<rect x="${x}" y="${y}" width="${cell}" height="${cell}" class="k-cell"/>`);
    parts.push(`<text x="${x + 9}" y="${y + 18}" class="k-sign south-sign">${SIGNS[sign].symbol}</text>`);
    if (sign === ascSign) parts.push(`<line x1="${x + 4}" y1="${y + 4}" x2="${x + 26}" y2="${y + 26}" class="k-asc-line"/>`);
    const list = (planetsBySign[sign] || []).map((k) => planetLabel(chart, k));
    const n = list.length;
    const fs = n > 4 ? 10 : 12;
    const gap = n > 4 ? 12.5 : 15;
    const startY = y + 40 - ((n - 1) * gap) / 2;
    list.forEach((label, j) => {
      const key = (planetsBySign[sign] || [])[j];
      parts.push(`<text x="${x + cell / 2}" y="${(startY + j * gap).toFixed(1)}" class="k-planet" style="font-size:${fs}px" fill="${esc(byKey[key]?.color || 'var(--ink)')}">${esc(label)}</text>`);
    });
  }
  const cx = pad + cell * 2, cy = pad + cell * 2;
  parts.push(`<text x="${cx}" y="${cy - 6}" class="k-center">राशि चक्र</text>`);
  parts.push(`<text x="${cx}" y="${cy + 16}" class="k-center-sub">${esc(SIGNS[ascSign].hi)} लग्न</text>`);
  parts.push(`</svg>`);
  return parts.join('');
}

export function planetLegend(chart) {
  const list = chart.planets.filter((p) => chart.sidereal || !['uranus', 'neptune', 'pluto'].includes(p.key));
  return `<div class="planet-legend">${list.map((p) => `<span class="legend-item"><i style="background:${esc(p.color)}"></i>${esc(p.short)} = ${esc(p.hi)}${p.retro ? ' ℞' : ''}</span>`).join('')}</div>`;
}

// Circular Western zodiac wheel with planets placed at their tropical longitudes.
export function westernWheelSvg(chart) {
  const size = 340, c = size / 2, R = 148;
  const parts = [`<svg class="zodiac-wheel" viewBox="0 0 ${size} ${size}" role="img" aria-label="Western zodiac wheel">`];
  parts.push(`<circle cx="${c}" cy="${c}" r="${R + 8}" class="w-ring"/><circle cx="${c}" cy="${c}" r="${R - 24}" class="w-ring inner"/><circle cx="${c}" cy="${c}" r="56" class="w-ring inner2"/>`);
  for (let i = 0; i < 12; i++) {
    const a0 = (i * 30 - 90) * Math.PI / 180;
    const aMid = ((i + 0.5) * 30 - 90) * Math.PI / 180;
    const x1 = c + Math.cos(a0) * (R - 24), y1 = c + Math.sin(a0) * (R - 24);
    const x2 = c + Math.cos(a0) * (R + 8), y2 = c + Math.sin(a0) * (R + 8);
    parts.push(`<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" class="w-line"/>`);
    const sx = c + Math.cos(aMid) * (R - 8), sy = c + Math.sin(aMid) * (R - 8);
    parts.push(`<text x="${sx.toFixed(1)}" y="${(sy + 5).toFixed(1)}" class="w-sign">${SIGNS[i].symbol}</text>`);
  }
  // houses cusp lines from Placidus if available
  const planets = chart.planets;
  const buckets = {};
  for (const p of planets) {
    const lon = norm360(p.lon);
    const bucket = Math.round(lon / 12) % 30;
    buckets[bucket] = (buckets[bucket] || 0) + 1;
    const spread = (buckets[bucket] - 1) * 8;
    const r = R - 44 - spread;
    const ang = (lon - 90) * Math.PI / 180;
    const x = c + Math.cos(ang) * r, y = c + Math.sin(ang) * r;
    parts.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="12" fill="${esc(p.color)}" stroke="#1B1A17" stroke-width="1.8"/>`);
    parts.push(`<text x="${x.toFixed(1)}" y="${(y + 4).toFixed(1)}" class="w-planet">${esc(p.symbol)}</text>`);
  }
  // Ascendant marker
  const aAsc = (chart.asc.lon - 90) * Math.PI / 180;
  const ax = c + Math.cos(aAsc) * (R + 14), ay = c + Math.sin(aAsc) * (R + 14);
  parts.push(`<line x1="${c}" y1="${c}" x2="${(c + Math.cos(aAsc) * (R + 14)).toFixed(1)}" y2="${(c + Math.sin(aAsc) * (R + 14)).toFixed(1)}" class="w-asc-line"/>`);
  parts.push(`<circle cx="${ax.toFixed(1)}" cy="${ay.toFixed(1)}" r="5" fill="#FF6B5E" stroke="#1B1A17" stroke-width="2"/>`);
  parts.push(`<text x="${c}" y="${c + 5}" class="w-center">ASC ${esc(chart.asc.signEn)}</text>`);
  parts.push(`</svg>`);
  return parts.join('');
}
