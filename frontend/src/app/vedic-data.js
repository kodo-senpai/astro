// Classical Jyotish reference data used by the calculation engine and UI.

export const SIGNS = [
  { hi: 'मेष', en: 'Aries', lord: 'Mangal', lordEn: 'Mars', element: 'Agni', elementHi: 'अग्नि', quality: 'Chara', qualityHi: 'चर', symbol: '♈', varna: 'Kshatriya', varnaRank: 3, vashya: 'Chatushpad' },
  { hi: 'वृषभ', en: 'Taurus', lord: 'Shukra', lordEn: 'Venus', element: 'Prithvi', elementHi: 'पृथ्वी', quality: 'Sthir', qualityHi: 'स्थिर', symbol: '♉', varna: 'Vaishya', varnaRank: 2, vashya: 'Chatushpad' },
  { hi: 'मिथुन', en: 'Gemini', lord: 'Budh', lordEn: 'Mercury', element: 'Vayu', elementHi: 'वायु', quality: 'Dwiswabhava', qualityHi: 'द्विस्वभाव', symbol: '♊', varna: 'Shudra', varnaRank: 1, vashya: 'Manav' },
  { hi: 'कर्क', en: 'Cancer', lord: 'Chandra', lordEn: 'Moon', element: 'Jal', elementHi: 'जल', quality: 'Chara', qualityHi: 'चर', symbol: '♋', varna: 'Brahmin', varnaRank: 4, vashya: 'Jalchar' },
  { hi: 'सिंह', en: 'Leo', lord: 'Surya', lordEn: 'Sun', element: 'Agni', elementHi: 'अग्नि', quality: 'Sthir', qualityHi: 'स्थिर', symbol: '♌', varna: 'Kshatriya', varnaRank: 3, vashya: 'Vanchar' },
  { hi: 'कन्या', en: 'Virgo', lord: 'Budh', lordEn: 'Mercury', element: 'Prithvi', elementHi: 'पृथ्वी', quality: 'Dwiswabhava', qualityHi: 'द्विस्वभाव', symbol: '♍', varna: 'Vaishya', varnaRank: 2, vashya: 'Manav' },
  { hi: 'तुला', en: 'Libra', lord: 'Shukra', lordEn: 'Venus', element: 'Vayu', elementHi: 'वायु', quality: 'Chara', qualityHi: 'चर', symbol: '♎', varna: 'Shudra', varnaRank: 1, vashya: 'Manav' },
  { hi: 'वृश्चिक', en: 'Scorpio', lord: 'Mangal', lordEn: 'Mars', element: 'Jal', elementHi: 'जल', quality: 'Sthir', qualityHi: 'स्थिर', symbol: '♏', varna: 'Brahmin', varnaRank: 4, vashya: 'Keet' },
  { hi: 'धनु', en: 'Sagittarius', lord: 'Guru', lordEn: 'Jupiter', element: 'Agni', elementHi: 'अग्नि', quality: 'Dwiswabhava', qualityHi: 'द्विस्वभाव', symbol: '♐', varna: 'Kshatriya', varnaRank: 3, vashya: 'Manav' },
  { hi: 'मकर', en: 'Capricorn', lord: 'Shani', lordEn: 'Saturn', element: 'Prithvi', elementHi: 'पृथ्वी', quality: 'Chara', qualityHi: 'चर', symbol: '♑', varna: 'Vaishya', varnaRank: 2, vashya: 'Manav' },
  { hi: 'कुंभ', en: 'Aquarius', lord: 'Shani', lordEn: 'Saturn', element: 'Vayu', elementHi: 'वायु', quality: 'Sthir', qualityHi: 'स्थिर', symbol: '♒', varna: 'Shudra', varnaRank: 1, vashya: 'Manav' },
  { hi: 'मीन', en: 'Pisces', lord: 'Guru', lordEn: 'Jupiter', element: 'Jal', elementHi: 'जल', quality: 'Dwiswabhava', qualityHi: 'द्विस्वभाव', symbol: '♓', varna: 'Brahmin', varnaRank: 4, vashya: 'Jalchar' }
];

export const SIGN_NAMES_HI = SIGNS.map((s) => s.hi);
export const SIGN_NAMES_EN = SIGNS.map((s) => s.en);
export const SIGN_LORDS_EN = SIGNS.map((s) => s.lordEn);

