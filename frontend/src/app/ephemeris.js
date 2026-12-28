// Astro calculation engine — Swiss Ephemeris WASM (Lahiri sidereal, whole-sign Vedic charts,
// tropical Placidus for Western charts). All calculations run on-device.
import SwissEph from 'swisseph-wasm';
import { getLang, localize } from './i18n.js';
import {
  SIGNS, PLANETS, PLANET_BY_KEY, NAKSHATRAS, DASHA_SEQUENCE, DASHA_BY_KEY, NAKSHATRA_LORDS,
  TITHI_NAMES, TITHI_NAMES_KRISHNA, YOGA_NAMES, KARANA_MOVABLE, WEEKDAYS_HI, WEEKDAYS_EN,
  RAHU_KAAL_INDEX, EXALTATION, OWN_SIGNS, MOOLATRIKONA, VASHYA_ORDER, VASHYA_MATRIX, VASHYA_LABEL,
  YONI_ORDER, YONI_LABEL, YONI_MATRIX, GANA_LABEL, ganaPoints, FRIENDSHIP, VARNA_LABEL,
  LAL_HOUSES, LAL_PLANET_THEME, LAL_SPECIFIC
} from './vedic-data.js';

const DAY_MS = 86400000;
const YEAR_MS = 365.2425 * DAY_MS;
const NAK_SPAN = 360 / 27;

let swePromise = null;
export async function initEphemeris() {
  if (!swePromise) {
    swePromise = (async () => {
      const swe = new SwissEph();
      await swe.initSwissEph();
      swe.set_sid_mode(swe.SE_SIDM_LAHIRI, 0, 0);
      return swe;
    })();
  }
  return swePromise;
}

// ---------- small utilities ----------
export const norm360 = (x) => ((x % 360) + 360) % 360;
export const norm180 = (x) => { let y = norm360(x); if (y > 180) y -= 360; return y; };
export const msToJd = (ms) => ms / DAY_MS + 2440587.5;
export const jdToMs = (jd) => (jd - 2440587.5) * DAY_MS;
export const signOf = (lon) => Math.floor(norm360(lon) / 30) % 12;
export const nakOf = (lon) => Math.floor(norm360(lon) / NAK_SPAN) % 27;
export const padaOf = (lon) => Math.floor((norm360(lon) % NAK_SPAN) / (NAK_SPAN / 4)) + 1;
export const navamsaSign = (lon) => Math.floor(norm360(lon) / (30 / 9)) % 12;
export function dasamsaSign(lon) {
  const l = norm360(lon);
  const s = Math.floor(l / 30);
  const part = Math.floor((l % 30) / 3);
  const start = s % 2 === 0 ? s : (s + 8) % 12;
  return (start + part) % 12;
}
export function degToDMS(deg) {
  const d = Math.floor(deg);
  const mFull = (deg - d) * 60;
  const m = Math.floor(mFull);
  const s = Math.round((mFull - m) * 60);
  return { d, m, s };
}
export const fmtDeg = (deg) => {
  const { d, m } = degToDMS(deg);
  return `${d}°${String(m).padStart(2, '0')}'`;
};
export const pad2 = (n) => String(n).padStart(2, '0');

export function tzOffsetMinutes(tz, date) {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit'
    }).formatToParts(date);
    const map = {};
    for (const p of parts) if (p.type !== 'literal') map[p.type] = Number(p.value);
    const asUTC = Date.UTC(map.year, map.month - 1, map.day, map.hour === 24 ? 0 : map.hour, map.minute, map.second);
    return Math.round((asUTC - date.getTime()) / 60000);
  } catch (_e) {
    return 0;
  }
}

// Convert a local wall-clock date/time in an IANA zone to UTC milliseconds.
export function localToUtcMs(dateStr, timeStr, tz) {
  const [y, m, d] = String(dateStr).split('-').map(Number);
  const [hh, mm] = String(timeStr || '12:00').split(':').map(Number);
  const naive = Date.UTC(y, m - 1, d, hh || 0, mm || 0, 0);
  let off = tzOffsetMinutes(tz, new Date(naive));
  let utc = naive - off * 60000;
  const off2 = tzOffsetMinutes(tz, new Date(utc));
  if (off2 !== off) utc = naive - off2 * 60000;
  return utc;
}

export function formatInTz(ms, tz, opts = {}) {
  try {
    return new Intl.DateTimeFormat(getLang() === 'hi' ? 'hi-IN' : 'en-IN', {
      timeZone: tz, day: '2-digit', month: 'short', year: 'numeric', ...opts
    }).format(new Date(ms));
  } catch (_e) {
    return new Date(ms).toISOString().slice(0, 10);
  }
}
export function formatTime(ms, tz) {
  return formatInTz(ms, tz, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', day: undefined, month: undefined, year: undefined });
}
export function formatDate(ms, tz) {
  return formatInTz(ms, tz, { day: '2-digit', month: 'short', year: 'numeric', hour: undefined, minute: undefined });
}
export function formatDateTime(ms, tz) {
  return formatInTz(ms, tz, { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
}
export function ymdInTz(ms, tz) {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(ms));
    const m = {};
    for (const p of parts) if (p.type !== 'literal') m[p.type] = p.value;
    return `${m.year}-${m.month}-${m.day}`;
  } catch (_e) { return new Date(ms).toISOString().slice(0, 10); }
}
export function hmInTz(ms, tz) {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(ms));
    const m = {};
    for (const p of parts) if (p.type !== 'literal') m[p.type] = p.value;
    return `${m.hour}:${m.minute}`;
  } catch (_e) { return '12:00'; }
}

// ---------- chart calculation ----------
const PLANET_IDS = { sun: 0, moon: 1, mercury: 2, venus: 3, mars: 4, jupiter: 5, saturn: 6, rahu: 11 };
const VEDIC_FLAGS = (swe) => swe.SEFLG_SWIEPH | swe.SEFLG_SPEED | swe.SEFLG_SIDEREAL;
const TROP_FLAGS = (swe) => swe.SEFLG_SWIEPH | swe.SEFLG_SPEED;

function dignityOf(key, sign) {
  if (key in EXALTATION) {
    if (sign === EXALTATION[key]) return { code: 'exalted', hi: 'उच्च', en: 'Exalted' };
    if (sign === (EXALTATION[key] + 6) % 12) return { code: 'debilitated', hi: 'नीच', en: 'Debilitated' };
    if (OWN_SIGNS[key]?.includes(sign)) return { code: 'own', hi: 'स्वगृही', en: 'Own sign' };
    if (MOOLATRIKONA[key] === sign) return { code: 'moolatrikona', hi: 'मूलत्रिकोण', en: 'Moolatrikona' };
  }
  return { code: 'neutral', hi: 'सामान्य', en: 'Neutral' };
}

