// Puts the website in dist/, for a host of plain files. The API can then be somewhere else:
//   API_URL=https://api.example.com npm run build:web
// SITE_URL is the website's own address, for shared links. Vercel gives it by itself
const fs = require('fs');
const path = require('path');
const { book } = require('../src/book');
const { cardFor } = require('../src/preview/cards');
const { pageHtml } = require('../src/preview/page');

const origin = (name, value) => {
  if (!value) return '';
  const { protocol, origin } = new URL(value);
  if (!/^https?:$/.test(protocol)) throw new Error(`${name} must start with https://`);
  return origin;
};

async function buildWeb({ API_URL, SITE_URL, VERCEL_PROJECT_PRODUCTION_URL: vercel }, out = path.join(__dirname, '../dist')) {
  const api = origin('API_URL', API_URL);
  if (!api) throw new Error('Set API_URL to the address of the API, such as https://api.example.com');
  const site = origin('SITE_URL', SITE_URL || (vercel && `https://${vercel}`));

  fs.rmSync(out, { recursive: true, force: true });
  fs.cpSync(path.join(__dirname, '../web'), out, { recursive: true });
  fs.writeFileSync(path.join(out, 'kurals.json'), JSON.stringify(book));

  // Every address has a file, so the host needs no rules
  const write = (address, card) => {
    const folder = path.join(out, address);
    fs.mkdirSync(folder, { recursive: true });
    fs.writeFileSync(path.join(folder, 'index.html'), pageHtml(card, { site, address, api }));
  };
  for (const address of ['/', '/search', '/wallpaper']) write(address);
  for (let number = 1; number <= 1330; number++) {
    const card = await cardFor('kural', String(number));
    for (const address of [`/kural/${number}`, `/wallpaper/${number}`]) write(address, card);
  }
  for (let number = 1; number <= 133; number++) {
    const card = await cardFor('adhikaram', String(number));
    for (const address of [`/adhikaram/${number}`, `/wallpaper/adhikaram/${number}`]) write(address, card);
  }
  // For any other address. The page itself says what is wrong
  fs.writeFileSync(path.join(out, '404.html'), pageHtml(null, { site, address: '/', api }));
}

module.exports = { buildWeb };
if (require.main === module) {
  buildWeb(process.env).then(() => console.log('Website built in dist/'), err => {
    console.error(err.message);
    process.exit(1);
  });
}
