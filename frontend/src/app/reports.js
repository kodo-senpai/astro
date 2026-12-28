// Specialised Vedic reports computed from the real Lahiri sidereal chart.
// Everything here is rule-based on classical house/planet factors, with transparent
// reasoning and no fear-based claims. Summaries are English for the AI context.
import {
  initEphemeris, msToJd, jdToMs, signOf, norm360, localToUtcMs, formatDate, computeDasha, buildVarga, NAK_SPAN, computeTransits
} from './ephemeris.js';
import { SIGNS, NAKSHATRAS, DASHA_BY_KEY } from './vedic-data.js';
import { reduceSingle } from './numerology.js';
import { getLang } from './i18n.js';

export const L = (en, hi) => (getLang() === 'hi' ? hi : en);
const DAY = 86400000;
const YEAR_MS = 365.2425 * DAY;

export const PLANET_NAMES = {
  sun: { en: 'Sun', hi: 'सूर्य' }, moon: { en: 'Moon', hi: 'चंद्र' }, mars: { en: 'Mars', hi: 'मंगल' },
  mercury: { en: 'Mercury', hi: 'बुध' }, jupiter: { en: 'Jupiter', hi: 'गुरु' }, venus: { en: 'Venus', hi: 'शुक्र' },
  saturn: { en: 'Saturn', hi: 'शनि' }, rahu: { en: 'Rahu', hi: 'राहु' }, ketu: { en: 'Ketu', hi: 'केतु' }
};
// Sign index -> its lord planet key (Aries..Pisces).
export const SIGN_LORD = ['mars', 'venus', 'mercury', 'moon', 'sun', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'saturn', 'jupiter'];
const SIGN_LORD_HI = ['मंगल', 'शुक्र', 'बुध', 'चंद्र', 'सूर्य', 'बुध', 'शुक्र', 'मंगल', 'गुरु', 'शनि', 'शनि', 'गुरु'];
const NATURAL_BENEFICS = ['jupiter', 'venus', 'mercury', 'moon'];
const NATURAL_MALEFICS = ['sun', 'mars', 'saturn', 'rahu', 'ketu'];
const ORDINAL_EN = ['', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th', '11th', '12th'];

export const SIGN_TRAITS = [
  { en: 'courageous, direct and pioneering; quick to start, learning patience', hi: 'साहसी, सीधे और पहल करने वाले; जल्दी शुरुआत करते हैं, धैर्य सीखते हैं' },
  { en: 'steady, patient and grounded; values comfort, loyalty and quality', hi: 'स्थिर, धैर्यवान और ज़मीनी; सुविधा, वफ़ादारी और गुणवत्ता को महत्व देते हैं' },
  { en: 'curious, communicative and adaptable; learns fast and connects ideas', hi: 'जिज्ञासु, संवादप्रिय और अनुकूलनशील; तेज़ी से सीखते हैं और विचार जोड़ते हैं' },
  { en: 'nurturing, intuitive and protective; feels deeply and cares for home', hi: 'पालनकर्ता, सहज-बोध वाले और रक्षात्मक; गहराई से महसूस करते हैं और घर का ध्यान रखते हैं' },
  { en: 'confident, creative and generous; natural leadership with self-respect', hi: 'आत्मविश्वासी, रचनात्मक और उदार; स्वाभिमान के साथ स्वाभाविक नेतृत्व' },
  { en: 'analytical, practical and service-minded; notices detail and improves systems', hi: 'विश्लेषक, व्यावहारिक और सेवाभावी; बारीकी पकड़ते हैं और व्यवस्था सुधारते हैं' },
  { en: 'balanced, diplomatic and aesthetic; seeks fairness and partnership', hi: 'संतुलित, कूटनीतिक और सौंदर्यप्रेमी; न्याय और साझेदारी चाहते हैं' },
  { en: 'intense, loyal and transformative; deep focus, strong privacy and resilience', hi: 'तीव्र, वफ़ादार और रूपांतरकारी; गहरा फोकस, निजता और मज़बूत लचीलापन' },
  { en: 'optimistic, philosophical and adventurous; loves learning and big picture', hi: 'आशावादी, दार्शनिक और साहसिक; सीखना और बड़ा चित्र पसंद करते हैं' },
  { en: 'disciplined, ambitious and responsible; builds slowly for lasting success', hi: 'अनुशासित, महत्वाकांक्षी और ज़िम्मेदार; स्थायी सफलता के लिए धीरे-धीरे बनाते हैं' },
  { en: 'independent, original and humanitarian; thinks ahead and values freedom', hi: 'स्वतंत्र, मौलिक और मानवतावादी; आगे की सोचते हैं और स्वतंत्रता को महत्व देते हैं' },
  { en: 'compassionate, imaginative and intuitive; creative and spiritually sensitive', hi: 'करुणामय, कल्पनाशील और सहज-बोध वाले; रचनात्मक और आध्यात्मिक रूप से संवेदनशील' }
];

export const HOUSE_THEME = [
  { en: 'self, health and new beginnings', hi: 'स्वयं, स्वास्थ्य और नई शुरुआत' },
  { en: 'money, family and speech', hi: 'धन, परिवार और वाणी' },
  { en: 'courage, communication and initiatives', hi: 'साहस, संवाद और पहल' },
  { en: 'home, mother and inner peace', hi: 'घर, माता और मानसिक शांति' },
  { en: 'creativity, romance and children', hi: 'रचनात्मकता, प्रेम और संतान' },
  { en: 'health, service and competition', hi: 'स्वास्थ्य, सेवा और प्रतिस्पर्धा' },
  { en: 'partnership, marriage and business', hi: 'साझेदारी, विवाह और व्यापार' },
  { en: 'transformation, research and shared resources', hi: 'परिवर्तन, शोध और साझा संसाधन' },
  { en: 'luck, teachers and long journeys', hi: 'भाग्य, गुरु और लंबी यात्रा' },
  { en: 'career, status and responsibility', hi: 'करियर, प्रतिष्ठा और ज़िम्मेदारी' },
  { en: 'gains, network and friends', hi: 'लाभ, नेटवर्क और मित्र' },
  { en: 'expenses, rest and foreign links', hi: 'खर्च, विश्राम और विदेश संबंध' }
];

// ---------- small maths helpers ----------
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const round = (n, d = 0) => { const f = 10 ** d; return Math.round(n * f) / f; };
export const houseFrom = (sign, baseSign) => ((sign - baseSign + 12) % 12) + 1;

function dignityPts(p) {
  const c = p.dignity?.code;
  return c === 'exalted' ? 5 : c === 'moolatrikona' ? 4 : c === 'own' ? 4 : c === 'debilitated' ? 1 : 2.5;
}
function housePts(h) {
  if ([5, 9].includes(h)) return 2.5;
  if ([1, 4, 7, 10].includes(h)) return 2;
  if (h === 11) return 1;
  if ([3, 10].includes(h)) return 0.6;
  if (h === 2) return 0.3;
  if ([6, 8, 12].includes(h)) return -1.5;
  return 0;
}
// Position strength index (0-100) from dignity, house and retrogression — not full Shadbala.
export function planetPower(chart, key) {
  const p = chart.byKey[key];
  if (!p) return 50;
  let s = 50 + (dignityPts(p) - 3) * 11 + housePts(p.house) * 8;
  if (p.retro && !['rahu', 'ketu'].includes(key)) s -= 3;
  return clamp(Math.round(s), 0, 100);
}
export function planetsInHouse(chart, h) {
  return chart.planets.filter((p) => p.house === h);
}
function beneficsIn(chart, h) { return planetsInHouse(chart, h).filter((p) => NATURAL_BENEFICS.includes(p.key)); }
function maleficsIn(chart, h) { return planetsInHouse(chart, h).filter((p) => NATURAL_MALEFICS.includes(p.key)); }

// Functional role of a planet for this Lagna (by the houses its signs own).
export function functionalRole(chart, key) {
  const houses = [];
  for (let s = 0; s < 12; s++) if (SIGN_LORD[s] === key) houses.push(houseFrom(s, chart.ascSign));
  const ownsTrikona = houses.some((h) => [1, 5, 9].includes(h));
  const ownsDusthana = houses.some((h) => [6, 8, 12].includes(h));
  const ownsKendra = houses.some((h) => [1, 4, 7, 10].includes(h));
  let tone = 'neutral';
  if (ownsTrikona && !ownsDusthana) tone = 'benefic';
  else if (ownsTrikona) tone = 'mixed';
  else if (ownsKendra && !ownsDusthana) tone = 'benefic';
  else if (ownsDusthana) tone = 'challenging';
  return { houses, ownsTrikona, ownsDusthana, ownsKendra, tone };
}
function pName(key) { return L(PLANET_NAMES[key].en, PLANET_NAMES[key].hi); }
function signName(sign) { return L(SIGNS[sign].en, SIGNS[sign].hi); }
function ordinalEn(n) { return ORDINAL_EN[n] || n + 'th'; }

// Traditional birth gemstones and wearing details (belief-based, not medical).
export const GEM_DATA = {
  sun: { gemEn: 'Ruby (Manik)', gemHi: 'माणिक (Ruby)', metalEn: 'Gold / copper', metalHi: 'सोना / तांबा', dayEn: 'Sunday', dayHi: 'रविवार', fingerEn: 'Ring finger', fingerHi: 'अनामिका', mantra: 'Om Suryaya Namah' },
  moon: { gemEn: 'Pearl (Moti)', gemHi: 'मोती (Pearl)', metalEn: 'Silver', metalHi: 'चाँदी', dayEn: 'Monday', dayHi: 'सोमवार', fingerEn: 'Little finger', fingerHi: 'कनिष्ठा', mantra: 'Om Somaya Namah' },
  mars: { gemEn: 'Red Coral (Moonga)', gemHi: 'मूँगा (Red Coral)', metalEn: 'Copper / gold', metalHi: 'तांबा / सोना', dayEn: 'Tuesday', dayHi: 'मंगलवार', fingerEn: 'Ring finger', fingerHi: 'अनामिका', mantra: 'Om Mangalaya Namah' },
  mercury: { gemEn: 'Emerald (Panna)', gemHi: 'पन्ना (Emerald)', metalEn: 'Gold / bronze', metalHi: 'सोना / कांसा', dayEn: 'Wednesday', dayHi: 'बुधवार', fingerEn: 'Little finger', fingerHi: 'कनिष्ठा', mantra: 'Om Budhaya Namah' },
  jupiter: { gemEn: 'Yellow Sapphire (Pukhraj)', gemHi: 'पुखराज (Yellow Sapphire)', metalEn: 'Gold', metalHi: 'सोना', dayEn: 'Thursday', dayHi: 'गुरुवार', fingerEn: 'Index finger', fingerHi: 'तर्जनी', mantra: 'Om Gurave Namah' },
  venus: { gemEn: 'Diamond / White Sapphire', gemHi: 'हीरा / सफ़ेद पुखराज', metalEn: 'Silver / platinum', metalHi: 'चाँदी / प्लेटिनम', dayEn: 'Friday', dayHi: 'शुक्रवार', fingerEn: 'Middle finger', fingerHi: 'मध्यमा', mantra: 'Om Shukraya Namah' },
  saturn: { gemEn: 'Blue Sapphire (Neelam)', gemHi: 'नीलम (Blue Sapphire)', metalEn: 'Iron / panchdhatu', metalHi: 'लोहा / पंचधातु', dayEn: 'Saturday', dayHi: 'शनिवार', fingerEn: 'Middle finger', fingerHi: 'मध्यमा', mantra: 'Om Shanicharaya Namah' },
  rahu: { gemEn: "Hessonite (Gomed)", gemHi: 'गोमेद (Hessonite)', metalEn: 'Silver', metalHi: 'चाँदी', dayEn: 'Saturday', dayHi: 'शनिवार', fingerEn: 'Middle finger', fingerHi: 'मध्यमा', mantra: 'Om Rahave Namah' },
  ketu: { gemEn: "Cat's Eye (Lehsunia)", gemHi: 'लहसुनिया (Cat\'s Eye)', metalEn: 'Silver', metalHi: 'चाँदी', dayEn: 'Tuesday', dayHi: 'मंगलवार', fingerEn: 'Ring finger', fingerHi: 'अनामिका', mantra: 'Om Ketave Namah' }
};

// 27 Nakshatras: classical symbol, presiding deity and a short traditional theme.
export const NAK_EXTRA = [
  { symbol: 'Horse head', symbolHi: 'अश्व मुख', deity: 'Ashwini Kumaras', deityHi: 'अश्विनी कुमार', themeEn: 'swift healing, initiative and travel', themeHi: 'तेज़ उपचार, पहल और यात्रा' },
  { symbol: 'Yoni', symbolHi: 'योनि', deity: 'Yama', deityHi: 'यम', themeEn: 'creative intensity, endurance and transformation', themeHi: 'सृजनशील तीव्रता, सहनशीलता और रूपांतरण' },
  { symbol: 'Razor / flame', symbolHi: 'उस्तरा / ज्वाला', deity: 'Agni', deityHi: 'अग्नि', themeEn: 'sharp discernment, purification and courage', themeHi: 'तीक्ष्ण विवेक, शुद्धि और साहस' },
  { symbol: 'Chariot / ox', symbolHi: 'रथ / बैल', deity: 'Brahma (Prajapati)', deityHi: 'ब्रह्मा (प्रजापति)', themeEn: 'growth, charm, creativity and building', themeHi: 'वृद्धि, आकर्षण, रचनात्मकता और निर्माण' },
  { symbol: 'Deer head', symbolHi: 'मृग मुख', deity: 'Soma', deityHi: 'सोम', themeEn: 'gentle search, curiosity and movement', themeHi: 'कोमल खोज, जिज्ञासा और गति' },
  { symbol: 'Teardrop / diamond', symbolHi: 'आँसू / हीरा', deity: 'Rudra', deityHi: 'रुद्र', themeEn: 'emotional intensity, research and breakthrough', themeHi: 'भावनात्मक तीव्रता, शोध और सफलता' },
  { symbol: 'Quiver / bow', symbolHi: 'तरकश / धनुष', deity: 'Aditi', deityHi: 'अदिति', themeEn: 'renewal, optimism and teaching', themeHi: 'नवीनीकरण, आशावाद और शिक्षण' },
  { symbol: 'Cow udder / lotus', symbolHi: 'गाय का थन / कमल', deity: 'Brihaspati', deityHi: 'बृहस्पति', themeEn: 'nourishment, discipline and care', themeHi: 'पोषण, अनुशासन और देखभाल' },
  { symbol: 'Coiled serpent', symbolHi: 'कुंडलित सर्प', deity: 'Nagas', deityHi: 'नाग', themeEn: 'deep perception, strategy and attachment', themeHi: 'गहरा सहज-बोध, रणनीति और लगाव' },
  { symbol: 'Royal throne', symbolHi: 'राजसिंहासन', deity: 'Pitris', deityHi: 'पितृगण', themeEn: 'heritage, authority and leadership', themeHi: 'विरासत, अधिकार और नेतृत्व' },
  { symbol: 'Front legs of bed', symbolHi: 'पलंग के अगले पैर', deity: 'Bhaga', deityHi: 'भग', themeEn: 'creativity, enjoyment and generosity', themeHi: 'रचनात्मकता, आनंद और उदारता' },
  { symbol: 'Rear legs of bed', symbolHi: 'पलंग के पिछले पैर', deity: 'Aryaman', deityHi: 'अर्यमा', themeEn: 'partnership, service and reliability', themeHi: 'साझेदारी, सेवा और विश्वसनीयता' },
  { symbol: 'Open hand', symbolHi: 'खुली हथेली', deity: 'Savitar', deityHi: 'सवितार', themeEn: 'skill, craftsmanship and wit', themeHi: 'कौशल, शिल्प और बुद्धि' },
  { symbol: 'Bright jewel', symbolHi: 'चमकता रत्न', deity: 'Tvashtar (Vishwakarma)', deityHi: 'त्वष्टार (विश्वकर्मा)', themeEn: 'artistry, design and brilliance', themeHi: 'कला, डिज़ाइन और प्रतिभा' },
  { symbol: 'Young sprout / coral', symbolHi: 'कोमल अंकुर', deity: 'Vayu', deityHi: 'वायु', themeEn: 'independence, movement and diplomacy', themeHi: 'स्वतंत्रता, गति और कूटनीति' },
  { symbol: 'Forked branch', symbolHi: 'द्विशाखित डाल', deity: 'Indra-Agni', deityHi: 'इंद्र-अग्नि', themeEn: 'motivation, ambition and focus', themeHi: 'प्रेरणा, महत्वाकांक्षा और एकाग्रता' },
  { symbol: 'Lotus', symbolHi: 'कमल', deity: 'Mitra', deityHi: 'मित्र', themeEn: 'devotion, friendship and endurance', themeHi: 'निष्ठा, मित्रता और सहनशीलता' },
  { symbol: 'Earring / talisman', symbolHi: 'कुंडल / ताबीज', deity: 'Indra', deityHi: 'इंद्र', themeEn: 'seniority, protection and intensity', themeHi: 'वरिष्ठता, रक्षा और तीव्रता' },
  { symbol: 'Tied roots', symbolHi: 'बँधी जड़ें', deity: 'Nirriti', deityHi: 'निरृति', themeEn: 'roots, investigation and a fresh start', themeHi: 'जड़ें, जाँच और नई शुरुआत' },
  { symbol: 'Winnowing fan / tusk', symbolHi: 'सूप / दाँत', deity: 'Apas', deityHi: 'अप', themeEn: 'conviction, persuasion and victories', themeHi: 'दृढ़ विश्वास, प्रेरणा और विजय' },
  { symbol: 'Elephant tusk', symbolHi: 'हाथी दाँत', deity: 'Vishvadevas', deityHi: 'विश्वदेव', themeEn: 'lasting achievement and responsibility', themeHi: 'स्थायी उपलब्धि और ज़िम्मेदारी' },
  { symbol: 'Ear / three footprints', symbolHi: 'कान / तीन पदचिह्न', deity: 'Vishnu', deityHi: 'विष्णु', themeEn: 'listening, learning and connection', themeHi: 'श्रवण, सीखना और जुड़ाव' },
  { symbol: 'Drum', symbolHi: 'ढोल / मृदंग', deity: 'Vasus', deityHi: 'वसु', themeEn: 'rhythm, wealth and teamwork', themeHi: 'लय, संपदा और टीम भावना' },
  { symbol: 'Empty circle', symbolHi: 'खाली वृत्त', deity: 'Varuna', deityHi: 'वरुण', themeEn: 'healing, innovation and privacy', themeHi: 'उपचार, नवाचार और निजता' },
  { symbol: 'Front of funeral cot / sword', symbolHi: 'अर्थी का अगला भाग / तलवार', deity: 'Ajaikapada', deityHi: 'अजैकपाद', themeEn: 'vision, intensity and transformation', themeHi: 'दृष्टि, तीव्रता और रूपांतरण' },
  { symbol: 'Back legs of funeral cot', symbolHi: 'अर्थी के पिछले पैर', deity: 'Ahirbudhnya', deityHi: 'अहिर्बुध्न्य', themeEn: 'depth, patience and compassion', themeHi: 'गहराई, धैर्य और करुणा' },
  { symbol: 'Fish / drum', symbolHi: 'मछली / ढोल', deity: 'Pushan', deityHi: 'पूषन', themeEn: 'completion, guidance and safe journeys', themeHi: 'पूर्णता, मार्गदर्शन और सुरक्षित यात्रा' }
];

// ---------- Mangal Dosha ----------
export function computeManglikReport(chart) {
  const mars = chart.byKey.mars;
  const jup = chart.byKey.jupiter;
  const fromLagna = mars.house;
  const fromMoon = houseFrom(mars.sign, chart.moon.sign);
  const fromVenus = houseFrom(mars.sign, chart.byKey.venus.sign);
  const doshaHouses = [1, 2, 4, 7, 8, 12];
  const lagnaFlag = doshaHouses.includes(fromLagna);
  const moonFlag = doshaHouses.includes(fromMoon);
  const venusFlag = doshaHouses.includes(fromVenus);
  const ownOrExalted = [0, 7, 9].includes(mars.sign); // Aries / Scorpio own, Capricorn exalted
  const jupAspectsMars = [4, 6, 8].includes(houseFrom(mars.sign, jup.sign)) || jup.sign === mars.sign;
  const cancellations = [];
  if (ownOrExalted) cancellations.push({ en: 'Mars is in its own sign or exalted sign (Aries, Scorpio or Capricorn) — a classical reduction.', hi: 'मंगल अपनी राशि या उच्च राशि (मेष, वृश्चिक या मकर) में है — शास्त्रीय अपवाद लागू होता है।' });
  if (jupAspectsMars) cancellations.push({ en: 'Jupiter aspects or joins Mars — a calming, protective influence.', hi: 'गुरु की दृष्टि या युति मंगल पर है — शांत और रक्षात्मक प्रभाव।' });
  if (fromLagna === 1 && ownOrExalted) cancellations.push({ en: 'First-house Mars in own/exalted sign strengthens courage without the harsh dosha effect.', hi: 'लग्न से प्रथम भाव का मंगल स्वराशि/उच्च होने से दोष का प्रभाव कम होता है।' });
  const affectedCount = [lagnaFlag, moonFlag, venusFlag].filter(Boolean).length;
  let statusKey = 'none';
  if (affectedCount > 0) statusKey = cancellations.length ? 'partial' : 'manglik';
  const rawSeverity = lagnaFlag && moonFlag ? 3 : affectedCount >= 2 ? 2 : 1;
  const severity = statusKey === 'none' ? 0 : cancellations.length ? Math.max(1, rawSeverity - 1) : rawSeverity;
  const remedies = [
    { en: 'Recite Hanuman Chalisa or the Mangal mantra "Om Angarakaya Namah" on Tuesdays.', hi: 'मंगलवार को हनुमान चालीसा या "ॐ अंगारकाय नमः" मंत्र का पाठ करें।' },
    { en: 'Donate red lentils (masoor dal) or jaggery on Tuesdays; keep speech calm and avoid anger.', hi: 'मंगलवार को मसूर दाल या गुड़ का दान करें; वाणी में संयम रखें और क्रोध से बचें।' },
    { en: 'Traditional Mangal Shanti puja before marriage is a belief-based remedy; a qualified jyotishi can guide you.', hi: 'विवाह से पहले पारंपरिक मंगल शांति पूजा एक आस्था-आधारित उपाय है; योग्य ज्योतिषी मार्गदर्शन कर सकते हैं।' }
  ];
  const statusEn = statusKey === 'none' ? 'Non-Manglik' : statusKey === 'partial' ? 'Manglik with cancellation' : 'Manglik';
  const statusHi = statusKey === 'none' ? 'गैर-मांगलिक' : statusKey === 'partial' ? 'मांगलिक (अपवाद सहित)' : 'मांगलिक';
  return {
    statusKey, statusEn, statusHi, severity, mars, jup, fromLagna, fromMoon, fromVenus, doshaHouses,
    lagnaFlag, moonFlag, venusFlag, ownOrExalted, jupAspectsMars, cancellations, remedies,
    summary: [
      `MANGAL DOSHA REPORT: Mars in ${mars.signEn} ${mars.dms}, house ${fromLagna} from Lagna, house ${fromMoon} from Moon, house ${fromVenus} from Venus.`,
      `Status: ${statusEn}. Manglik houses checked: 1, 2, 4, 7, 8, 12. From Lagna: ${lagnaFlag ? 'yes' : 'no'}; from Moon: ${moonFlag ? 'yes' : 'no'}; from Venus: ${venusFlag ? 'yes' : 'no'}.`,
      cancellations.length ? `Reducing factors: ${cancellations.map((c) => c.en).join(' ')}` : 'No classical cancellation factor found.',
      'Manglik is a traditional compatibility factor, not a curse. Final matching should consider the whole chart and the two people.'
    ].join('\n')
  };
}

// ---------- Ascendant report ----------
export function computeAscendantReport(chart) {
  const asc = chart.asc;
  const lagnaLordKey = SIGN_LORD[asc.sign];
  const lord = chart.byKey[lagnaLordKey];
  const lordPower = planetPower(chart, lagnaLordKey);
  const moon = chart.moon, sun = chart.sun;
  const lagnaScore = clamp(Math.round(45 + (lordPower - 50) * 0.6 + (beneficsIn(chart, 1).length * 7) - (maleficsIn(chart, 1).length * 6)), 0, 100);
  return {
    asc, lagnaSign: asc.sign, lagnaSignEn: asc.signEn, lagnaSignHi: asc.signHi, lagnaLordKey,
    lagnaLord: PLANET_NAMES[lagnaLordKey], lord, lordPower, lagnaScore,
    navamsaSign: asc.navamsaSign, dasamsaSign: asc.dasamsaSign,
    moonNak: NAKSHATRAS[moon.nakshatra], sunNak: NAKSHATRAS[sun.nakshatra],
    element: SIGNS[asc.sign].element, quality: SIGNS[asc.sign].quality,
    summary: [
      `ASCENDANT REPORT: Lagna ${asc.signEn} ${asc.dms}, lord ${PLANET_NAMES[lagnaLordKey].en}, Lagna nakshatra ${asc.nakshatraEn} pada ${asc.pada}, D9 ${SIGNS[asc.navamsaSign].en}, D10 ${SIGNS[asc.dasamsaSign].en}.`,
      `Lagna lord ${PLANET_NAMES[lagnaLordKey].en} is in ${lord.signEn} house ${lord.house}, ${lord.dignity.en}, position strength ${lordPower}/100. Lagna strength index ${lagnaScore}/100.`,
      `Moon sign ${moon.signEn} (${moon.nakshatraEn} pada ${moon.pada}); Sun sign ${sun.signEn} (${sun.nakshatraEn} pada ${sun.pada}).`,
      `Ascendant traits: ${SIGN_TRAITS[asc.sign].en}.${chart.birth.unknownTime ? ' Birth time is unknown (noon default) — Lagna and house-based findings are approximate.' : ''}`
    ].join('\n')
  };
}

// ---------- Nakshatra report ----------
export function computeNakshatraReport(chart) {
  const moon = chart.moon, sun = chart.sun, asc = chart.asc;
  const idx = moon.nakshatra;
  const nak = NAKSHATRAS[idx];
  const extra = NAK_EXTRA[idx];
  const start = idx * NAK_SPAN;
  const padaSigns = [0, 1, 2, 3].map((p) => {
    const lon = start + p * (NAK_SPAN / 4) + 0.0001;
    const s = signOf(lon);
    return { pada: p + 1, sign: s, signEn: SIGNS[s].en, signHi: SIGNS[s].hi, lord: PLANET_NAMES[SIGN_LORD[s]] };
  });
  const moonSign = chart.moon.sign;
  return {
    moon, sun, asc, idx, nak, extra, pada: moon.pada, padaSigns,
    moonSign, moonSignName: { en: SIGNS[moonSign].en, hi: SIGNS[moonSign].hi },
    varna: SIGNS[moonSign].varna, gana: nak.gana, yoni: nak.yoni, nadi: nak.nadi, lord: nak.lord,
    lordKey: SIGN_LORD.find((k, i) => PLANET_NAMES[k].en === nak.lord) || 'ketu',
    lagnaNak: { idx: asc.nakshatra, nak: NAKSHATRAS[asc.nakshatra], pada: asc.pada },
    sunNak: { idx: sun.nakshatra, nak: NAKSHATRAS[sun.nakshatra], pada: sun.pada },
    summary: [
      `NAKSHATRA REPORT: Janma Nakshatra ${nak.en} (${nak.hi}) pada ${moon.pada}, lord ${nak.lord}, gana ${nak.gana}, yoni ${nak.yoni}, nadi ${nak.nadi}, varna ${SIGNS[moonSign].varna}.`,
      `Nakshatra symbol: ${extra.symbol}; presiding deity: ${extra.deity}; theme: ${extra.themeEn}. Moon sign ${SIGNS[moonSign].en} ${moon.dms}.`,
      `Pada navamsa signs: ${padaSigns.map((p) => `Pada ${p.pada}: ${p.signEn}`).join(', ')}.`,
      `Lagna nakshatra: ${asc.nakshatraEn} pada ${asc.pada}. Sun nakshatra: ${sun.nakshatraEn} pada ${sun.pada}.`
    ].join('\n')
  };
}

// ---------- Nature report ----------
export function computeNatureReport(chart) {
  const asc = chart.asc, moon = chart.moon, sun = chart.sun;
  const elements = { Agni: 0, Prithvi: 0, Vayu: 0, Jal: 0 };
  [asc.sign, moon.sign, sun.sign].forEach((s) => { elements[SIGNS[s].element] = (elements[SIGNS[s].element] || 0) + 1; });
  const nak = NAKSHATRAS[moon.nakshatra];
  const extra = NAK_EXTRA[moon.nakshatra];
  const elementLabels = { Agni: { en: 'Fire', hi: 'अग्नि' }, Prithvi: { en: 'Earth', hi: 'पृथ्वी' }, Vayu: { en: 'Air', hi: 'वायु' }, Jal: { en: 'Water', hi: 'जल' } };
  let dominant = 'Agni';
  for (const k of Object.keys(elements)) if (elements[k] > elements[dominant]) dominant = k;
  return {
    asc, moon, sun, nak, extra, elementLabels, elements, dominant,
    lagnaTraits: SIGN_TRAITS[asc.sign], moonTraits: SIGN_TRAITS[moon.sign], sunTraits: SIGN_TRAITS[sun.sign],
    summary: [
      `NATURE REPORT: Lagna ${asc.signEn} (${SIGN_TRAITS[asc.sign].en}); Moon ${moon.signEn} in ${moon.nakshatraEn} (${SIGN_TRAITS[moon.sign].en}); Sun ${sun.signEn} (${SIGN_TRAITS[sun.sign].en}).`,
      `Nakshatra gana ${nak.gana}, yoni ${nak.yoni}, nadi ${nak.nadi}; theme: ${extra.themeEn}.`,
      `Element balance (Lagna/Moon/Sun): ${Object.entries(elements).map(([k, v]) => `${k} ${v}`).join(', ')}; dominant ${dominant}.`,
      chart.birth.unknownTime ? 'Birth time unknown (noon default) — Lagna traits are approximate; Moon and Sun signs are reliable.' : 'Computed from exact birth time.'
    ].join('\n')
  };
}

// ---------- Love report ----------
export function computeLoveReport(chart, transits) {
  const p = chart.byKey;
  const h7 = 7, h5 = 5;
  const lord7Key = SIGN_LORD[(chart.ascSign + 6) % 12];
  const lord5Key = SIGN_LORD[(chart.ascSign + 4) % 12];
  const venus = p.venus, moon = p.moon, jup = p.jupiter;
  const d9 = buildVarga(chart, 'D9');
  const d9Lord7Key = SIGN_LORD[(d9.ascSign + 6) % 12];
  const d9SeventhLord = chart.byKey[d9Lord7Key];
  const d9LordHouse = houseFrom(d9SeventhLord.navamsaSign, d9.ascSign);
  const positives = [], cautions = [];
  let score = 48;
  const ben7 = beneficsIn(chart, h7), mal7 = maleficsIn(chart, h7);
  if (ben7.length) { score += ben7.length * 7; positives.push({ en: `${ben7.map((x) => x.en).join(', ')} in the 7th house supports warmth and commitment in partnership.`, hi: `सप्तम भाव में ${ben7.map((x) => x.hi).join(', ')} — साझेदारी में गर्मजोशी और प्रतिबद्धता को बल।` }); }
  if (mal7.length) { score -= mal7.length * 5; cautions.push({ en: `${mal7.map((x) => x.en).join(', ')} in the 7th house can bring strong opinions or tests of patience — clear talk helps.`, hi: `सप्तम भाव में ${mal7.map((x) => x.hi).join(', ')} — तेज़ मतभेद या धैर्य की परीक्षा; खुली बातचीत मदद करती है।` }); }
  const lp7 = planetPower(chart, lord7Key);
  score += (lp7 - 50) * 0.3;
  if (lp7 >= 60) positives.push({ en: `7th lord ${PLANET_NAMES[lord7Key].en} is well placed in ${p[lord7Key].signEn} house ${p[lord7Key].house}.`, hi: `सप्तमेश ${PLANET_NAMES[lord7Key].hi} ${p[lord7Key].signHi} भाव ${p[lord7Key].house} में मजबूत स्थिति में है।` });
  else if (lp7 < 42) cautions.push({ en: `7th lord ${PLANET_NAMES[lord7Key].en} needs support — patience and conscious effort build closeness.`, hi: `सप्तमेश ${PLANET_NAMES[lord7Key].hi} को सहयोग चाहिए — धैर्य और सचेत प्रयास निकटता बढ़ाते हैं।` });
  const lp5 = planetPower(chart, lord5Key);
  score += (lp5 - 50) * 0.18;
  const ben5 = beneficsIn(chart, h5), mal5 = maleficsIn(chart, h5);
  if (ben5.length) { score += ben5.length * 5; positives.push({ en: `${ben5.map((x) => x.en).join(', ')} in the 5th house adds romance, creativity and joy.`, hi: `पंचम भाव में ${ben5.map((x) => x.hi).join(', ')} — प्रेम, रचनात्मकता और आनंद बढ़ाते हैं।` }); }
  if (mal5.length) { score -= mal5.length * 4; cautions.push({ en: `${mal5.map((x) => x.en).join(', ')} in the 5th house can make emotions intense — avoid assumptions.`, hi: `पंचम भाव में ${mal5.map((x) => x.hi).join(', ')} — भावनाएँ तीव्र हो सकती हैं; अनुमान से बचें।` }); }
  const vp = planetPower(chart, 'venus');
  score += (vp - 50) * 0.3;
  if (vp >= 60) positives.push({ en: `Venus in ${venus.signEn} house ${venus.house} (${venus.dignity.en}) strengthens affection, aesthetics and charm.`, hi: `शुक्र ${venus.signHi} भाव ${venus.house} में (${L(venus.dignity.en, venus.dignity.hi)}) — स्नेह, सौंदर्य और आकर्षण मजबूत।` });
  else if (vp < 42) cautions.push({ en: `Venus in ${venus.signEn} house ${venus.house} asks for extra care in expectations and communication.`, hi: `शुक्र ${venus.signHi} भाव ${venus.house} में — अपेक्षाओं और संवाद में अतिरिक्त ध्यान रखें।` });
  const mp = planetPower(chart, 'moon');
  score += (mp - 50) * 0.15;
  if (jup.house === 7 || jup.sign === p.venus.sign) { score += 5; positives.push({ en: 'Jupiter supports Venus or the 7th house — loyalty and mutual respect grow with time.', hi: 'गुरु शुक्र या सप्तम भाव को सहयोग देता है — समय के साथ वफ़ादारी और आपसी सम्मान बढ़ता है।' }); }
  if (d9LordHouse === 1 || [4, 5, 7, 9, 10, 11].includes(d9LordHouse)) { score += 5; positives.push({ en: `In Navamsa (D9), the 7th lord sits in house ${d9LordHouse} — strong long-term partnership promise.`, hi: `नवांश (D9) में सप्तमेश भाव ${d9LordHouse} में — दीर्घकालिक साझेदारी का अच्छा संकेत।` }); }
  else { score -= 2; cautions.push({ en: `In Navamsa (D9), the 7th lord sits in house ${d9LordHouse} — build trust through consistent small actions.`, hi: `नवांश (D9) में सप्तमेश भाव ${d9LordHouse} में — लगातार छोटे प्रयासों से भरोसा बनाएँ।` }); }
  if (transits) {
    const vh = transits.byKey.venus.houseMoon, jh = transits.byKey.jupiter.houseMoon;
    if ([1, 2, 4, 5, 7, 9, 11].includes(vh)) positives.push({ en: `Transit Venus is in house ${vh} from Moon — a supportive time for affection and shared plans.`, hi: `गोचर शुक्र चंद्र से भाव ${vh} में — स्नेह और साझा योजनाओं के लिए अनुकूल समय।` });
    else cautions.push({ en: `Transit Venus is in house ${vh} from Moon — slow down and listen more than you speak.`, hi: `गोचर शुक्र चंद्र से भाव ${vh} में — गति धीमी रखें और बोलने से ज़्यादा सुनें।` });
    if ([1, 2, 5, 7, 9, 11].includes(jh)) positives.push({ en: `Transit Jupiter is in house ${jh} from Moon — good for commitment and family happiness.`, hi: `गोचर गुरु चंद्र से भाव ${jh} में — प्रतिबद्धता और पारिवारिक सुख के लिए शुभ।` });
  }
  const loveScore = clamp(Math.round(score), 0, 100);
  const band = loveScore >= 72 ? { en: 'Strong relationship potential', hi: 'मजबूत संबंध क्षमता' } : loveScore >= 58 ? { en: 'Warm and workable', hi: 'सौम्य और सकारात्मक' } : loveScore >= 44 ? { en: 'Growing with awareness', hi: 'सजगता के साथ बढ़ता हुआ' } : { en: 'Needs patient effort', hi: 'धैर्यपूर्ण प्रयास की ज़रूरत' };
  return {
    score: loveScore, band, positives, cautions, lord7Key, lord5Key, lord7: p[lord7Key], lord5: p[lord5Key], venus, moon, jup, jupiter: jup, ben7, mal7, ben5, mal5, d9LordHouse, d9Lord7Key,
    summary: [
      `LOVE & RELATIONSHIP REPORT: harmony index ${loveScore}/100 (${band.en}).`,
      `7th house: ${beneficsIn(chart, 7).map((x) => x.en).join(', ') || 'no benefics'}; malefics: ${maleficsIn(chart, 7).map((x) => x.en).join(', ') || 'none'}. 7th lord ${PLANET_NAMES[lord7Key].en} in ${p[lord7Key].signEn} house ${p[lord7Key].house} (${p[lord7Key].dignity.en}). 5th lord ${PLANET_NAMES[lord5Key].en} in house ${p[lord5Key].house}.`,
      `Venus in ${venus.signEn} house ${venus.house} (${venus.dignity.en}); Jupiter in ${jup.signEn} house ${jup.house}; D9 7th lord ${PLANET_NAMES[d9Lord7Key].en} in D9 house ${d9LordHouse}.`,
      `Strengths: ${positives.map((x) => x.en).join(' ')}`,
      `Care points: ${cautions.map((x) => x.en).join(' ') || 'none major.'}`
    ].join('\n')
  };
}

// ---------- Career report ----------
const CAREER_FIELDS = {
  Agni: { en: 'leadership, technology, engineering, defence, entrepreneurship, sports, marketing', hi: 'नेतृत्व, तकनीक, इंजीनियरिंग, रक्षा, उद्यमिता, खेल, मार्केटिंग' },
  Prithvi: { en: 'finance, banking, operations, real estate, construction, agriculture, management', hi: 'वित्त, बैंकिंग, संचालन, रियल एस्टेट, निर्माण, कृषि, प्रबंधन' },
  Vayu: { en: 'communication, media, IT, consulting, commerce, teaching, design, law', hi: 'संवाद, मीडिया, आईटी, परामर्श, वाणिज्य, शिक्षण, डिज़ाइन, विधि' },
  Jal: { en: 'healthcare, psychology, research, creative arts, hospitality, spirituality, education', hi: 'स्वास्थ्य सेवा, मनोविज्ञान, शोध, रचनात्मक कला, आतिथ्य, आध्यात्मिकता, शिक्षा' }
};
export function computeCareerReport(chart, dasha, transits) {
  const p = chart.byKey;
  const h10 = houseFrom((chart.ascSign + 9) % 12, chart.ascSign); // 10
  const tenthSign = (chart.ascSign + 9) % 12;
  const lord10Key = SIGN_LORD[tenthSign];
  const lord10 = p[lord10Key];
  const ben10 = beneficsIn(chart, 10), mal10 = maleficsIn(chart, 10);
  const d10 = buildVarga(chart, 'D10');
  const d10TenthSign = (d10.ascSign + 9) % 12;
  const d10LordKey = SIGN_LORD[d10TenthSign];
  const d10Lord = chart.byKey[d10LordKey];
  const d10LordHouse = houseFrom(d10Lord.dasamsaSign, d10.ascSign);
  const positives = [], cautions = [];
  let score = 48;
  if (ben10.length) { score += ben10.length * 8; positives.push({ en: `${ben10.map((x) => x.en).join(', ')} in the 10th house supports visibility and respect in work.`, hi: `दशम भाव में ${ben10.map((x) => x.hi).join(', ')} — कार्य में पहचान और सम्मान को बल।` }); }
  if (mal10.length) { score -= mal10.length * 4; cautions.push({ en: `${mal10.map((x) => x.en).join(', ')} in the 10th house brings pressure — avoid shortcuts and power struggles.`, hi: `दशम भाव में ${mal10.map((x) => x.hi).join(', ')} — दबाव रह सकता है; शॉर्टकट और सत्ता-संघर्ष से बचें।` }); }
  const l10p = planetPower(chart, lord10Key);
  score += (l10p - 50) * 0.35;
  if (l10p >= 60) positives.push({ en: `10th lord ${PLANET_NAMES[lord10Key].en} is strong in ${lord10.signEn} house ${lord10.house} (${lord10.dignity.en}).`, hi: `दशमेश ${PLANET_NAMES[lord10Key].hi} ${lord10.signHi} भाव ${lord10.house} में (${L(lord10.dignity.en, lord10.dignity.hi)}) — मजबूत स्थिति।` });
  else if (l10p < 42) cautions.push({ en: `10th lord ${PLANET_NAMES[lord10Key].en} needs strengthening — skill upgrades and mentors help.`, hi: `दशमेश ${PLANET_NAMES[lord10Key].hi} को बल चाहिए — कौशल सुधार और गुरु का सहयोग लाभ देगा।` });
  score += (planetPower(chart, 'saturn') - 50) * 0.16 + (planetPower(chart, 'jupiter') - 50) * 0.14 + (planetPower(chart, 'sun') - 50) * 0.1 + (planetPower(chart, 'mercury') - 50) * 0.1;
  if ([1, 4, 5, 7, 9, 10, 11].includes(d10LordHouse)) { score += 6; positives.push({ en: `In Dashamsa (D10), the 10th lord is in house ${d10LordHouse} — career growth through responsibility.`, hi: `दशांश (D10) में दशमेश भाव ${d10LordHouse} में — ज़िम्मेदारी से करियर वृद्धि।` }); }
  else cautions.push({ en: `In Dashamsa (D10), the 10th lord is in house ${d10LordHouse} — changes of role may come; keep skills current.`, hi: `दशांश (D10) में दशमेश भाव ${d10LordHouse} में — भूमिका बदल सकती है; कौशल अपडेट रखें।` });
  if (dasha?.current?.ad) {
    const adKey = dasha.current.ad.key, adRole = functionalRole(chart, adKey);
    if (adRole.tone === 'benefic') { score += 6; positives.push({ en: `Current Antardasha lord ${PLANET_NAMES[adKey].en} is a supportive planet for your Lagna — good for career initiative.`, hi: `वर्तमान अंतर्दशा स्वामी ${PLANET_NAMES[adKey].hi} आपकी लग्न के लिए सहायक है — करियर पहल के लिए अच्छा।` }); }
    else if (adRole.tone === 'challenging') { score -= 4; cautions.push({ en: `Current Antardasha lord ${PLANET_NAMES[adKey].en} owns challenging houses — work through systems, not confrontation.`, hi: `वर्तमान अंतर्दशा स्वामी ${PLANET_NAMES[adKey].hi} चुनौतीपूर्ण भावों का स्वामी है — टकराव नहीं, व्यवस्था से काम लें।` }); }
  }
  if (transits) {
    const jh = transits.byKey.jupiter.houseMoon, sh = transits.byKey.saturn.houseMoon;
    if ([1, 2, 5, 7, 9, 10, 11].includes(jh)) positives.push({ en: `Transit Jupiter in house ${jh} from Moon supports growth and recognition at work.`, hi: `गोचर गुरु चंद्र से भाव ${jh} में — कार्य में वृद्धि और पहचान को सहयोग।` });
    if ([1, 4, 7, 8, 10].includes(sh)) cautions.push({ en: `Transit Saturn in house ${sh} from Moon brings heavy workloads — protect routine and health.`, hi: `गोचर शनि चंद्र से भाव ${sh} में — काम का दबाव रहेगा; दिनचर्या और स्वास्थ्य बचाएँ।` });
  }
  const careerScore = clamp(Math.round(score), 0, 100);
  const band = careerScore >= 72 ? { en: 'Strong career momentum', hi: 'मजबूत करियर गति' } : careerScore >= 58 ? { en: 'Positive, steady growth', hi: 'सकारात्मक, स्थिर वृद्धि' } : careerScore >= 44 ? { en: 'Progress through focus', hi: 'एकाग्रता से प्रगति' } : { en: 'Build foundations patiently', hi: 'धैर्य से नींव मजबूत करें' };
  const element = SIGNS[tenthSign].element;
  return {
    score: careerScore, band, h10, tenthSign, tenthSignName: { en: SIGNS[tenthSign].en, hi: SIGNS[tenthSign].hi }, lord10Key, lord10, ben10, mal10,
    d10Asc: { en: SIGNS[d10.ascSign].en, hi: SIGNS[d10.ascSign].hi }, d10Tenth: { en: SIGNS[d10TenthSign].en, hi: SIGNS[d10TenthSign].hi }, d10LordKey, d10LordHouse,
    fields: CAREER_FIELDS[element], elementKey: element, positives, cautions,
    summary: [
      `CAREER REPORT: career index ${careerScore}/100 (${band.en}).`,
      `10th house ${SIGNS[tenthSign].en}, 10th lord ${PLANET_NAMES[lord10Key].en} in ${lord10.signEn} house ${lord10.house} (${lord10.dignity.en}), power ${l10p}/100. Benefics in 10th: ${ben10.map((x) => x.en).join(', ') || 'none'}; malefics: ${mal10.map((x) => x.en).join(', ') || 'none'}.`,
      `D10 ascendant ${SIGNS[d10.ascSign].en}; D10 10th lord ${PLANET_NAMES[d10LordKey].en} in D10 house ${d10LordHouse}.`,
      `Recommended fields by 10th-sign element (${element}): ${CAREER_FIELDS[element].en}.`,
      `Strengths: ${positives.map((x) => x.en).join(' ')}`,
      `Watch points: ${cautions.map((x) => x.en).join(' ') || 'none major.'}`
    ].join('\n')
  };
}

// ---------- Gemstones report ----------
function planetOwns(chart, key) {
  return functionalRole(chart, key).houses;
}
export function computeGemstoneReport(chart) {
  const functional = [
    { key: SIGN_LORD[chart.ascSign], roleEn: 'Lagna lord (life stone)', roleHi: 'लग्नेश (जीवन रत्न)' },
    { key: SIGN_LORD[(chart.ascSign + 8) % 12], roleEn: '9th lord (lucky stone)', roleHi: 'भाग्येश (भाग्य रत्न)' },
    { key: SIGN_LORD[(chart.ascSign + 9) % 12], roleEn: '10th lord (career stone)', roleHi: 'कर्मेश (करियर रत्न)' },
    { key: SIGN_LORD[(chart.ascSign + 4) % 12], roleEn: '5th lord (creativity stone)', roleHi: 'पंचमेश (सृजन रत्न)' }
  ];
  const seen = new Set();
  const recs = [];
  for (const f of functional) {
    if (seen.has(f.key)) continue;
    seen.add(f.key);
    const p = chart.byKey[f.key];
    recs.push({
      key: f.key, roleEn: f.roleEn, roleHi: f.roleHi, planet: PLANET_NAMES[f.key], gem: GEM_DATA[f.key],
      signEn: p.signEn, signHi: p.signHi, house: p.house, power: planetPower(chart, f.key), dignityEn: p.dignity.en, dignityHi: p.dignity.hi
    });
  }
  const all = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn', 'rahu', 'ketu'].map((key) => {
    const role = functionalRole(chart, key);
    let verdict, verdictHi, cls;
    if (key === SIGN_LORD[chart.ascSign]) { verdict = 'Primary life stone'; verdictHi = 'मुख्य जीवन रत्न'; cls = 'mint'; }
    else if (key === SIGN_LORD[(chart.ascSign + 8) % 12]) { verdict = 'Lucky stone (optional)'; verdictHi = 'भाग्य रत्न (वैकल्पिक)'; cls = 'teal'; }
    else if (role.tone === 'benefic') { verdict = 'Supportive'; verdictHi = 'सहायक'; cls = 'yellow'; }
    else if (role.tone === 'challenging') { verdict = 'Avoid unless prescribed'; verdictHi = 'योग्य ज्योतिषी की सलाह के बिना न लें'; cls = 'pink'; }
    else { verdict = 'Use only with guidance'; verdictHi = 'मार्गदर्शन के साथ ही लें'; cls = 'plain'; }
    const p = chart.byKey[key];
    return { key, planet: PLANET_NAMES[key], gem: GEM_DATA[key], housesOwned: role.houses, tone: role.tone, verdict, verdictHi, cls, power: planetPower(chart, key), signEn: p.signEn, signHi: p.signHi, house: p.house };
  });
  const primary = recs[0];
  const secondary = recs.find((r) => r.key !== primary.key && r.key === SIGN_LORD[(chart.ascSign + 8) % 12]) || recs[1];
  return {
    recs, all, primary, secondary,
    summary: [
      `GEMSTONE REPORT (traditional Jyotish belief; not a substitute for medical or lifestyle care).`,
      `Lagna ${chart.asc.signEn}; Lagna lord ${PLANET_NAMES[SIGN_LORD[chart.ascSign]].en} in ${chart.byKey[SIGN_LORD[chart.ascSign]].signEn} house ${chart.byKey[SIGN_LORD[chart.ascSign]].house}.`,
      ...recs.map((r) => `- ${r.roleEn}: ${PLANET_NAMES[r.key].en} — ${GEM_DATA[r.key].gemEn}; planet position power ${r.power}/100, ${r.dignityEn}, house ${r.house}.`),
      'Functional malefic stones (6th/8th/12th lords) should not be worn without a qualified jyotishi. Birth-time accuracy matters for Lagna-based stones.'
    ].join('\n')
  };
}

