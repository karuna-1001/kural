// The style guide, at /style-guide.html: every design element of the wallpapers by category, drawn from the same code as
// the wallpapers. A new drawing in web/art needs a line in drawings; test/website.test.js checks that
import { flowerDot, grounds, layouts, lettering, picturesOf, placedArt, pictures, placesOf, tints, wallpapers } from './wallpapers.js';
import { qrPicture } from './qr.js';

// The files of web/art: [category, what it is about, [file, name in Tamil, name in English]...]
const drawings = [
  ['Valluvar and people', 'The poet first, then dance and dolls.', ['valluvar', 'வள்ளுவர்', 'Valluvar writing'], ['medallion', 'வள்ளுவர் பதக்கம்', 'Valluvar medallion'],
    ['statue', 'வள்ளுவர் சிலை', 'Valluvar statue'], ['dancer', 'பரதம்', 'Bharatanatyam dancer'], ['horse', 'பொய்க்கால் குதிரை', 'Dummy horse dance'], ['doll', 'கொலு பொம்மை', 'Kolu doll']],
  ['Birds and animals', 'From poems, farms and processions.', ['annam', 'அன்னம்', 'Annam with lotus'], ['annam-2', 'அன்னம்', 'Annam, upright'], ['bull', 'காளை', 'Bull'],
    ['cart', 'மாட்டு வண்டி', 'Bullock cart'], ['elephant', 'யானை', 'Elephant, repeats as a row']],
  ['Temple, lamps and festivals', 'Things from temples, homes and the harvest.', ['gopuram', 'கோபுரம்', 'Temple tower'], ['car', 'தேர்', 'Temple car'], ['vilakku', 'குத்துவிளக்கு', 'Standing lamp'],
    ['agal', 'அகல் விளக்கு', 'Clay lamp'], ['agal-kolam', 'அகலும் கோலமும்', 'Clay lamp on a kolam'], ['hanging', 'தொங்கு விளக்கு', 'Hanging lamps, repeat as a row'],
    ['pongal', 'பொங்கல்', 'Pongal pot and sugarcane'], ['kalasam', 'கலசம்', 'Kalasam'], ['music', 'நாதசுரமும் தவிலும்', 'Nadaswaram and thavil'], ['olai', 'ஓலைச்சுவடி', 'Palm-leaf book and stylus']],
  ['Mandalas, kolams and borders', 'Mandalas are cut by the right edge. Borders repeat along the band.', ['mandala', 'மண்டலம்', 'Mandala'], ['star', 'நட்சத்திரக் கோலம்', 'Star kolam'],
    ['kolam-row', 'கோல வரிசை', 'Kolam row'], ['kolam-net', 'கோல வலை', 'Kolam net'], ['kolam-loop', 'கோலச் சுழி', 'Kolam loops'],
    ['temple-lotus', 'கோபுரத் தாமரை', 'Temple steps and lotus'], ['temple-lotus-2', 'கோபுரத் தாமரை', 'Temple steps and lotus, bolder'], ['lotus-vine', 'தாமரைக் கொடி', 'Lotus vine']]
];
const roles = { wall: 'Ground', first: 'First line', second: 'Second line', field: 'Small text, band', 'line-art': 'Line art', wash: 'Wash', bloom: 'Flowers', green: 'Leaves', sun: 'Sun, gold' };
const dropped = [
  ['Side panel', 'Took room and attention from the kural.'], ['Busy border on all sides', 'Looked crowded and old-fashioned.'], ['Traced colour clipart', 'Its lines and colours did not match the wallpaper.'],
  ['Pair of swans with a lotus', 'Replaced by the line-art annam.'], ['Statue before the sunset', 'Replaced by the line-art statue.'], ['Large gold arch with coloured stones', 'Too big, with too many colours. Replaced by small arches in thin lines.'], ['Peacock', 'Removed earlier.'], ['Banana-leaf feast', 'No matching line drawing.']
];

const [ta, en] = await Promise.all(['ta', 'en'].map(async lang => (await fetch(`/messages/${lang}.json`)).json()));
const files = drawings.flatMap(([, , ...items]) => items.map(([file]) => file));
await Promise.all(files.map(async (name) => { pictures[name] = await (await fetch(`/art/${name}.svg`)).text(); }));

