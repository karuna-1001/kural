// What the pictures of a kural and a chapter say, and the title and text of a link to them
const db = require('../db');

const TOTAL = 1330, CHAPTERS = 133, PER_CHAPTER = 10;

const findKural = (number) => new Promise((resolve, reject) => {
  db.findOne({ number }, (err, doc) => err ? reject(err) : resolve(doc));
});
const inRange = (text, max) => /^\d{1,4}$/.test(text) && +text >= 1 && +text <= max;

const SITE = 'திருக்குறள்';
const PAALS = { 1: 'அறம்', 2: 'பொருள்', 3: 'இன்பம்' };
const partOf = ({ division, section }) => `${PAALS[division.number]}, ${section.name}`;
const home = {
  title: SITE,
  description: 'ஒவ்வொரு நாளும் ஒரு குறள். 1330 திருக்குறள்களையும் படிக்க, தேட.',
  picture: 'home',
  drawing: { lines: [SITE], label: ['தினம் ஒரு குறள்'], seed: 5 }
};

// What a shared link shows. The seeds are those of the website, so the picture has the same look
async function kuralCard(number) {
  const kural = await findKural(number), { tamil, chapter } = kural;
  return {
    title: `குறள் ${number}, ${chapter.name}`,
    description: tamil.join(' '),
    picture: `kural/${number}`,
    drawing: { lines: tamil, title: `${SITE} ${number}`, label: [chapter.name], part: partOf(kural), seed: number }
  };
}
async function chapterCard(number) {
  const last = number * PER_CHAPTER, first = last - PER_CHAPTER + 1;
  const kural = await findKural(first), { tamil, chapter } = kural;
  return {
    title: `${chapter.name}, ${number}-ஆம் அதிகாரம்`,
    description: `${tamil.join(' ')} (${first})`,
    picture: `adhikaram/${number}`,
    drawing: { lines: [chapter.name], title: `${SITE} ${first}–${last}`, label: [`அதிகாரம் ${number}`], part: partOf(kural), seed: TOTAL + number }
  };
}
async function cardFor(kind, number) {
  if (kind === 'kural' && inRange(number, TOTAL)) return kuralCard(+number);
  if (kind === 'adhikaram' && inRange(number, CHAPTERS)) return chapterCard(+number);
  return null;
}

module.exports = { cardFor, home, inRange, SITE, TOTAL };