function pointFromLon(swe, key, lon, speed, sidereal, ascSign, cusps) {
  const p = PLANET_BY_KEY[key];
  const l = norm360(lon);
  const sign = signOf(l);
  const deg = l % 30;
  const nak = nakOf(l);
  const n = NAKSHATRAS[nak];
  const meta = {
    key, en: p.en, hi: p.hi, short: p.short, symbol: p.symbol, color: p.color,
    lon: l, speed, retro: key === 'rahu' || key === 'ketu' ? true : speed < 0,
    sign, signEn: SIGNS[sign].en, signHi: SIGNS[sign].hi, signLord: SIGNS[sign].lordEn,
    deg, dms: fmtDeg(deg), nakshatra: nak, nakshatraEn: n.en, nakshatraHi: n.hi,
    nakshatraLord: n.lord, pada: padaOf(l), gana: n.gana, yoni: n.yoni, nadi: n.nadi,
    navamsaSign: navamsaSign(l), navamsaSignEn: SIGNS[navamsaSign(l)].en, navamsaSignHi: SIGNS[navamsaSign(l)].hi,
    dasamsaSign: dasamsaSign(l), dasamsaSignEn: SIGNS[dasamsaSign(l)].en, dasamsaSignHi: SIGNS[dasamsaSign(l)].hi,
    dignity: dignityOf(key, sign)
  };
  if (sidereal) {
    meta.house = ((sign - ascSign + 12) % 12) + 1;
  } else if (cusps) {
    meta.house = houseFromCusps(l, cusps);
  } else {
    meta.house = ((sign - ascSign + 12) % 12) + 1;
  }
  return meta;
}

function houseFromCusps(lon, cusps) {
  const l = norm360(lon);
  for (let i = 1; i <= 12; i++) {
    const j = i === 12 ? 1 : i + 1;
    const a = norm360(cusps[i]);
    const b = norm360(cusps[j]);
    if (a < b ? l >= a && l < b : l >= a || l < b) return i;
  }
  return 1;
}

async function chartFromMs(utcMs, meta, opts = {}) {
  const swe = await initEphemeris();
  const sidereal = opts.sidereal !== false;
  const hsys = opts.houses || (sidereal ? 'W' : 'P');
  const jd = msToJd(utcMs);
  const flags = sidereal ? VEDIC_FLAGS(swe) : TROP_FLAGS(swe);
  if (sidereal) swe.set_sid_mode(swe.SE_SIDM_LAHIRI, 0, 0);
  const { cusps, ascmc } = swe.houses_ex(jd, flags, meta.lat, meta.lon, hsys);
  const ascLon = norm360(ascmc[0]);
  const ascSign = signOf(ascLon);
  const ayanamsa = sidereal ? swe.get_ayanamsa_ut(jd) : 0;

  const planets = [];
  for (const key of ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn', 'rahu']) {
    const r = swe.calc_ut(jd, PLANET_IDS[key], flags);
    planets.push(pointFromLon(swe, key, r[0], r[3], sidereal, ascSign, cusps));
  }
  const rahu = planets.find((p) => p.key === 'rahu');
  const ketu = pointFromLon(swe, 'ketu', rahu.lon + 180, rahu.speed, sidereal, ascSign, cusps);
  planets.push(ketu);
  if (!sidereal) {
    const extras = [
      ['uranus', 'Uranus', 'यूरेनस', 'Ur', '♅', 7, '#4FB7C7'],
      ['neptune', 'Neptune', 'नेपच्यून', 'Ne', '♆', 8, '#3E6BD8'],
      ['pluto', 'Pluto', 'प्लूटो', 'Pl', '♇', 9, '#7A4B5E']
    ];
    for (const [key, en, hi, short, symbol, id, color] of extras) {
      const r = swe.calc_ut(jd, id, flags);
      const l = norm360(r[0]);
      const sign = signOf(l);
      planets.push({
        key, en, hi, short, symbol, color, lon: l, speed: r[3], retro: r[3] < 0,
        sign, signEn: SIGNS[sign].en, signHi: SIGNS[sign].hi, signLord: SIGNS[sign].lordEn,
        deg: l % 30, dms: fmtDeg(l % 30), nakshatra: nakOf(l), nakshatraEn: NAKSHATRAS[nakOf(l)].en,
        nakshatraHi: NAKSHATRAS[nakOf(l)].hi, nakshatraLord: NAKSHATRAS[nakOf(l)].lord, pada: padaOf(l),
        navamsaSign: navamsaSign(l), dasamsaSign: dasamsaSign(l), dignity: { code: 'neutral', hi: 'सामान्य', en: 'Neutral' },
        house: houseFromCusps(l, cusps)
      });
    }
  }
  // Vedic order: Sun, Moon, Mars, Mercury, Jupiter, Venus, Saturn, Rahu, Ketu (extras appended for Western).
  const order = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn', 'rahu', 'ketu'];
  const byKey = Object.fromEntries(planets.map((p) => [p.key, p]));
  const ordered = [...order.map((k) => byKey[k]), ...(sidereal ? [] : planets.filter((p) => !order.includes(p.key)))];

  const ascMeta = {
    lon: ascLon, sign: ascSign, signEn: SIGNS[ascSign].en, signHi: SIGNS[ascSign].hi, lord: SIGNS[ascSign].lordEn, lordHi: SIGNS[ascSign].lord,
    deg: ascLon % 30, dms: fmtDeg(ascLon % 30), nakshatra: nakOf(ascLon), nakshatraEn: NAKSHATRAS[nakOf(ascLon)].en,
    nakshatraHi: NAKSHATRAS[nakOf(ascLon)].hi, pada: padaOf(ascLon),
    navamsaSign: navamsaSign(ascLon), navamsaSignEn: SIGNS[navamsaSign(ascLon)].en, navamsaSignHi: SIGNS[navamsaSign(ascLon)].hi,
    dasamsaSign: dasamsaSign(ascLon), dasamsaSignEn: SIGNS[dasamsaSign(ascLon)].en, dasamsaSignHi: SIGNS[dasamsaSign(ascLon)].hi
  };

  const houses = [];
  for (let i = 1; i <= 12; i++) {
    const s = sidereal ? (ascSign + i - 1) % 12 : signOf(cusps[i]);
    const members = ordered.filter((p) => p.house === i).map((p) => p.key);
    houses.push({
      n: i, sign: s, signEn: SIGNS[s].en, signHi: SIGNS[s].hi, lord: SIGNS[s].lordEn, lordHi: SIGNS[s].lord,
      cuspLon: sidereal ? s * 30 : norm360(cusps[i]), planets: members
    });
  }

  const moon = ordered.find((p) => p.key === 'moon');
  const sun = ordered.find((p) => p.key === 'sun');
  return {
    name: meta.name || '',
    birth: {
      date: meta.date, time: meta.time, place: meta.place || '', lat: meta.lat, lon: meta.lon, tz: meta.tz,
      unknownTime: !!meta.unknownTime, gender: meta.gender || ''
    },
    birthUtcMs: utcMs,
    jd, sidereal, houseSystem: hsys, ayanamsa,
    asc: ascMeta, ascSign,
    planets: ordered, byKey, houses,
    sun, moon,
    moonNak: NAKSHATRAS[moon.nakshatra],
    generatedAt: Date.now(),
    // compatibility aliases
    get planetByKey() { return this.byKey; }
  };
}

export async function computeChart(birth, opts = {}) {
  if (!birth || !birth.date || !birth.time) throw new Error('Birth date and time are required');
  const lat = Number(birth.lat);
  const lon = Number(birth.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) throw new Error('Birth place coordinates are required');
  const tz = birth.tz || 'Asia/Kolkata';
  const utcMs = Number.isFinite(Number(birth.utcMs)) && birth.utcMs ? Number(birth.utcMs) : localToUtcMs(birth.date, birth.time, tz);
  return chartFromMs(utcMs, {
    name: birth.name || '', date: birth.date, time: birth.time, place: birth.place || '',
    lat, lon, tz, unknownTime: !!birth.unknownTime, gender: birth.gender || ''
  }, opts);
}