const main = document.querySelector('main'), look = document.querySelector('.look');
const params = new URLSearchParams(location.search);
let tint = tints.find(id => id === params.get('tint')) || 'sandal';
const LINES = ['கற்க கசடறக் கற்பவை கற்றபின்', 'நிற்க அதற்குத் தக'], KURAL = 391;
const card = (id, show, name, notes = []) => `<div class="card">${show}<b>${id}</b> ${name}${notes.map(note => `<small>${note}</small>`).join('')}</div>`;
const both = (key, id) => `${ta[key][id]} · ${en[key][id]}`;

// Each background is in a tree of its own, as their gradients share names
customElements.define('wall-paint', class extends HTMLElement {
  connectedCallback() {
    const { art, place, ground } = this.dataset, band = !('plain' in this.dataset), alt = 'alt' in this.dataset, W = 1280, H = 800;
    const inside = place === 'scene'
      ? `<svg viewBox="0 0 ${W} ${H}" class="placing">${placedArt({ art, alt, ground, band }, KURAL, { width: W, height: H, floor: H * 0.86, low: H * 0.2, tall: H * 0.5 })}</svg>`
      : wallpapers.find(w => w.id === art).draw(KURAL, alt);
    this.attachShadow({ mode: 'open' }).innerHTML = `<link rel="stylesheet" href="/wallpaper.css"><style>.stage { width: 100%; height: 100%; }</style>
      <div class="stage"><div class="wall${place === 'scene' ? ' placed side' : ''}" data-bg="${art}" data-tint="${tint}"${alt ? ' data-alt' : ''}><div class="scene">${inside}</div></div></div>`;
  }
});
const paint = (art, place, alt, more = '') => `<wall-paint class="paint" data-art="${art}" data-place="${place}"${alt ? ' data-alt' : ''} ${more}></wall-paint>`;

function drawingCard([file, tamil, english], id) {
  const [, , w, h] = pictures[file].match(/viewBox="([^"]+)"/)[1].split(' ');
  const repeats = /^(kolam-|temple-|lotus-|hanging|elephant)/.test(file);
  const uses = wallpapers.filter(({ id: art }) => picturesOf(art).includes(file)).map(({ id: art }) => both('backgrounds', art));
  return card(id, `<div class="show">${pictures[file].replace('<svg ', `<svg class="drawing${repeats ? ' border' : ''}" `)}</div>`, `${tamil}<br>${english}`,
    [`Background: ${uses.join(', ')}`, `web/art/${file}.svg, ${Math.round(pictures[file].length / 1024)} KB, ${w} × ${h}`]);
}

const canvas = document.createElement('canvas').getContext('2d');
function letteringShow(layout) {
  canvas.font = '700 100px "Anek Tamil"';
  const { height, texts, art } = lettering(layout, LINES, text => canvas.measureText(text).width / 100, { width: 1000, height: 1000 });
  return `<div class="show"><svg viewBox="0 0 1000 ${height}"><g class="poster" fill="none" stroke="var(--field)" stroke-width="3">${art}</g>${texts.map(({ text, size, x, y, line, on }) =>
    `<text x="${x}" y="${y + size * 0.97}" style="font:700 ${size}px 'Anek Tamil';fill:var(--${on ? 'wall' : line ? 'second' : 'first'})">${text}</text>`).join('')}</svg></div>`;
}

