// Full 78-card tarot deck with upright/reversed keyword sets for readings.
// Format: [id, name, nameHi, arcana/suit, upright keywords, reversed keywords]
import { localize } from './i18n.js';
const MAJORS = [
  ['major-00', 'The Fool', 'मूर्ख', 'major', 'नई शुरुआत, मासूमियत, साहस, विश्वास', 'जल्दबाजी, अनिर्णय, जोखिम से बचना'],
  ['major-01', 'The Magician', 'जादूगर', 'major', 'प्रकटीकरण, कौशल, इच्छाशक्ति, संसाधन', 'हेरफेर, बिखरी ऊर्जा, आत्म-संदेह'],
  ['major-02', 'The High Priestess', 'उच्च पुजारिन', 'major', 'अंतर्ज्ञान, रहस्य, आंतरिक ज्ञान, धैर्य', 'दबी भावनाएँ, भ्रम, अंतर्ज्ञान अनदेखा'],
  ['major-03', 'The Empress', 'महारानी', 'major', 'प्रचुरता, पोषण, रचनात्मकता, प्रकृति', 'रचनात्मक ठहराव, अति-निर्भरता, आत्म-उपेक्षा'],
  ['major-04', 'The Emperor', 'सम्राट', 'major', 'संरचना, अधिकार, स्थिरता, नेतृत्व', 'कठोरता, नियंत्रण, अस्थिरता'],
  ['major-05', 'The Hierophant', 'गुरु', 'major', 'परंपरा, मार्गदर्शन, शिक्षा, नैतिकता', 'कठोर नियम, विद्रोह, नई सोच'],
  ['major-06', 'The Lovers', 'प्रेमी', 'major', 'प्रेम, सामंजस्य, चुनाव, मूल्यों का मेल', 'असंतुलन, दुविधा, टूटा संवाद'],
  ['major-07', 'The Chariot', 'रथ', 'major', 'संकल्प, विजय, दिशा, आत्म-नियंत्रण', 'दिशाहीनता, बाधाएँ, इच्छाशक्ति की कमी'],
  ['major-08', 'Strength', 'शक्ति', 'major', 'साहस, करुणा, धैर्य, आंतरिक बल', 'आत्म-संदेह, आवेग, थकान'],
  ['major-09', 'The Hermit', 'साधु', 'major', 'चिंतन, एकांत, आंतरिक मार्गदर्शन, विवेक', 'अकेलापन, अत्यधिक एकांत, दिशा से भटकाव'],
  ['major-10', 'Wheel of Fortune', 'भाग्य चक्र', 'major', 'चक्र, भाग्य, बदलाव, समय के साथ प्रगति', 'प्रतिरोध, अनिश्चितता, दोहराव'],
  ['major-11', 'Justice', 'न्याय', 'major', 'संतुलन, सत्य, कारण-परिणाम, निष्पक्षता', 'पक्षपात, असंतुलन, जवाबदेही से बचना'],
  ['major-12', 'The Hanged Man', 'लटकता मनुष्य', 'major', 'नया दृष्टिकोण, ठहराव, त्याग, धैर्य', 'अनिर्णय, व्यर्थ बलिदान, ठहराव से बेचैनी'],
  ['major-13', 'Death', 'रूपांतरण', 'major', 'अंत और नई शुरुआत, रूपांतरण, पुराने का विदाई', 'बदलाव से डर, अटकाव, पुराने को पकड़े रहना'],
  ['major-14', 'Temperance', 'संयम', 'major', 'संतुलन, मिश्रण, धैर्य, उपचार', 'असंयम, अधिकता, अधीरता'],
  ['major-15', 'The Devil', 'बंधन', 'major', 'बंधन, लत, छाया पक्ष, भौतिक आकर्षण', 'मुक्ति, बंधन टूटना, जागरूकता'],
  ['major-16', 'The Tower', 'मीनार', 'major', 'अचानक बदलाव, झटका, सच का उजागर, मुक्ति', 'बदलाव का डर, टालमटोल, धीमा पतन'],
  ['major-17', 'The Star', 'तारा', 'major', 'आशा, उपचार, प्रेरणा, शांति', 'निराशा, विश्वास की कमी, थकान'],
  ['major-18', 'The Moon', 'चंद्रमा', 'major', 'अवचेतन, सपने, भ्रम, गहरी भावनाएँ', 'स्पष्टता, भ्रम छँटना, सच सामने आना'],
  ['major-19', 'The Sun', 'सूर्य', 'major', 'सफलता, खुशी, जीवनशक्ति, स्पष्टता', 'अति-आशावाद, देरी, छिपी निराशा'],
  ['major-20', 'Judgement', 'निर्णय', 'major', 'जागृति, पुनरुत्थान, आंतरिक पुकार, क्षमा', 'आत्म-संदेह, पुराने दोष, अवसर चूकना'],
  ['major-21', 'The World', 'संसार', 'major', 'पूर्णता, उपलब्धि, यात्रा, समग्रता', 'अपूर्णता, देरी, अंतिम कदम बाकी']
];