export const PLANETS = [
  { key: 'sun', en: 'Sun', hi: 'सूर्य', short: 'Su', symbol: '☉', color: '#F2643D', nakshatraLord: false },
  { key: 'moon', en: 'Moon', hi: 'चंद्र', short: 'Mo', symbol: '☽', color: '#7C6CF2', nakshatraLord: false },
  { key: 'mars', en: 'Mars', hi: 'मंगल', short: 'Ma', symbol: '♂', color: '#E94B5A', nakshatraLord: false },
  { key: 'mercury', en: 'Mercury', hi: 'बुध', short: 'Me', symbol: '☿', color: '#38B88A', nakshatraLord: false },
  { key: 'jupiter', en: 'Jupiter', hi: 'गुरु', short: 'Ju', symbol: '♃', color: '#F2A93B', nakshatraLord: false },
  { key: 'venus', en: 'Venus', hi: 'शुक्र', short: 'Ve', symbol: '♀', color: '#F07FB3', nakshatraLord: false },
  { key: 'saturn', en: 'Saturn', hi: 'शनि', short: 'Sa', symbol: '♄', color: '#5B6C8F', nakshatraLord: false },
  { key: 'rahu', en: 'Rahu', hi: 'राहु', short: 'Ra', symbol: '☊', color: '#7B5AC8', nakshatraLord: false },
  { key: 'ketu', en: 'Ketu', hi: 'केतु', short: 'Ke', symbol: '☋', color: '#B36A3C', nakshatraLord: false }
];
export const PLANET_BY_KEY = Object.fromEntries(PLANETS.map((p) => [p.key, p]));

// Dignities for the seven classical grahas (Rahu/Ketu are handled as shadows).
export const EXALTATION = { sun: 0, moon: 1, mars: 9, mercury: 5, jupiter: 3, venus: 11, saturn: 6 };
export const OWN_SIGNS = {
  sun: [4], moon: [3], mars: [0, 7], mercury: [2, 5], jupiter: [8, 11], venus: [1, 6], saturn: [9, 10]
};
export const MOOLATRIKONA = { sun: 4, moon: 1, mars: 0, mercury: 5, jupiter: 8, venus: 6, saturn: 10 };

export const NAKSHATRAS = [
  { en: 'Ashwini', hi: 'अश्विनी', gana: 'Deva', yoni: 'Horse', nadi: 'Adi' },
  { en: 'Bharani', hi: 'भरणी', gana: 'Manushya', yoni: 'Elephant', nadi: 'Madhya' },
  { en: 'Krittika', hi: 'कृत्तिका', gana: 'Rakshasa', yoni: 'Sheep', nadi: 'Antya' },
  { en: 'Rohini', hi: 'रोहिणी', gana: 'Manushya', yoni: 'Serpent', nadi: 'Antya' },
  { en: 'Mrigashira', hi: 'मृगशिरा', gana: 'Deva', yoni: 'Serpent', nadi: 'Madhya' },
  { en: 'Ardra', hi: 'आर्द्रा', gana: 'Manushya', yoni: 'Dog', nadi: 'Adi' },
  { en: 'Punarvasu', hi: 'पुनर्वसु', gana: 'Deva', yoni: 'Cat', nadi: 'Adi' },
  { en: 'Pushya', hi: 'पुष्य', gana: 'Deva', yoni: 'Sheep', nadi: 'Madhya' },
  { en: 'Ashlesha', hi: 'आश्लेषा', gana: 'Rakshasa', yoni: 'Cat', nadi: 'Antya' },
  { en: 'Magha', hi: 'मघा', gana: 'Rakshasa', yoni: 'Rat', nadi: 'Antya' },
  { en: 'Purva Phalguni', hi: 'पूर्वा फाल्गुनी', gana: 'Manushya', yoni: 'Rat', nadi: 'Madhya' },
  { en: 'Uttara Phalguni', hi: 'उत्तरा फाल्गुनी', gana: 'Manushya', yoni: 'Cow', nadi: 'Adi' },
  { en: 'Hasta', hi: 'हस्त', gana: 'Deva', yoni: 'Buffalo', nadi: 'Adi' },
  { en: 'Chitra', hi: 'चित्रा', gana: 'Rakshasa', yoni: 'Tiger', nadi: 'Madhya' },
  { en: 'Swati', hi: 'स्वाति', gana: 'Deva', yoni: 'Buffalo', nadi: 'Antya' },
  { en: 'Vishakha', hi: 'विशाखा', gana: 'Rakshasa', yoni: 'Tiger', nadi: 'Antya' },
  { en: 'Anuradha', hi: 'अनुराधा', gana: 'Deva', yoni: 'Deer', nadi: 'Madhya' },
  { en: 'Jyeshtha', hi: 'ज्येष्ठा', gana: 'Rakshasa', yoni: 'Deer', nadi: 'Adi' },
  { en: 'Mula', hi: 'मूल', gana: 'Rakshasa', yoni: 'Dog', nadi: 'Adi' },
  { en: 'Purva Ashadha', hi: 'पूर्वाषाढ़ा', gana: 'Manushya', yoni: 'Monkey', nadi: 'Madhya' },
  { en: 'Uttara Ashadha', hi: 'उत्तराषाढ़ा', gana: 'Manushya', yoni: 'Mongoose', nadi: 'Antya' },
  { en: 'Shravana', hi: 'श्रवण', gana: 'Deva', yoni: 'Monkey', nadi: 'Antya' },
  { en: 'Dhanishta', hi: 'धनिष्ठा', gana: 'Rakshasa', yoni: 'Lion', nadi: 'Madhya' },
  { en: 'Shatabhisha', hi: 'शतभिषा', gana: 'Rakshasa', yoni: 'Horse', nadi: 'Adi' },
  { en: 'Purva Bhadrapada', hi: 'पूर्वा भाद्रपदा', gana: 'Manushya', yoni: 'Lion', nadi: 'Adi' },
  { en: 'Uttara Bhadrapada', hi: 'उत्तरा भाद्रपदा', gana: 'Manushya', yoni: 'Cow', nadi: 'Madhya' },
  { en: 'Revati', hi: 'रेवती', gana: 'Deva', yoni: 'Elephant', nadi: 'Antya' }
];