// ---------- Health / wellness index (non-medical) ----------
export function computeHealthReport(chart, transits) {
  const p = chart.byKey;
  const lagnaLordKey = SIGN_LORD[chart.ascSign];
  const sixthLord = SIGN_LORD[(chart.ascSign + 5) % 12];
  const eighthLord = SIGN_LORD[(chart.ascSign + 7) % 12];
  const constitution = clamp(Math.round(50 + (planetPower(chart, lagnaLordKey) - 50) * 0.5 + beneficsIn(chart, 1).length * 7 - maleficsIn(chart, 1).length * 7), 0, 100);
  const vitality = clamp(Math.round(50 + (planetPower(chart, 'moon') - 50) * 0.3 + (planetPower(chart, 'sun') - 50) * 0.2 + (planetPower(chart, 'jupiter') - 50) * 0.2 + (planetPower(chart, 'venus') - 50) * 0.1), 0, 100);
  const recovery = clamp(Math.round(50 + (planetPower(chart, sixthLord) - 50) * 0.2 + (planetPower(chart, eighthLord) - 50) * 0.2 + beneficsIn(chart, 6).length * 5 - maleficsIn(chart, 6).length * 5), 0, 100);
  let resilience = 50 + (planetPower(chart, 'saturn') - 50) * 0.25 + (planetPower(chart, 'moon') - 50) * 0.2;
  if (transits?.sadeSati?.active) resilience -= transits.sadeSati.phase === 'Peak phase' ? 10 : 5;
  if (transits) {
    const sh = transits.byKey.saturn.houseMoon;
    if ([1, 4, 8].includes(sh)) resilience -= 4;
    if ([3, 6, 11].includes(sh)) resilience += 4;
  }
  resilience = clamp(Math.round(resilience), 0, 100);
  const overall = clamp(Math.round(constitution * 0.3 + vitality * 0.3 + recovery * 0.2 + resilience * 0.2), 0, 100);
  const band = overall >= 72 ? { en: 'Strong constitutional index', hi: 'मजबूत शारीरिक संरचना सूचकांक' } : overall >= 58 ? { en: 'Good — keep routines steady', hi: 'अच्छा — दिनचर्या स्थिर रखें' } : overall >= 44 ? { en: 'Mixed — focus on routine care', hi: 'मिश्रित — दिनचर्या और देखभाल पर ध्यान दें' } : { en: 'Supportive care is advised', hi: 'सहायक देखभाल की सलाह है' };
  const practices = [
    { en: 'Keep fixed sleep and meal times; the 6th house improves with routine.', hi: 'सोने और भोजन का समय नियमित रखें; नियमित दिनचर्या से छठे भाव का बल बढ़ता है।' },
    { en: 'Daily 20–30 minutes of walking or light exercise suits your constitution.', hi: 'रोज़ 20–30 मिनट की सैर या हल्का व्यायाम आपकी प्रकृति के अनुकूल है।' },
    { en: 'Hydration, seasonal fruit and simple breathing practice support vitality.', hi: 'पानी, मौसमी फल और सरल श्वास अभ्यास ऊर्जा को सहारा देते हैं।' }
  ];
  return {
    overall, band, parts: [
      { key: 'constitution', labelEn: 'Constitution', labelHi: 'शारीरिक संरचना', value: constitution },
      { key: 'vitality', labelEn: 'Vitality', labelHi: 'जीवन-ऊर्जा', value: vitality },
      { key: 'recovery', labelEn: 'Recovery & resistance', labelHi: 'स्वास्थ्य-लचीलापन', value: recovery },
      { key: 'resilience', labelEn: 'Stress resilience', labelHi: 'तनाव-सहनशीलता', value: resilience }
    ],
    lagnaLordKey, sixthLord, eighthLord, practices,
    summary: [
      `WELLNESS / HEALTH INDEX (traditional astrology indicator only — NOT a medical test or diagnosis): overall ${overall}/100 (${band.en}).`,
      `Constitution ${constitution}, vitality ${vitality}, recovery & resistance ${recovery}, stress resilience ${resilience}.`,
      `Lagna lord ${PLANET_NAMES[lagnaLordKey].en} power ${planetPower(chart, lagnaLordKey)}/100; Moon ${chart.moon.signEn} house ${chart.moon.house}; Saturn in ${chart.byKey.saturn.signEn} house ${chart.byKey.saturn.house}.`,
      'For any real symptom or health concern, consult a qualified doctor. Astrology does not diagnose or treat disease.'
    ].join('\n')
  };
}