const SUITS = [
  ['wands', ['Ace', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Page', 'Knight', 'Queen', 'King'], 'ईंट/दंड', 'ऊर्जा, कर्म, जुनून, रचना', 'थकान, ठहराव, बिखरी ऊर्जा, जल्दबाजी'],
  ['cups', ['Ace', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Page', 'Knight', 'Queen', 'King'], 'कप/चषक', 'भावना, रिश्ते, अंतर्ज्ञान, करुणा', 'भावनात्मक अवरोध, अति-संवेदनशीलता, दूरी'],
  ['swords', ['Ace', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Page', 'Knight', 'Queen', 'King'], 'तलवार', 'बुद्धि, स्पष्टता, सत्य, निर्णय', 'भ्रम, अति-विचार, टकराव, अनिर्णय'],
  ['pentacles', ['Ace', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Page', 'Knight', 'Queen', 'King'], 'सिक्का/पंचांग', 'धन, कार्य, स्थिरता, व्यावहारिकता', 'अस्थिरता, लालच, देरी, भौतिक चिंता']
];
const SUIT_HI = { wands: 'ईंट', cups: 'कप', swords: 'तलवार', pentacles: 'सिक्के' };
const RANK_HI = { Ace: 'एक', Two: 'दो', Three: 'तीन', Four: 'चार', Five: 'पाँच', Six: 'छह', Seven: 'सात', Eight: 'आठ', Nine: 'नौ', Ten: 'दस', Page: 'पान', Knight: 'शूरवीर', Queen: 'रानी', King: 'राजा' };

const minors = [];
for (const [suit, ranks, suitHi, up, rev] of SUITS) {
  for (const rank of ranks) {
    const id = `${suit}-${rank.toLowerCase()}`;
    const name = `${rank} of ${suit[0].toUpperCase() + suit.slice(1)}`;
    const nameHi = `${SUIT_HI[suit]} का ${RANK_HI[rank]}`;
    minors.push([id, name, nameHi, suit, up, rev]);
  }
}

export const TAROT_CARDS = [...MAJORS, ...minors].map(([id, name, nameHi, suit, up, rev]) => ({
  id, name, nameHi, suit,
  isMajor: suit === 'major',
  upright: up,
  reversedKeywords: rev,
  glyph: suit === 'major' ? '✦' : suit === 'wands' ? '🜂' : suit === 'cups' ? '☕' : suit === 'swords' ? '⚔' : '◈'
}));

export const SPREADS = [
  { key: 'daily', name: 'आज का मार्गदर्शन', en: 'Daily Guidance', count: 1, positions: ['आज का संदेश'], positionsEn: ["Today's message"], icon: '☀' },
  { key: 'ppf', name: 'भूत · वर्तमान · भविष्य', en: 'Past Present Future', count: 3, positions: ['अतीत का प्रभाव', 'वर्तमान की स्थिति', 'आगे की दिशा'], positionsEn: ['Influence of the past', 'Present situation', 'Direction ahead'], icon: '☾' },
  { key: 'sao', name: 'स्थिति · कर्म · परिणाम', en: 'Situation Action Outcome', count: 3, positions: ['वर्तमान स्थिति', 'आवश्यक कदम', 'संभावित परिणाम'], positionsEn: ['Current situation', 'Action needed', 'Likely outcome'], icon: '✧' },
  { key: 'career', name: 'करियर व धन', en: 'Career & Money', count: 3, positions: ['आपकी शक्ति', 'मुख्य चुनौती', 'विकास का मार्ग'], positionsEn: ['Your strength', 'Main challenge', 'Path to growth'], icon: '◈' },
  { key: 'love', name: 'प्रेम व संबंध', en: 'Love & Bonds', count: 3, positions: ['आपका हृदय', 'सामने वाले की भावना', 'रिश्ते की दिशा'], positionsEn: ['Your heart', 'Their feelings', 'Direction of the bond'], icon: '♡' }
];

export function drawTarot(count, seed) {
  const rand = (() => {
    if (seed && Number.isFinite(seed)) {
      let s = seed >>> 0;
      return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    }
    return () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;
  })();
  const deck = TAROT_CARDS.map((c, i) => ({ c, i }));
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck.slice(0, count).map(({ c }) => ({ ...c, reversed: rand() < 0.32 }));
}

export function tarotContext(spread, cards, question) {
  const positions = spread.positionsEn || spread.positions;
  const lines = [
    `TAROT READING — Spread: ${spread.en} (${localize(spread.name)}). Question: ${question || 'General guidance for the highest good.'}`,
    ...cards.map((c, i) => `Position ${i + 1} (${positions[i]}): ${c.name} (${c.nameHi}) — ${c.reversed ? 'REVERSED' : 'UPRIGHT'}; keywords: ${localize(c.reversed ? c.reversedKeywords : c.upright)}`),
    'Interpret the cards together, not only one by one. Ground the reading in the question and the user\'s chart context if present. Be empowering and practical.'
  ];
  return lines.join('\n');
}