function sections() {
  const list = [];
  const add = (title, text, content) => { const letter = String.fromCharCode(65 + list.length); list.push({ letter, title, text, content: content(letter) }); };
  const cards = (items, className = '') => `<div class="cards ${className}">${items.join('')}</div>`;

  add('Layout', 'The kural comes first. The names stay at the top, the band at the bottom, and the kural with its explanation stands exactly in the middle between them. These are live pages.', letter => `
    <div class="screens">${[[390, 844, 0.5, 'Mobile'], [820, 1180, 0.36, 'Tablet'], [1440, 900, 0.36, 'Desktop']].map(([w, h, most, name]) => [w, h, Math.min(most, main.clientWidth / w), name]).map(([w, h, k, name], i) => `<div><div class="screen" style="width:${w * k}px;height:${h * k}px">
      <iframe src="/wallpaper/72" title="${name}" width="${w}" height="${h}" style="transform:scale(${k})"></iframe></div><b>${letter}${i + 1}</b> ${name}</div>`).join('')}</div>
    <table><tr><th>Part</th><th>Rule</th></tr>
      <tr><td>Space above and below the words</td><td>Equal. Only the names at the top are outside this</td></tr>
      <tr><td>Kural to explanation</td><td>A fifth of the free space, at most 5% of the height</td></tr>
      <tr><td>Long texts</td><td>Letters shrink in steps of 5% until they fit; the page scrolls only as a last step</td></tr>
      <tr><td>Desktop art</td><td>At the right, 6% or more in from the edge, and clear of the kural. On the band, or without one down to the bottom, about half the height. Only mandalas are cut by the edge</td></tr>
      <tr><td>Mobile and tablet art</td><td>At the right, at most 36% of the height. It may be behind the explanation, never behind the kural</td></tr>
      <tr><td>QR code</td><td>72 px on mobile, 92 px on tablet, 100 px on desktop. Bottom left for one kural, top right for ten</td></tr></table>`);
  add('Colour sets', 'Each wallpaper has one set of nine colours. The new drawings have no colours of their own.', letter => cards(tints.map((id, i) =>
    card(letter + (i + 1), `<div class="tones" data-tint="${id}">${Object.entries(roles).map(([role, name]) => `<span data-role="${role}" style="background:var(--${role})">${name}<br></span>`).join('')}</div>`, both('tints', id)))));
  for (const [title, text, ...items] of drawings) add(title, text, letter => cards(items.map((item, i) => drawingCard(item, letter + (i + 1)))));
  const open = wallpapers.filter(({ id }) => placesOf(id).includes('open') && id !== 'letters');
  add('Open backgrounds', 'The words stand over the whole ground. a and b are the two arrangements.', letter => cards(open.flatMap(({ id }, i) => [false, true].map(alt =>
    card(`${letter}${i + 1}${alt ? 'b' : 'a'}`, paint(id, 'open', alt), both('backgrounds', id)))), 'wide'));
  const scenes = wallpapers.filter(({ id }) => placesOf(id).includes('scene'));
  add('Scenes', 'Pale art in the ground, over the QR code. Drawings have the colour of the kural’s second line, at 24% so that the ground shows through; 16% behind an explanation, and borders 40%.', letter => cards(scenes.flatMap(({ id }, i) =>
    (picturesOf(id).length === 1 ? [false] : [false, true]).map(alt => card(`${letter}${i + 1}${alt ? 'b' : 'a'}`, paint(id, 'scene', alt), both('backgrounds', id)))), 'wide'));
  const groundNames = { flat: 'Plain colour', side: 'Wash from the side', dawn: 'Sun colour from below', glow: 'Wash from the corner', dusk: 'Flower colour, slanting' };
  add('Grounds and band', 'A scene stands on one of five grounds, with the dark band or without it. The kural’s number picks them, and the new-look button gives others.', letter => cards([
    ...grounds.map(ground => [paint('annam', 'scene', false, `data-ground="${ground}"`), groundNames[ground]]), [paint('annam', 'scene', false, 'data-ground="side" data-plain'), 'Without the band']
  ].map(([show, name], i) => card(letter + (i + 1), show, name)), 'wide'));
  add('Typefaces', 'The chosen typeface is only for the large kural. All other words are in Anek Tamil.', letter => cards(Object.keys(en.fonts).filter(id => id !== 'random').map((id, i) =>
    card(letter + (i + 1), `<div class="show"><p class="face" data-font="${id}">${LINES[1]}</p></div>`, both('fonts', id)))));
  add('Lettering layouts', 'For the lettering background, where the words themselves are the art.', letter => cards(layouts.map((id, i) => card(letter + (i + 1), letteringShow(id), both('layouts', id)))));
  const { size, content } = qrPicture(`${location.origin}/kural/72?qr`);
  add('Small parts', 'Used on every wallpaper.', letter => cards([
    ['<div class="show"><svg class="qr" style="width:100px" viewBox="0 0 SIZE SIZE">CODE</svg></div>'.replaceAll('SIZE', size).replace('CODE', content), 'QR code', 'Always dark on light. Lightest error correction, which keeps its squares large'],
    [`<div class="show"><svg viewBox="0 0 12 12" style="width:4rem;color:var(--field)">${flowerDot}</svg></div>`, 'Flower between the names', 'Four petals, as at the dot of a kolam'],
    ['<div class="show" style="background:var(--figure, var(--field))"><svg viewBox="0 0 100 10" fill="var(--sun)"><path d="M10 2l3 3-3 3-3-3zM30 2l3 3-3 3-3-3zM50 2l3 3-3 3-3-3zM70 2l3 3-3 3-3-3zM90 2l3 3-3 3-3-3z"/></svg></div>', 'Band with diamonds', 'One fine row along its top'],
    ...['soft', 'solid', 'glow'].map(id => [`<div class="show" data-shadow="${id}" data-tint="${tint}"><p class="face" style="text-shadow:var(--cast)">${LINES[1]}</p></div>`, `Shadow: ${en.shadows[id]}`, 'The reader can choose it; none is usual'])
  ].map(([show, name, note], i) => card(letter + (i + 1), show, name, [note]))));
  add('Buttons', 'In a bar over the wallpaper, in its own colours. The bar can be hidden.', () => '<div class="cards buttons"></div>');
  add('E-ink', 'Kindle and other e-ink screens have 2, 4 or 16 greys.', () => `<ul><li>Always the open arrangement, as pale art would be lost</li><li>White ground, black words, and drawings in solid grey or black lines</li>
    <li>A white rim keeps the letters clear of the art</li><li>No shadows, washes or gradients</li></ul>`);
  const faces = Object.keys(en.fonts).length - 1, shades = Object.keys(en.shadows).length;
  const looks = open.length * 2 + scenes.reduce((sum, { id }) => sum + (picturesOf(id).length ? picturesOf(id).length * grounds.length * 2 : 2 * grounds.length), 0);
  const count = (n) => n.toLocaleString('en-IN'), all = (looks + layouts.length) * faces * tints.length * shades;
  add('How many wallpapers', 'Counted from the code, for one kural in colour. New art, colours or typefaces raise it.', () => `<table>
    <tr><td>Open backgrounds, in two arrangements</td><td>${count(open.length * 2)}</td></tr><tr><td>Scenes: drawing × ground × band</td><td>${count(looks - open.length * 2)}</td></tr>
    <tr><td>Lettering layouts</td><td>+ ${layouts.length}</td></tr><tr><td>Typefaces</td><td>× ${faces}</td></tr>
    <tr><td>Colour sets</td><td>× ${tints.length}</td></tr><tr><td>Shadows</td><td>× ${shades}</td></tr>
    <tr><th>Looks for each kural</th><th data-count>${count(all)}</th></tr><tr><th>With all 1,330 kurals</th><th>${count(all * 1330)}</th></tr></table>`);
  add('Not used', 'Tried or used before, and dropped. Please do not bring these back without asking.', letter => `<table>${dropped.map(([name, why], i) => `<tr><th>${letter}${i + 1}</th><td>${name}</td><td>${why}</td></tr>`).join('')}</table>`);
  return list;
}