export function buildVarga(chart, kind = 'D9') {
  const key = kind === 'D10' ? 'dasamsaSign' : 'navamsaSign';
  const ascSign = chart.asc[key];
  const planets = chart.planets.map((p) => ({ ...p, vargaSign: p[key], vargaHouse: ((p[key] - ascSign + 12) % 12) + 1 }));
  const houses = [];
  for (let i = 1; i <= 12; i++) {
    const s = (ascSign + i - 1) % 12;
    houses.push({
      n: i, sign: s, signEn: SIGNS[s].en, signHi: SIGNS[s].hi, lord: SIGNS[s].lordEn, lordHi: SIGNS[s].lord,
      planets: planets.filter((p) => p.vargaHouse === i).map((p) => p.key)
    });
  }
  return { kind, ascSign, ascSignEn: SIGNS[ascSign].en, ascSignHi: SIGNS[ascSign].hi, planets, houses };
}

export function chartSummary(chart) {
  if (!chart) return '';
  const lines = [];
  lines.push(`METHOD: ${chart.sidereal ? 'Vedic sidereal, Lahiri ayanamsa, True Node, Whole Sign houses' : 'Western tropical, Placidus houses'}`);
  if (chart.ayanamsa) lines.push(`Ayanamsa (Lahiri): ${chart.ayanamsa.toFixed(4)}°`);
  lines.push(`PERSON: ${chart.name || 'User'} | Birth: ${chart.birth.date} ${chart.birth.time} (${chart.birth.tz}) | Place: ${chart.birth.place} (${chart.birth.lat.toFixed(4)}, ${chart.birth.lon.toFixed(4)})${chart.birth.unknownTime ? ' | BIRTH TIME UNKNOWN (noon default — Lagna/Dasha timing approximate)' : ''}`);
  lines.push(`LAGNA: ${chart.asc.signHi} (${chart.asc.signEn}) ${chart.asc.dms}; lord ${chart.asc.lord}; Nakshatra ${chart.asc.nakshatraHi} pada ${chart.asc.pada}; D9 ${chart.asc.navamsaSignEn}; D10 ${chart.asc.dasamsaSignEn}`);
  lines.push('PLANETS:');
  for (const p of chart.planets) {
    lines.push(`- ${p.en} (${p.hi}) ${p.signHi}/${p.signEn} ${p.dms} | House ${p.house} | ${p.nakshatraEn} pada ${p.pada} (lord ${p.nakshatraLord}) | D9 ${p.navamsaSignEn} | D10 ${p.dasamsaSignEn} | ${p.retro ? 'Retrograde' : 'Direct'} | ${p.dignity.en}`);
  }
  lines.push('HOUSES:');
  for (const h of chart.houses) {
    lines.push(`- H${h.n}: ${h.signHi}/${h.signEn} (lord ${h.lord})${h.planets.length ? ' — ' + h.planets.map((k) => chart.byKey[k].en).join(', ') : ' — empty'}`);
  }
  return lines.join('\n');
}

// ---------- Panchang ----------
async function riseSet(swe, ms, place, isSet) {
  const jdStart = msToJd(ms) - 0.3;
  const rsmi = (isSet ? swe.SE_CALC_SET : swe.SE_CALC_RISE) | swe.SE_BIT_DISC_CENTER;
  const r = swe.rise_trans(jdStart, swe.SE_SUN, null, swe.SEFLG_SWIEPH, rsmi, [place.lon, place.lat, 0], 0, 0);
  if (!r || !Number.isFinite(r[0])) return null;
  return jdToMs(r[0]);
}

async function findCrossing(swe, startJd, angleFn, target, maxDays, initialDiff, stepDays = 0.08) {
  // angleFn(jd) returns a value; we track wrapped angular progress from start and find when it reaches target.
  let lo = startJd;
  let hi = startJd + stepDays;
  let found = false;
  const limit = startJd + maxDays;
  while (hi < limit) {
    const prog = norm360(angleFn(hi) - angleFn(startJd));
    if (prog >= target) { found = true; break; }
    lo = hi; hi += stepDays;
  }
  if (!found) return null;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    const prog = norm360(angleFn(mid) - angleFn(startJd));
    if (prog >= target) hi = mid; else lo = mid;
  }
  return (lo + hi) / 2;
}

export async function computePanchang(dateStr, place) {
  const swe = await initEphemeris();
  const tz = place.tz || 'Asia/Kolkata';
  const lat = Number(place.lat);
  const lon = Number(place.lon);
  const [y, m, d] = dateStr.split('-').map(Number);
  const midnightMs = localToUtcMs(dateStr, '00:00', tz);
  const sunriseMs = (await riseSet(swe, midnightMs, { lat, lon }, false)) || localToUtcMs(dateStr, '06:00', tz);
  const sunsetMs = (await riseSet(swe, sunriseMs + 60000, { lat, lon }, true)) || localToUtcMs(dateStr, '18:00', tz);
  const jd = msToJd(sunriseMs);
  const flags = VEDIC_FLAGS(swe);
  swe.set_sid_mode(swe.SE_SIDM_LAHIRI, 0, 0);
  const sun = norm360(swe.calc_ut(jd, 0, flags)[0]);
  const moon = norm360(swe.calc_ut(jd, 1, flags)[0]);
  swe.set_sid_mode(swe.SE_SIDM_LAHIRI, 0, 0);
  const elong0 = norm360(moon - sun);
  const tithiIdx = Math.floor(elong0 / 12) % 30;
  const paksha = tithiIdx < 15 ? 'Shukla' : 'Krishna';
  const tithiName = (tithiIdx < 15 ? TITHI_NAMES[tithiIdx] : TITHI_NAMES_KRISHNA[tithiIdx - 15]);
  const tithiBoundary = 12 - (elong0 % 12) || 12;
  const elongAt = (j) => {
    const f = VEDIC_FLAGS(swe);
    const s = norm360(swe.calc_ut(j, 0, f)[0]);
    const mo = norm360(swe.calc_ut(j, 1, f)[0]);
    return norm360(mo - s);
  };
  const tithiEndJd = await findCrossing(swe, jd, elongAt, tithiBoundary, 2.2, 0, 0.04);

  const moonAt = (j) => norm360(swe.calc_ut(j, 1, VEDIC_FLAGS(swe))[0]);
  const nakIdx = nakOf(moon);
  const nakBoundary = NAK_SPAN - (moon % NAK_SPAN) || NAK_SPAN;
  const nakEndJd = await findCrossing(swe, jd, moonAt, nakBoundary, 2.4, 0, 0.06);

  const yogaIdx = Math.floor(norm360(sun + moon) / (360 / 27)) % 27;
  const karanaSlot = Math.floor(elong0 / 6) % 60; // 0..59
  let karanaName;
  if (karanaSlot === 0) karanaName = 'किंस्तुघ्न';
  else if (karanaSlot >= 57) karanaName = ['शकुनि', 'चतुष्पद', 'नाग'][karanaSlot - 57];
  else karanaName = KARANA_MOVABLE[(karanaSlot - 1) % 7];

  const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  const dayLen = Math.max(1, sunsetMs - sunriseMs);
  const oct = dayLen / 8;
  const rkIdx = RAHU_KAAL_INDEX[weekday];
  const rahuStart = sunriseMs + rkIdx * oct;
  const rahuEnd = rahuStart + oct;
  const abhijitStart = sunriseMs + (dayLen * 7) / 15;
  const abhijitEnd = sunriseMs + (dayLen * 8) / 15;
  const brahmaStart = sunriseMs - 96 * 60000;
  const brahmaEnd = sunriseMs - 48 * 60000;
  const moonP = pointFromLon(swe, 'moon', moon, 0, true, 0, null);

  return {
    date: dateStr, place: place.name || '', tz, weekday, weekdayHi: WEEKDAYS_HI[weekday], weekdayEn: WEEKDAYS_EN[weekday],
    sunriseMs, sunsetMs, sunrise: formatTime(sunriseMs, tz), sunset: formatTime(sunsetMs, tz),
    tithiIdx, paksha, pakshaHi: paksha === 'Shukla' ? 'शुक्ल पक्ष' : 'कृष्ण पक्ष', tithiName,
    tithiEndMs: tithiEndJd ? jdToMs(tithiEndJd) : null, tithiEnd: tithiEndJd ? formatTime(jdToMs(tithiEndJd), tz) : '',
    nakshatraIdx: nakIdx, nakshatraName: NAKSHATRAS[nakIdx].hi, nakshatraEn: NAKSHATRAS[nakIdx].en, nakshatraLord: NAKSHATRAS[nakIdx].lord,
    nakshatraEndMs: nakEndJd ? jdToMs(nakEndJd) : null, nakshatraEnd: nakEndJd ? formatTime(jdToMs(nakEndJd), tz) : '',
    moonPada: padaOf(moon), moonSign: SIGNS[signOf(moon)].hi, moonSignEn: SIGNS[signOf(moon)].en, moonSignIdx: signOf(moon),
    sunSign: SIGNS[signOf(sun)].hi, sunSignEn: SIGNS[signOf(sun)].en,
    yogaName: YOGA_NAMES[yogaIdx], karanaName,
    rahuKaal: { start: formatTime(rahuStart, tz), end: formatTime(rahuEnd, tz), startMs: rahuStart, endMs: rahuEnd },
    abhijit: { start: formatTime(abhijitStart, tz), end: formatTime(abhijitEnd, tz) },
    brahmaMuhurta: { start: formatTime(brahmaStart, tz), end: formatTime(brahmaEnd, tz) },
    moonLongitude: moon, sunLongitude: sun, moon: moonP
  };
}