// Vimshottari order. Nakshatra index modulo 9 maps to this sequence.
export const DASHA_SEQUENCE = [
  { key: 'ketu', en: 'Ketu', hi: 'केतु', years: 7, symbol: '☋' },
  { key: 'venus', en: 'Venus', hi: 'शुक्र', years: 20, symbol: '♀' },
  { key: 'sun', en: 'Sun', hi: 'सूर्य', years: 6, symbol: '☉' },
  { key: 'moon', en: 'Moon', hi: 'चंद्र', years: 10, symbol: '☽' },
  { key: 'mars', en: 'Mars', hi: 'मंगल', years: 7, symbol: '♂' },
  { key: 'rahu', en: 'Rahu', hi: 'राहु', years: 18, symbol: '☊' },
  { key: 'jupiter', en: 'Jupiter', hi: 'गुरु', years: 16, symbol: '♃' },
  { key: 'saturn', en: 'Saturn', hi: 'शनि', years: 19, symbol: '♄' },
  { key: 'mercury', en: 'Mercury', hi: 'बुध', years: 17, symbol: '☿' }
];
export const DASHA_BY_KEY = Object.fromEntries(DASHA_SEQUENCE.map((d) => [d.key, d]));

// Nakshatra lords in the same Vimshottari order.
export const NAKSHATRA_LORDS = ['Ketu', 'Venus', 'Sun', 'Moon', 'Mars', 'Rahu', 'Jupiter', 'Saturn', 'Mercury'];
NAKSHATRAS.forEach((n, i) => { n.lord = NAKSHATRA_LORDS[i % 9]; });

export const TITHI_NAMES = ['प्रतिपदा', 'द्वितीया', 'तृतीया', 'चतुर्थी', 'पंचमी', 'षष्ठी', 'सप्तमी', 'अष्टमी', 'नवमी', 'दशमी', 'एकादशी', 'द्वादशी', 'त्रयोदशी', 'चतुर्दशी', 'पूर्णिमा'];
export const TITHI_NAMES_KRISHNA = ['प्रतिपदा', 'द्वितीया', 'तृतीया', 'चतुर्थी', 'पंचमी', 'षष्ठी', 'सप्तमी', 'अष्टमी', 'नवमी', 'दशमी', 'एकादशी', 'द्वादशी', 'त्रयोदशी', 'चतुर्दशी', 'अमावस्या'];
export const YOGA_NAMES = ['विष्कुंभ', 'प्रीति', 'आयुष्मान', 'सौभाग्य', 'शोभन', 'अतिगंड', 'सुकर्मा', 'धृति', 'शूल', 'गंड', 'वृद्धि', 'ध्रुव', 'व्याघात', 'हर्षण', 'वज्र', 'सिद्धि', 'व्यतीपात', 'वरीयान', 'परिघ', 'शिव', 'सिद्ध', 'साध्य', 'शुभ', 'शुक्ल', 'ब्रह्म', 'इंद्र', 'वैधृति'];
export const KARANA_MOVABLE = ['बव', 'बालव', 'कौलव', 'तैतिल', 'गर', 'वणिज', 'विष्टि'];
export const WEEKDAYS_HI = ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'];
export const WEEKDAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const RAHU_KAAL_INDEX = [7, 1, 6, 4, 5, 3, 2]; // Sunday..Saturday, 1-based octant minus 1

// Ashtakoot: Vashya (groom row x bride column), order: Chatushpad, Manav, Jalchar, Vanchar, Keet.
export const VASHYA_ORDER = ['Chatushpad', 'Manav', 'Jalchar', 'Vanchar', 'Keet'];
export const VASHYA_LABEL = { Chatushpad: 'चतुष्पद', Manav: 'मानव', Jalchar: 'जलचर', Vanchar: 'वनचर', Keet: 'कीट' };
export const VASHYA_MATRIX = [
  [2, 1, 1, 0.5, 1],
  [1, 2, 0.5, 0, 1],
  [1, 0.5, 2, 1, 1],
  [0, 0, 0, 2, 0],
  [1, 1, 1, 0, 2]
];