// ---------- Life predictions (Nature + Love + Career) ----------
export function computeLifeReport(chart, transits, dasha) {
  const nature = computeNatureReport(chart);
  const love = computeLoveReport(chart, transits);
  const career = computeCareerReport(chart, dasha, transits);
  const lagnaLordKey = SIGN_LORD[chart.ascSign];
  const dashaNow = dasha.current;
  const overall = Math.round((nature ? 65 : 60) * 0.2 + love.score * 0.4 + career.score * 0.4);
  const direction = {
    en: `Your Lagna is ${chart.asc.signEn} with lord ${PLANET_NAMES[lagnaLordKey].en} in house ${chart.byKey[lagnaLordKey].house}. The running ${dashaNow.md.lord.en}–${dashaNow.ad.lord.en} dasha shapes the current chapter: ${dashaNow.md.lord.en} Mahadasha colours your long-term direction, while ${dashaNow.ad.lord.en} Antardasha colours this year's choices.`,
    hi: `आपका लग्न ${chart.asc.signHi} है और लग्नेश ${PLANET_NAMES[lagnaLordKey].hi} भाव ${chart.byKey[lagnaLordKey].house} में है। चल रही ${dashaNow.md.lord.hi}–${dashaNow.ad.lord.hi} दशा वर्तमान अध्याय को आकार देती है: ${dashaNow.md.lord.hi} महादशा दीर्घकालिक दिशा और ${dashaNow.ad.lord.hi} अंतर्दशा इस वर्ष के निर्णयों को प्रभावित करती है।`
  };
  return {
    overall, nature, love, career, direction,
    summary: [
      'LIFE PREDICTIONS SUMMARY (Nature, Love, Career):',
      nature.summary, love.summary, career.summary,
      `Life direction: ${direction.en}`
    ].join('\n')
  };
}