// ---------- Transits (Gochar) ----------
const INGRESS_STEP = { sun: 1, moon: 0.2, mercury: 0.6, venus: 0.75, mars: 1.5, jupiter: 4, saturn: 6, rahu: 6, ketu: 6 };

function siderealLonAt(swe, jd, key) {
  const flags = VEDIC_FLAGS(swe);
  if (key === 'ketu') {
    const r = swe.calc_ut(jd, 11, flags);
    return norm360(r[0] + 180);
  }
  return norm360(swe.calc_ut(jd, PLANET_IDS[key], flags)[0]);
}

function findNextSignChange(swe, startJd, key) {
  const step = INGRESS_STEP[key] || 2;
  const startSign = signOf(siderealLonAt(swe, startJd, key));
  let prevJd = startJd;
  const maxSteps = key === 'jupiter' || key === 'saturn' || key === 'rahu' || key === 'ketu' ? 160 : 80;
  for (let i = 1; i <= maxSteps; i++) {
    const jd = startJd + i * step;
    const s = signOf(siderealLonAt(swe, jd, key));
    if (s !== startSign) {
      let lo = prevJd, hi = jd;
      let loSign = startSign;
      for (let b = 0; b < 24; b++) {
        const mid = (lo + hi) / 2;
        const sm = signOf(siderealLonAt(swe, mid, key));
        if (sm === loSign) lo = mid; else hi = mid;
      }
      const newSign = signOf(siderealLonAt(swe, hi, key));
      return { ms: jdToMs(hi), sign: newSign, signEn: SIGNS[newSign].en, signHi: SIGNS[newSign].hi, retroMove: newSign === (startSign + 11) % 12 };
    }
    prevJd = jd;
  }
  return null;
}

export async function computeTransits(natal, nowMs = Date.now()) {
  const swe = await initEphemeris();
  swe.set_sid_mode(swe.SE_SIDM_LAHIRI, 0, 0);
  const jd = msToJd(nowMs);
  const ascSign = natal.ascSign;
  const moonSign = natal.moon.sign;
  const transits = [];
  for (const p of PLANETS) {
    const r = siderealLonAt(swe, jd, p.key);
    const speedArr = swe.calc_ut(jd, p.key === 'ketu' ? 11 : PLANET_IDS[p.key], VEDIC_FLAGS(swe));
    const speed = p.key === 'ketu' ? speedArr[3] : speedArr[3];
    const sign = signOf(r);
    const nxt = findNextSignChange(swe, jd, p.key);
    transits.push({
      key: p.key, en: p.en, hi: p.hi, symbol: p.symbol, color: p.color, lon: r, speed,
      sign, signEn: SIGNS[sign].en, signHi: SIGNS[sign].hi, deg: r % 30, dms: fmtDeg(r % 30),
      nakshatra: nakOf(r), nakshatraEn: NAKSHATRAS[nakOf(r)].en, nakshatraHi: NAKSHATRAS[nakOf(r)].hi, pada: padaOf(r),
      retro: p.key === 'rahu' || p.key === 'ketu' ? true : speed < 0,
      houseMoon: ((sign - moonSign + 12) % 12) + 1,
      houseLagna: ((sign - ascSign + 12) % 12) + 1,
      nextSign: nxt
    });
  }
  const byKey = Object.fromEntries(transits.map((t) => [t.key, t]));
  const satDiff = ((byKey.saturn.sign - moonSign + 12) % 12);
  let sadeSati = { active: false, phase: '', phaseHi: '', note: 'चंद्र राशि से शनि की साढ़े साती सक्रिय नहीं है।' };
  if (satDiff === 11) sadeSati = { active: true, phase: 'First phase (Rising)', phaseHi: 'प्रथम चरण — उदय', note: 'शनि जन्म चंद्र से 12वें भाव में हैं — साढ़े साती का पहला चरण। खर्च, नींद और विदेश/दूर के कामों पर ध्यान दें।' };
  else if (satDiff === 0) sadeSati = { active: true, phase: 'Peak phase', phaseHi: 'शिखर चरण', note: 'शनि जन्म चंद्र पर हैं — साढ़े साती का मुख्य चरण। दिनचर्या, स्वास्थ्य और जिम्मेदारियों को साधें; जल्दबाजी से बचें।' };
  else if (satDiff === 1) sadeSati = { active: true, phase: 'Final phase (Setting)', phaseHi: 'अंतिम चरण — अस्त', note: 'शनि जन्म चंद्र से 2रे भाव में हैं — साढ़े साती का अंतिम चरण। धन, परिवार और वाणी में संयम रखें।' };
  let kantak = '';
  if (satDiff === 3) kantak = 'अष्टम शनि नहीं, बल्कि चतुर्थ शनि (चंद्र से 4थे भाव) — छोटी पनौती। मन और घर में स्थिरता रखें।';
  else if (satDiff === 7) kantak = 'अष्टम शनि (चंद्र से 8वें भाव) — छोटी पनौती। अचानक बदलाव में धैर्य रखें।';
  const jupH = byKey.jupiter.houseMoon;
  return {
    atMs: nowMs, atLabel: formatDateTime(nowMs, natal.birth.tz), transits, byKey,
    sadeSati, kantak, satDiff, jupH,
    summary: [
      `TRANSITS on ${formatDateTime(nowMs, natal.birth.tz)} (sidereal Lahiri), houses counted from natal Moon ${natal.moon.signEn} and natal Lagna ${natal.asc.signEn}:`,
      ...transits.map((t) => `- ${t.en} (${t.hi}) in ${t.signEn}/${t.signHi} ${t.dms}, ${t.nakshatraEn} pada ${t.pada}${t.retro ? ' (R)' : ''} | from Moon: H${t.houseMoon} | from Lagna: H${t.houseLagna}${t.nextSign ? ` | enters ${t.nextSign.signEn} on ${formatDate(t.nextSign.ms, natal.birth.tz)}` : ''}`),
      `SADE SATI: ${sadeSati.active ? sadeSati.phase + ' — ' + sadeSati.note : 'Not active. ' + sadeSati.note}`,
      kantak ? `SMALL PANOTI: ${kantak}` : '',
      `Jupiter transit is in house ${jupH} from natal Moon.`
    ].filter(Boolean).join('\n')
  };
}