// Yoni order: Horse, Elephant, Sheep, Serpent, Dog, Cat, Rat, Cow, Buffalo, Tiger, Deer, Monkey, Mongoose, Lion.
export const YONI_ORDER = ['Horse', 'Elephant', 'Sheep', 'Serpent', 'Dog', 'Cat', 'Rat', 'Cow', 'Buffalo', 'Tiger', 'Deer', 'Monkey', 'Mongoose', 'Lion'];
export const YONI_LABEL = { Horse: 'अश्व', Elephant: 'हाथी', Sheep: 'भेड़', Serpent: 'सर्प', Dog: 'श्वान', Cat: 'बिल्ली', Rat: 'चूहा', Cow: 'गाय', Buffalo: 'भैंस', Tiger: 'व्याघ्र', Deer: 'मृग', Monkey: 'वानर', Mongoose: 'नकुल', Lion: 'सिंह' };
export const YONI_MATRIX = [
  [4, 2, 3, 2, 2, 3, 3, 2, 0, 1, 3, 2, 2, 1],
  [2, 4, 3, 2, 2, 3, 2, 3, 3, 1, 3, 2, 2, 0],
  [3, 3, 4, 2, 2, 3, 2, 3, 3, 1, 3, 0, 2, 1],
  [2, 2, 2, 4, 2, 1, 1, 2, 2, 2, 2, 1, 0, 2],
  [2, 2, 2, 2, 4, 1, 1, 2, 2, 2, 0, 2, 2, 2],
  [3, 3, 3, 1, 1, 4, 0, 3, 3, 2, 3, 2, 2, 2],
  [3, 2, 2, 1, 1, 0, 4, 3, 3, 2, 3, 2, 1, 2],
  [2, 3, 3, 2, 2, 3, 3, 4, 3, 0, 3, 2, 2, 1],
  [0, 3, 3, 2, 2, 3, 3, 3, 4, 1, 3, 2, 2, 1],
  [1, 1, 1, 2, 2, 2, 2, 0, 1, 4, 1, 2, 2, 3],
  [3, 3, 3, 2, 0, 3, 3, 3, 3, 1, 4, 2, 2, 1],
  [2, 2, 0, 1, 2, 2, 2, 2, 2, 2, 2, 4, 2, 2],
  [2, 2, 2, 0, 2, 2, 1, 2, 2, 2, 2, 2, 4, 2],
  [1, 0, 1, 2, 2, 2, 2, 1, 1, 3, 1, 2, 2, 4]
];

// Gana (Drik Panchang / AstroSage symmetric convention): same 6, Deva-Manushya 5, Manushya-Rakshasa 1, Deva-Rakshasa 0.
export const GANA_LABEL = { Deva: 'देव', Manushya: 'मानुष्य', Rakshasa: 'राक्षस' };
export function ganaPoints(a, b) {
  if (a === b) return 6;
  const pair = [a, b].sort().join('|');
  if (pair === 'Deva|Manushya') return 5;
  if (pair === 'Manushya|Rakshasa') return 1;
  return 0;
}

export const FRIENDSHIP = {
  Sun: { friends: ['Moon', 'Mars', 'Jupiter'], neutral: ['Mercury'], enemies: ['Venus', 'Saturn'] },
  Moon: { friends: ['Sun', 'Mercury'], neutral: ['Mars', 'Jupiter', 'Venus', 'Saturn'], enemies: [] },
  Mars: { friends: ['Sun', 'Moon', 'Jupiter'], neutral: ['Venus', 'Saturn'], enemies: ['Mercury'] },
  Mercury: { friends: ['Sun', 'Venus'], neutral: ['Mars', 'Jupiter', 'Saturn'], enemies: ['Moon'] },
  Jupiter: { friends: ['Sun', 'Moon', 'Mars'], neutral: ['Saturn'], enemies: ['Mercury', 'Venus'] },
  Venus: { friends: ['Mercury', 'Saturn'], neutral: ['Mars', 'Jupiter'], enemies: ['Sun', 'Moon'] },
  Saturn: { friends: ['Mercury', 'Venus'], neutral: ['Jupiter'], enemies: ['Sun', 'Moon', 'Mars'] }
};

export const VARNA_LABEL = { Brahmin: 'ब्राह्मण', Kshatriya: 'क्षत्रिय', Vaishya: 'वैश्य', Shudra: 'शूद्र' };

