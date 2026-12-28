// The style guide, at /style-guide.html: every design element of the wallpapers by category, drawn from the same code as
// the wallpapers. A new drawing in web/art needs a line in drawings; test/website.test.js checks that
import { allPictures, borders, bordersOf, corners, figuresOf, flowerDot, groundOf, grounds, layouts, lettering, picturesOf, placedArt, pictures, placesOf, tints, wallpapers } from './wallpapers.js';
import { qrPicture } from './qr.js';

// The files of web/art: [category, what it is about, [file, name in Tamil, name in English]...]
// People name these by their number, such as E3, so a number must keep its drawing: add new ones at the end of a group, and new groups at the end.
// null is one that was taken out
const drawings = [
  ['Valluvar and people', 'Large and pale, behind the kural.', ['valluvar', 'வள்ளுவர்', 'Valluvar writing'], ['medallion', 'வள்ளுவர் பதக்கம்', 'Valluvar medallion'], ['statue', 'வள்ளுவர் சிலை', 'Valluvar statue'],
    ['dancer', 'பரதம்', 'Bharatanatyam dancer'], ['karagam', 'கரகாட்டம்', 'Karagam dancer'], ['horse', 'பொய்க்கால் குதிரை', 'Dummy horse dance'], ['silambam', 'சிலம்பம்', 'Silambam'], ['doll', 'கொலு பொம்மை', 'Kolu doll'],
    ['drummer', 'பறை இசைப்பவர்', 'Drummer'], ['tamil', 'தமிழ்', 'Tamil in a lotus wreath, below the kural'], ['thirukkural', 'திருக்குறள்', 'Thirukkural lettering, below the kural']],
  ['Animals, birds and trees', 'Large and pale, behind the kural.', ['annam', 'அன்னம்', 'Annam with lotus'], ['annam-2', 'அன்னம்', 'Annam, upright'], ['bull', 'காளை', 'Bull'], ['cart', 'மாட்டு வண்டி', 'Bullock cart'], ['palm', 'பனைமரம்', 'Palmyra palm'],
    ['clay-horse', 'மண் குதிரை', 'Clay horse'], ['peacock-lotus', 'மயிலும் தாமரையும்', 'Peacocks and lotus'], ['peacock-round', 'இணை மயில்கள்', 'Peacock pair, round'], ['peacock-pair', 'இணை மயில்கள்', 'Peacock pair, simple'],
    ['banana', 'வாழைமரம்', 'Banana tree'], ['coconut', 'தென்னைமரம்', 'Coconut palm']],
  ['Temple, festivals and home', 'Large and pale, behind the kural.', ['gopuram', 'கோபுரம்', 'Temple tower'], ['car', 'தேர்', 'Temple car'], ['bell', 'கோயில் மணி', 'Temple bell'], ['vilakku', 'குத்துவிளக்கு', 'Standing lamp'],
    ['agal', 'அகல் விளக்கு', 'Clay lamp'], ['agal-kolam', 'அகலும் கோலமும்', 'Clay lamp on a kolam'], ['pongal', 'பொங்கல்', 'Pongal pot and sugarcane'], ['kalasam', 'கலசம்', 'Kalasam'],
    ['music', 'நாதசுரமும் தவிலும்', 'Nadaswaram and thavil'], ['olai', 'ஓலைச்சுவடி', 'Palm-leaf book and stylus'],
    ['olai-emblem', 'ஓலைச்சுவடிப் பதக்கம்', 'Palm-leaf emblem'], ['offerings', 'தாம்பூலத் தட்டு', 'Plate of offerings'], ['flower-bowl', 'மலர் உருளி', 'Bowl of flowers'], ['stove', 'அடுப்பும் பானையும்', 'Pot on the stove'],
    ['churn', 'தயிர் மத்து', 'Butter churn'], ['mortar', 'உரல்', 'Mortar'], ['pallanguzhi', 'பல்லாங்குழி', 'Pallanguzhi'], ['fan', 'ஓலை விசிறி', 'Palm-leaf fan']],
  ['Kolams, mandalas and paisley', 'Large and pale, behind the kural.', ['kolam-diamond', 'புள்ளிக் கோலம்', 'Dot kolam, diamond'], ['kolam-square', 'சதுரக் கோலம்', 'Dot kolam, square'], ['kolam-big', 'பெரிய கோலம்', 'Large dot kolam'],
    ['kolam-flower', 'பூக்கோலம்', 'Flower kolam'], ['kolam-bloom', 'தாமரைக் கோலம்', 'Lotus kolam'], ['star', 'நட்சத்திரக் கோலம்', 'Star kolam'], ['mandala', 'மண்டலம்', 'Mandala'], ['mandala-2', 'மண்டலம்', 'Mandala, fuller'], ['paisley', 'மாங்காய்', 'Paisley']],
  ['Borders', 'Each is one small piece, chained along the whole width. Any figure can have any of them, above the QR code, with the dark band or without it. Only the temple bells are at the top: they hang in a row under the names. Bulls, bells and clay lamps are 13 in a row on a desktop, 9 on a square or tablet, and 6 on a phone.',
    ['kolam-row', 'கோல வரிசை', 'Kolam row'], ['kolam-net', 'கோல வலை', 'Kolam net'], ['kolam-loop', 'கோலச் சுழி', 'Kolam loops'], ['kolam-eight', 'இரட்டைச் சுழி', 'Double loops'], ['kolam-fine', 'சிறு கோலம்', 'Fine kolam'],
    ['braid', 'பின்னல்', 'Braid'], ['steps', 'கோபுரப் படி', 'Temple steps'], ['temple-lotus', 'கோபுரத் தாமரை', 'Steps and lotus'], ['temple-lotus-2', 'கோபுரத் தாமரை', 'Steps and lotus, bolder'], ['lotus-vine', 'தாமரைக் கொடி', 'Lotus vine'],
    ['lotus-curl', 'தாமரைச் சுருள்', 'Lotus and curls'], ['lotus-band', 'தாமரைப் பட்டை', 'Lotus and diamonds'], ['lotus-tiles', 'தாமரைச் சேலைக்கரை', 'Lotus sari border'], ['paisley-vine', 'மாங்காய்க் கொடி', 'Paisley vine'],
    ['leaves', 'இலைக் கொடி', 'Leaves and buds'], ['garland', 'பூமாலை', 'Garland'], ['thoranam', 'மாவிலைத் தோரணம்', 'Mango-leaf thoranam'], ['hanging', 'தொங்கு விளக்கு', 'Hanging lamps'], ['elephant', 'யானை வரிசை', 'Elephants'],
    ['peacock-row', 'மயில் வரிசை', 'Peacock border'], ['peacock-vine', 'மயிலும் கொடியும்', 'Peacock and vine border'], ['temple-band', 'கோபுரப் பட்டை', 'Temple band'], ['music-row', 'மேள வரிசை', 'Music border'],
    null, ['kolam-buds', 'மொட்டுக் கோலம்', 'Kolam with buds'], ['lotus-creeper', 'தாமரைப் படர்கொடி', 'Lotus creeper']],
  ['Corners and divider', 'Corners stand at the right, at the top and the bottom. The divider stands over the kural.', ['corner-kolam', 'கோல மூலை', 'Kolam knot corner'], ['corner-lotus', 'தாமரை மூலை', 'Lotus corner'],
    ['corner-temple', 'கோபுர மூலை', 'Temple steps corner'], ['corner-paisley', 'மாங்காய் மூலை', 'Paisley and kolam corner'], ['divider', 'தாமரைப் பிரிகோடு', 'Lotus divider']]
];
// What is on the picture sheets but not in the wallpapers, in the order of style-guide-unused.webp, six in a row: [name, why].
// One that is taken into use becomes null, so that the others keep their numbers
const unused = [null, null, null, null, null, null, ['Tamil in outline', 'Words behind words are hard to read'],
  null, ['Scroll', 'Its Tamil letters are not real words'],
  ['Star kolam, six points', 'Looks like an atom symbol'],
  null, null, ['Flower twig', 'Does not repeat evenly, and joined to its mirror image it did not look good'],
  null, null, ['Small knot corner', 'The same subject is already in'],
  ['Simple paisley', 'The same subject is already in'],
  ['Ganesha', 'A god; your choice'],
  ['Temple arch with feathers', 'You left it out'],
  ['Temple umbrella', 'You left it out'],
  ['Incense burner', 'You left it out'],
  null, null, null, null, null, ['Sun and moon', 'You left it out'],
  ['Banana-leaf feast', 'You left it out'],
  null, null, ['Coffee tumbler and bowl', 'You left it out'],
  null, null, ['Grinding stone', 'You left it out'],
  null, null, ['Kumkum boxes', 'You left it out'],
  null];