// ---------- Kaal Sarp ----------
const KAAL_SARP_TYPES = [
  ['Anant', 'अनंत'], ['Kulik', 'कुलिक'], ['Vasuki', 'वासुकि'], ['Shankhpal', 'शंखपाल'], ['Padma', 'पद्म'], ['Mahapadma', 'महापद्म'],
  ['Takshak', 'तक्षक'], ['Karkotak', 'कर्कोटक'], ['Shankhachud', 'शंखचूड़'], ['Ghatak', 'घातक'], ['Vishdhar', 'विषधर'], ['Sheshnag', 'शेषनाग']
];
export function computeKaalSarpReport(chart) {
  const rahu = chart.byKey.rahu, ketu = chart.byKey.ketu;
  const planets = chart.planets.filter((p) => !['rahu', 'ketu'].includes(p.key));
  const items = planets.map((p) => {
    const d = norm360(p.lon - rahu.lon);
    const side = d > 0 && d < 180 ? 'rahuToKetu' : 'ketuToRahu';
    const distAxis = Math.min(Math.abs(d), Math.abs(360 - d), Math.abs(d - 180));
    return { key: p.key, planet: PLANET_NAMES[p.key], signEn: p.signEn, signHi: p.signHi, house: p.house, deg: p.dms, side, distAxis: round(distAxis, 1), lon: p.lon };
  });
  const onRahuSide = items.filter((x) => x.side === 'rahuToKetu').length;
  const onKetuSide = items.length - onRahuSide;
  const formed = onRahuSide === items.length || onKetuSide === items.length;
  const side = formed ? (onRahuSide === items.length ? 'rahuToKetu' : 'ketuToRahu') : '';
  const typeIdx = ((rahu.house - 1) % 12 + 12) % 12;
  const type = KAAL_SARP_TYPES[typeIdx];
  const tightest = items.slice().sort((a, b) => a.distAxis - b.distAxis)[0];
  const nearCount = items.filter((x) => x.distAxis <= 10).length;
  const remedies = [
    { en: 'Recite "Om Namah Shivaya" or Maha Mrityunjaya mantra with steady breath; keep a calm daily routine.', hi: '"ॐ नमः शिवाय" या महामृत्युंजय मंत्र नियमित शांत भाव से जपें; दिनचर्या स्थिर रखें।' },
    { en: 'Traditional Rahu–Ketu shanti and charity (sesame, blue/black cloth or food donation) are belief-based remedies.', hi: 'पारंपरिक राहु-केतु शांति और दान (तिल, नीला/काला वस्त्र या भोजन) आस्था-आधारित उपाय हैं।' },
    { en: 'Treat people fairly, avoid shortcuts, and respect your commitments — this is the practical Rahu–Ketu discipline.', hi: 'लोगों के साथ निष्पक्ष रहें, शॉर्टकट से बचें और वचन निभाएँ — यही राहु-केतु का व्यावहारिक अनुशासन है।' }
  ];
  return {
    formed, side, sideEn: side === 'rahuToKetu' ? 'Rahu → Ketu (ascending)' : side === 'ketuToRahu' ? 'Ketu → Rahu (descending)' : '—',
    sideHi: side === 'rahuToKetu' ? 'राहु → केतु' : side === 'ketuToRahu' ? 'केतु → राहु' : '—',
    typeEn: type[0], typeHi: type[1], typeIdx, rahu, ketu, items, onRahuSide, onKetuSide, tightest, nearCount, remedies,
    summary: [
      `KAAL SARP CHECK (all nine grahas vs Rahu–Ketu axis): ${formed ? 'FORMED' : 'NOT FORMED'}.`,
      `Rahu in ${rahu.signEn} house ${rahu.house}; Ketu in ${ketu.signEn} house ${ketu.house}. Planets on Rahu→Ketu side: ${onRahuSide}; on Ketu→Rahu side: ${onKetuSide}.`,
      formed ? `Type: ${type[0]} (${type[1]}) based on Rahu's house ${rahu.house}; %${side === 'rahuToKetu' ? 'ascending' : 'descending'}; tightest planet near axis ${tightest.planet.en} (${tightest.distAxis}°).` : 'Planets are on both sides of the axis, so the Kaal Sarp formation is not present.',
      'Kaal Sarp is a modern/regional concept; classical Parashari texts do not treat it as a standalone dosha. It is not a curse or a guarantee of suffering.'
    ].join('\n')
  };
}