// ---------- Lal Kitab reference ----------
export const LAL_HOUSES = [
  { n: 1, name: 'तन-मन', theme: 'शरीर, व्यक्तित्व, आत्मविश्वास और नई शुरुआत' },
  { n: 2, name: 'धन-कुटुंब', theme: 'धन, वाणी, परिवार और स्वाभिमान' },
  { n: 3, name: 'भाई-साहस', theme: 'भाई-बहन, साहस, संवाद और छोटी यात्राएँ' },
  { n: 4, name: 'माता-घर', theme: 'माता, घर-संपत्ति, मन की शांति और शिक्षा' },
  { n: 5, name: 'संतान-बुद्धि', theme: 'संतान, रचनात्मकता, बुद्धि और मंत्र-सिद्धि' },
  { n: 6, name: 'रोग-ऋण', theme: 'रोग, कर्ज, प्रतिस्पर्धा, सेवा और अनुशासन' },
  { n: 7, name: 'जीवनसाथी', theme: 'विवाह, साझेदारी, लोक-व्यवहार और प्रतिष्ठा' },
  { n: 8, name: 'रूपांतरण', theme: 'गुप्त विषय, रूपांतरण, पैतृक संपत्ति और ससुराल' },
  { n: 9, name: 'भाग्य-गुरु', theme: 'भाग्य, पिता, गुरु, धर्म और दूर की यात्रा' },
  { n: 10, name: 'कर्म-पद', theme: 'करियर, पद-प्रतिष्ठा, कर्मक्षेत्र और जिम्मेदारी' },
  { n: 11, name: 'लाभ-मित्र', theme: 'लाभ, मित्र, इच्छाएँ और बड़ा नेटवर्क' },
  { n: 12, name: 'व्यय-मोक्ष', theme: 'व्यय, विदेश, निद्रा, त्याग और आध्यात्मिक मुक्ति' }
];

export const LAL_PLANET_THEME = {
  sun: { hi: 'सूर्य', theme: 'पिता, आत्मविश्वास, प्रशासन और पहचान', upay: 'रविवार को गेहूँ-गुड़ दान करें और सुबह ताँबे के बर्तन से जल अर्पित करें। पिता का सम्मान रखें।' },
  moon: { hi: 'चंद्र', theme: 'माता, मन, शांति और भावनात्मक स्थिरता', upay: 'सोमवार को माता को सम्मान दें, पीपल को जल दें और रात में शांत संगीत या ध्यान रखें।' },
  mars: { hi: 'मंगल', theme: 'साहस, भाई-बहन, भूमि और ऊर्जा', upay: 'मंगलवार को मसूर दान करें, क्रोध पर संयम रखें और घर के बड़े सदस्यों से मतभेद शांति से सुलझाएँ।' },
  mercury: { hi: 'बुध', theme: 'बुद्धि, वाणी, व्यापार और संवाद', upay: 'बुधवार को हरी मूँग दान करें, विद्यार्थियों की सहायता करें और वाणी में स्पष्टता रखें।' },
  jupiter: { hi: 'गुरु', theme: 'ज्ञान, धर्म, संतान, गुरु और भाग्य', upay: 'गुरुवार को चने की दाल और हल्दी दान करें, गुरुजनों का आदर करें और किसी जरूरतमंद की पढ़ाई में मदद करें।' },
  venus: { hi: 'शुक्र', theme: 'जीवनसाथी, कला, सुख-सुविधा और आकर्षण', upay: 'शुक्रवार को दही या मीठा दान करें, जीवनसाथी और महिलाओं का सम्मान करें, फिजूल खर्च घटाएँ।' },
  saturn: { hi: 'शनि', theme: 'कर्म, सेवा, धैर्य, मेहनत और अनुशासन', upay: 'शनिवार को सरसों तेल या काले तिल का दान करें, मजदूरों-जरूरतमंदों की सेवा करें और वादे निभाएँ।' },
  rahu: { hi: 'राहु', theme: 'महत्वाकांक्षा, विदेश, तकनीक और भ्रम', upay: 'राहु से जुड़ी जल्दबाजी छोड़ें, शनिवार को नारियल दान करें और नींद-दिनचर्या नियमित रखें।' },
  ketu: { hi: 'केतु', theme: 'अंतर्दृष्टि, वैराग्य, अध्यात्म और अचानक बदलाव', upay: 'मंगलवार को कंबल या भोजन दान करें, कुत्तों की सेवा करें और रोज़ 10 मिनट ध्यान करें।' }
};