const roles = { wall: 'Ground', first: 'First line', second: 'Second line', field: 'Small text, band', 'line-art': 'Line art', wash: 'Wash', bloom: 'Flowers', green: 'Leaves', sun: 'Sun, gold' };
const dropped = [
  ['Side panel', 'Took room and attention from the kural.'], ['Busy border on all sides', 'Looked crowded and old-fashioned.'], ['Traced colour clipart', 'Its lines and colours did not match the wallpaper.'],
  ['Pair of swans with a lotus', 'Replaced by the line-art annam.'], ['Statue before the sunset', 'Replaced by the line-art statue.'], ['Large gold arch with coloured stones', 'Too big, with too many colours. Replaced by small arches in thin lines.']
];

// The language is the website's own. The guide's texts are written here in English, with the Tamil for each in guide-ta.json
const language = localStorage.getItem('language') === 'en' ? 'en' : 'ta';
const [t, tamil] = await Promise.all([language, 'guide-ta'].map(async name => (await fetch(`/messages/${name}.json`)).json()));
const say = (text, n) => (language === 'en' ? text : tamil[text] || text).replace('{n}', n);
document.documentElement.lang = language;
document.title = say(document.title);
document.querySelectorAll('[data-say]').forEach(el => { el.textContent = say(el.textContent); });
document.querySelector('nav').ariaLabel = say('Sections');
const files = drawings.flatMap(([, , ...items]) => items.filter(Boolean).map(([file]) => file));
await Promise.all(files.map(async (name) => { pictures[name] = await (await fetch(`/art/${name}.svg`)).text(); }));

