// Numerology engine: Pythagorean core numbers, Chaldean name number, Mulank/Bhagyank,
// Lo Shu grid, personal year/month, phone/vehicle/house checks.

const PYTHAGOREAN = {
  a: 1, j: 1, s: 1, b: 2, k: 2, t: 2, c: 3, l: 3, u: 3, d: 4, m: 4, v: 4,
  e: 5, n: 5, w: 5, f: 6, o: 6, x: 6, g: 7, p: 7, y: 7, h: 8, q: 8, z: 8, i: 9, r: 9
};
const CHALDEAN = {
  a: 1, i: 1, j: 1, q: 1, y: 1, b: 2, k: 2, r: 2, c: 3, g: 3, l: 3, s: 3,
  d: 4, m: 4, t: 4, e: 5, h: 5, n: 5, x: 5, u: 6, v: 6, w: 6, o: 7, z: 7, f: 8, p: 8
};
const VOWELS = new Set(['a', 'e', 'i', 'o', 'u']);

export const NUM_INFO = {
  1: { planet: 'सूर्य', title: 'नेतृत्वकर्ता', traits: 'स्वतंत्र, निर्णायक, आत्मविश्वासी, नई शुरुआत करने वाला', watch: 'अहंकार और जल्दबाजी से बचें; दूसरों की राय सुनें।', lucky: [1, 9, 10, 19, 28], color: 'सुनहरा/नारंगी', day: 'रविवार' },
  2: { planet: 'चंद्र', title: 'संवेदनशील सहयोगी', traits: 'सौम्य, कल्पनाशील, सहयोगी, गहरा अंतर्ज्ञान', watch: 'अति-सोच और मूड के उतार-चढ़ाव को संभालें; सीमा तय करें।', lucky: [2, 7, 11, 20, 29], color: 'सफेद/क्रीम', day: 'सोमवार' },
  3: { planet: 'गुरु', title: 'रचनात्मक मार्गदर्शक', traits: 'अभिव्यक्तिशील, सीखने-सिखाने वाला, आशावादी, कलात्मक', watch: 'ऊर्जा बिखेरने से बचें; एक लक्ष्य पर टिकें।', lucky: [3, 6, 12, 21, 30], color: 'पीला/केसरिया', day: 'गुरुवार' },
  4: { planet: 'राहु', title: 'अनुशासित निर्माता', traits: 'व्यवस्थित, मेहनती, भरोसेमंद, संरचना बनाने वाला', watch: 'अकड़ और अत्यधिक सतर्कता घटाएँ; बदलाव को अपनाएँ।', lucky: [4, 8, 13, 22, 31], color: 'नीला/ग्रे', day: 'शनिवार' },
  5: { planet: 'बुध', title: 'गतिशील संवादक', traits: 'तेज, जिज्ञासु, अनुकूलनशील, यात्रा और व्यापार में सक्षम', watch: 'अस्थिरता और जल्दबाजी के फैसलों से बचें।', lucky: [5, 14, 23, 32], color: 'हरा', day: 'बुधवार' },
  6: { planet: 'शुक्र', title: 'सौंदर्य और सेवा का प्रेमी', traits: 'दयालु, कलात्मक, जिम्मेदार, परिवार-प्रिय', watch: 'दूसरों के लिए खुद को न भूलें; खर्च संतुलित रखें।', lucky: [6, 15, 24, 33], color: 'गुलाबी/सफेद', day: 'शुक्रवार' },
  7: { planet: 'केतु', title: 'गहन खोजी', traits: 'विश्लेषक, आध्यात्मिक, अंतर्ज्ञानी, शोधकर्ता', watch: 'अकेलेपन और अति-संदेह से बचें; भरोसा सीखें।', lucky: [7, 16, 25], color: 'हल्का नीला/बैंगनी', day: 'सोमवार' },
  8: { planet: 'शनि', title: 'कर्मयोगी', traits: 'महत्वाकांक्षी, धैर्यवान, प्रबंधकीय, बड़ी उपलब्धियाँ', watch: 'कठोरता और देरी से निराश न हों; नैतिक रास्ते पर टिकें।', lucky: [8, 17, 26], color: 'गहरा नीला/काला', day: 'शनिवार' },
  9: { planet: 'मंगल', title: 'साहसी पूर्णकर्ता', traits: 'ऊर्जावान, करुणामय, निर्भीक, पूर्णता की ओर बढ़ने वाला', watch: 'क्रोध और जल्दबाजी पर नियंत्रण रखें; आराम करना सीखें।', lucky: [9, 18, 27], color: 'लाल/मैरून', day: 'मंगलवार' }
};