// ---------- Vimshottari Dasha ----------
function buildAntardashas(md, mdStartMs, mdFullYears) {
  const mdIdx = DASHA_SEQUENCE.findIndex((d) => d.key === md.key);
  let t = mdStartMs;
  const ads = [];
  for (let i = 0; i < 9; i++) {
    const lord = DASHA_SEQUENCE[(mdIdx + i) % 9];
    const years = (mdFullYears * lord.years) / 120;
    const dur = years * YEAR_MS;
    ads.push({ key: lord.key, lord: lord, years, startMs: t, endMs: t + dur });
    t += dur;
  }
  return ads;
}

export function buildPratyantardashas(ad, adStartMs, adYears) {
  const adIdx = DASHA_SEQUENCE.findIndex((d) => d.key === ad.key);
  let t = adStartMs;
  const pds = [];
  for (let i = 0; i < 9; i++) {
    const lord = DASHA_SEQUENCE[(adIdx + i) % 9];
    const years = (adYears * lord.years) / 120;
    const dur = years * YEAR_MS;
    pds.push({ key: lord.key, lord: lord, years, startMs: t, endMs: t + dur });
    t += dur;
  }
  return pds;
}

export function computeDasha(chart, nowMs = Date.now()) {
  const moon = chart.moon;
  const nakIdx = moon.nakshatra;
  const startIdx = nakIdx % 9;
  const frac = (moon.lon % NAK_SPAN) / NAK_SPAN;
  const nakLord = DASHA_SEQUENCE[startIdx];
  const balanceYears = nakLord.years * (1 - frac);
  const md0Start = chart.birthUtcMs - frac * nakLord.years * YEAR_MS;
  const periods = [];
  let cursor = md0Start;
  for (let i = 0; i < 9; i++) {
    const lord = DASHA_SEQUENCE[(startIdx + i) % 9];
    const fullYears = lord.years;
    const endMs = cursor + fullYears * YEAR_MS;
    const ads = buildAntardashas(lord, cursor, fullYears);
    periods.push({ key: lord.key, lord: lord, years: fullYears, startMs: cursor, endMs, ads, balanceAtBirthYears: i === 0 ? balanceYears : null });
    cursor = endMs;
  }
  const findPeriod = (arr, t) => arr.find((p) => t >= p.startMs && t < p.endMs) || arr[arr.length - 1];
  const curMd = findPeriod(periods, nowMs);
  const curAd = findPeriod(curMd.ads, nowMs);
  const pds = buildPratyantardashas(curAd, curAd.startMs, curAd.years);
  const curPd = findPeriod(pds, nowMs);
  const nextMd = periods.find((p) => p.startMs > nowMs) || null;
  return {
    birthNakshatra: NAKSHATRAS[nakIdx], nakLord: nakLord.en, startIdx, balanceYears, md0Start, periods,
    current: { md: curMd, ad: curAd, pd: curPd, pds, atMs: nowMs },
    nextMd,
    summary: [
      `VIMSHOTTARI DASHA (Moon in ${moon.nakshatraEn}/${moon.nakshatraHi} pada ${moon.pada}, lord ${nakLord.en}; balance at birth ${balanceYears.toFixed(2)} years)`,
      `Current Mahadasha: ${curMd.lord.en} (${curMd.lord.hi}) ${formatDate(curMd.startMs, chart.birth.tz)} to ${formatDate(curMd.endMs, chart.birth.tz)}`,
      `Current Antardasha: ${curAd.lord.en} ${formatDate(curAd.startMs, chart.birth.tz)} to ${formatDate(curAd.endMs, chart.birth.tz)}`,
      `Current Pratyantardasha: ${curPd.lord.en} ${formatDate(curPd.startMs, chart.birth.tz)} to ${formatDate(curPd.endMs, chart.birth.tz)}`,
      `Next Mahadasha: ${nextMd ? nextMd.lord.en + ' from ' + formatDate(nextMd.startMs, chart.birth.tz) : 'none in cycle'}`,
      'Full Mahadasha timeline:',
      ...periods.map((p) => `- ${p.lord.en} (${p.lord.hi}) ${formatDate(p.startMs, chart.birth.tz)} to ${formatDate(p.endMs, chart.birth.tz)}${p.startMs <= nowMs && nowMs < p.endMs ? ' [CURRENT]' : ''}`),
      `Dasha lords' natal placements: ` + [...new Set([curMd.key, curAd.key, curPd.key, nextMd?.key].filter(Boolean))].map((k) => {
        const pp = chart.byKey[k];
        return `${pp.en} in ${pp.signEn} H${pp.house}`;
      }).join('; ')
    ].join('\n')
  };
}

// ---------- Varshphal (annual solar return) ----------
function sunReturnForYear(swe, natal, year) {
  const b = natal.birth;
  const [by, bm, bd] = b.date.split('-').map(Number);
  const baseMs = localToUtcMs(`${year}-${pad2(bm)}-${pad2(bd)}`, b.time, b.tz);
  const target = natal.sun.lon;
  const startJd = msToJd(baseMs - 3 * DAY_MS);
  const endJd = msToJd(baseMs + 3 * DAY_MS);
  const diffAt = (j) => norm180(siderealLonAt(swe, j, 'sun') - target);
  let prevJd = startJd;
  let prev = diffAt(prevJd);
  for (let j = startJd + 0.25; j <= endJd; j += 0.25) {
    const cur = diffAt(j);
    if (prev < 0 && cur >= 0) {
      let lo = prevJd, hi = j;
      for (let i = 0; i < 28; i++) {
        const mid = (lo + hi) / 2;
        if (diffAt(mid) < 0) lo = mid; else hi = mid;
      }
      return jdToMs((lo + hi) / 2);
    }
    prev = cur; prevJd = j;
  }
  return null;
}