const main = document.querySelector('main'), look = document.querySelector('.look');
const params = new URLSearchParams(location.search);
let tint = tints.find(id => id === params.get('tint')) || 'sandal';
const LINES = ['கற்க கசடறக் கற்பவை கற்றபின்', 'நிற்க அதற்குத் தக'], KURAL = 391;
const nameOf = (key, id) => t[key][id];
const card = (id, show, name, notes = []) => `<div class="card">${show}<b>${id}</b> ${name}${notes.map(note => `<small>${note}</small>`).join('')}</div>`;

// Each background is in a tree of its own, as their gradients share names
customElements.define('wall-paint', class extends HTMLElement {
  connectedCallback() {
    const { art, place, ground } = this.dataset, band = !('plain' in this.dataset), alt = 'alt' in this.dataset, W = 1280, H = 800;
    const inside = place === 'scene'
      ? `<svg viewBox="0 0 ${W} ${H}" class="placing">${placedArt({ art, alt, ground, band, trim: this.dataset.trim, turn: +this.dataset.turn || 0 }, KURAL, { width: W, height: H, floor: H * 0.86, low: H * 0.2, tall: H * 0.5, head: H * 0.05, above: H * 0.09, verse: H * 0.32, left: W * 0.055 })}</svg>`
      : wallpapers.find(w => w.id === art).draw(KURAL, alt);
    this.attachShadow({ mode: 'open' }).innerHTML = `<link rel="stylesheet" href="/wallpaper.css"><style>.stage { width: 100%; height: 100%; }</style>
      <div class="stage"><div class="wall${place === 'scene' ? ' placed side' : ''}" data-bg="${art}" data-tint="${tint}"${alt ? ' data-alt' : ''}><div class="scene">${inside}</div></div></div>`;
  }
});
const paint = (art, place, alt, more = '') => `<wall-paint class="paint" data-art="${art}" data-place="${place}"${alt ? ' data-alt' : ''} ${more}></wall-paint>`;

function drawingCard([file, inTamil, inEnglish], id, repeats = borders.includes(file)) {
  const [, , w, h] = pictures[file].match(/viewBox="([^"]+)"/)[1].split(' ');
  const uses = wallpapers.filter(({ id: art }) => picturesOf(art).includes(file)).map(({ id: art }) => nameOf('backgrounds', art));
  if (repeats || corners.includes(file) || file === 'divider') {
    const own = wallpapers.filter(({ id: art }) => bordersOf(art)?.includes(file)).map(({ id: art }) => nameOf('backgrounds', art));
    uses.splice(0, uses.length, own.length ? say('often in {n}; by chance in others', own.join(', ')) : say('any, by chance'));
  }
  const inside = pictures[file].replace(/^[^>]*>|<\/svg>\s*$/g, ''), [x, y] = pictures[file].match(/viewBox="([^"]+)"/)[1].split(' ');
  const count = repeats ? Math.max(2, Math.round(6 * h / w)) : 1; // a border as the chain it is
  return card(id, `<div class="show"><svg class="drawing${repeats ? ' border' : ''}" viewBox="0 0 ${w * count} ${h}">${Array.from({ length: count }, (_, i) => `<g transform="translate(${i * w - x} ${-y})">${inside}</g>`).join('')}</svg></div>`, language === 'en' ? inEnglish : inTamil,
    [say('Background: {n}', uses.join(', ')), `web/art/${file}.svg, ${Math.round(pictures[file].length / 1024)} KB, ${w} × ${h}`]);
}

