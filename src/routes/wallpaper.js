// A wallpaper to download: /api/wallpaper?kural=today&size=kindle&colour=grey
const express = require('express');
const rateLimit = require('express-rate-limit');
const { query, matchedData } = require('express-validator');
const { arts, kuralOn, layouts, places, placesOf, sizes, tints } = require('../preview/draw');
const { kurals } = require('../book');
const { forms } = require('../../web/messages/ta.json');
const { cardFor, inRange, TOTAL } = require('../preview/cards');
const { explanationOf, explanations } = require('../preview/explanations');
const { pictureOf } = require('../preview/pictures');
const visitor = require('../middleware/visitor');
const { handleValidationErrors } = require('../middleware/validators');

const router = express.Router();
const MIN_SIDE = 200, MAX_SIDE = 3840, MAX_PIXELS = 3840 * 2160, MAX_RATIO = 3;
const DAY = 24 * 60 * 60, INDIA = 5.5 * 60 * 60; // seconds; India is ahead of UTC all year

const limiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 100, // per hour per IP
  keyGenerator: visitor,
  message: { success: false, error: 'Too many wallpapers from this IP, please try again later', retryAfter: '1 hour' },
  standardHeaders: true,
  legacyHeaders: false
});

// Not isIn, which lets the same name twice through
const choice = (name, values) => query(name).optional().custom(value => values.includes(value)).withMessage(`${name} must be one of: ${values.join(', ')}`);
const side = (name) => query(name).optional().isInt({ min: MIN_SIDE, max: MAX_SIDE })
  .withMessage(`${name} must be between ${MIN_SIDE} and ${MAX_SIDE}`).toInt();
const validate = [
  query('kural').default('today').custom(value => ['today', 'random'].includes(value) || (typeof value === 'string' && inRange(value, TOTAL)))
    .withMessage(`kural must be today, random or a number from 1 to ${TOTAL}`),
  choice('size', Object.keys(sizes)),
  side('width'), side('height'),
  query('width').custom((_, { req }) => {
    const { size, width, height } = req.query;
    if (width === undefined && height === undefined) return true;
    if (size !== undefined || width === undefined || height === undefined) throw new Error('Give either size, or both width and height');
    if (Math.max(width / height, height / width) > MAX_RATIO) throw new Error(`One side can be at most ${MAX_RATIO} times the other`);
    if (width * height > MAX_PIXELS) throw new Error(`The picture can have at most ${MAX_PIXELS} pixels, as 3840 by 2160 has`);
    return true;
  }),
  choice('colour', [...tints, 'grey']),
  choice('background', arts),
  choice('explanation', [...explanations, 'none']),
  choice('layout', layouts),
  query('layout').custom((_, { req }) => {
    if (req.query.layout !== undefined && ![undefined, 'letters'].includes(req.query.background)) throw new Error('layout is for the background letters');
    return true;
  }),
  choice('place', places),
  query('place').custom((place, { req: { query: { background, layout } } }) => {
    if (places.includes(place) && (background || layout) && !placesOf(background || 'letters').includes(place)) throw new Error(`The background ${background || 'letters'} has only: ${placesOf(background || 'letters').join(', ')}`);
    return true;
  }),
  query('words').optional().custom(value => typeof value === 'string' && /^[1-9]\d?(-[1-9]\d?)?$/.test(value)).withMessage('words must be a number or a range, such as 1-2'),
  choice('whole', ['1']),
  query('whole').custom((_, { req }) => {
    if (req.query.whole !== undefined && req.query.words === undefined) throw new Error('whole is for the kural around words');
    return true;
  }),
  choice('qr', ['none']),
  choice('small', ['none']),
  choice('download', ['1']),
  handleValidationErrors
];

// Only the words from..to are large, and the whole kural is small, at the bottom. With whole, all the words
// are in their place, and from..to bigger than the others
function chooseWords(drawing, [from, to = from], whole) {
  let count = 0;
  const lines = drawing.lines.map(line => line.split(' ').map(word => ({ word, strong: ++count >= from && count <= to })));
  if (from > to || to > count) return `words must be from 1 to ${count} for this kural`;
  if (whole) {
    drawing.lines = lines.map(words => words.map(({ word, strong }) => strong ? `*${word}` : word).join(' '));
    return;
  }
  drawing.lines = lines.map(words => words.filter(({ strong }) => strong).map(({ word }) => word).join(' ')).filter(Boolean);
  drawing.small = lines;
  drawing.partial = true;
}

router.get('/', limiter, validate, async (req, res) => {
  const { kural, size = 'computer', colour, background, layout, place, words, whole, explanation = words && !whole ? 'none' : 'parimelazhagar', qr, small, download, ...sides } = matchedData(req);
  const now = Math.floor(Date.now() / 1000) + INDIA, today = new Date(now * 1000);
  const number = kural === 'random' ? 1 + Math.floor(Math.random() * TOTAL)
    : kural === 'today' ? kuralOn(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()) : +kural;
  const [width, height] = sides.width ? [sides.width, sides.height] : sizes[size];
  const { drawing } = await cardFor('kural', String(number));
  if (words) {
    const problem = chooseWords(drawing, words.split('-').map(Number), whole);
    if (problem) return res.status(400).json({ success: false, error: problem });
  }
  if (explanation !== 'none') drawing.explanation = explanationOf(number, explanation);
  const site = process.env.SITE_URL ? new URL(process.env.SITE_URL).origin : `${req.protocol}://${req.get('host')}`;
  if ((!words || whole) && small !== 'none') {
    drawing.small = kurals.get(number).tamil_traditional.map(line => [{ word: line }]);
    drawing.note = forms.traditional;
  }
  if (qr !== 'none') drawing.link = `${site}/kural/${number}?${words ? `words=${words}&${whole ? 'whole=1&' : ''}` : ''}qr`; // see welcomeScan in web/app.js
  const png = await pictureOf({ ...drawing, width, height, art: background || (layout && 'letters'), layout, place, ...(colour === 'grey' ? { grey: true } : { tint: colour }) });
  res.set('Cache-Control', kural === 'random' ? 'no-store' : `public, max-age=${kural === 'today' ? DAY - now % DAY : 7 * DAY}`);
  res.set('Content-Disposition', `${download ? 'attachment' : 'inline'}; filename="kural-${number}-${width}x${height}${colour ? `-${colour}` : ''}.png"`);
  res.type('png').send(png);
});

module.exports = router;