export async function computeVarshphal(natal, nowMs = Date.now()) {
  const swe = await initEphemeris();
  swe.set_sid_mode(swe.SE_SIDM_LAHIRI, 0, 0);
  const birthYear = Number(natal.birth.date.slice(0, 4));
  let year = Number(ymdInTz(nowMs, natal.birth.tz).slice(0, 4));
  let retMs = sunReturnForYear(swe, natal, year);
  if (!retMs || retMs > nowMs) {
    const prev = sunReturnForYear(swe, natal, year - 1);
    if (prev) { retMs = prev; year -= 1; }
  }
  if (!retMs) retMs = sunReturnForYear(swe, natal, year);
  if (!retMs) throw new Error('Could not locate the solar return');
  const completedYears = Math.max(0, year - birthYear);
  const annualChart = await chartFromMs(retMs, {
    name: natal.name, date: ymdInTz(retMs, natal.birth.tz), time: hmInTz(retMs, natal.birth.tz),
    place: natal.birth.place, lat: natal.birth.lat, lon: natal.birth.lon, tz: natal.birth.tz,
    unknownTime: false, gender: natal.birth.gender
  }, {});
  const munthaSign = (natal.ascSign + completedYears) % 12;
  const varshesha = SIGNS[munthaSign].lordEn;
  return {
    year, returnMs: retMs, returnLabel: formatDateTime(retMs, natal.birth.tz), completedYears,
    chart: annualChart, munthaSign, munthaEn: SIGNS[munthaSign].en, munthaHi: SIGNS[munthaSign].hi,
    varshesha, varsheshaHi: SIGNS[munthaSign].lord, ageAtReturn: completedYears,
    summary: [
      `VARSHAPHAL (annual solar return, sidereal Lahiri) for year ${year}, age ${completedYears}.`,
      `Solar return moment: ${formatDateTime(retMs, natal.birth.tz)} at ${natal.birth.place}.`,
      `Annual Lagna: ${annualChart.asc.signEn}/${annualChart.asc.signHi} ${annualChart.asc.dms}, lord ${annualChart.asc.lord}.`,
      `Muntha: ${SIGNS[munthaSign].en}/${SIGNS[munthaSign].hi} (house ${((munthaSign - annualChart.ascSign + 12) % 12) + 1} of annual chart). Varshesha (year lord): ${varshesha} (${SIGNS[munthaSign].lord}).`,
      'Annual chart placements:',
      ...annualChart.planets.map((p) => `- ${p.en} in ${p.signEn}/${p.signHi} H${p.house} ${p.retro ? '(R)' : ''}`)
    ].join('\n')
  };
}

// ---------- Lal Kitab ----------
export function computeLalKitab(chart) {
  const planets = chart.planets.map((p) => {
    const lalHouse = p.sign + 1; // fixed zodiac: Aries = ghar 1 ... Pisces = ghar 12
    const info = LAL_PLANET_THEME[p.key];
    const h = LAL_HOUSES[lalHouse - 1];
    const specificBase = LAL_SPECIFIC[`${p.key}-${lalHouse}`];
    const specific = getLang() === 'hi'
      ? (specificBase || `${info.theme} का प्रभाव ${lalHouse}वें घर (${h.theme}) पर दिखता है।`)
      : (specificBase ? localize(specificBase) : `${localize(info.theme)} influences house ${lalHouse} (${localize(h.theme)}).`);
    let status = 'सामान्य';
    if (p.dignity.code === 'exalted' || p.dignity.code === 'own' || p.dignity.code === 'moolatrikona') status = 'जागृत (बलवान)';
    else if (p.dignity.code === 'debilitated') status = 'सुप्त (कमजोर)';
    else if ([6, 8, 12].includes(lalHouse)) status = 'सयंत (ध्यान दें)';
    return {
      key: p.key, en: p.en, hi: p.hi, symbol: p.symbol, color: p.color,
      sign: p.sign, signEn: p.signEn, signHi: p.signHi, deg: p.dms,
      lalHouse, houseName: h.name, houseTheme: h.theme, status, effect: specific, upay: info.upay
    };
  });
  const houses = LAL_HOUSES.map((h) => ({
    ...h, planets: planets.filter((p) => p.lalHouse === h.n)
  }));
  return {
    planets, houses,
    summary: [
      'LAL KITAB (fixed-house method: Aries = ghar 1, Taurus = ghar 2 ... Pisces = ghar 12; planets placed by rashi, not by Lagna).',
      ...planets.map((p) => `- ${p.en} (${p.hi}) in ${p.signEn} = Lal Kitab ghar ${p.lalHouse} (${p.houseName}); status ${p.status}; ${p.effect} Upay: ${p.upay}`),
      'House occupancy: ' + houses.map((h) => `Ghar ${h.n}: ${h.planets.length ? h.planets.map((p) => p.en).join(', ') : 'empty'}`).join(' | ')
    ].join('\n')
  };
}

// ---------- Ashtakoot Milan ----------
function vashyaGroup(sign, deg) {
  if (sign === 0 || sign === 1) return 'Chatushpad';
  if (sign === 8) return deg < 15 ? 'Manav' : 'Chatushpad';
  if (sign === 9) return deg < 15 ? 'Chatushpad' : 'Jalchar';
  if (sign === 2 || sign === 11) return 'Jalchar';
  if (sign === 4) return 'Vanchar';
  if (sign === 7) return 'Keet';
  return 'Manav';
}

function relationOf(a, b) {
  const f = FRIENDSHIP[a] || { friends: [], neutral: [], enemies: [] };
  if (f.friends.includes(b)) return 'friend';
  if (f.enemies.includes(b)) return 'enemy';
  return 'neutral';
}

function manglikInfo(chart) {
  const mars = chart.byKey.mars;
  const fromLagna = mars.house;
  const fromMoon = ((mars.sign - chart.moon.sign + 12) % 12) + 1;
  const houses = [1, 2, 4, 7, 8, 12];
  const lagnaFlag = houses.includes(fromLagna);
  const moonFlag = houses.includes(fromMoon);
  const cancellations = [];
  if ([0, 7, 9].includes(mars.sign)) cancellations.push('मंगल स्वराशि/उच्च राशि में है — शास्त्रीय अपवाद लागू होता है।');
  if (fromLagna === 1 && [0, 7, 9].includes(mars.sign)) cancellations.push('लग्न से प्रथम भाव का मंगल स्वराशि/उच्च होने से दोष में कमी।');
  return {
    fromLagna, fromMoon, lagnaFlag, moonFlag, manglik: (lagnaFlag || moonFlag) && !(cancellations.length && [0, 7, 9].includes(mars.sign)),
    cancellations, marsSignEn: mars.signEn, marsSignHi: mars.signHi
  };
}