const canvas = document.createElement('canvas').getContext('2d');
function letteringShow(layout) {
  canvas.font = '700 100px "Anek Tamil"';
  const { height, texts, art } = lettering(layout, LINES, text => canvas.measureText(text).width / 100, { width: 1000, height: 1000 });
  return `<div class="show"><svg viewBox="0 0 1000 ${height}"><g class="poster" fill="none" stroke="var(--field)" stroke-width="3">${art}</g>${texts.map(({ text, size, x, y, line, on }) =>
    `<text x="${x}" y="${y + size * 0.97}" style="font:700 ${size}px 'Anek Tamil';fill:var(--${on ? 'wall' : line ? 'second' : 'first'})">${text}</text>`).join('')}</svg></div>`;
}

// Each has an id of its own, as they are all in one page
const gradient = (ground, id) => `<svg viewBox="0 0 160 100">${groundOf(ground, 160, 100).replace('id="ground"', `id="${id}"`).replace('#ground', `#${id}`)}</svg>`;

const count = (n) => n.toLocaleString('en-IN'), KURALS = 1330;
main.addEventListener('change', ({ target }) => {
  const table = target.closest('.counts'), ticked = (name) => table.querySelector(`[name="${name}"]`).checked;
  if (!table) return;
  const { looks, times, scenes } = table.dataset;
  table.querySelector('output').textContent = count((+looks + (ticked('scenes') ? +scenes : 0)) * times * (ticked('kurals') ? KURALS : 1));
});