export const LAL_SPECIFIC = {
  'sun-1': 'नेतृत्व क्षमता खुलकर आती है, पर अहंकार को लचीला रखना जरूरी है।',
  'sun-2': 'वाणी में अधिकार दिखता है; धन संभालने में अनुशासन फायदा देगा।',
  'sun-4': 'घर और माता से जुड़ाव गहरा; घरेलू जिम्मेदारी संभालने से मन को बल मिलता है।',
  'sun-6': 'प्रतिस्पर्धा में आप आगे रहते हैं; सेवा-भाव अपनाने से विवाद घटते हैं।',
  'sun-7': 'साझेदारी में नेतृत्व; दूसरों की राय सुनने से रिश्ते मजबूत होते हैं।',
  'sun-9': 'भाग्य पिता, गुरु और धर्म-कर्म से जुड़ता है; मार्गदर्शन में बड़ों का साथ लाभदायक है।',
  'sun-10': 'करियर में पहचान और अधिकार; अनुशासित मेहनत से पद बढ़ता है।',
  'moon-1': 'मन संवेदनशील और कल्पनाशील; भावनाओं को शब्द देना सीखें।',
  'moon-2': 'परिवार और वाणी में कोमलता; धन को भावना में बहकर खर्च न करें।',
  'moon-4': 'माता और घर से गहरा जुड़ाव; मन को शांत रखने के लिए घर में हल्कापन रखें।',
  'moon-5': 'रचनात्मकता और बच्चों के प्रति स्नेह; भावनाओं में जल्दबाजी न करें।',
  'moon-7': 'साझेदारी में भावनात्मक जरूरत अधिक; खुली बातचीत रिश्ता संभालती है।',
  'moon-11': 'मित्रों और समूह में लोकप्रियता; भावनाओं में बहकर वादे न करें।',
  'mars-1': 'साहस और ऊर्जा प्रबल; गुस्से को काम में बदलें।',
  'mars-3': 'भाई-बहन और साहस का बल; प्रतिस्पर्धा में संयम रखें।',
  'mars-4': 'घर-जमीन से जुड़ाव; घर में तनाव से बचने के लिए संवाद शांत रखें।',
  'mars-7': 'साझेदारी में सीधी बात; टकराव की जगह समाधान खोजें।',
  'mars-8': 'अचानक बदलाव और गहरी ऊर्जा; जोखिम भरे फैसलों में सावधानी रखें।',
  'mars-10': 'कर्मक्षेत्र में निर्णायक भूमिका; अनुशासन से नेतृत्व मिलता है।',
  'mercury-1': 'वक्तृत्व और तर्क तेज; वाणी में मिठास से प्रभाव बढ़ेगा।',
  'mercury-2': 'धन और वाणी से जुड़ा बुद्धिमान प्रबंधन; हिसाब-किताब साफ रखें।',
  'mercury-3': 'संवाद, लेखन और व्यापार में कुशलता; छोटी शुरुआत बड़ी बनेगी।',
  'mercury-5': 'पढ़ाई, बुद्धि और रचनात्मकता प्रबल; निरंतर अभ्यास फल देगा।',
  'mercury-6': 'विश्लेषण और सेवा में दक्षता; चिंता को समाधान में बदलें।',
  'mercury-7': 'साझेदारी और बातचीत में लाभ; शर्तें स्पष्ट रखें।',
  'mercury-8': 'गहन शोध और गुप्त ज्ञान में रुचि; संदेह की जगह तथ्य जाँचें।',
  'mercury-10': 'करियर में बुद्धि और संवाद से पहचान; जिम्मेदारी से तरक्की।',
  'mercury-11': 'नेटवर्क और मित्रों से लाभ; योजनाओं को लिखित रूप दें।',
  'jupiter-1': 'सकारात्मक छवि और मार्गदर्शन क्षमता; सादगी में शक्ति है।',
  'jupiter-2': 'पारिवारिक समृद्धि और संस्कार; धन का सदुपयोग करें।',
  'jupiter-4': 'घर-परिवार में सुख और शिक्षा; माता का आशीर्वाद सहारा है।',
  'jupiter-5': 'संतान, शिक्षा और रचनात्मकता में शुभ; ज्ञान बाँटने से और बढ़ेगा।',
  'jupiter-7': 'जीवनसाथी और साझेदारी से लाभ; वादे पर टिके रहें।',
  'jupiter-9': 'भाग्य, गुरु और धर्म से जुड़ा बल; यात्रा और उच्च शिक्षा शुभ।',
  'jupiter-10': 'कर्म में प्रतिष्ठा और नैतिक नेतृत्व; ईमानदारी से स्थायी सफलता।',
  'jupiter-11': 'लाभ और प्रभावशाली मित्र; अति-आशा से बचें, योजना बनाएँ।',
  'venus-1': 'आकर्षण और कला-प्रेम; आत्म-मूल्य को बाहरी दिखावे से न जोड़ें।',
  'venus-2': 'कला, धन और वाणी में मधुरता; विलासिता पर लगाम रखें।',
  'venus-4': 'घर में सुंदरता और सुख; रिश्तों में गर्माहट बनाए रखें।',
  'venus-5': 'रचनात्मकता और प्रेम में सौम्यता; भावनाओं में संतुलन रखें।',
  'venus-7': 'साझेदारी और विवाह में प्रमुखता; समानता से रिश्ता निभेगा।',
  'venus-10': 'कला, मीडिया या सेवा-क्षेत्र में पहचान; प्रोफेशनल और व्यक्तिगत सीमा साफ रखें।',
  'venus-11': 'मित्रों और कला-जगत से लाभ; दिखावटी खर्च से बचें।',
  'saturn-1': 'जल्दी परिपक्वता और धैर्य; आत्म-आलोचना घटाकर निरंतरता बढ़ाएँ।',
  'saturn-2': 'धन संचय में सतर्कता; परिवार में जिम्मेदारी निभाने से स्थिरता।',
  'saturn-3': 'मेहनत से साहस बनता है; संवाद में कड़वाहट से बचें।',
  'saturn-4': 'घर-जमीन की जिम्मेदारी; मन को हल्का रखने के लिए दिनचर्या नियमित करें।',
  'saturn-6': 'प्रतिस्पर्धा में धैर्य से जीत; सेवा और अनुशासन आपकी शक्ति है।',
  'saturn-7': 'साझेदारी में धैर्य की परीक्षा; वादों को पूरा करना विश्वास बनाता है।',
  'saturn-8': 'रूपांतरण और गहन अनुभव; डर की जगह धीमी, सुनियोजित प्रगति करें।',
  'saturn-10': 'करियर में देर से पर मजबूत सफलता; अनुशासन आपका सबसे बड़ा गुण है।',
  'saturn-11': 'लाभ धीरे-धीरे स्थिर होते हैं; मित्रों में गुणवत्ता चुनें।',
  'saturn-12': 'विदेश या एकांत में साधना; नींद और खर्च संतुलित रखें।',
  'rahu-1': 'असामान्य महत्वाकांक्षा और पहचान की तलाश; भ्रम से बचें, तथ्य जाँचें।',
  'rahu-2': 'धन की तेज इच्छा; जल्दी लाभ के लालच से दूर रहें।',
  'rahu-3': 'संवाद और तकनीक में साहस; प्रतिस्पर्धा में नैतिकता रखें।',
  'rahu-5': 'रचनात्मक प्रयोग और जोखिम; निवेश से पहले पूरी जाँच करें।',
  'rahu-7': 'साझेदारी में आकर्षण और अनिश्चितता; शर्तें लिखित रखें।',
  'rahu-9': 'विदेश, तकनीक और नए विश्वास; अंधानुकरण से बचें।',
  'rahu-10': 'करियर में बड़ी छलांग की संभावना; शॉर्टकट की जगह कौशल बढ़ाएँ।',
  'rahu-11': 'बड़े नेटवर्क और लाभ; सोशल मीडिया/भीड़ के प्रभाव में स्पष्टता रखें।',
  'rahu-12': 'विदेश या अदृश्य क्षेत्रों से जुड़ाव; नींद-स्क्रीन संतुलन जरूरी।',
  'ketu-1': 'आत्म-जिज्ञासा और सादगी; शरीर की उपेक्षा न करें।',
  'ketu-2': 'वाणी में संक्षिप्तता; परिवार से खुलकर बात करें।',
  'ketu-3': 'सहज अंतर्ज्ञान और साहस; भाई-बहन से संवाद बनाए रखें।',
  'ketu-4': 'घर से वैराग्य या आध्यात्मिक जुड़ाव; जड़ों से संबंध मधुर रखें।',
  'ketu-5': 'अंतर्ज्ञान और रचनात्मक अंतर्दृष्टि; निर्णय में भावना-तर्क संतुलित करें।',
  'ketu-7': 'साझेदारी में स्वतंत्रता की जरूरत; संवाद से दूरी घटाएँ।',
  'ketu-9': 'आध्यात्मिक झुकाव और गुरु-कृपा; अंधविश्वास से बचें।',
  'ketu-10': 'करियर में अचानक बदलाव या विशेषज्ञता; एक कौशल में गहराई लाएँ।',
  'ketu-12': 'गहन आध्यात्मिक क्षमता; नींद और ऊर्जा संभालें।'
};