// ---------- Sade Sati life report ----------
export async function computeSadeSatiLife(natal, nowMs = Date.now()) {
  const swe = await initEphemeris();
  swe.set_sid_mode(swe.SE_SIDM_LAHIRI, 0, 0);
  const flags = swe.SEFLG_SWIEPH | swe.SEFLG_SPEED | swe.SEFLG_SIDEREAL;
  const satSignJd = (jd) => signOf(norm360(swe.calc_ut(jd, 6, flags)[0]));
  const moonSign = natal.moon.sign;
  const birthMs = natal.birthUtcMs;
  const startJd = Math.max(msToJd(birthMs - 2 * YEAR_MS), msToJd(Date.UTC(1920, 0, 1)));
  const endJd = Math.min(msToJd(birthMs + 86 * YEAR_MS), msToJd(Date.UTC(2120, 0, 1)));
  const STEP = 10;
  const segments = [];
  let curJd = startJd, curSign = satSignJd(curJd), segStartJd = curJd;
  let guard = 0;
  while (curJd < endJd && guard++ < 12000) {
    const nextJd = Math.min(curJd + STEP, endJd);
    const s = satSignJd(nextJd);
    if (s === curSign) { curJd = nextJd; continue; }
    let lo = curJd, hi = nextJd;
    for (let i = 0; i < 24; i++) {
      const mid = (lo + hi) / 2;
      if (satSignJd(mid) === curSign) lo = mid; else hi = mid;
    }
    segments.push({ sign: curSign, startMs: jdToMs(segStartJd), endMs: jdToMs(hi) });
    curJd = hi; segStartJd = hi; curSign = satSignJd(hi);
  }
  segments.push({ sign: curSign, startMs: jdToMs(segStartJd), endMs: jdToMs(endJd) });

  const relOf = (sign) => (sign - moonSign + 12) % 12;
  function groupPeriods(rels) {
    const out = [];
    let cur = null;
    for (const seg of segments) {
      const rel = relOf(seg.sign);
      if (rels.includes(rel)) {
        if (!cur) cur = { segs: [], startMs: seg.startMs, endMs: seg.endMs };
        cur.segs.push({ ...seg, rel });
        cur.endMs = seg.endMs;
      } else if (cur) { out.push(cur); cur = null; }
    }
    if (cur) out.push(cur);
    return out;
  }
  // Retrograde dips can step just outside the 3-sign window and return within months;
  // merge such excursions so one Sade Sati stays one period (classical first-entry to final-exit).
  function mergeGroups(groups, maxGapMs = 2 * YEAR_MS) {
    const out = [];
    for (const g of groups) {
      const last = out[out.length - 1];
      if (last && g.startMs - last.endMs < maxGapMs) {
        last.segs.push(...g.segs);
        last.endMs = g.endMs;
      } else {
        out.push({ segs: g.segs.slice(), startMs: g.startMs, endMs: g.endMs });
      }
    }
    return out;
  }
  const sadeGroups = mergeGroups(groupPeriods([11, 0, 1]));
  const periods = sadeGroups.map((g) => {
    const pick = (rel) => {
      const arr = g.segs.filter((s) => s.rel === rel);
      return arr.length ? { startMs: arr[0].startMs, endMs: arr[arr.length - 1].endMs } : null;
    };
    const rising = pick(11), peak = pick(0), setting = pick(1);
    const active = nowMs >= g.startMs && nowMs < g.endMs;
    let phaseKey = '', phaseEn = '', phaseHi = '';
    if (active) {
      const cur = g.segs.find((s) => nowMs >= s.startMs && nowMs < s.endMs) || g.segs[g.segs.length - 1];
      if (cur.rel === 11) { phaseKey = 'rising'; phaseEn = 'First phase (Rising)'; phaseHi = 'प्रथम चरण — उदय'; }
      else if (cur.rel === 0) { phaseKey = 'peak'; phaseEn = 'Peak phase'; phaseHi = 'शिखर चरण'; }
      else { phaseKey = 'setting'; phaseEn = 'Final phase (Setting)'; phaseHi = 'अंतिम चरण — अस्त'; }
    }
    return {
      startMs: g.startMs, endMs: g.endMs, rising, peak, setting, active,
      status: active ? 'active' : (nowMs >= g.endMs ? 'past' : 'future'),
      phaseKey, phaseEn, phaseHi,
      ageStart: round((g.startMs - birthMs) / YEAR_MS, 1), ageEnd: round((g.endMs - birthMs) / YEAR_MS, 1)
    };
  });
  const current = periods.find((p) => p.active) || null;
  const past = periods.filter((p) => p.status === 'past');
  const future = periods.filter((p) => p.status === 'future');
  const next = future[0] || null;
  const last = past[past.length - 1] || null;
  const panotiGroups = mergeGroups(groupPeriods([3, 7]));
  const panotiPeriods = panotiGroups.map((g) => {
    const rel = g.segs[0].rel;
    const active = nowMs >= g.startMs && nowMs < g.endMs;
    return {
      startMs: g.startMs, endMs: g.endMs, active, rel,
      status: active ? 'active' : (nowMs >= g.endMs ? 'past' : 'future'),
      labelEn: rel === 3 ? 'Fourth Saturn (Small Panoti)' : 'Eighth Saturn (Small Panoti)',
      labelHi: rel === 3 ? 'चतुर्थ शनि (छोटी पनौती)' : 'अष्टम शनि (छोटी पनौती)'
    };
  });
  const activePanoti = panotiPeriods.find((p) => p.active) || null;
  const nextPanoti = panotiPeriods.find((p) => p.status === 'future') || null;
  const currentSeg = segments.find((s) => nowMs >= s.startMs && nowMs < s.endMs) || segments[segments.length - 1];
  const currentRel = currentSeg ? relOf(currentSeg.sign) : -1;
  return {
    periods, current, past, future, next, last, moonSign,
    activePanoti, nextPanoti, panotiPeriods: panotiPeriods.filter((p) => p.status !== 'past').slice(0, 3),
    currentSaturnRel: currentRel,
    summary: [
      `SADE SATI LIFE REPORT (Saturn transits relative to natal Moon ${natal.moon.signEn}/${natal.moon.signHi}; sidereal Lahiri; computed by sign ingress with retrograde loops).`,
      `Current: ${current ? `${current.phaseEn} from ${formatDate(current.startMs, natal.birth.tz)} to ${formatDate(current.endMs, natal.birth.tz)} (age ${current.ageStart}–${current.ageEnd})` : 'Sade Sati is not active right now.'}`,
      ...(last && !current ? [`Last completed: ${formatDate(last.startMs, natal.birth.tz)} to ${formatDate(last.endMs, natal.birth.tz)}.`] : []),
      ...(next ? [`Next Sade Sati: ${formatDate(next.startMs, natal.birth.tz)} to ${formatDate(next.endMs, natal.birth.tz)} (age ${next.ageStart}–${next.ageEnd}).`] : []),
      'All Sade Sati periods in the computed life span:',
      ...periods.map((p) => `- ${formatDate(p.startMs, natal.birth.tz)} to ${formatDate(p.endMs, natal.birth.tz)} (age ${p.ageStart}–${p.ageEnd})${p.active ? ' [CURRENT]' : ''}`),
      activePanoti ? `Small Panoti now: ${activePanoti.labelEn} (${formatDate(activePanoti.startMs, natal.birth.tz)} to ${formatDate(activePanoti.endMs, natal.birth.tz)}).` : 'No small panoti (4th/8th Saturn) active now.'
    ].join('\n')
  };
}

