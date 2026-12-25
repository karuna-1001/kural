// web/index.html with the title, description and picture that WhatsApp and others show when its link
// is shared. The rest of the page is drawn in the browser
const fs = require('fs');
const path = require('path');
const { LINK } = require('./draw');
const { home, SITE } = require('./cards');

const esc = (text) => String(text).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);

// site: where the website is, such as https://example.com. api: where the API is, or nothing when
// it is at the same address
function pageHtml(card, { site, address, api = '' }) {
  const { title, description, picture } = card || home;
  const tags = [
    ['og:type', 'website'], ['og:site_name', SITE], ['og:locale', 'ta_IN'], ...(site ? [['og:url', site + address]] : []),
    ['og:title', title], ['og:description', description],
    ['og:image', `${api || site}/preview/${picture}.png`], ['og:image:type', 'image/png'],
    ['og:image:width', LINK.width], ['og:image:height', LINK.height], ['og:image:alt', description]
  ].map(([name, content]) => `  <meta property="${name}" content="${esc(content)}">`).join('\n');
  return fs.readFileSync(path.join(__dirname, '../../web/index.html'), 'utf8')
    .replace(/<title>.*<\/title>/, () => `<title>${esc(title)}</title>`)
    .replace('<meta name="api" content="">', () => `<meta name="api" content="${esc(api)}">`)
    .replace(/ *<meta name="description".*>/, () =>
      `  <meta name="description" content="${esc(description)}">\n${tags}\n  <meta name="twitter:card" content="summary_large_image">`);
}

module.exports = { pageHtml };