export function computeMilan(groomChart, brideChart) {
  const a = groomChart.moon;
  const b = brideChart.moon;
  const scores = [];

  // 1. Varna (1)
  const varnaScore = SIGNS[a.sign].varnaRank >= SIGNS[b.sign].varnaRank ? 1 : 0;
  scores.push({
    key: 'varna', name: 'वर्ण', en: 'Varna', max: 1, score: varnaScore,
    detail: `${VARNA_LABEL[SIGNS[a.sign].varna]} × ${VARNA_LABEL[SIGNS[b.sign].varna]} — वर की वर्ण श्रेणी समान या ऊपर ${varnaScore ? 'है' : 'नहीं है'}।`
  });

  // 2. Vashya (2)
  const ga = vashyaGroup(a.sign, a.deg);
  const gb = vashyaGroup(b.sign, b.deg);
  const vashyaScore = VASHYA_MATRIX[VASHYA_ORDER.indexOf(ga)][VASHYA_ORDER.indexOf(gb)];
  scores.push({
    key: 'vashya', name: 'वश्य', en: 'Vashya', max: 2, score: vashyaScore,
    detail: `${VASHYA_LABEL[ga]} × ${VASHYA_LABEL[gb]} — परस्पर प्रभाव और सामंजस्य।`
  });

  // 3. Tara (3)
  const countAB = ((b.nakshatra - a.nakshatra + 27) % 27) + 1;
  const countBA = ((a.nakshatra - b.nakshatra + 27) % 27) + 1;
  const rem = (c) => ((c - 1) % 9) + 1;
  const taraGood = (r) => [2, 4, 6, 8, 9].includes(r);
  const taraAB = taraGood(rem(countAB));
  const taraBA = taraGood(rem(countBA));
  const taraScore = (taraAB ? 1.5 : 0) + (taraBA ? 1.5 : 0);
  scores.push({
    key: 'tara', name: 'तारा', en: 'Tara', max: 3, score: taraScore,
    detail: `वर→वधू ${countAB} (तारा ${rem(countAB)}), वधू→वर ${countBA} (तारा ${rem(countBA)}) — ${taraAB ? 'अनुकूल' : 'प्रतिकूल'} / ${taraBA ? 'अनुकूल' : 'प्रतिकूल'}।`
  });

  // 4. Yoni (4)
  const ya = YONI_ORDER.indexOf(a.yoni);
  const yb = YONI_ORDER.indexOf(b.yoni);
  const yoniScore = YONI_MATRIX[ya][yb];
  scores.push({
    key: 'yoni', name: 'योनि', en: 'Yoni', max: 4, score: yoniScore,
    detail: `${YONI_LABEL[a.yoni]} (${a.yoni}) × ${YONI_LABEL[b.yoni]} (${b.yoni}) — सहज निकटता और शारीरिक सामंजस्य।`
  });

  // 5. Graha Maitri (5)
  const la = a.signLord;
  const lb = b.signLord;
  let maitriScore;
  let maitriLabel;
  if (la === lb) { maitriScore = 5; maitriLabel = 'एक ही स्वामी — पूर्ण मित्रता'; }
  else {
    const rab = relationOf(la, lb);
    const rba = relationOf(lb, la);
    const key = [rab, rba].sort().join('|');
    const map = { 'friend|friend': [5, 'आपसी मित्रता'], 'friend|neutral': [4, 'मित्र + तटस्थ'], 'neutral|neutral': [3, 'दोनों तटस्थ'], 'enemy|friend': [1, 'मित्र + शत्रु'], 'enemy|neutral': [0.5, 'तटस्थ + शत्रु'], 'enemy|enemy': [0, 'आपसी शत्रुता'] };
    maitriScore = map[key]?.[0] ?? 0;
    maitriLabel = map[key]?.[1] || 'तटस्थ';
  }
  scores.push({
    key: 'maitri', name: 'ग्रह मैत्री', en: 'Graha Maitri', max: 5, score: maitriScore,
    detail: `चंद्र राशि स्वामी ${la} × ${lb} — ${maitriLabel}।`
  });

  // 6. Gana (6)
  const ganaScore = ganaPoints(a.gana, b.gana);
  scores.push({
    key: 'gana', name: 'गण', en: 'Gana', max: 6, score: ganaScore,
    detail: `${GANA_LABEL[a.gana]} (${a.gana}) × ${GANA_LABEL[b.gana]} (${b.gana}) — स्वभाव और मनोवृत्ति।`
  });

  // 7. Bhakoot (7)
  const dAB = ((b.sign - a.sign + 12) % 12) + 1;
  const dBA = ((a.sign - b.sign + 12) % 12) + 1;
  const badBhakoot = [[2, 12], [5, 9], [6, 8]].some((p) => (p.includes(dAB) && p.includes(dBA)));
  const bhakootScore = badBhakoot ? 0 : 7;
  scores.push({
    key: 'bhakoot', name: 'भकूट', en: 'Bhakoot', max: 7, score: bhakootScore,
    detail: `${SIGNS[a.sign].hi} × ${SIGNS[b.sign].hi} — दूरी ${dAB}/${dBA}; ${badBhakoot ? 'भकूट दोष (2/12, 5/9 या 6/8) — ध्यान देने योग्य' : 'शुभ भकूट'}।`
  });

  // 8. Nadi (8)
  const nadiScore = a.nadi !== b.nadi ? 8 : 0;
  scores.push({
    key: 'nadi', name: 'नाड़ी', en: 'Nadi', max: 8, score: nadiScore,
    detail: `${a.nadi} नाड़ी × ${b.nadi} नाड़ी — ${nadiScore ? 'भिन्न नाड़ी, शुभ' : 'समान नाड़ी (नाड़ी दोष) — स्वास्थ्य/संतान संबंधी सावधानी'}।`
  });

  const total = scores.reduce((s, x) => s + x.score, 0);
  let verdict, verdictEn;
  if (total >= 28) { verdict = 'उत्तम मेल'; verdictEn = 'Excellent'; }
  else if (total >= 24) { verdict = 'बहुत अच्छा मेल'; verdictEn = 'Very good'; }
  else if (total >= 18) { verdict = 'स्वीकार्य मेल'; verdictEn = 'Acceptable'; }
  else { verdict = 'कम मेल — गुणों पर अतिरिक्त विचार करें'; verdictEn = 'Needs care'; }

  const manglikA = manglikInfo(groomChart);
  const manglikB = manglikInfo(brideChart);
  const manglikBalanced = manglikA.manglik === manglikB.manglik;
  return {
    scores, total, max: 36, verdict, verdictEn, percent: Math.round((total / 36) * 100),
    groom: { name: groomChart.name || 'Partner A', moonSignHi: SIGNS[a.sign].hi, moonSignEn: SIGNS[a.sign].en, moonDeg: a.dms, nakHi: NAKSHATRAS[a.nakshatra].hi, nakEn: NAKSHATRAS[a.nakshatra].en, pada: a.pada },
    bride: { name: brideChart.name || 'Partner B', moonSignHi: SIGNS[b.sign].hi, moonSignEn: SIGNS[b.sign].en, moonDeg: b.dms, nakHi: NAKSHATRAS[b.nakshatra].hi, nakEn: NAKSHATRAS[b.nakshatra].en, pada: b.pada },
    manglik: { groom: manglikA, bride: manglikB, balanced: manglikBalanced },
    summary: [
      'ASHTAKOOT MILAN (Moon-based, 36 points):',
      `Partner A (Groom): ${groomChart.name || 'A'} — Moon ${SIGNS[a.sign].en}/${SIGNS[a.sign].hi} ${a.dms}, ${NAKSHATRAS[a.nakshatra].en} pada ${a.pada}`,
      `Partner B (Bride): ${brideChart.name || 'B'} — Moon ${SIGNS[b.sign].en}/${SIGNS[b.sign].hi} ${b.dms}, ${NAKSHATRAS[b.nakshatra].en} pada ${b.pada}`,
      ...scores.map((s) => `- ${s.en} (${s.name}): ${s.score}/${s.max} — ${s.detail}`),
      `TOTAL: ${total}/36 (${verdictEn})`,
      `Manglik: Partner A ${manglikA.manglik ? 'Manglik' : 'Non-Manglik'} (Mars in H${manglikA.fromLagna} from Lagna, H${manglikA.fromMoon} from Moon); Partner B ${manglikB.manglik ? 'Manglik' : 'Non-Manglik'} (Mars in H${manglikB.fromLagna} from Lagna, H${manglikB.fromMoon} from Moon). ${manglikBalanced ? 'Manglik status balanced.' : 'Manglik status differs — discuss with a qualified jyotishi.'}`,
      'Note: Gana uses the Drik Panchang/AstroSage symmetric convention; Vashya/Yoni use classical Drik-style tables. Traditional guidance only; the final decision belongs to the two people.'
    ].join('\n')
  };
}