// ---------- Yearly forecast: phases + 12 months from real transits ----------
const MONTH_NAMES = {
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  hi: ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्तूबर', 'नवंबर', 'दिसंबर']
};
const PLANET_HOUSE_RULES = {
  jupiter: { good: [1, 2, 5, 7, 9, 11], okay: [4, 10], care: [3, 6, 8, 12] },
  saturn: { good: [3, 6, 11], care: [1, 2, 4, 5, 7, 8, 10, 12] },
  rahu: { good: [3, 6, 10, 11], care: [1, 2, 4, 5, 7, 8, 9, 12] },
  ketu: { good: [3, 6, 8, 9, 12], care: [1, 2, 4, 5, 7, 10, 11] },
  sun: { good: [3, 6, 10, 11], care: [1, 2, 4, 5, 7, 8, 9, 12] },
  mars: { good: [3, 6, 11], care: [1, 2, 4, 5, 7, 8, 9, 10, 12] },
  venus: { good: [1, 2, 3, 4, 5, 7, 9, 10, 11], care: [6, 8, 12] },
  mercury: { good: [2, 4, 6, 8, 10, 11], care: [1, 3, 5, 7, 9, 12] }
};
const PLANET_HOUSE_PHRASE = {
  jupiter: {
    good: { en: 'expands opportunities in {t}', hi: '{t} में अवसर बढ़ाते हैं' },
    okay: { en: 'gives steady support for {t}', hi: '{t} में स्थिर सहयोग देते हैं' },
    care: { en: 'asks for patience and extra effort in {t}', hi: '{t} में धैर्य और अतिरिक्त मेहनत माँगते हैं' }
  },
  saturn: {
    good: { en: 'rewards discipline in {t}', hi: '{t} में अनुशासन का फल देते हैं' },
    care: { en: 'tests patience around {t} — slow, steady steps work best', hi: '{t} में धैर्य की परीक्षा लेते हैं — धीमे, स्थिर कदम सबसे अच्छे हैं' }
  },
  rahu: {
    good: { en: 'sharpens ambition in {t}', hi: '{t} में महत्वाकांक्षा को तेज़ करते हैं' },
    care: { en: 'can bring restlessness around {t} — check facts before acting', hi: '{t} में बेचैनी ला सकते हैं — कार्य से पहले तथ्य जाँचें' }
  },
  ketu: {
    good: { en: 'deepens insight in {t}', hi: '{t} में गहरी अंतर्दृष्टि देते हैं' },
    care: { en: 'brings changing focus or detachment in {t}', hi: '{t} में ध्यान बदल सकता है या विरक्ति आ सकती है' }
  },
  sun: {
    good: { en: 'builds confidence and authority for {t}', hi: '{t} में आत्मविश्वास और अधिकार बढ़ाते हैं' },
    care: { en: 'can create ego friction around {t}', hi: '{t} में अहंकार की टकराहट हो सकती है' }
  },
  mars: {
    good: { en: 'gives courage and drive for {t}', hi: '{t} में साहस और गति देते हैं' },
    care: { en: 'asks you to avoid haste and anger in {t}', hi: '{t} में जल्दबाजी और क्रोध से बचने को कहते हैं' }
  },
  venus: {
    good: { en: 'adds comfort and harmony in {t}', hi: '{t} में सुख और सामंजस्य बढ़ाते हैं' },
    care: { en: 'needs extra care in {t}', hi: '{t} में अतिरिक्त ध्यान देने की ज़रूरत है' }
  },
  mercury: {
    good: { en: 'sharpens communication and business sense for {t}', hi: '{t} में संवाद और व्यावसायिक समझ तेज़ करते हैं' },
    care: { en: 'asks you to double-check details in {t}', hi: '{t} में बारीकियाँ दोबारा जाँचने को कहते हैं' }
  }
};
const YEAR_MONTH_WEIGHTS = { jupiter: 1.8, saturn: -1.6, rahu: -1.1, ketu: -0.8, sun: -0.5, mars: -0.6, venus: 1.3, mercury: 0.9 };
const PRIORITY = ['jupiter', 'saturn', 'rahu', 'ketu'];
const SLOW_PLANETS = ['jupiter', 'saturn', 'rahu', 'ketu'];