function sections() {
  const list = [];
  const add = (title, text, content) => { const letter = String.fromCharCode(65 + list.length); list.push({ letter, key: title, title: say(title), text: say(text, allPictures.length), content: content(letter) }); };
  const cards = (items, className = '') => `<div class="cards ${className}">${items.join('')}</div>`;

  add('Layout', 'The kural comes first. The names stay at the top, the band at the bottom, and the kural with its explanation stands exactly in the middle between them. These are live pages, here in the chosen colour set.', letter => `
    <div class="screens">${[[390, 844, 0.5, 'Mobile'], [820, 1180, 0.36, 'Tablet'], [1440, 900, 0.36, 'Desktop']].map(([w, h, most, name]) => [w, h, Math.min(most, main.clientWidth / w), say(name)]).map(([w, h, k, name], i) => `<div><div class="screen" style="width:${w * k}px;height:${h * k}px">
      <iframe src="/wallpaper/72" title="${name}" width="${w}" height="${h}" style="transform:scale(${k})"></iframe></div><b>${letter}${i + 1}</b> ${name}</div>`).join('')}</div>
    <table><tr><th>${say('Part')}</th><th>${say('Rule')}</th></tr>
      <tr><td>${say('Space above and below the words')}</td><td>${say('Equal. Only the names at the top are outside this')}</td></tr>
      <tr><td>${say('Kural to explanation')}</td><td>${say('A fifth of the free space, at most 5% of the height')}</td></tr>
      <tr><td>${say('Long texts')}</td><td>${say('Letters shrink in steps of 5% until they fit; the page scrolls only as a last step')}</td></tr>
      <tr><td>${say('Desktop art')}</td><td>${say('Behind the words, as large as there is room for between the names and the band, 6% or more in from the edge')}</td></tr>
      <tr><td>${say('Mobile and tablet art')}</td><td>${say('Behind the words too, up to 90% of the width, and a little paler')}</td></tr>
      <tr><td>${say('QR code')}</td><td>${say('72 px on mobile, 92 px on tablet, 100 px on desktop. Bottom left for one kural, top right for ten')}</td></tr></table>`);
  add('Colour sets', 'Each wallpaper has one set of nine colours. Below them are the four gradients that a scene makes from its set. The new drawings have no colours of their own.', letter => cards(tints.map((id, i) =>
    card(letter + (i + 1), `<div class="tones" data-tint="${id}">${Object.entries(roles).map(([role, name]) => `<span data-role="${role}" style="background:var(--${role})">${say(name)}<br></span>`).join('')}</div><div class="gradients" data-tint="${id}">${grounds.slice(1).map(ground => gradient(ground, `${id}-${ground}`)).join('')}</div>`, nameOf('tints', id)))));
  // A figure that is also a border is shown in both places
  const isFigure = ([file]) => wallpapers.some(({ id }) => figuresOf(id).includes(file)), shared = drawings.flatMap(([, , ...items]) => items).filter(item => item && isFigure(item) && borders.includes(item[0]));
  for (const [title, text, ...items] of drawings) add(title, text, letter => cards((title === 'Borders' ? [...items.slice(0, 19), ...shared, ...items.slice(19)] : items).map((item, i) => item && drawingCard(item, letter + (i + 1), title === 'Borders')).filter(Boolean)));
  const open = wallpapers.filter(({ id }) => placesOf(id).includes('open') && id !== 'letters');
  add('Open backgrounds', 'The words stand over the whole ground. a and b are the two arrangements.', letter => cards(open.flatMap(({ id }, i) => [false, true].map(alt =>
    card(`${letter}${i + 1}${alt ? 'b' : 'a'}`, paint(id, 'open', alt), nameOf('backgrounds', id)))), 'wide'));
  const scenes = wallpapers.filter(({ id }) => placesOf(id).includes('scene'));
  add('Scenes', 'The figure is large and pale behind the words: 30% of the second line’s colour, or 24% on a phone. Its lines are as fine on every screen, however large the figure is. Borders have 55%, corners 45%.', letter => cards(scenes.flatMap(({ id }, i) => {
    const turns = Math.max(figuresOf(id).length, picturesOf(id).length ? 1 : 2);
    return Array.from({ length: turns }, (_, k) => card(`${letter}${i + 1}${'abcdefgh'[k]}`, paint(id, 'scene', k > 0, `data-turn="${k}" data-plain data-trim="${bordersOf(id) ? bordersOf(id)[k % bordersOf(id).length] : ''}"`), nameOf('backgrounds', id)));
  }), 'wide'));
  const groundNames = { flat: 'Plain colour', side: 'Wash from the side', dawn: 'Sun colour from below', glow: 'Wash from the corner', dusk: 'Flower colour, slanting' };
  add('Grounds and trims', 'A scene stands on one of five grounds, with the dark band or without it. Of ten scenes, five have a border, two corners, two the divider, and one only its figure. The kural’s number picks them, and the new-look button gives others.', letter => cards([
    ...grounds.map(ground => [paint('annam', 'scene', false, `data-ground="${ground}"`), say(groundNames[ground])]), [paint('annam', 'scene', false, 'data-ground="side" data-plain'), say('Without the band')],
    ...['kolam-row', 'corner-lotus', 'corner-kolam', 'divider', 'agal', 'bull', 'bell'].map(trim => [paint('gopuram', 'scene', false, `data-ground="side" data-plain data-trim="${trim}"`), say({ 'kolam-row': 'With a border', agal: 'With clay lamps', bull: 'With bulls', bell: 'With bells at the top', divider: 'With the divider' }[trim] || 'With corners')])
  ].map(([show, name], i) => card(letter + (i + 1), show, name)), 'wide'));
  add('Typefaces', 'The chosen typeface is only for the large kural. All other words are in Anek Tamil.', letter => cards(Object.keys(t.fonts).filter(id => id !== 'random').map((id, i) =>
    card(letter + (i + 1), `<div class="show"><p class="face" data-font="${id}">${LINES[1]}</p></div>`, nameOf('fonts', id)))));
  add('Lettering layouts', 'For the lettering background, where the words themselves are the art.', letter => cards(layouts.map((id, i) => card(letter + (i + 1), letteringShow(id), nameOf('layouts', id)))));
  const { size, content } = qrPicture(`${location.origin}/kural/72?qr`);
  add('Small parts', 'Used on every wallpaper.', letter => cards([
    ['<div class="show"><svg class="qr" style="width:100px" viewBox="0 0 SIZE SIZE">CODE</svg></div>'.replaceAll('SIZE', size).replace('CODE', content), 'QR code', 'Always dark on light. Lightest error correction, which keeps its squares large'],
    [`<div class="show"><svg viewBox="0 0 12 12" style="width:4rem;color:var(--field)">${flowerDot}</svg></div>`, 'Flower between the names', 'Four petals, as at the dot of a kolam'],
    ['<div class="show" style="background:var(--figure, var(--field))"><svg viewBox="0 0 100 10" fill="var(--sun)"><path d="M10 2l3 3-3 3-3-3zM30 2l3 3-3 3-3-3zM50 2l3 3-3 3-3-3zM70 2l3 3-3 3-3-3zM90 2l3 3-3 3-3-3z"/></svg></div>', 'Band with diamonds', 'One fine row along its top'],
    ...['soft', 'solid', 'glow'].map(id => [`<div class="show" data-shadow="${id}" data-tint="${tint}"><p class="face" style="text-shadow:var(--cast)">${LINES[1]}</p></div>`, say('Shadow: {n}', t.shadows[id]), 'The reader can choose it; none is usual'])
  ].map(([show, name, note], i) => card(letter + (i + 1), show, say(name), [say(note)]))));
  add('Buttons', 'In a bar over the wallpaper, in its own colours. The bar can be hidden.', () => '<div class="cards buttons"></div>');
  add('E-ink', 'For Kindle and other e-ink screens, in 4 shades (2-bit) or 16 shades (4-bit).', () => `<ul><li>${say('Nothing behind the words: no figures, patterns, gradients or lettering art, as they make the kural hard to read')}</li><li>${say('Borders, corners, dividers and the dark band stay, in solid dark grey or black, clear of the words')}</li><li>${say('Ten kurals on a page have only the words')}</li><li>${say('White ground, black words, and the second line of the kural in dark grey')}</li>
    <li>${say('The kural and its explanation are in the middle, as in a scene')}</li><li>${say('The typeface can still be chosen')}</li></ul>`);
  const faces = Object.keys(t.fonts).length - 1, shades = Object.keys(t.shadows).length;
  const trimsOf = (id) => bordersOf(id) ? bordersOf(id).length : (picturesOf(id).length ? borders.length : 0) + corners.length + 2; // or the divider, or nothing
  const looks = open.length * 2 + scenes.reduce((sum, { id }) => sum + (picturesOf(id).length ? 2 * Math.max(1, figuresOf(id).length) : 2) * grounds.length * trimsOf(id), 0);
  const plain = open.length * 2, times = faces * tints.length * shades;
  // Scenes and kurals make the number very large, so they only count when they are ticked
  const extra = (name, sign, n, text) => `<tr><td><label><input type="checkbox" name="${name}"> ${text}</label></td><td>${sign} ${count(n)}</td></tr>`;
  add('How many wallpapers', 'Counted from the code, in colour. New art, colours or typefaces raise it.', () => `<table class="counts" data-looks="${plain + layouts.length}" data-times="${times}" data-scenes="${looks - plain}">
    <tr><td>${say('Open backgrounds, in two arrangements')}</td><td>${count(plain)}</td></tr>
    <tr><td>${say('Lettering layouts')}</td><td>+ ${layouts.length}</td></tr><tr><td>${say('Typefaces')}</td><td>× ${faces}</td></tr>
    <tr><td>${say('Colour sets')}</td><td>× ${tints.length}</td></tr><tr><td>${say('Shadows')}</td><td>× ${shades}</td></tr>
    <tr><th>${say('Total')}</th><th><output>${count((plain + layouts.length) * times)}</output></th></tr>
    ${extra('scenes', '+', looks - plain, say('Count the scenes too: figure × ground × trim × band'))}${extra('kurals', '×', KURALS, say('Count every kural too'))}</table>`);
  add('Not in use: from the picture sheets', 'What is left on your line-art sheets. {n} drawings are in use, all shown above. Name a number, such as R19, to add it.', letter => cards(unused.map((item, i) => item && ((name, why) =>
    card(letter + (i + 1), `<div class="show sheet" style="background-position:${i % 6 * 20}% ${Math.floor(i / 6) / (Math.ceil(unused.length / 6) - 1) * 100}%"></div>`, say(name), [say(why)]))(...item)).filter(Boolean)));
  add('Not in use: dropped designs', 'Used before, and dropped. Please do not bring these back without asking.', letter => `<table>${dropped.map(([name, why], i) => `<tr><th>${letter}${i + 1}</th><td>${say(name)}</td><td>${say(why)}</td></tr>`).join('')}</table>`);
  return list;
}