export function reduceNum(n, keepMaster = false) {
  n = Math.abs(Math.trunc(Number(n) || 0));
  while (n > 9) {
    if (keepMaster && [11, 22, 33].includes(n)) return n;
    n = String(n).split('').reduce((s, d) => s + Number(d), 0);
  }
  return n;
}
export function reduceSingle(n) {
  n = Math.abs(Math.trunc(Number(n) || 0));
  while (n > 9) n = String(n).split('').reduce((s, d) => s + Number(d), 0);
  return n;
}
function lettersOnly(name) { return String(name || '').toLowerCase().replace(/[^a-z]/g, ''); }
function sumLetters(name, map, filter) {
  let sum = 0;
  for (const ch of lettersOnly(name)) {
    if (filter && !filter(ch)) continue;
    sum += map[ch] || 0;
  }
  return sum;
}

export function computeNumerology({ name, date, phone = '', vehicle = '', house = '', now = new Date() }) {
  const [y, m, d] = String(date || '').split('-').map(Number);
  if (!y || !m || !d) throw new Error('Valid date of birth is required');
  const digits = `${d}${m}${y}`.split('').map(Number);
  const digitSum = digits.reduce((s, x) => s + x, 0);
  const driver = reduceSingle(d);
  const conductor = reduceSingle(digitSum);
  const lifePath = reduceNum(digitSum, true);
  const lifePathSingle = reduceSingle(digitSum);
  const birthday = reduceSingle(d);

  const nm = lettersOnly(name);
  const exprSum = sumLetters(name, PYTHAGOREAN);
  const soulSum = sumLetters(name, PYTHAGOREAN, (ch) => VOWELS.has(ch));
  const persSum = sumLetters(name, PYTHAGOREAN, (ch) => !VOWELS.has(ch));
  const expression = reduceNum(exprSum, true);
  const soulUrge = reduceNum(soulSum, true);
  const personality = reduceNum(persSum, true);
  const chaldeanSum = sumLetters(name, CHALDEAN);
  const chaldean = reduceSingle(chaldeanSum);

  // Maturity number = Life Path + Expression (Pythagorean, master numbers kept then reduced).
  const maturity = reduceNum(reduceSingle(lifePath) + reduceSingle(expression), true);

  // Personal year/month/day for the current year.
  const nowY = now.getFullYear();
  const nowM = now.getMonth() + 1;
  const nowD = now.getDate();
  const personalYearSum = reduceSingle(d) + reduceSingle(m) + reduceSingle(nowY);
  const personalYear = reduceSingle(personalYearSum);
  const personalMonth = reduceSingle(personalYear + nowM);
  const personalDay = reduceSingle(personalMonth + nowD);

  // Lo Shu grid from DOB digits (1..9); zeros ignored.
  const counts = {};
  for (let i = 1; i <= 9; i++) counts[i] = 0;
  for (const dig of digits) if (dig >= 1 && dig <= 9) counts[dig]++;
  const loShuRows = [[4, 9, 2], [3, 5, 7], [8, 1, 6]];
  const missing = [];
  for (let i = 1; i <= 9; i++) if (!counts[i]) missing.push(i);
  const planes = [
    { name: 'मानसिक तल (4-9-2)', nums: [4, 9, 2] },
    { name: 'भावनात्मक तल (3-5-7)', nums: [3, 5, 7] },
    { name: 'व्यावहारिक तल (8-1-6)', nums: [8, 1, 6] },
    { name: 'विचार तल (4-3-8)', nums: [4, 3, 8] },
    { name: 'इच्छाशक्ति तल (9-5-1)', nums: [9, 5, 1] },
    { name: 'क्रिया तल (2-7-6)', nums: [2, 7, 6] },
    { name: 'स्वर्ण योग (4-5-6)', nums: [4, 5, 6] },
    { name: 'रजत योग (2-5-8)', nums: [2, 5, 8] }
  ].map((p) => ({ ...p, present: p.nums.filter((n) => counts[n] > 0).length, complete: p.nums.every((n) => counts[n] > 0) }));

  // Name balance: friendly numbers for the Driver.
  const FRIENDLY = { 1: [1, 2, 3, 5, 6, 9], 2: [1, 2, 3, 6, 7, 9], 3: [1, 2, 3, 5, 6, 9], 4: [1, 4, 5, 6, 8], 5: [1, 2, 3, 5, 6, 9], 6: [1, 2, 3, 5, 6, 8, 9], 7: [2, 4, 6, 7], 8: [4, 5, 6, 8], 9: [1, 2, 3, 5, 6, 9] };
  const friendly = FRIENDLY[driver] || [driver];
  const hasRomanName = nm.length > 0;
  const nameBalance = !hasRomanName ? 'रोमन नाम आवश्यक'
    : friendly.includes(chaldean) ? 'अनुकूल'
    : (friendly.includes(reduceSingle(chaldeanSum + 1)) || friendly.includes(reduceSingle(chaldeanSum - 1)) ? 'सामान्य — थोड़ा सुधार संभव' : 'नामांक और मूलांक में तालमेल बढ़ाने पर विचार करें');

  function numberCheck(label, raw) {
    const clean = String(raw || '').replace(/[^a-zA-Z0-9]/g, '');
    if (!clean) return null;
    let namePart = 0;
    let digitPart = 0;
    for (const ch of clean.toLowerCase()) {
      if (/[a-z]/.test(ch)) namePart += CHALDEAN[ch] || 0;
      else if (/[0-9]/.test(ch)) digitPart += Number(ch);
    }
    const total = namePart + digitPart;
    const num = reduceSingle(total);
    const ok = friendly.includes(num);
    return { label, raw: String(raw), number: num, compound: total, compatible: ok, note: ok ? `${label} का अंक ${num} आपके मूलांक ${driver} के अनुकूल है।` : `${label} का अंक ${num} मूलांक ${driver} से तटस्थ/चुनौतीपूर्ण हो सकता है — व्यवहार और अनुशासन से संतुलन बनाएँ।` };
  }

  const checks = [numberCheck('मोबाइल नंबर', phone), numberCheck('वाहन नंबर', vehicle), numberCheck('घर/फ्लैट नंबर', house)].filter(Boolean);
  const numInfo = (n) => NUM_INFO[n] || { title: 'रोमन नाम आवश्यक', planet: '—', traits: 'नामांक के लिए नाम अंग्रेज़ी/रोमन अक्षरों में लिखें, जैसे Aarav Sharma' };

  const core = [
    { key: 'driver', label: 'मूलांक (Driver)', value: driver, info: numInfo(driver), note: `जन्म तिथि ${d} से — स्वभाव और तत्काल प्रतिक्रिया।` },
    { key: 'conductor', label: 'भाग्यांक (Conductor)', value: conductor, info: numInfo(conductor), note: 'पूरी जन्म तिथि के अंकों का योग — जीवन की दिशा।' },
    { key: 'lifePath', label: 'लाइफ पाथ', value: lifePath, info: numInfo(reduceSingle(lifePath)), note: 'पाइथागोरियन पद्धति; मास्टर नंबर 11/22/33 संरक्षित।' },
    { key: 'expression', label: 'अभिव्यक्ति / डेस्टिनी', value: expression, info: numInfo(reduceSingle(expression)), note: 'पूरे नाम के अक्षरों का योग — बाहरी क्षमता।' },
    { key: 'soulUrge', label: 'सोल अर्ज', value: soulUrge, info: numInfo(reduceSingle(soulUrge)), note: 'स्वर अक्षरों का योग — भीतर की चाह।' },
    { key: 'personality', label: 'पर्सनैलिटी', value: personality, info: numInfo(reduceSingle(personality)), note: 'व्यंजन अक्षरों का योग — दूसरों को दिखने वाला रूप।' },
    { key: 'birthday', label: 'बर्थडे नंबर', value: birthday, info: numInfo(birthday), note: 'जन्म की तारीख — जन्मजात उपहार।' },
    { key: 'chaldean', label: 'कैल्डियन नामांक', value: chaldean, info: numInfo(chaldean), note: hasRomanName ? `कैल्डियन योग ${chaldeanSum}; नाम-संख्या संतुलन: ${nameBalance}।` : 'नाम रोमन अक्षरों में लिखने पर कैल्डियन नामांक मिलेगा।' }
  ];

  const info = numInfo(reduceSingle(lifePath));
  const summary = [
    `NUMEROLOGY PROFILE for ${name || 'User'} (DOB ${date}; current date ${nowY}-${String(nowM).padStart(2, '0')}-${String(nowD).padStart(2, '0')}):`,
    ...core.map((c) => `- ${c.label}: ${c.value} (${c.info.title}; ${c.info.traits}) — ${c.note}`),
    `- Maturity number: ${maturity}`,
    `- Personal Year: ${personalYear}; Personal Month: ${personalMonth}; Personal Day: ${personalDay}`,
    `- Lo Shu grid counts: ${loShuRows.map((r) => r.map((n) => `${n}:${counts[n]}`).join(' ')).join(' | ')}; missing numbers: ${missing.length ? missing.join(', ') : 'none'}; complete planes: ${planes.filter((p) => p.complete).map((p) => p.name).join(', ') || 'none'}`,
    `- Name balance with Driver ${driver}: ${nameBalance}`,
    ...checks.map((c) => `- ${c.note}`)
  ].join('\n');

  return {
    name, date, driver, conductor, lifePath, expression, soulUrge, personality, birthday, chaldean, chaldeanSum,
    maturity, personalYear, personalMonth, personalDay, counts, loShuRows, missing, planes,
    core, friendly, nameBalance, checks, summary, currentYear: nowY
  };
}

