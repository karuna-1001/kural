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

// Where the website has an address of its own, this is only the API: its pages are over there
router.use((req, res, next) => {
  const site = process.env.SITE_URL;
  if (!site || /^\/api(\/|$)/.test(req.path)) return next();
  res.redirect(new URL(site).origin + req.originalUrl);
});

const sendPage = (req, res, card) =>
  res.type('html').send(pageHtml(card, { site: `${req.protocol}://${req.get('host')}`, address: req.path }));

router.get(['/', '/index.html', '/search', '/wallpaper'], (req, res) => sendPage(req, res));
router.get(['/kural/:number', '/wallpaper/:number'], async (req, res) => sendPage(req, res, await cardFor('kural', req.params.number)));
router.get(['/adhikaram/:number', '/wallpaper/adhikaram/:number'], async (req, res) => sendPage(req, res, await cardFor('adhikaram', req.params.number)));
const json = JSON.stringify(book);
router.get('/kurals.json', (req, res) => res.type('json').send(json));
router.use(express.static(WEB_DIR));

module.exports = router;