// Gives everything the chosen colour set, but section B, which shows them all
const tintIn = (tree) => tree.querySelectorAll('.wall, .controls').forEach(el => { if (el.dataset.tint !== tint) el.dataset.tint = tint; });
function recolour() {
  document.body.dataset.tint = tint;
  main.querySelectorAll('.show[data-tint]').forEach(el => { el.dataset.tint = tint; });
  main.querySelectorAll('wall-paint').forEach(el => tintIn(el.shadowRoot));
  main.querySelectorAll('iframe').forEach(frame => tintIn(frame.contentDocument));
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
  // The live pages draw themselves again when more of a kural comes, in the kural's own colours
  main.querySelectorAll('iframe').forEach(frame => frame.addEventListener('load', () => {
    tintIn(frame.contentDocument);
    new MutationObserver(() => tintIn(frame.contentDocument)).observe(frame.contentDocument.body, { childList: true, subtree: true, attributeFilter: ['data-tint'] });
  }));
  // The buttons of the live desktop page
  const [, , desktop] = main.querySelectorAll('iframe'), letter = list.find(({ key }) => key === 'Buttons').letter;
  desktop.addEventListener('load', async () => {
    for (let tries = 0; tries < 40 && !desktop.contentDocument.querySelector('.controls .icon'); tries++) await new Promise(done => setTimeout(done, 150));
    const buttons = [...desktop.contentDocument.querySelectorAll('.controls .icon')].filter(button => button.querySelector('svg') && !button.closest('.settings > :not(summary)'));
    main.querySelector('.buttons').innerHTML = buttons.map((button, i) => card(letter + (i + 1), `<div class="show">${button.querySelector('svg').outerHTML}</div>`, button.getAttribute('aria-label') || '')).join('');
  });
}

