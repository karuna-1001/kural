// The website. Its pages are drawn in the browser, so each address gets the same HTML, apart from
// the title, description and picture that WhatsApp and others show when the link is shared
const fs = require('fs');
const path = require('path');
const express = require('express');
const db = require('../db');
const { drawPreview, WIDTH, HEIGHT } = require('../preview/draw');

const router = express.Router();
const WEB_DIR = path.join(__dirname, '../../web');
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

/* ---------- Pictures ---------- */

// The latest pictures are kept, as one link is often opened by many services at once
const KEPT = 60;
const pictures = new Map();
function pictureOf(card) {
  let png = pictures.get(card.picture);
  if (!png) {
    png = drawPreview(card.drawing);
    png.catch(() => pictures.delete(card.picture));
  }
  pictures.delete(card.picture);
  pictures.set(card.picture, png); // now the newest
  if (pictures.size > KEPT) pictures.delete(pictures.keys().next().value);
  return png;
}

router.get(['/preview/home.png', '/preview/:kind/:number.png'], async (req, res, next) => {
  const { kind, number } = req.params;
  const card = kind ? await cardFor(kind, number) : home;
  if (!card) return next();
  res.set('Cache-Control', 'public, max-age=604800').type('png').send(await pictureOf(card));
});

/* ---------- Pages ---------- */

const esc = (text) => text.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);

async function sendPage(req, res, card) {
  const { title, description, picture } = card || home;
  const site = `${req.protocol}://${req.get('host')}`;
  const tags = [
    ['og:type', 'website'], ['og:site_name', SITE], ['og:locale', 'ta_IN'], ['og:url', site + req.path],
    ['og:title', title], ['og:description', description],
    ['og:image', `${site}/preview/${picture}.png`], ['og:image:type', 'image/png'],
    ['og:image:width', WIDTH], ['og:image:height', HEIGHT], ['og:image:alt', description]
  ].map(([name, content]) => `  <meta property="${name}" content="${esc(String(content))}">`).join('\n');
  const html = await fs.promises.readFile(path.join(WEB_DIR, 'index.html'), 'utf8');
  res.type('html').send(html
    .replace(/<title>.*<\/title>/, () => `<title>${esc(title)}</title>`)
    .replace(/ *<meta name="description".*>/, () =>
      `  <meta name="description" content="${esc(description)}">\n${tags}\n  <meta name="twitter:card" content="summary_large_image">`));
}

router.get(['/', '/index.html', '/search', '/wallpaper'], (req, res) => sendPage(req, res));
router.get(['/kural/:number', '/wallpaper/:number'], async (req, res) => sendPage(req, res, await cardFor('kural', req.params.number)));
router.get(['/adhikaram/:number', '/wallpaper/adhikaram/:number'], async (req, res) => sendPage(req, res, await cardFor('adhikaram', req.params.number)));
router.use(express.static(WEB_DIR));

module.exports = router;
