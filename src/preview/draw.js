// Draws wallpapers on the server: the picture shown when a link is shared, as WhatsApp and others do
// not run the website, and those of /api/wallpaper. It is the website's wallpaper: the art and its mix come from web/wallpapers.js, the
// colours and places from web/wallpaper.css
const fs = require('fs');
const path = require('path');
const { renderAsync } = require('@resvg/resvg-js');
const widths = require('./widths.json');

const LINK = { width: 1200, height: 630 }; // of a shared link's picture
// The picture being drawn, in units of which its shorter side has 630. drawSvg sets them and never
// waits for anything, so two pictures cannot mix
let WIDTH, HEIGHT, TALL, PHONE, LONG, MARGIN, LABEL, CODE;
function setPage(width, height, isLink) {
  const unit = Math.min(width, height) / 630;
  WIDTH = width / unit;
  HEIGHT = height / unit;
  TALL = height >= width;
  PHONE = width / height <= 3 / 4; // these two as in wallpaper.css
  LONG = width / height <= 3 / 5;
  MARGIN = WIDTH * 0.07; // 7cqw
  CODE = LONG ? 95 : 72; // the QR code, as --code in wallpaper.css
  LABEL = isLink ? 34 : PHONE ? 23 : 21; // a link's picture is seen small, so its label is larger
}
const UNITS = 2000; // of widths.json, to the height of a letter
const web = (name) => fs.readFileSync(path.join(__dirname, '../../web', name), 'utf8');
// Anek Tamil at 85% width and weight 700, as the kurals have on the website
const font = {
  fontFiles: [path.join(__dirname, 'AnekTamil-Bold.ttf')], loadSystemFonts: false, defaultFontFamily: 'Anek Tamil Medium'
};

// These are browser modules without imports, so they run here once their exports are plain
const { wallpapers, lookOf, onEink, pictures, picturesOf, allPictures, placedArt, placeIn, places, placesOf, spaced, faded, lettering, layouts, tints, sizes, kuralOn, flowerDot, bigger, runsOf } = new Function(
  `${web('wallpapers.js').replace(/^export /gm, '')}\nreturn { wallpapers, lookOf, onEink, pictures, picturesOf, allPictures, placedArt, placeIn, places, placesOf, spaced, faded, lettering, layouts, tints, sizes, kuralOn, flowerDot, bigger, runsOf };`)();
for (const file of fs.readdirSync(path.join(__dirname, '../../web/art'))) pictures[path.basename(file, '.svg')] = web(`art/${file}`);
const { qrPicture } = new Function(`${web('qr.js').replace(/^export /gm, '')}\nreturn { qrPicture };`)();
const { meaningOf } = new Function(`${web('commentary.js').replace(/^export /gm, '')}\nreturn { meaningOf };`)();
const { encodePng } = new Function(`${web('png.js').replace(/^export /gm, '')}\nreturn { encodePng };`)();

/* ---------- The part of wallpaper.css that applies to a picture of one kural ---------- */

// Selectors with :is() are written out one by one, as the drawing tool does not know it
function expand(selector) {
  const found = selector.match(/^(.*?):is\(([^)]*)\)(.*)$/);
  return found ? found[2].split(',').flatMap(choice => expand(found[1] + choice.trim() + found[3])) : [selector];
}
const splitSelectors = (text) => text.split(/,(?![^(]*\))/).flatMap(s => expand(s.trim()));