function toneFor(key, house) {
  const r = PLANET_HOUSE_RULES[key];
  if (r.good.includes(house)) return 'good';
  if (r.okay && r.okay.includes(house)) return 'okay';
  return 'care';
}
function phrase(key, tone, house, lang) {
  const p = PLANET_HOUSE_PHRASE[key][tone] || PLANET_HOUSE_PHRASE[key].care;
  const theme = HOUSE_THEME[house - 1][lang];
  return p[lang].replace('{t}', theme);
}
function siderealLonAt(swe, jd, key) {
  const flags = swe.SEFLG_SWIEPH | swe.SEFLG_SPEED | swe.SEFLG_SIDEREAL;
  if (key === 'ketu') return norm360(swe.calc_ut(jd, 11, flags)[0] + 180);
  const ids = { sun: 0, moon: 1, mercury: 2, venus: 3, mars: 4, jupiter: 5, saturn: 6, rahu: 11 };
  return norm360(swe.calc_ut(jd, ids[key], flags)[0]);
}

export async function computeYearlyForecast(natal, year, tz, nowMs = Date.now()) {
  const swe = await initEphemeris();
  swe.set_sid_mode(swe.SE_SIDM_LAHIRI, 0, 0);
  const ascSign = natal.ascSign, moonSign = natal.moon.sign;
  const months = [];
  for (let m = 0; m < 12; m++) {
    const midMs = localToUtcMs(`${year}-${String(m + 1).padStart(2, '0')}-15`, '12:00', tz);
    const jd = msToJd(midMs);
    const housesMoon = {}, housesLagna = {}, signs = {};
    for (const key of ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn', 'rahu', 'ketu']) {
      const sign = signOf(siderealLonAt(swe, jd, key));
      signs[key] = sign;
      housesMoon[key] = houseFrom(sign, moonSign);
      housesLagna[key] = houseFrom(sign, ascSign);
    }
    const dMid = computeDasha(natal, midMs).current;
    const monthStartMs = localToUtcMs(`${year}-${String(m + 1).padStart(2, '0')}-01`, '00:10', tz);
    const dStart = computeDasha(natal, monthStartMs).current;
    const dashaChanged = dStart.ad.key !== dMid.ad.key || dStart.md.key !== dMid.md.key;
    const factors = [];
    for (const key of ['jupiter', 'saturn', 'rahu', 'ketu', 'sun', 'mars', 'venus', 'mercury']) {
      const hm = housesMoon[key];
      const tone = toneFor(key, hm);
      factors.push({ key, houseMoon: hm, houseLagna: housesLagna[key], tone, sign: signs[key], weight: tone === 'good' ? Math.abs(YEAR_MONTH_WEIGHTS[key]) : tone === 'okay' ? Math.abs(YEAR_MONTH_WEIGHTS[key]) * 0.35 : -Math.abs(YEAR_MONTH_WEIGHTS[key]) });
    }
    // Functional tone of the running dasha lords.
    const adRole = functionalRole(natal, dMid.ad.key);
    const mdRole = functionalRole(natal, dMid.md.key);
    const adTone = adRole.tone === 'benefic' ? 0.6 : adRole.tone === 'challenging' ? -0.45 : 0.08;
    const mdTone = mdRole.tone === 'benefic' ? 0.35 : mdRole.tone === 'challenging' ? -0.25 : 0.04;
    let score = 5.2 + factors.reduce((s, f) => s + f.weight * 0.42, 0) + adTone + mdTone;
    // Sade Sati extra load (Saturn 12th/1st/2nd from Moon).
    if ([11, 0, 1].includes(((signs.saturn - moonSign + 12) % 12))) score -= 0.5;
    score = clamp(round(score, 1), 1, 10);
    const good = factors.filter((f) => f.tone !== 'care').sort((a, b) => b.weight - a.weight);
    const watch = factors.filter((f) => f.tone === 'care').sort((a, b) => a.weight - b.weight);
    const pickGood = () => {
      const out = [];
      for (const k of PRIORITY) { const f = good.find((x) => x.key === k && x.tone === 'good'); if (f) out.push(f); }
      if (out.length < 2) { const f = good.find((x) => x.key === 'venus' && x.tone === 'good'); if (f) out.push(f); }
      if (out.length < 2) { const f = good.find((x) => x.key === 'mercury' && x.tone === 'good'); if (f) out.push(f); }
      if (!out.length) { const f = good.find((x) => x.key === 'jupiter' && x.tone === 'okay'); if (f) out.push(f); }
      return out.slice(0, 2);
    };
    const pickWatch = () => {
      for (const k of ['saturn', 'rahu', 'ketu', 'mars', 'sun']) { const f = watch.find((x) => x.key === k); if (f) return f; }
      return null;
    };
    const g = pickGood(), w = pickWatch();
    const pickFast = () => {
      const sun = factors.find((x) => x.key === 'sun');
      const second = factors.filter((x) => ['mercury', 'venus'].includes(x.key)).sort((a, b) => b.weight - a.weight)[0];
      return [sun, second].filter(Boolean);
    };
    const mkSentence = (lang) => {
      const parts = [];
      for (const f of g) parts.push(`${PLANET_NAMES[f.key][lang]} ${lang === 'hi' ? `चंद्र से ${f.houseMoon}वें भाव में` : `in the ${ordinalEn(f.houseMoon)} house from your Moon`} ${phrase(f.key, f.tone, f.houseMoon, lang)}.`);
      if (w) parts.push(`${PLANET_NAMES[w.key][lang]} ${lang === 'hi' ? `चंद्र से ${w.houseMoon}वें भाव में` : `in the ${ordinalEn(w.houseMoon)} house from your Moon`} ${phrase(w.key, w.tone, w.houseMoon, lang)}.`);
      // Fast-moving monthly planets make each month's reading specific (real mid-month positions).
      for (const f of pickFast()) parts.push(`${PLANET_NAMES[f.key][lang]} ${lang === 'hi' ? `चंद्र से ${f.houseMoon}वें भाव में` : `in the ${ordinalEn(f.houseMoon)} house from your Moon`} ${phrase(f.key, f.tone, f.houseMoon, lang)}.`);
      const mdN = PLANET_NAMES[dMid.md.key][lang], adN = PLANET_NAMES[dMid.ad.key][lang];
      parts.push(lang === 'hi' ? `विंशोत्तरी में ${mdN} महादशा–${adN} अंतर्दशा चल रही है।` : `Vimshottari dasha is running ${mdN} Mahadasha–${adN} Antardasha.`);
      return parts.join(' ');
    };
    const topHouse = g.length ? g[0].houseMoon : (w ? w.houseMoon : 11);
    const topWatchHouse = w ? w.houseMoon : null;
    const keyTransits = SLOW_PLANETS.map((key) => {
      const f = factors.find((x) => x.key === key);
      return { key, planet: PLANET_NAMES[key], signEn: SIGNS[signs[key]].en, signHi: SIGNS[signs[key]].hi, houseMoon: f.houseMoon, houseLagna: f.houseLagna, tone: f.tone };
    });
    months.push({
      m: m + 1, nameEn: MONTH_NAMES.en[m], nameHi: MONTH_NAMES.hi[m], score,
      phase: Math.floor(m / 3),
      dasha: { mdKey: dMid.md.key, adKey: dMid.ad.key, mdEn: dMid.md.lord.en, mdHi: dMid.md.lord.hi, adEn: dMid.ad.lord.en, adHi: dMid.ad.lord.hi, changed: dashaChanged, mdNatalHouse: natal.byKey[dMid.md.key]?.house, adNatalHouse: natal.byKey[dMid.ad.key]?.house },
      keyTransits, good: g.map((f) => ({ key: f.key, planet: PLANET_NAMES[f.key], houseMoon: f.houseMoon, tone: f.tone })), watch: w ? { key: w.key, planet: PLANET_NAMES[w.key], houseMoon: w.houseMoon, tone: 'care' } : null,
      textEn: mkSentence('en'), textHi: mkSentence('hi'),
      themeEn: HOUSE_THEME[topHouse - 1].en, themeHi: HOUSE_THEME[topHouse - 1].hi,
      doEn: `Use this month for ${HOUSE_THEME[topHouse - 1].en}.`, doHi: `इस माह का उपयोग ${HOUSE_THEME[topHouse - 1].hi} पर ध्यान देने में करें।`,
      careEn: topWatchHouse ? `Stay patient and careful around ${HOUSE_THEME[topWatchHouse - 1].en}.` : 'Keep routines steady and avoid last-minute decisions.',
      careHi: topWatchHouse ? `${HOUSE_THEME[topWatchHouse - 1].hi} में धैर्य और सावधानी रखें।` : 'दिनचर्या स्थिर रखें और अंतिम समय के निर्णयों से बचें।'
    });
  }
  const phaseDefs = [
    { key: 'q1', from: 0, to: 2, months: [0, 1, 2] },
    { key: 'q2', from: 3, to: 5, months: [3, 4, 5] },
    { key: 'q3', from: 6, to: 8, months: [6, 7, 8] },
    { key: 'q4', from: 9, to: 11, months: [9, 10, 11] }
  ];
  const phases = phaseDefs.map((pd, idx) => {
    const ms = pd.months.map((i) => months[i]);
    const avg = round(ms.reduce((s, x) => s + x.score, 0) / ms.length, 1);
    const sorted = ms.slice().sort((a, b) => b.score - a.score);
    const band = avg >= 6.6 ? { en: 'High momentum', hi: 'तेज़ गति' } : avg >= 5.4 ? { en: 'Steady growth', hi: 'स्थिर वृद्धि' } : avg >= 4.3 ? { en: 'Mixed — stay mindful', hi: 'मिश्रित — सजग रहें' } : { en: 'Consolidation & care', hi: 'सुदृढ़ीकरण और देखभाल' };
    const first = ms[1];
    const jup = first.keyTransits.find((t) => t.key === 'jupiter');
    const sat = first.keyTransits.find((t) => t.key === 'saturn');
    const rahu = first.keyTransits.find((t) => t.key === 'rahu');
    const build = (lang) => {
      const jp = jup.tone === 'good' ? 'good' : jup.tone === 'okay' ? 'okay' : 'care';
      const sp = sat.tone === 'good' ? 'good' : 'care';
      const rp = rahu.tone === 'good' ? 'good' : 'care';
      const parts = [
        `${PLANET_NAMES.jupiter[lang]} ${lang === 'hi' ? `चंद्र से ${jup.houseMoon}वें भाव में` : `in the ${ordinalEn(jup.houseMoon)} house from Moon`} ${phrase('jupiter', jp, jup.houseMoon, lang)}`,
        `${PLANET_NAMES.saturn[lang]} ${lang === 'hi' ? `${sat.houseMoon}वें भाव में` : `in the ${ordinalEn(sat.houseMoon)} house`} ${phrase('saturn', sp, sat.houseMoon, lang)}`,
        `${PLANET_NAMES.rahu[lang]} ${lang === 'hi' ? `${rahu.houseMoon}वें भाव में` : `in the ${ordinalEn(rahu.houseMoon)} house`} ${phrase('rahu', rp, rahu.houseMoon, lang)}`
      ];
      return parts.join('; ') + '.';
    };
    return {
      key: pd.key, index: idx, months: ms.map((x) => ({ m: x.m, nameEn: x.nameEn, nameHi: x.nameHi, score: x.score })),
      startMonthEn: MONTH_NAMES.en[pd.from], endMonthEn: MONTH_NAMES.en[pd.to], startMonthHi: MONTH_NAMES.hi[pd.from], endMonthHi: MONTH_NAMES.hi[pd.to],
      avgScore: avg, band, bestMonth: sorted[0], watchMonth: sorted[sorted.length - 1],
      slow: { jupiter: jup, saturn: sat, rahu },
      dasha: first.dasha,
      summaryEn: build('en'), summaryHi: build('hi'),
      guidanceEn: `Focus on ${HOUSE_THEME[(jup.houseMoon - 1)].en} and keep steady routines.`, guidanceHi: `${HOUSE_THEME[(jup.houseMoon - 1)].hi} पर ध्यान दें और दिनचर्या स्थिर रखें।`
    };
  });
  const birthYear = Number(natal.birth.date.slice(0, 4));
  const completedYears = Math.max(0, year - birthYear);
  const munthaSign = (ascSign + completedYears) % 12;
  const munthaLordKey = SIGN_LORD[munthaSign];
  const [by, bm, bd] = natal.birth.date.split('-').map(Number);
  const personalYear = reduceSingle(reduceSingle(bd) + reduceSingle(bm) + reduceSingle(year));
  const avgYear = round(months.reduce((s, x) => s + x.score, 0) / 12, 1);
  return {
    year, months, phases, avgYear, munthaLordKey, muntha: { signEn: SIGNS[munthaSign].en, signHi: SIGNS[munthaSign].hi, lordEn: PLANET_NAMES[munthaLordKey].en, lordHi: PLANET_NAMES[munthaLordKey].hi, houseFromLagna: houseFrom(munthaSign, ascSign) },
    personalYear, birthday: `${bd}-${bm}`, monthsEn: MONTH_NAMES.en, monthsHi: MONTH_NAMES.hi,
    summary: [
      `YEARLY FORECAST ${year} (sidereal Lahiri, whole-sign transits from natal Moon ${natal.moon.signEn} and Lagna ${natal.asc.signEn}; monthly readings use the 15th of each month, 12:00 local time; Vimshottari dasha at each month):`,
      `Muntha ${SIGNS[munthaSign].en} (lord ${PLANET_NAMES[munthaLordKey].en}) for age ${completedYears}; Numerology personal year ${personalYear}; Year support index ${avgYear}/10.`,
      ...months.map((x) => `- ${x.nameEn}: score ${x.score}/10; Jupiter H${x.keyTransits.find((t) => t.key === 'jupiter').houseMoon} from Moon, Saturn H${x.keyTransits.find((t) => t.key === 'saturn').houseMoon}, Rahu H${x.keyTransits.find((t) => t.key === 'rahu').houseMoon}, Ketu H${x.keyTransits.find((t) => t.key === 'ketu').houseMoon}; dasha ${x.dasha.mdEn}-${x.dasha.adEn}${x.dasha.changed ? ' (changes this month)' : ''}. ${x.textEn}`),
      ...phases.map((p) => `Phase ${p.index + 1} (${p.startMonthEn}–${p.endMonthEn}): ${p.band.en} (avg ${p.avgScore}/10) — ${p.summaryEn}`)
    ].join('\n')
  };
}