export const NUM_CORE_HELP = 'मूलांक = जन्म तिथि का एक अंक; भाग्यांक = पूरी जन्म तिथि का योग; नामांक पाइथागोरियन और कैल्डियन दोनों से।';

// Vedic (planet-based) 3x3 grid: layout 3-1-9 / 6-7-5 / 2-8-4.
export function computeVedicGrid(date) {
  const [y, m, d] = String(date || '').split('-').map(Number);
  if (!y || !m || !d) return null;
  const day = d, month = m, year = y;
  const yy = String(year).slice(-2).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  const mm = String(month).padStart(2, '0');
  const dateDigits = (dd + mm + yy).split('').map(Number).filter((n) => n >= 1 && n <= 9);
  const counts = {};
  for (let i = 1; i <= 9; i++) counts[i] = 0;
  for (const dig of dateDigits) counts[dig]++;
  const fullSum = `${day}${month}${year}`.split('').map(Number).reduce((s, x) => s + x, 0);
  const bhagyank = reduceSingle(fullSum);
  counts[bhagyank]++;
  const mulank = reduceSingle(day);
  const compoundDay = (day >= 11 && day <= 19) || (day >= 21 && day <= 29) || day === 31;
  if (compoundDay) counts[mulank]++;
  const layout = [[3, 1, 9], [6, 7, 5], [2, 8, 4]];
  const grid = layout.map((row) => row.map((n) => ({ num: n, count: counts[n], display: counts[n] ? String(n).repeat(counts[n]) : '—' })));
  const present = [1,2,3,4,5,6,7,8,9].filter((n) => counts[n] > 0);
  const repeated = [1,2,3,4,5,6,7,8,9].filter((n) => counts[n] >= 2);
  const missing = [1,2,3,4,5,6,7,8,9].filter((n) => counts[n] === 0);
  const planes = [
    { name: 'Mental (3-1-9)', nums: [3, 1, 9] },
    { name: 'Emotional (6-7-5)', nums: [6, 7, 5] },
    { name: 'Practical (2-8-4)', nums: [2, 8, 4] },
    { name: 'Thought (3-6-2)', nums: [3, 6, 2] },
    { name: 'Will (1-7-8)', nums: [1, 7, 8] },
    { name: 'Action (9-5-4)', nums: [9, 5, 4] }
  ].map((p) => ({ ...p, present: p.nums.filter((n) => counts[n] > 0).length, complete: p.nums.every((n) => counts[n] > 0) }));
  const PLANET = { 1: 'Sun', 2: 'Moon', 3: 'Jupiter', 4: 'Rahu', 5: 'Mercury', 6: 'Venus', 7: 'Ketu', 8: 'Saturn', 9: 'Mars' };
  return { counts, grid, layout, present, repeated, missing, planes, bhagyank, mulank, mulankAdded: compoundDay, planet: PLANET };
}