const option = (value, name, chosen) => `<option value="${value}"${value === chosen ? ' selected' : ''}>${name}</option>`;
look.innerHTML = `<label>${say('Language')} <select name="language">${option('ta', 'தமிழ்', language)}${option('en', 'English', language)}</select></label>
  <label>${say('Colour set')} <select name="tint">${tints.map(id => option(id, t.tints[id], tint)).join('')}</select></label>
  <label><input type="checkbox"> ${say('Drawings as pale as on the wallpaper')}</label><a href="/wallpaper/72">${say('Open a wallpaper')}</a>`;
look.addEventListener('change', ({ target }) => {
  if (target.type === 'checkbox') main.classList.toggle('pale', target.checked);
  else if (target.name === 'language') {
    // The page starts again, at the same section and in the same colours
    localStorage.setItem('language', target.value);
    history.replaceState(null, '', `?tint=${tint}${document.querySelector('nav [aria-current]')?.hash || ''}`);
    location.reload();
  } else {
    tint = target.value;
    recolour();
  }
});
await document.fonts.load('700 100px "Anek Tamil"', LINES[0]);
draw();
// Marks the section on the screen in the panel, and names it beside the menu button
const nav = document.querySelector('nav'), panel = document.querySelector('.panel'), menu = document.querySelector('.menu');
function mark() {
  const ended = innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
  const now = [...main.querySelectorAll('h2')].findLast(h => ended || h.getBoundingClientRect().top < innerHeight / 3);
  const link = now && nav.querySelector(`[href="#${now.id}"]`), last = nav.querySelector('[aria-current]');
  if (link === last) return;
  last?.removeAttribute('aria-current');
  link?.setAttribute('aria-current', 'true');
  if (!link) return;
  menu.querySelector('span').textContent = link.textContent;
  panel.scrollTo({ top: link.offsetTop - panel.clientHeight / 2 });
}
addEventListener('scroll', mark, { passive: true });
// On small screens the panel is a menu. A section, a tap beside it and Escape close it
const open = (on) => menu.setAttribute('aria-expanded', on);
menu.addEventListener('click', () => open(menu.getAttribute('aria-expanded') === 'false'));
nav.addEventListener('click', ({ target }) => { if (target.closest('a')) open(false); });
document.addEventListener('click', ({ target }) => { if (!target.closest('.bar')) open(false); });
document.addEventListener('keydown', ({ key }) => {
  if (key !== 'Escape' || menu.getAttribute('aria-expanded') === 'false') return;
  open(false);
  menu.focus();
});
if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
mark();
