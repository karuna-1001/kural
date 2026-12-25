// The website. Its pages are drawn in the browser, so each address gets the same HTML, apart from
// the title, description and picture that WhatsApp and others show when the link is shared
const path = require('path');
const express = require('express');
const { book } = require('../book');
const { cardFor, home } = require('../preview/cards');
const { pageHtml } = require('../preview/page');
const { pictureOf } = require('../preview/pictures');

const router = express.Router();
const WEB_DIR = path.join(__dirname, '../../web');

router.get(['/preview/home.png', '/preview/:kind/:number.png'], async (req, res, next) => {
  const { kind, number } = req.params;
  const card = kind ? await cardFor(kind, number) : home;
  if (!card) return next();
  res.set('Cache-Control', 'public, max-age=604800').type('png').send(await pictureOf(card.drawing));
});

/* ---------- Pages ---------- */

const sendPage = (req, res, card) =>
  res.type('html').send(pageHtml(card, { site: `${req.protocol}://${req.get('host')}`, address: req.path }));

router.get(['/', '/index.html', '/search', '/wallpaper'], (req, res) => sendPage(req, res));
router.get(['/kural/:number', '/wallpaper/:number'], async (req, res) => sendPage(req, res, await cardFor('kural', req.params.number)));
router.get(['/adhikaram/:number', '/wallpaper/adhikaram/:number'], async (req, res) => sendPage(req, res, await cardFor('adhikaram', req.params.number)));
const json = JSON.stringify(book);
router.get('/kurals.json', (req, res) => res.type('json').send(json));
router.use(express.static(WEB_DIR));

module.exports = router;