function draw() {
  document.body.dataset.tint = tint;
  const list = sections();
  document.querySelector('nav').innerHTML = list.map(({ letter, title }) => `<a href="#${letter}">${letter}. ${title}</a>`).join('');
  main.innerHTML = list.map(({ letter, title, text, content }) => `<section><h2 id="${letter}">${letter}. ${title}</h2><p>${text}</p>${content}</section>`).join('');
  const hex = (colour) => `#${colour.match(/\d+/g).slice(0, 3).map(v => (+v).toString(16).padStart(2, '0')).join('')}`;
  for (const tone of main.querySelectorAll('[data-role]')) {
    const colour = getComputedStyle(tone).backgroundColor, [r, g, b] = colour.match(/\d+/g).map(Number);
    tone.append(hex(colour));
    tone.style.color = 0.3 * r + 0.59 * g + 0.11 * b > 140 ? '#000' : '#fff';
  }
  // The buttons of the live desktop page
  const [, , desktop] = main.querySelectorAll('iframe'), letter = list.find(({ title }) => title === 'Buttons').letter;
  desktop.addEventListener('load', async () => {
    for (let tries = 0; tries < 40 && !desktop.contentDocument.querySelector('.controls .icon'); tries++) await new Promise(done => setTimeout(done, 150));
    const buttons = [...desktop.contentDocument.querySelectorAll('.controls .icon')].filter(button => button.querySelector('svg') && !button.closest('.settings > :not(summary)'));
    main.querySelector('.buttons').innerHTML = buttons.map((button, i) => card(letter + (i + 1), `<div class="show">${button.querySelector('svg').outerHTML}</div>`, button.getAttribute('aria-label') || '')).join('');
  });
}

look.innerHTML = `<label>Colour set <select>${tints.map(id => `<option value="${id}"${id === tint ? ' selected' : ''}>${en.tints[id]}</option>`).join('')}</select></label>
  <label><input type="checkbox"> Drawings as pale as on the wallpaper</label><a href="/wallpaper/72">Open a wallpaper</a>`;
look.addEventListener('change', ({ target }) => {
  if (target.type === 'checkbox') main.classList.toggle('pale', target.checked);
  else {
    const top = scrollY;
    tint = target.value;
    draw();
    scrollTo(0, top);
  }
});
await document.fonts.load('700 100px "Anek Tamil"', LINES[0]);
draw();
if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