// ---------- General rashifal (all signs, no profile needed) ----------
const GENERAL_LUCKY = [
  { num: 9, colorEn: 'Red', colorHi: 'लाल', dayEn: 'Tuesday', dayHi: 'मंगलवार' },
  { num: 6, colorEn: 'Green', colorHi: 'हरा', dayEn: 'Friday', dayHi: 'शुक्रवार' },
  { num: 5, colorEn: 'Green / Yellow', colorHi: 'हरा / पीला', dayEn: 'Wednesday', dayHi: 'बुधवार' },
  { num: 2, colorEn: 'White', colorHi: 'सफेद', dayEn: 'Monday', dayHi: 'सोमवार' },
  { num: 1, colorEn: 'Gold', colorHi: 'सुनहरा', dayEn: 'Sunday', dayHi: 'रविवार' },
  { num: 5, colorEn: 'Green', colorHi: 'हरा', dayEn: 'Wednesday', dayHi: 'बुधवार' },
  { num: 6, colorEn: 'Pink / White', colorHi: 'गुलाबी / सफेद', dayEn: 'Friday', dayHi: 'शुक्रवार' },
  { num: 9, colorEn: 'Maroon', colorHi: 'मैरून', dayEn: 'Tuesday', dayHi: 'मंगलवार' },
  { num: 3, colorEn: 'Yellow', colorHi: 'पीला', dayEn: 'Thursday', dayHi: 'गुरुवार' },
  { num: 8, colorEn: 'Blue / Black', colorHi: 'नीला / काला', dayEn: 'Saturday', dayHi: 'शनिवार' },
  { num: 8, colorEn: 'Blue', colorHi: 'नीला', dayEn: 'Saturday', dayHi: 'शनिवार' },
  { num: 3, colorEn: 'Yellow / White', colorHi: 'पीला / सफेद', dayEn: 'Thursday', dayHi: 'गुरुवार' }
];

const SAT_PHRASE = [
  { en: 'responsibility and self-discipline', hi: 'ज़िम्मेदारी और आत्म-अनुशासन' },
  { en: 'careful speech and money habits', hi: 'सावधान वाणी और धन आदतें' },
  { en: 'courage, siblings and short initiatives', hi: 'साहस, भाई-बहन और छोटी पहल' },
  { en: 'home, mother and inner stability', hi: 'घर, माता और आंतरिक स्थिरता' },
  { en: 'creative discipline and children matters', hi: 'रचनात्मक अनुशासन और संतान विषय' },
  { en: 'service, health routines and competition', hi: 'सेवा, स्वास्थ्य दिनचर्या और प्रतिस्पर्धा' },
  { en: 'partnership patience and fairness', hi: 'साझेदारी में धैर्य और न्याय' },
  { en: 'research, transformation and shared resources', hi: 'शोध, रूपांतरण और साझा संसाधन' },
  { en: 'teachers, luck and long journeys', hi: 'गुरु, भाग्य और लंबी यात्रा' },
  { en: 'career structure, status and duty', hi: 'करियर संरचना, प्रतिष्ठा और कर्तव्य' },
  { en: 'networks, gains and long-term goals', hi: 'नेटवर्क, लाभ और दीर्घकालिक लक्ष्य' },
  { en: 'rest, expenses and foreign or spiritual links', hi: 'विश्राम, खर्च और विदेशी या आध्यात्मिक संबंध' }
];

const JUP_PHRASE = [
  { en: 'confidence and new beginnings', hi: 'आत्मविश्वास और नई शुरुआत' },
  { en: 'wealth, family values and speech', hi: 'धन, पारिवारिक मूल्य और वाणी' },
  { en: 'skills, courage and communication', hi: 'कौशल, साहस और संवाद' },
  { en: 'home, mother and inner growth', hi: 'घर, माता और आंतरिक वृद्धि' },
  { en: 'creativity, romance and children', hi: 'रचनात्मकता, प्रेम और संतान' },
  { en: 'service, healing and daily improvement', hi: 'सेवा, उपचार और दैनिक सुधार' },
  { en: 'partnerships and wise guidance', hi: 'साझेदारी और बुद्धिमान मार्गदर्शन' },
  { en: 'research and shared resources', hi: 'शोध और साझा संसाधन' },
  { en: 'luck, teachers and higher learning', hi: 'भाग्य, गुरु और उच्च शिक्षा' },
  { en: 'career recognition and status', hi: 'करियर पहचान और प्रतिष्ठा' },
  { en: 'gains, friends and fulfilment of wishes', hi: 'लाभ, मित्र और इच्छापूर्ति' },
  { en: 'spiritual retreat, rest and foreign support', hi: 'आध्यात्मिक विश्राम, विश्राम और विदेशी सहयोग' }
];

const VEN_PHRASE = [
  { en: 'self-image and personal charm', hi: 'स्व-छवि और व्यक्तिगत आकर्षण' },
  { en: 'money, comfort and family harmony', hi: 'धन, सुविधा और पारिवारिक सामंजस्य' },
  { en: 'communication and social grace', hi: 'संवाद और सामाजिक शिष्टता' },
  { en: 'home, comfort and emotional bonding', hi: 'घर, सुख और भावनात्मक जुड़ाव' },
  { en: 'romance, creativity and joy', hi: 'प्रेम, रचनात्मकता और आनंद' },
  { en: 'service, health and daily care', hi: 'सेवा, स्वास्थ्य और दैनिक देखभाल' },
  { en: 'partnership, marriage and balance', hi: 'साझेदारी, विवाह और संतुलन' },
  { en: 'deep bonds and shared resources', hi: 'गहरे बंधन और साझा संसाधन' },
  { en: 'long-distance love and teachers', hi: 'लंबी दूरी का प्रेम और गुरु' },
  { en: 'public image and professional charm', hi: 'सार्वजनिक छवि और व्यावसायिक आकर्षण' },
  { en: 'friendship, gains and social life', hi: 'मित्रता, लाभ और सामाजिक जीवन' },
  { en: 'private affection and rest', hi: 'निजी स्नेह और विश्राम' }
];

const MARS_PHRASE = [
  { en: 'energy and new initiative', hi: 'ऊर्जा और नई पहल' },
  { en: 'effort for money and family', hi: 'धन और परिवार के लिए प्रयास' },
  { en: 'courage and direct speech', hi: 'साहस और सीधी वाणी' },
  { en: 'home repairs and emotional drive', hi: 'घर का काम और भावनात्मक धक्का' },
  { en: 'creative energy and romance', hi: 'रचनात्मक ऊर्जा और प्रेम' },
  { en: 'competition, service and health', hi: 'प्रतिस्पर्धा, सेवा और स्वास्थ्य' },
  { en: 'partnership assertiveness', hi: 'साझेदारी में दृढ़ता' },
  { en: 'transformation and research', hi: 'रूपांतरण और शोध' },
  { en: 'travel and strong beliefs', hi: 'यात्रा और दृढ़ विश्वास' },
  { en: 'career drive and authority', hi: 'करियर धक्का और अधिकार' },
  { en: 'team leadership and gains', hi: 'टीम नेतृत्व और लाभ' },
  { en: 'private energy and foreign links', hi: 'निजी ऊर्जा और विदेशी संबंध' }
];

const MERC_PHRASE = [
  { en: 'new ideas and self-expression', hi: 'नए विचार और आत्म-अभिव्यक्ति' },
  { en: 'financial planning and family talk', hi: 'वित्तीय योजना और परिवारिक बातचीत' },
  { en: 'learning, writing and networking', hi: 'सीखना, लिखना और नेटवर्किंग' },
  { en: 'home decisions and study', hi: 'घर के निर्णय और अध्ययन' },
  { en: 'creative communication', hi: 'रचनात्मक संवाद' },
  { en: 'problem-solving and service', hi: 'समस्या-समाधान और सेवा' },
  { en: 'business talks and contracts', hi: 'व्यापारिक बातचीत और अनुबंध' },
  { en: 'research and hidden information', hi: 'शोध और छुपी जानकारी' },
  { en: 'higher studies and teaching', hi: 'उच्च शिक्षा और शिक्षण' },
  { en: 'professional planning', hi: 'व्यावसायिक योजना' },
  { en: 'social contacts and goals', hi: 'सामाजिक संपर्क और लक्ष्य' },
  { en: 'quiet reflection and foreign study', hi: 'शांत चिंतन और विदेशी अध्ययन' }
];

const SUN_PHRASE = [
  { en: 'visibility and self-respect', hi: 'पहचान और आत्मसम्मान' },
  { en: 'family authority and values', hi: 'पारिवारिक अधिकार और मूल्य' },
  { en: 'courage and initiative', hi: 'साहस और पहल' },
  { en: 'home and roots', hi: 'घर और जड़ें' },
  { en: 'creativity and leadership', hi: 'रचनात्मकता और नेतृत्व' },
  { en: 'service and health', hi: 'सेवा और स्वास्थ्य' },
  { en: 'partnerships and public dealings', hi: 'साझेदारी और सार्वजनिक व्यवहार' },
  { en: 'transformation and research', hi: 'रूपांतरण और शोध' },
  { en: 'luck and higher purpose', hi: 'भाग्य और उच्च उद्देश्य' },
  { en: 'career and status', hi: 'करियर और प्रतिष्ठा' },
  { en: 'networks and gains', hi: 'नेटवर्क और लाभ' },
  { en: 'rest and spiritual growth', hi: 'विश्राम और आध्यात्मिक वृद्धि' }
];

const HEALTH_PHRASE = {
  high: { en: 'Energy is steady; keep routine, hydration and sleep regular.', hi: 'ऊर्जा स्थिर है; दिनचर्या, हाइड्रेशन और नींद नियमित रखें।' },
  mid: { en: 'Moderate energy; avoid overwork and protect digestion and sleep.', hi: 'मध्यम ऊर्जा; अति-काम से बचें और पाचन व नींद बचाएँ।' },
  low: { en: 'Energy may dip; prioritise rest, gentle exercise and stress control.', hi: 'ऊर्जा गिर सकती है; विश्राम, हल्का व्यायाम और तनाव नियंत्रण प्राथमिकता दें।' }
};
