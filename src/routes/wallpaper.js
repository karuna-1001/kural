// A wallpaper to download: /api/wallpaper?kural=today&size=kindle&colour=grey
const express = require('express');
const rateLimit = require('express-rate-limit');
const { query, matchedData } = require('express-validator');
const { arts, kuralOn, sizes, tints } = require('../preview/draw');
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
  choice('download', ['1']),
  handleValidationErrors
];

router.get('/', limiter, validate, async (req, res) => {
  const { kural, size = 'computer', colour, background, explanation = 'parimelazhagar', download, ...sides } = matchedData(req);
  const now = Math.floor(Date.now() / 1000) + INDIA, today = new Date(now * 1000);
  const number = kural === 'random' ? 1 + Math.floor(Math.random() * TOTAL)
    : kural === 'today' ? kuralOn(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()) : +kural;
  const [width, height] = sides.width ? [sides.width, sides.height] : sizes[size];
  const { drawing } = await cardFor('kural', String(number));
  if (explanation !== 'none') drawing.explanation = explanationOf(number, explanation);
  const png = await pictureOf({ ...drawing, width, height, art: background, ...(colour === 'grey' ? { grey: true } : { tint: colour }) });
  res.set('Cache-Control', kural === 'random' ? 'no-store' : `public, max-age=${kural === 'today' ? DAY - now % DAY : 7 * DAY}`);
  res.set('Content-Disposition', `${download ? 'attachment' : 'inline'}; filename="kural-${number}-${width}x${height}${colour ? `-${colour}` : ''}.png"`);
  res.type('png').send(png);
});

module.exports = router;