// ---------- Offline city fallback (online geocoding adds many more) ----------
export const CITY_FALLBACK = [
  ['Mumbai', 'Maharashtra', 'India', 19.076, 72.8777, 'Asia/Kolkata'],
  ['Delhi', 'Delhi', 'India', 28.6139, 77.209, 'Asia/Kolkata'],
  ['New Delhi', 'Delhi', 'India', 28.6139, 77.209, 'Asia/Kolkata'],
  ['Bengaluru', 'Karnataka', 'India', 12.9716, 77.5946, 'Asia/Kolkata'],
  ['Hyderabad', 'Telangana', 'India', 17.385, 78.4867, 'Asia/Kolkata'],
  ['Chennai', 'Tamil Nadu', 'India', 13.0827, 80.2707, 'Asia/Kolkata'],
  ['Kolkata', 'West Bengal', 'India', 22.5726, 88.3639, 'Asia/Kolkata'],
  ['Pune', 'Maharashtra', 'India', 18.5204, 73.8567, 'Asia/Kolkata'],
  ['Ahmedabad', 'Gujarat', 'India', 23.0225, 72.5714, 'Asia/Kolkata'],
  ['Jaipur', 'Rajasthan', 'India', 26.9124, 75.7873, 'Asia/Kolkata'],
  ['Lucknow', 'Uttar Pradesh', 'India', 26.8467, 80.9462, 'Asia/Kolkata'],
  ['Kanpur', 'Uttar Pradesh', 'India', 26.4499, 80.3319, 'Asia/Kolkata'],
  ['Nagpur', 'Maharashtra', 'India', 21.1458, 79.0882, 'Asia/Kolkata'],
  ['Indore', 'Madhya Pradesh', 'India', 22.7196, 75.8577, 'Asia/Kolkata'],
  ['Bhopal', 'Madhya Pradesh', 'India', 23.2599, 77.4126, 'Asia/Kolkata'],
  ['Patna', 'Bihar', 'India', 25.5941, 85.1376, 'Asia/Kolkata'],
  ['Varanasi', 'Uttar Pradesh', 'India', 25.3176, 82.9739, 'Asia/Kolkata'],
  ['Agra', 'Uttar Pradesh', 'India', 27.1767, 78.0081, 'Asia/Kolkata'],
  ['Surat', 'Gujarat', 'India', 21.1702, 72.8311, 'Asia/Kolkata'],
  ['Vadodara', 'Gujarat', 'India', 22.3072, 73.1812, 'Asia/Kolkata'],
  ['Ludhiana', 'Punjab', 'India', 30.901, 75.8573, 'Asia/Kolkata'],
  ['Amritsar', 'Punjab', 'India', 31.634, 74.8723, 'Asia/Kolkata'],
  ['Chandigarh', 'Chandigarh', 'India', 30.7333, 76.7794, 'Asia/Kolkata'],
  ['Guwahati', 'Assam', 'India', 26.1445, 91.7362, 'Asia/Kolkata'],
  ['Bhubaneswar', 'Odisha', 'India', 20.2961, 85.8245, 'Asia/Kolkata'],
  ['Kochi', 'Kerala', 'India', 9.9312, 76.2673, 'Asia/Kolkata'],
  ['Thiruvananthapuram', 'Kerala', 'India', 8.5241, 76.9366, 'Asia/Kolkata'],
  ['Coimbatore', 'Tamil Nadu', 'India', 11.0168, 76.9558, 'Asia/Kolkata'],
  ['Dehradun', 'Uttarakhand', 'India', 30.3165, 78.0322, 'Asia/Kolkata'],
  ['Ranchi', 'Jharkhand', 'India', 23.3441, 85.3096, 'Asia/Kolkata'],
  ['Raipur', 'Chhattisgarh', 'India', 21.2514, 81.6296, 'Asia/Kolkata'],
  ['Srinagar', 'Jammu and Kashmir', 'India', 34.0837, 74.7973, 'Asia/Kolkata'],
  ['Jammu', 'Jammu and Kashmir', 'India', 32.7266, 74.857, 'Asia/Kolkata'],
  ['Jodhpur', 'Rajasthan', 'India', 26.2389, 73.0243, 'Asia/Kolkata'],
  ['Udaipur', 'Rajasthan', 'India', 24.5854, 73.7125, 'Asia/Kolkata'],
  ['Prayagraj', 'Uttar Pradesh', 'India', 25.4358, 81.8463, 'Asia/Kolkata'],
  ['Meerut', 'Uttar Pradesh', 'India', 28.9845, 77.7064, 'Asia/Kolkata'],
  ['Noida', 'Uttar Pradesh', 'India', 28.5355, 77.391, 'Asia/Kolkata'],
  ['Gurugram', 'Haryana', 'India', 28.4595, 77.0266, 'Asia/Kolkata'],
  ['Ghaziabad', 'Uttar Pradesh', 'India', 28.6692, 77.4538, 'Asia/Kolkata'],
  ['Dubai', 'Dubai', 'UAE', 25.2048, 55.2708, 'Asia/Dubai'],
  ['London', 'England', 'UK', 51.5074, -0.1278, 'Europe/London'],
  ['New York', 'New York', 'USA', 40.7128, -74.006, 'America/New_York'],
  ['Toronto', 'Ontario', 'Canada', 43.6532, -79.3832, 'America/Toronto'],
  ['Sydney', 'NSW', 'Australia', -33.8688, 151.2093, 'Australia/Sydney'],
  ['Singapore', 'Singapore', 'Singapore', 1.3521, 103.8198, 'Asia/Singapore'],
  ['Kathmandu', 'Bagmati', 'Nepal', 27.7172, 85.324, 'Asia/Kathmandu'],
  ['Tokyo', 'Tokyo', 'Japan', 35.6762, 139.6503, 'Asia/Tokyo'],
  ['Frankfurt', 'Hesse', 'Germany', 50.1109, 8.6821, 'Europe/Berlin'],
  ['San Francisco', 'California', 'USA', 37.7749, -122.4194, 'America/Los_Angeles']
].map(([name, admin, country, lat, lon, tz]) => ({ name, admin, country, lat, lon, tz }));
