// The website. Its pages are drawn in the browser, so each address gets the same HTML, apart from
// the title, description and picture that WhatsApp and others show when the link is shared
const fs = require('fs');
const path = require('path');
const express = require('express');
const { LINK } = require('../preview/draw');
const { cardFor, home, SITE } = require('../preview/cards');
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

const esc = (text) => text.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);

async function sendPage(req, res, card) {
  const { title, description, picture } = card || home;
  const site = `${req.protocol}://${req.get('host')}`;
  const tags = [
    ['og:type', 'website'], ['og:site_name', SITE], ['og:locale', 'ta_IN'], ['og:url', site + req.path],
    ['og:title', title], ['og:description', description],
    ['og:image', `${site}/preview/${picture}.png`], ['og:image:type', 'image/png'],
    ['og:image:width', LINK.width], ['og:image:height', LINK.height], ['og:image:alt', description]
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
