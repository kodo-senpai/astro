import { SIGNS } from './vedic-data.js';
import { L } from './reports.js';
import { computeTransits } from './ephemeris.js';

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

const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const houseFrom = (sign, baseSign) => ((sign - baseSign + 12) % 12) + 1;

export async function computeGeneralRashifal(nowMs = Date.now()) {
  const dummy = { birth: { tz: 'Asia/Kolkata' }, moon: { sign: 0 }, asc: { sign: 0 }, ascSign: 0 };
  const tr = await computeTransits(dummy, nowMs);
  const planets = tr.transits;
  const byKey = tr.byKey;
  const jup = byKey.jupiter, sat = byKey.saturn, rahu = byKey.rahu, ketu = byKey.ketu, ven = byKey.venus, mar = byKey.mars, mer = byKey.mercury, sun = byKey.sun, moon = byKey.moon;

  const LORD_HI = { Sun:'सूर्य', Moon:'चंद्र', Mars:'मंगल', Mercury:'बुध', Jupiter:'गुरु', Venus:'शुक्र', Saturn:'शनि' };
  const signs = SIGNS.map((sg, s) => {
    const jh = houseFrom(jup.sign, s);
    const sh = houseFrom(sat.sign, s);
    const rh = houseFrom(rahu.sign, s);
    const kh = houseFrom(ketu.sign, s);
    const vh = houseFrom(ven.sign, s);
    const mh = houseFrom(mar.sign, s);
    const ch = houseFrom(mer.sign, s);
    const suh = houseFrom(sun.sign, s);
    const moh = houseFrom(moon.sign, s);

    let score = 50;
    if ([1, 2, 5, 7, 9, 10, 11].includes(jh)) score += 18;
    else if ([3, 4].includes(jh)) score += 8;
    else score -= 6;
    if ([3, 6, 10, 11].includes(sh)) score += 10;
    else if ([1, 4, 7, 8, 12].includes(sh)) score -= 12;
    if ([3, 6, 10, 11].includes(rh)) score += 8;
    else if ([8, 12].includes(rh)) score -= 8;
    if ([1, 2, 4, 5, 7, 9, 11].includes(vh)) score += 6;
    if ([3, 6, 10, 11].includes(mh)) score += 6;
    else if ([1, 4, 7, 8, 12].includes(mh)) score -= 4;
    if ([1, 9, 10, 11].includes(suh)) score += 5;
    else if ([6, 8, 12].includes(suh)) score -= 4;
    score = clamp(Math.round(score), 0, 100);

    const band = score >= 75 ? { en: 'Strong and supportive', hi: 'मजबूत और सहायक' }
      : score >= 60 ? { en: 'Positive and steady', hi: 'सकारात्मक और स्थिर' }
      : score >= 45 ? { en: 'Mixed, use awareness', hi: 'मिश्रित, सजगता बनाए रखें' }
      : { en: 'Slow and careful', hi: 'धीमा और सावधान' };

    const careerEn = `Saturn in the ${sh}th house (${SAT_PHRASE[sh - 1].en}) sets the work rhythm; Jupiter in the ${jh}th house (${JUP_PHRASE[jh - 1].en}) supports growth; Mercury in the ${ch}th house favours ${MERC_PHRASE[ch - 1].en}. Sun in the ${suh}th house highlights ${SUN_PHRASE[suh - 1].en}.`;
    const careerHi = `शनि ${sh}वें भाव (${SAT_PHRASE[sh - 1].hi}) में कार्य लय तय करता है; गुरु ${jh}वें भाव (${JUP_PHRASE[jh - 1].hi}) में वृद्धि देता है; बुध ${ch}वें भाव में ${MERC_PHRASE[ch - 1].hi} को बल देता है। सूर्य ${suh}वें भाव में ${SUN_PHRASE[suh - 1].hi} पर ज़ोर देता है।`;

    const loveEn = `Venus in the ${vh}th house brings ${VEN_PHRASE[vh - 1].en}; Mars in the ${mh}th house adds ${MARS_PHRASE[mh - 1].en}. ${[1, 2, 5, 7, 9, 11].includes(vh) ? 'A good time for warmth and shared plans.' : 'Keep expectations realistic and listen more than you speak.'}`;
    const loveHi = `शुक्र ${vh}वें भाव में ${VEN_PHRASE[vh - 1].hi} लाता है; मंगल ${mh}वें भाव में ${MARS_PHRASE[mh - 1].hi} जोड़ता है। ${[1, 2, 5, 7, 9, 11].includes(vh) ? 'गर्मजोशी और साझा योजनाओं के लिए अच्छा समय।' : 'अपेक्षाएँ यथार्थवादी रखें और बोलने से ज़्यादा सुनें।'}`;

    const moneyEn = `Jupiter in the ${jh}th house (${JUP_PHRASE[jh - 1].en}) supports wealth and value; Venus in the ${vh}th house (${VEN_PHRASE[vh - 1].en}) supports comfort. Saturn in the ${sh}th house asks for ${SAT_PHRASE[sh - 1].en} before big spends.`;
    const moneyHi = `गुरु ${jh}वें भाव (${JUP_PHRASE[jh - 1].hi}) में धन और मूल्य को बल देता है; शुक्र ${vh}वें भाव (${VEN_PHRASE[vh - 1].hi}) में सुविधा देता है। शनि ${sh}वें भाव बड़े खर्च से पहले ${SAT_PHRASE[sh - 1].hi} माँगता है।`;

    const healthKey = score >= 65 ? 'high' : score >= 45 ? 'mid' : 'low';
    const healthEn = `${HEALTH_PHRASE[healthKey].en} Mars in the ${mh}th house (${MARS_PHRASE[mh - 1].en}) shows where to direct energy; Saturn in the ${sh}th house shows where to slow down.`;
    const healthHi = `${HEALTH_PHRASE[healthKey].hi} मंगल ${mh}वें भाव (${MARS_PHRASE[mh - 1].hi}) में ऊर्जा किधर लगानी है दिखाता है; शनि ${sh}वें भाव में कहाँ धीमा रहना है दिखाता है।`;

    const adviceEn = score >= 65
      ? 'Use this supportive phase for planning, learning and steady action. Keep humility and avoid overconfidence.'
      : score >= 45
      ? 'Balance effort with rest. Finish one task at a time and avoid arguments over small matters.'
      : 'Slow down, simplify commitments and protect health. Small consistent steps will improve the phase.';
    const adviceHi = score >= 65
      ? 'इस सहायक चरण का उपयोग योजना, सीखने और स्थिर कार्य के लिए करें। विनम्रता रखें और अति-आत्मविश्वास से बचें।'
      : score >= 45
      ? 'प्रयास और विश्राम संतुलित रखें। एक-एक काम पूरा करें और छोटी बातों पर तर्क से बचें।'
      : 'गति धीमी रखें, प्रतिबद्धताएँ सरल करें और स्वास्थ्य बचाएँ। छोटे निरंतर कदम चरण सुधारेंगे।';

    return {
      signIndex: s, signEn: sg.en, signHi: sg.hi, symbol: sg.symbol, lord: sg.lordEn, lordHi: LORD_HI[sg.lordEn] || sg.lordEn,
      score, band,
      jupiterHouse: jh, saturnHouse: sh, rahuHouse: rh, ketuHouse: kh, venusHouse: vh, marsHouse: mh, mercuryHouse: ch, sunHouse: suh, moonHouse: moh,
      career: { en: careerEn, hi: careerHi },
      love: { en: loveEn, hi: loveHi },
      money: { en: moneyEn, hi: moneyHi },
      health: { en: healthEn, hi: healthHi },
      advice: { en: adviceEn, hi: adviceHi },
      lucky: GENERAL_LUCKY[s]
    };
  });

  return {
    atMs: tr.atMs, atLabel: tr.atLabel,
    planets,
    signs,
    summary: `GENERAL RASHIFAL on ${tr.atLabel}: current sidereal positions used for all 12 Moon signs. Jupiter ${jup.signEn}, Saturn ${sat.signEn}, Rahu ${rahu.signEn}, Ketu ${ketu.signEn}, Venus ${ven.signEn}, Mars ${mar.signEn}, Mercury ${mer.signEn}, Sun ${sun.signEn}, Moon ${moon.signEn}.`
  };
}