// ---------- World astrology (Western tropical + Chinese zodiac) ----------
export async function computeWestern(natal) {
  const b = natal.birth;
  const chart = await computeChart({ ...b, name: natal.name }, { sidereal: false, houses: 'P' });
  return { chart };
}

const ASPECTS = [
  { name: 'Conjunction', hi: 'युति', angle: 0, orb: 7 },
  { name: 'Sextile', hi: 'षट्कोण', angle: 60, orb: 5 },
  { name: 'Square', hi: 'वर्ग', angle: 90, orb: 6 },
  { name: 'Trine', hi: 'त्रिकोण', angle: 120, orb: 7 },
  { name: 'Opposition', hi: 'प्रतियोग', angle: 180, orb: 7 }
];
export function computeAspects(chart) {
  const out = [];
  const ps = chart.planets.filter((p) => p.key !== 'ketu');
  for (let i = 0; i < ps.length; i++) {
    for (let j = i + 1; j < ps.length; j++) {
      const d = Math.abs(norm180(ps[i].lon - ps[j].lon));
      for (const a of ASPECTS) {
        const diff = Math.abs(d - a.angle);
        if (diff <= a.orb) {
          out.push({ a: ps[i], b: ps[j], aspect: a, orb: diff });
          break;
        }
      }
    }
  }
  return out.sort((x, y) => x.orb - y.orb);
}

export function computeChinese(dateStr) {
  const [y0, m, d] = dateStr.split('-').map(Number);
  // Chinese solar year begins around Feb 4 (Li Chun). Approximate boundary is enough for animal/year pillar.
  const approxLichun = Date.UTC(y0, 1, 4);
  const dt = Date.UTC(y0, m - 1, d);
  const year = dt < approxLichun ? y0 - 1 : y0;
  const animals = [
    ['Rat', 'चूहा', 'चतुर, सजग, संसाधन जुटाने में कुशल'], ['Ox', 'बैल', 'धैर्यवान, भरोसेमंद, परिश्रमी'],
    ['Tiger', 'बाघ', 'साहसी, स्वतंत्र, नेतृत्व वाला'], ['Rabbit', 'खरगोश', 'सौम्य, कलात्मक, विवेकी'],
    ['Dragon', 'ड्रैगन', 'महत्वाकांक्षी, ऊर्जावान, प्रभावशाली'], ['Snake', 'सर्प', 'गहन, रणनीतिक, अंतर्ज्ञानी'],
    ['Horse', 'घोड़ा', 'ऊर्जावान, स्वतंत्र, उत्साही'], ['Goat', 'बकरी', 'कोमल, रचनात्मक, सहयोगी'],
    ['Monkey', 'वानर', 'बुद्धिमान, चंचल, समस्या-समाधानी'], ['Rooster', 'मुर्गा', 'अनुशासित, स्पष्टवादी, परिश्रमी'],
    ['Dog', 'कुत्ता', 'निष्ठावान, न्यायप्रिय, रक्षक'], ['Pig', 'सूअर', 'उदार, सरल, सुख-समृद्धि पसंद']
  ];
  const elements = [
    ['Wood', 'काष्ठ', 'वृद्धि, रचनात्मकता और लचीलापन'], ['Fire', 'अग्नि', 'ऊर्जा, अभिव्यक्ति और उत्साह'],
    ['Earth', 'पृथ्वी', 'स्थिरता, भरोसा और व्यावहारिकता'], ['Metal', 'धातु', 'अनुशासन, स्पष्टता और निर्णय'],
    ['Water', 'जल', 'अंतर्ज्ञान, प्रवाह और गहराई']
  ];
  const fixedElement = { 0: 4, 1: 4, 2: 1, 3: 1, 4: 0, 5: 0, 6: 3, 7: 3, 8: 2, 9: 2 }; // 1984 Wood Rat => index 0 -> Wood? Wait 1984 is Wood Rat.
  // Correct fixed element by year stem: (year - 4) % 10 -> 0,1 Wood; 2,3 Fire; 4,5 Earth; 6,7 Metal; 8,9 Water.
  const stem = ((year - 4) % 10 + 10) % 10;
  const elIdx = Math.floor(stem / 2);
  const animalIdx = ((year - 4) % 12 + 12) % 12; // 1984 = Rat (0)
  const yang = stem % 2 === 0;
  const animal = animals[animalIdx];
  const element = elements[elIdx];
  return {
    year, animalEn: animal[0], animalHi: animal[1], animalTraits: animal[2],
    elementEn: element[0], elementHi: element[1], elementTraits: element[2],
    polarity: yang ? 'Yang' : 'Yin', polarityHi: yang ? 'यांग' : 'यिन',
    label: `${element[1]} ${animal[1]} (${element[0]} ${animal[0]})`,
    summary: `Chinese zodiac: ${year} solar year — ${element[0]} (${element[1]}) ${animal[0]} (${animal[1]}), ${yang ? 'Yang' : 'Yin'}. Traits: ${animal[2]}; element: ${element[2]}. (Year boundary approximated at Li Chun, Feb 4.)`
  };
}

// Compact context builder for section readings
export function buildReadingContext(chart, extra = {}) {
  const parts = [chartSummary(chart)];
  if (extra.panchang) {
    const p = extra.panchang;
    parts.push(`PANCHANG (${p.date}, ${p.place}, at sunrise ${p.sunrise}): ${p.weekdayHi} (${p.weekdayEn}); Tithi ${p.pakshaHi} ${p.tithiName} (ends ${p.tithiEnd}); Nakshatra ${p.nakshatraHi} pada ${p.moonPada} (ends ${p.nakshatraEnd}); Yoga ${p.yogaName}; Karana ${p.karanaName}; Sun ${p.sunSign}; Moon ${p.moonSign}; Sunrise ${p.sunrise}, Sunset ${p.sunset}; Rahu Kaal ${p.rahuKaal.start}-${p.rahuKaal.end}; Abhijit ${p.abhijit.start}-${p.abhijit.end}.`);
  }
  if (extra.transits) parts.push(extra.transits.summary || '');
  if (extra.dasha) parts.push(extra.dasha.summary || '');
  if (extra.varshphal) parts.push(extra.varshphal.summary || '');
  if (extra.lalkitab) parts.push(extra.lalkitab.summary || '');
  if (extra.numerology) parts.push(extra.numerology.summary || '');
  if (extra.tarot) parts.push(extra.tarot);
  if (extra.milan) parts.push(extra.milan.summary || '');
  if (extra.vastu) parts.push(extra.vastu);
  if (extra.world) parts.push(extra.world);
  for (const key of ['life', 'nature', 'love', 'career', 'health', 'mangal', 'sadesati', 'kaalsarp', 'yearly', 'ascendant', 'nakshatra', 'gemstones']) {
    const item = extra[key];
    if (item) parts.push(typeof item === 'string' ? item : (item.summary || ''));
  }
  if (extra.focus) parts.push('SECTION FOCUS: ' + extra.focus);
  return parts.filter(Boolean).join('\n\n').slice(0, 29500);
}

export { PLANETS, SIGNS, NAKSHATRAS, DASHA_SEQUENCE, NAK_SPAN };