const css = web('wallpaper.css').replace(/\/\*[\s\S]*?\*\//g, '');
const parse = (text) => text
  .match(/[^{}]+\{[^{}]*\}/g)
  .flatMap(rule => {
    const [, selectors, body] = rule.match(/([^{}]+)\{([^{}]*)\}/);
    const values = body.split(/;(?![^(]*\))/).map(d => d.match(/^\s*([\w-]+)\s*:\s*([\s\S]+?)\s*$/)).filter(Boolean)
      .map(([, name, value]) => [name, value]);
    return splitSelectors(selectors)
      .filter(s => !/::|:not|decade|long|tiny|partial|data-(grey|font|paal|flip)/.test(s))
      .map(selector => ({ selector, values, weight: (selector.match(/[.[]/g) || []).length }));
  });
const wideRules = parse(css.replace(/^@container[^{]*\{[\s\S]*?^\}/gm, '').split('/* ---------- E-ink')[0]);
const tallRules = [...wideRules, ...parse(css.match(/^@container \(max-aspect-ratio: 1\/1\) \{([\s\S]*?)^\}/m)[1])];
const phoneRules = [...tallRules, ...parse(css.match(/^@container \(max-aspect-ratio: 3\/4\) \{([\s\S]*?)^\}/m)[1])];
const rules = () => PHONE ? phoneRules : TALL ? tallRules : wideRules;

// What the rules say about an element, given its classes and the wall's art and arrangement
function styleOf(classes, { art, alt, explained }) {
  const onWall = (part) => part.replace(/\.(wall|scene|stage)/g, '')
    .replace(`[data-bg="${art}"]`, '').replace('[data-alt]', alt ? '' : '!').replace('.detailed', explained ? '' : '!') === '';
  const fits = ({ selector }) => {
    const parts = selector.split(/\s*>\s*|\s+/);
    const last = parts.pop();
    return parts.every(onWall) && (classes.length
      ? /^(\.[\w-]+)+$/.test(last) && last.slice(1).split('.').every(c => classes.includes(c))
      : onWall(last));
  };
  return Object.fromEntries(rules().filter(fits).sort((a, b) => a.weight - b.weight).flatMap(r => r.values));
}

const toRgb = (hex) => (hex.length === 4 ? hex.slice(1).replace(/./g, '$&$&') : hex.slice(1)).match(/../g).map(h => parseInt(h, 16));
const blend = (a, percent, b) => `#${toRgb(a).map((v, i) =>
  Math.round(v * percent / 100 + toRgb(b)[i] * (1 - percent / 100)).toString(16).padStart(2, '0')).join('')}`;

// Replaces var() and color-mix() by plain colours, from the inside out
function resolve(value, vars) {
  for (let before; before !== value;) {
    before = value;
    value = value
      .replace(/var\((--[\w-]+)(?:,\s*([^()]*))?\)/g, (_, name, other) => vars[name] ?? other ?? 'none')
      .replace(/color-mix\(in srgb, (#\w+) (\d+)%, (#\w+)\)/g, (_, a, percent, b) => blend(a, percent, b));
  }
  return value;
}

const length = (value, base) => value === undefined || value === 'auto' ? undefined : Function(`return ${value
  .replace(/([\d.]+)cqw/g, (_, n) => n * WIDTH / 100).replace(/([\d.]+)cqh/g, (_, n) => n * HEIGHT / 100)
  .replace(/([\d.]+)%/g, (_, n) => n * base / 100).replace(/(min|max)\(/g, 'Math.$1(')}`)();

const PAINT = /^(fill|stroke|stroke-(width|linecap|linejoin|dasharray)|((fill|stroke|stop)-)?opacity|stop-color)$/;
// The drawing tool crashes the whole server on a shape with opacity that lies outside the picture.
// Only a whole piece of art, which never does, keeps opacity; for its parts the paint is see-through
const isPiece = (selector) => /^(\.wall)?(\[[^\]]+\])* ?(\.[\w-]+)+$/.test(selector);
const paintRules = (vars) => rules().map(({ selector, values }) => {
  const paint = values.filter(([name]) => PAINT.test(name)).flatMap(([name, value]) =>
    name === 'opacity' && !isPiece(selector) ? [['fill-opacity', value], ['stroke-opacity', value]] : [[name, value]]);
  return paint.length ? `${selector}{${paint.map(([name, value]) => `${name}:${resolve(value, vars)}`).join(';')}}` : '';
}).join('');

/* ---------- The art ---------- */

// A wash of colour. The website roughens its edge with a filter that is slow here and crashes the
// drawing tool in some sizes, so here it is a few soft patches
const PATCHES = [[96, 100, 92, 68], [62, 78, 56, 50], [140, 122, 58, 48], [118, 70, 54, 38]];
const softWash = (id, colour) => `<radialGradient id="${id}"><stop stop-color="${colour}"/><stop offset=".55" stop-color="${colour}" stop-opacity=".75"/><stop offset="1" stop-color="${colour}" stop-opacity="0"/></radialGradient>
  ${PATCHES.map(([x, y, rx, ry]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#${id})"/>`).join('')}`;

// Puts each <svg> of the art where the stylesheet has it. On a tall picture the art stands on the code and the
// small kural, and only patterns go on behind them
const PATTERNS = ['mandala', 'kumkum', 'contour', 'rings', 'letters', 'sandal', 'padi', 'olai', 'thanjavur'];
const STRIPS = ['silk', 'tiles', 'mat']; // along the bottom, with the code above
const BANDS = ['kolam', 'lamp', 'mango']; // likewise on a wide picture, in their other arrangement
const hasStrip = ({ art, alt }) => STRIPS.includes(art) || !TALL && (art === 'vine' ? !alt : alt && BANDS.includes(art));
const stripHeight = (look) => hasStrip(look) ? Math.min(HEIGHT * 0.13, WIDTH * 0.24) + 16 - CORNER : 0;
function placeArt(look, vars, foot, seed) {
  const floor = TALL && ![...STRIPS, 'sungudi'].includes(look.art) ? HEIGHT - foot : HEIGHT;
  const html = wallpapers.find(w => w.id === look.art).draw(seed, look.alt);
  const pieces = [...html.matchAll(/<svg class="([^"]+)" viewBox="([^"]+)"[^>]*>([\s\S]*?)<\/svg>/g)].map(([, className, viewBox, content]) => {
    const style = styleOf(className.split(' '), look);
    if (style.display === 'none') return '';
    if (className === 'cover') return `<g class="cover" transform="scale(${WIDTH / 100} ${HEIGHT / 100})">${content}</g>`;
    const [minX, minY, w, h] = viewBox.split(' ').map(Number);
    let left, top, width, height;
    if (style['--size']) {
      width = height = length(style['--size']);
      left = length(style.left, WIDTH) - width / 2;
      top = length(style.top, floor) - height / 2;
    } else {
      width = length(style.width, WIDTH);
      height = length(style.height, HEIGHT) ?? width * h / w;
      width ??= height * w / h;
      const inset = length(style.inset);
      left = length(style.left, WIDTH) ?? inset ?? WIDTH - width - length(style.right, WIDTH);
      top = length(style.top, floor) ?? inset ?? floor - height - length(style.bottom, HEIGHT);
    }
    const scale = Math.min(width / w, height / h);
    const x = left + (width - w * scale) / 2 - minX * scale, y = top + (height - h * scale) / 2 - minY * scale;
    // A piece wholly outside the picture is left out, as its opacity would crash the drawing tool
    if (left >= WIDTH || top >= HEIGHT || left + width <= 0 || top + height <= 0) return '';
    const inside = style.fill && className.startsWith('wash ') ? softWash(className.replace(' ', '-'), resolve(style.fill, vars)) : content;
    return `<g class="${className}" transform="translate(${x} ${y}) scale(${scale})">${inside}</g>`;
  });
  if (look.art === 'pond') {
    const style = styleOf(['sun'], look), width = length(style.width);
    const left = length(style.left) ?? WIDTH - width - length(style.right);
    const top = length(style.top) ?? floor - width - length(style.bottom);
    pieces.unshift(`<linearGradient id="sun" x1=".3" x2=".7" y2="1"><stop stop-color="${blend(vars['--sun'], 70, '#fff')}"/><stop offset="1" stop-color="${vars['--sun']}"/></linearGradient>
      <circle cx="${left + width / 2}" cy="${top + width / 2}" r="${width / 2}" fill="url(#sun)"/>`);
  }
  const scene = look.flip ? `<g transform="translate(${WIDTH} 0) scale(-1 1)">${pieces.join('')}</g>` : pieces.join('');
  return floor === HEIGHT || PATTERNS.includes(look.art) ? scene : `${scene}<path d="M0 ${floor}H${WIDTH}V${HEIGHT}H0Z" fill="${vars['--wall']}"/>`; // a clip-path crashes the drawing tool
}

// Valluvar takes the room left under the kural, or on a tall picture under its label. A temple border is at the bottom
function placeValluvar(look, vars, top, foot) {
  const edge = HEIGHT * 0.045, bottom = HEIGHT - Math.max(edge * 1.9, TALL ? foot : 0);
  const size = Math.max(0, TALL ? Math.min(bottom - top, HEIGHT * 0.4, WIDTH * 0.78) : Math.min(bottom - top, HEIGHT * 0.54, WIDTH * 0.4)), scale = size / 480;
  const x = TALL ? WIDTH / 2 : look.flip ? WIDTH - MARGIN - size / 2 : MARGIN + size / 2;
  const [kolam, figure] = [...wallpapers.find(w => w.id === 'valluvar').draw().matchAll(/<svg class="(\w+)"[^>]*>([\s\S]*?)<\/svg>/g)]
    .map(([, className, content]) => `<g class="${className}">${content}</g>`);
  const teeth = Math.ceil(WIDTH / (edge * 0.93)), wide = WIDTH / teeth;
  const border = Array.from({ length: teeth }, (_, i) =>
    `M${i * wide} ${HEIGHT - edge + 1}L${(i + 0.5) * wide} ${HEIGHT - edge * 2}L${(i + 1) * wide} ${HEIGHT - edge + 1}Z`).join('');
  return (size < 60 ? '' : `<clipPath id="seat"><path d="M-240 -240H240V231H-240Z"/></clipPath><g class="art" transform="translate(${x} ${bottom - size / 2}) scale(${scale})">
      ${kolam.replace('class="sun"', `class="sun" ${look.alt ? 'transform="translate(0 -112) scale(.6)"' : 'clip-path="url(#seat)"'}`).replace('<path ', `<path style="stroke-width:${1.25 / scale}" `)}${figure}</g>`) + `
    <path d="${border}M0 ${HEIGHT - edge}H${WIDTH}V${HEIGHT}H0Z" fill="${vars['--field']}"/>
    <path d="M0 ${HEIGHT - edge * 0.64}H${WIDTH}" stroke="${vars['--sun']}" stroke-width="${edge * 0.12}"/>`;
}

/* ---------- The words ---------- */

const esc = (text) => String(text).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const document = (content, width, height) => `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${WIDTH} ${HEIGHT}" preserveAspectRatio="none">${content}</svg>`;

// The drawing tool leaves too little room after letters made of two shapes, such as வை, so each
// letter is put in its place from widths.json (made by scripts/preview-widths.js)
const letters = new Intl.Segmenter('ta', { granularity: 'grapheme' });
const lettersOf = (words) => Array.from(letters.segment(words.normalize('NFC')), ({ segment }) => {
  if (!(segment in widths)) throw new Error(`No width for “${segment}” in “${words}”`);
  return segment;
});
const lengthOf = (words, size) => lettersOf(words).reduce((sum, letter) => sum + widths[letter], 0) * size / UNITS;
// Words with a star are bigger, see runsOf in web/wallpapers.js
const isMixed = (words) => words.includes('*');
const widthOf = (words, size) => !isMixed(words) ? lengthOf(words, size)
  : runsOf(words).reduce((sum, { text, strong }, i) => sum + (i ? lengthOf(' ', size) : 0) + lengthOf(text, strong ? size * bigger : size), 0);
// How much higher than usual a row is
const heightOf = (words) => isMixed(words) ? bigger : 1;
// rim: a colour round the letters, which keeps line art clear of them
function textAt(words, x, y, size, fill, rim) {
  if (isMixed(words)) {
    let at = x;
    return runsOf(words).map(({ text, strong }) => {
      const own = strong ? size * bigger : size, run = textAt(text, at, y, own, fill, rim);
      at += lengthOf(text, own) + lengthOf(' ', size);
      return run;
    }).join('');
  }
  let at = x;
  const text = `<g font-size="${size}">${lettersOf(words).map(letter => {
    const text = letter === ' ' ? '' : `<text x="${at.toFixed(2)}" y="${y}">${esc(letter)}</text>`;
    at += widths[letter] * size / UNITS;
    return text;
  }).join('')}</g>`;
  return `${rim ? `<g fill="${rim}" stroke="${rim}" stroke-width="${size * 0.2}" stroke-linejoin="round">${text}</g>` : ''}<g fill="${fill}">${text}</g>`;
}

// The size at which the words are no wider than the page
const fitted = (words, size) => size * Math.min(1, (WIDTH - 2 * MARGIN) / widthOf(words, size));

// On a tall picture the lines wrap, so the letters can stay large. The rows of a line are about as long
// as each other, as text-wrap: balance makes them
function wrap(lines, size, widest = WIDTH - 2 * MARGIN) {
  const rowsOf = (line, width) => line.split(' ').reduce((rows, word) => {
    const longer = `${rows.at(-1)} ${word}`;
    if (rows.length && widthOf(longer, size) <= width) rows[rows.length - 1] = longer;
    else rows.push(word);
    return rows;
  }, []);
  return lines.map(line => {
    // Narrower, as long as that takes no more rows. The narrowest is tried first
    const usual = rowsOf(line, widest);
    for (let part = 0.3; part < 1; part += 0.03) {
      const rows = rowsOf(line, widest * part);
      if (rows.length === usual.length) return rows;
    }
    return usual;
  });
}

/* ---------- The title ---------- */

// The paal, iyal, adhikaram and number, in one row, or in two where that is too wide. Each row is a list
// of names, with a small flower between them
let titleRows = [];
const TITLE_LEADING = 1.45, DOT = 0.62, DOT_ROOM = 1.6; // the flower and its space, in letter heights
const widthOfRow = (names, size) => names.reduce((sum, name) => sum + widthOf(name, size), (names.length - 1) * DOT_ROOM * size);
const rowsOfTitle = (parts, room) => widthOfRow(parts.flat(), LABEL) <= room ? [parts.flat()] : parts;
const titleEnd = () => HEIGHT * 0.03 + LABEL * (2.05 + (titleRows.length - 1) * TITLE_LEADING);
// In the middle at the top, or from the place given
const titleAt = (fill, rim, { left, top = HEIGHT * 0.03, column = WIDTH - 2 * MARGIN } = {}) => titleRows.map((names, i) => {
  const size = LABEL * Math.min(1, column / widthOfRow(names, LABEL)), y = top + LABEL * (1 + i * TITLE_LEADING);
  let x = left ?? (WIDTH - widthOfRow(names, size)) / 2;
  return names.map((name, j) => {
    const dot = j ? `<g transform="translate(${x - (DOT_ROOM + DOT) / 2 * size} ${y - 0.68 * size}) scale(${DOT * size / 12})">${flowerDot.replace('currentColor', fill)}</g>` : '';
    const text = textAt(name, x, y, size, fill, rim);
    x += widthOf(name, size) + DOT_ROOM * size;
    return dot + text;
  }).join('');
}).join('');

/* ---------- The label, and the QR code with the small kural at the bottom ---------- */

// align: where narrower lines stand, 0 at the left to 1 at the right
function labelOf({ label, part }, column, vars) {
  const small = LABEL * 0.85;
  const rows = [...label.map(text => ({ text, size: LABEL })), ...(part ? [{ text: part, size: small }] : [])];
  const height = rows.reduce((sum, { size }) => sum + size * 1.5, 0);
  for (const row of rows) {
    row.size *= Math.min(1, column / widthOf(row.text, row.size));
    row.width = widthOf(row.text, row.size);
  }
  const wide = Math.max(0, ...rows.map(row => row.width));
  return {
    width: wide, height,
    at(x, y, align = 0) {
      let top = y;
      return rows.map(({ text, size, width }, i) => {
        const baseline = top + 1.02 * size;
        top += (part && i === rows.length - 1 ? small : LABEL) * 1.5;
        return textAt(text, x + align * (wide - width), baseline, size, vars['--field']);
      }).join('');
    }
  };
}

// The code opens link. It is always dark on light, or scanners would miss it
const NOTE = 0.72; // of the small kural's letters
const CORNER = 22, BESIDE = 15; // how far it is from the edges, and the space beside it
const DARK_WALLS = ['kumkum', 'night', 'peacock', 'emerald', 'granite']; // the same as in wallpaper.css
// The code at the bottom left, and the kural's two lines small beside it, each a list of { word, strong }. note: smaller, under them
function baseAt({ link, small, note }, bottom, vars, { tint }, grey, { left = CORNER, right = WIDTH - CORNER, ink: letters } = {}) {
  let code = '', words = '';
  if (link) {
    const { size, content } = qrPicture(link);
    const [tile, ink] = grey ? ['#fff', '#000'] : DARK_WALLS.includes(tint) ? [vars['--second'], vars['--wall']] : [vars['--wall'], vars['--first']];
    code = `<g transform="translate(${left} ${bottom - CODE}) scale(${CODE / size})">${content
      .replace('class="tile"', `fill="${tile}"`).replace('class="ink"', `fill="${ink}"`)}</g>`;
  }
  if (small) {
    const x = left + (link ? CODE + BESIDE : 0), lines = small.map(line => line.map(({ word }) => word).join(' '));
    const wide = Math.max(...lines.map(line => widthOf(line, 1)), note ? widthOf(note, NOTE) : 0);
    const size = Math.min(smallSize({ link, note }), (right - x) / wide), height = (note ? 4.2 : 3) * size;
    const top = bottom - (link ? Math.max(CODE, height) + height : 2 * height) / 2;
    words = small.map((line, i) => {
      let at = x;
      return line.map(({ word, strong }) => {
        const text = textAt(word, at, top + (1.02 + i * 1.5) * size, size, letters || vars[strong ? '--first' : '--field'], letters ? undefined : vars['--wall']);
        at += widthOf(`${word} `, size);
        return text;
      }).join('');
    }).join('') + (note ? textAt(note, x, top + 3.95 * size, NOTE * size, letters || vars['--field'], letters ? undefined : vars['--wall']) : '');
  }
  return words + code;
}
// The small kural is no higher than the code
const smallSize = ({ link, note }) => link ? Math.min(LABEL, CODE / (note ? 4.2 : 3)) : LABEL;
const baseHeight = ({ link, small, note }) => Math.max(link ? CODE : 0, small ? smallSize({ link, note }) * (note ? 4.2 : 3) : 0);

/* ---------- The explanation ---------- */

const LEADING = 1.5; // its rows, in letter heights
const explainedSize = () => PHONE ? 25 : 22;

// Rows no wider than the column
function explain({ text, by }, column, size) {
  const words = `${meaningOf(text)} (${by})`.split(/\s+/);
  const rows = [], space = widthOf(' ', size);
  let x = Infinity;
  for (const word of words) {
    const width = widthOf(word, size);
    if (x + width > column) {
      rows.push([]);
      x = 0;
    }
    rows.at(-1).push({ word, x });
    x += width + space;
  }
  const width = Math.max(...rows.map(row => row.at(-1).x + widthOf(row.at(-1).word, size)));
  return { rows, size, width, height: rows.length * size * LEADING };
}

// With a rim of the ground round the letters, which keeps line art clear of them
function explanationAt(text, x, y, vars, rim = vars['--wall']) {
  const { rows, size } = text;
  return rows.map((row, i) => row.map(({ word, x: at }) =>
    textAt(word, x + at, y + (i * LEADING + 1.05) * size, size, vars['--field'], rim)).join('')).join('');
}

// The lettering poster over its label
function poster(lines, labelIn, layout, vars, explanation, foot) {
  if (explanation) return explainedPoster(lines, labelIn, layout, vars, explanation, foot);
  const label = labelIn(WIDTH - 2 * MARGIN), top = titleEnd(), start = Math.min(HEIGHT * 0.96, HEIGHT - foot) - label.height;
  const room = { width: WIDTH * (TALL ? 0.88 : 0.7), height: start - top - LABEL };
  return board(lines, layout, vars, room, WIDTH / 2, top + room.height / 2) + label.at((WIDTH - label.width) / 2, start, 0.5);
}

function board(lines, layout, vars, room, x, y) {
  const { height, texts, art, turn, scale } = lettering(layout, lines, (words) => widthOf(words, 1), room);
  const colours = [vars['--first'], vars['--second']], pop = blend(vars['--bloom'], 80, vars['--first']);
  return `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${scale}) translate(-500 ${-height / 2})">
      <g class="poster" fill="none" stroke="${vars['--field']}" stroke-width="3">${art}</g>
      ${texts.map(({ text, size, x, y, line, chief, on }) => textAt(text, x, y + size * 0.97, size, on ? vars['--wall'] : chief ? pop : colours[line])).join('')}</g>`;
}

// With an explanation the poster is smaller: beside the label and the explanation, or above them
function explainedPoster(lines, labelIn, layout, vars, explanation, foot) {
  const top = titleEnd(), bottom = Math.min(HEIGHT * 0.95, HEIGHT - foot);
  const column = TALL ? WIDTH - 2 * MARGIN : WIDTH * 0.38, x = MARGIN;
  const label = labelIn(column), labelHeight = label.height && label.height + LABEL * 0.5;
  let size = explainedSize(), explained;
  do explained = explain(explanation, column, size); while (labelHeight + explained.height > (bottom - top) * (TALL ? 0.5 : 1) && (size *= 0.95) > 8);
  const text = labelHeight + explained.height, start = TALL ? bottom - text : (top + bottom - text) / 2;
  const room = TALL ? { width: WIDTH * 0.86, height: start - top - LABEL * 1.5 } : { width: WIDTH - x - column - MARGIN * 1.6, height: (bottom - top) * 0.92 };
  return board(lines, layout, vars, room, TALL ? WIDTH / 2 : WIDTH - MARGIN * 0.8 - room.width / 2, TALL ? top + room.height / 2 : (top + bottom) / 2) +
    explanationAt(explained, x, start + labelHeight, vars) +
    label.at(x, start);
}

// Greys are for e-ink: black on white, as in wallpaper.css, and nothing behind the words
const GREY = { '--wall': '#fff', '--first': '#000', '--second': '#555', '--field': '#000', '--line-art': '#555', '--figure': '#000', '--sun': '#fff' };

// explanation: { text, by }, under the label. title: at the top in the middle, in parts that can have a row each. lines: the large words, one or two lines. label: the small ones under them; words with a star are bigger than the others. part: smaller still, the paal and iyal.
// link, small, note: the QR code's address, the small kural and what it is, see baseAt. partial: only some words are large.
// seed: gives the look, of which art and tint can be set. width, height: in pixels
function drawSvg({ title, lines, label, part, partial, link, small, note, explanation, seed, art, tint, layout, place, grey, width, height }) {
  const isLink = !width;
  if (isLink) ({ width, height } = LINK);
  setPage(width, height, isLink);
  let look = lookOf(seed, { art, tint, layout, place });
  if (grey) look = onEink(look);
  // The pictures of a chapter and of the site have only the open wallpaper
  look.place = !title || label.length || part ? 'plain' : grey ? 'scene' : placeIn(look, width, height);
  const base = baseHeight({ link, small, note });
  if (base) look.flip = ['lotus', 'valluvar'].includes(look.art); // the art stands at the right, clear of the code
  look.explained = !!(explanation || partial); // the art is smaller then
  titleRows = title ? rowsOfTitle(title, look.art === 'letters' ? WIDTH * 0.72 : WIDTH - 2 * MARGIN) : []; // a flower is in the corner there
  const vars = {
    ...Object.fromEntries(rules().find(r => r.selector === `[data-tint="${look.tint}"]`).values),
    '--green-edge': rules().find(r => r.selector === '.wall' && r.values[0][0] === '--green-edge').values[0][1],
    ...(grey && GREY)
  };
  const wall = vars['--wall'];
  if (look.place === 'scene') {
    const placed = drawPlaced({ title, lines, partial, link, small, note, explanation, seed, grey }, look, vars);
    if (placed) return document(placed, width, height);
  }

  const INDENT = 1.6; // of the second line, in letter heights
  let block = Math.max(...lines.map((line, i) => widthOf(line, 60) + i * INDENT * 60));
  // A few words are larger than a whole kural
  const most = partial ? (lines.length === 1 ? Math.min(HEIGHT * 0.2, WIDTH * 0.1) : Math.min(HEIGHT * 0.13, WIDTH * 0.07)) / 60 : lines.length === 1 ? 1.6 : 1;
  let size = 60 * Math.min(most, (WIDTH - 2 * MARGIN) / block);
  // Each line in one row. y is the top of a row
  let rows, verseHeight;
  const setRows = () => {
    verseHeight = 0;
    rows = lines.map((text, i) => {
      const y = verseHeight;
      verseHeight += 1.5 * size * heightOf(text);
      return { text, x: i * INDENT * size, y, i };
    });
  };
  setRows();
  const centred = ['mandala', 'kumkum'].includes(look.art);
  let gap = HEIGHT * { lotus: 0.08, valluvar: 0.05 }[look.art] || HEIGHT * 0.04;
  const clear = title ? titleEnd() : 0;
  const valluvar = look.art === 'valluvar';
  const highest = !TALL && !valluvar ? clear + HEIGHT * 0.02 : Math.max(clear, valluvar && (LONG || !TALL) ? HEIGHT * 0.12 : length(styleOf([], look)['padding-top'] ?? '9cqh'));
  // The text ends above the code. On a tall picture the art stands between them
  const raised = valluvar ? HEIGHT * 0.09 + 10 : CORNER + stripHeight(look); // the code over the bottom
  const foot = base && base + raised + 12;
  const usual = HEIGHT * (TALL && valluvar ? 0.7 : PHONE ? LONG ? 0.82 : 0.92 : explanation ? 0.92 : centred ? 0.8 : 0.6);
  const lowest = TALL && !valluvar && !label.length ? HEIGHT - (foot || HEIGHT * 0.05) : LONG || TALL && valluvar ? usual - foot : Math.min(usual, HEIGHT - foot);
  const column = TALL ? WIDTH - 2 * MARGIN : WIDTH * (centred ? 0.64 : valluvar ? 0.46 : 0.58);
  const labelIn = (width) => labelOf({ label, part }, width, vars);
  const sign = labelIn(TALL || explanation && !centred ? column : WIDTH * 0.86), labelHeight = sign.height, across = sign.width;
  const lead = labelHeight && LABEL * 0.8; // over the explanation
  // The explanation shrinks with the kural until there is room for both
  let explained, below = 0; // its height, with the space above it
  const explainAt = (scale) => {
    if (!explanation) return;
    explained = explain(explanation, column, explainedSize() * Math.max(PHONE ? 0.72 : 0.6, scale));
    below = explained.height + lead;
  };
  if (TALL) {
    const largest = partial ? Math.min(WIDTH * 0.16, HEIGHT * (valluvar ? 0.07 : 0.09)) : !PHONE ? Math.min(WIDTH * 0.095, HEIGHT * 0.06)
      : valluvar ? Math.min(WIDTH * 0.105, HEIGHT * 0.062) : Math.min(WIDTH * 0.12, HEIGHT * 0.07);
    const room = lowest - highest - gap - labelHeight;
    for (size = largest; ; size *= 0.95) {
      explainAt(size / largest);
      let wrapped = wrap(lines, size);
      // Letters a little smaller where that saves a line of the kural from a third row
      for (const usual = size; size > usual * 0.7 && wrapped.some(line => line.length > 2);) wrapped = wrap(lines, size *= 0.96);
      verseHeight = 0;
      rows = wrapped.flatMap((parts, i) => parts.map((text, j) => {
        const y = verseHeight + (i && !j ? 0.35 * size : 0);
        verseHeight = y + 1.4 * size * heightOf(text);
        return { text, x: 0, y, i };
      }));
      block = Math.max(across, ...rows.map(({ text }) => widthOf(text, size))) * 60 / size;
      if (size < 12 || (verseHeight + below <= room && rows.every(({ text }) => widthOf(text, size) <= WIDTH - 2 * MARGIN))) break;
    }
  } else if (explanation) {
    const largest = size;
    for (; ; size *= 0.95) {
      explainAt(size / largest);
      setRows();
      if (size < 12 || highest + verseHeight + gap + labelHeight + below <= Math.min(HEIGHT * 0.95, HEIGHT - foot)) break;
    }
  }
  const total = verseHeight + gap + labelHeight + below;
  let top = TALL && !valluvar && !label.length ? Math.max(clear, (clear + lowest - total) / 2) : PHONE && !valluvar ? Math.max(highest, (highest + lowest - total) / 2) : centred ? Math.max(explanation ? highest : clear, (HEIGHT + clear - total) / 2) : highest;
  // On a wide picture the space is shared: above the kural, under it, and under the explanation
  if (!TALL) {
    const space = Math.min(HEIGHT * 0.95, HEIGHT - foot) - (valluvar ? highest : clear) - (total - gap);
    gap = Math.max(HEIGHT * 0.02, space / (valluvar ? 2 : 3));
    if (!valluvar) top = clear + gap;
  }
  const start = centred && !(TALL && explanation) && !PHONE ? (WIDTH - block * size / 60) / 2 : MARGIN;
  // The label stands on the side the flowers or Valluvar leave free
  const atEnd = ['lotus', 'valluvar'].includes(look.art) !== look.flip;
  const side = TALL ? MARGIN : centred ? (WIDTH - column) / 2 : atEnd ? WIDTH - MARGIN - column : MARGIN; // of the explanation
  const baseline = 0.68 * 1.5;

  const labelTop = top + verseHeight + gap;
  const labelLeft = TALL ? start : explained && !centred ? side : centred ? (WIDTH - sign.width) / 2 : atEnd ? WIDTH - MARGIN - sign.width : MARGIN;
  const words = look.art === 'letters' ? poster(lines, labelIn, look.layout, vars, explanation, foot) : rows.map(({ text, x, y, i }) =>
    textAt(text, start + x, top + y + baseline * size * heightOf(text), size, vars[i ? '--second' : '--first'])).join('') +
    (explained ? explanationAt(explained, side, top + verseHeight + gap + labelHeight + lead, vars) : '') +
    sign.at(labelLeft, labelTop, TALL || (explained && !centred) ? 0 : centred ? 0.5 : atEnd ? 1 : 0);

  // The mandala hangs from the top there, so a patch of the ground keeps the title clear
  const patch = look.art === 'kumkum' && !look.alt ? `<radialGradient id="patch"><stop offset=".6" stop-color="${wall}"/><stop offset="1" stop-color="${wall}" stop-opacity="0"/></radialGradient>
    <ellipse cx="${WIDTH / 2}" cy="${HEIGHT * 0.03 + LABEL * (0.7 + (titleRows.length - 1) * 0.7)}" rx="${Math.max(170, 0.62 * Math.max(...titleRows.map(row => widthOfRow(row, LABEL))))}" ry="${36 * titleRows.length}" fill="url(#patch)"/>` : '';
  const heading = title && patch + titleAt(vars['--field']);
  const shade = vars['--shade'] || vars['--line-art'];
  const ground = look.art === 'kumkum'
    ? `<radialGradient id="ground" gradientUnits="userSpaceOnUse" cx="${WIDTH / 2}" cy="${HEIGHT / 2}" r="${Math.hypot(WIDTH, HEIGHT) / 2}"><stop stop-color="${blend(wall, 92, '#fff')}"/><stop offset=".95" stop-color="${blend(wall, 80, shade)}"/></radialGradient>
       <rect width="100%" height="100%" fill="url(#ground)"/>`
    : `<rect width="100%" height="100%" fill="${wall}"/>`;
  const scene = grey ? '' : valluvar ? placeValluvar(look, vars, top + verseHeight + (TALL ? gap + labelHeight + below : 0), foot) : placeArt(look, vars, foot, seed);
  const marks = baseAt({ link, small, note }, HEIGHT - raised, vars, look, grey);
  return document(`<style>${paintRules(vars)}</style>${ground}
    <g class="wall" data-bg="${look.art}"${look.alt ? ' data-alt=""' : ''}>${scene}</g>${title ? heading : ''}${words}${marks}`, width, height);
}

// A scene, as fitPlaced in web/app.js has it. Nothing where there is too much text for one
function drawPlaced({ title, lines, partial, link, small, note, explanation, seed, grey }, look, vars) {
  const side = !TALL, left = Math.max(WIDTH * 0.055, 18), column = WIDTH - 2 * left, top = HEIGHT * 0.046;
  titleRows = rowsOfTitle(title, column);
  const start = top + LABEL * (1.45 + (titleRows.length - 1) * TITLE_LEADING);
  const base = baseHeight({ link, small, note }), edge = 630 * 0.026;
  const floor = HEIGHT - (base ? base + 2 * edge : HEIGHT * 0.05);
  const largest = partial ? side ? Math.min(WIDTH * 0.08, HEIGHT * 0.15) : Math.min(WIDTH * 0.16, HEIGHT * 0.09)
    : side ? Math.min(WIDTH * 0.056, HEIGHT * 0.11) : Math.min(WIDTH * 0.115, HEIGHT * 0.07);
  const LEAD = 1.35, BETWEEN = 0.12; // rows, and the space between the two lines

  let size, rows, explained, kural, second, space;
  for (let fit = 1; !space; fit -= 0.05) {
    if (fit < 0.5) return;
    size = largest * fit;
    let parts = lines.map(line => [line]);
    if (!side) {
      parts = wrap(lines, size, column);
      // Letters a little smaller where that saves a line of the kural from a third row
      for (const usual = size; size > usual * 0.7 && parts.some(line => line.length > 2);) parts = wrap(lines, size *= 0.96, column);
    }
    size *= Math.min(1, column / Math.max(...parts.flat().map(text => widthOf(text, size))));
    kural = 0;
    rows = parts.flatMap((texts, i) => {
      if (i) kural += BETWEEN * size;
      if (i === lines.length - 1) second = kural;
      return texts.map((text) => {
        const y = kural;
        kural += LEAD * size * heightOf(text);
        return { text, y, i };
      });
    });
    if (explanation) explained = explain(explanation, side ? Math.min(column, WIDTH * 0.5) : column, explainedSize() * Math.max(PHONE ? 0.72 : 0.6, fit));
    space = spaced(floor - start, kural, explained ? explained.height : 0, HEIGHT);
  }

  const from = start + space.edge, verseEnd = from + kural;
  const tall = side ? Math.min(floor - verseEnd - HEIGHT * 0.02, HEIGHT * 0.66) : Math.min(HEIGHT * 0.36, floor - verseEnd - HEIGHT * 0.01);
  const beside = side && lines.length > 1 && {
    taller: Math.min(floor - from - second - HEIGHT * 0.02, HEIGHT * 0.66), reach: left + Math.max(...rows.filter(({ i }) => i).map(({ text }) => widthOf(text, size)))
  };
  const ground = vars['--wall'], dark = DARK_WALLS.includes(look.tint);
  const paint = { ...vars, '--band': resolve('var(--figure, var(--field))', vars), '--band-edge': vars['--sun'] };
  const pale = { ...paint, ...Object.fromEntries(faded.filter(name => vars[name]).map(name => [name, blend(resolve(vars[name], vars), 36, ground)])) };
  return `<style>${picturesOf(look.art).length ? paintRules(paint) : `${paintRules(pale)}.picture.picture{fill:${vars['--second']}${grey ? ';fill-opacity:1' : ''}}`}</style><rect width="100%" height="100%" fill="${ground}"/>
    <g class="wall" data-bg="${look.art}"${look.alt ? ' data-alt=""' : ''}>${placedArt(look, seed, { width: WIDTH, height: HEIGHT, floor, low: space.edge - HEIGHT * 0.015, tall, ...beside, head: top, above: start, verse: from, left })}</g>
    ${titleAt(vars['--field'], undefined, { left, top, column })}
    ${rows.map(({ text, y, i }) => textAt(text, left, from + y + 0.95 * size * heightOf(text), size, vars[i ? '--second' : '--first'])).join('')}
    ${explained ? explanationAt(explained, left, verseEnd + space.between, vars, null) : ''}
    ${baseAt({ link, small, note }, HEIGHT - edge, vars, look, false, { left, right: left + column, ink: !look.band ? vars['--field'] : dark ? vars['--second'] : ground })}`;
}

async function drawPicture(subject) {
  const picture = await renderAsync(drawSvg(subject), { font });
  const png = await encodePng(picture.pixels, picture.width, picture.height, subject.grey && 16);
  return Buffer.from(await png.arrayBuffer());
}

module.exports = { drawPicture, explain, drawSvg, LINK, tints, sizes, kuralOn, layouts, places, placesOf, allPictures, arts: wallpapers.map(w => w.id) };
