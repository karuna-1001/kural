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
let WIDTH, HEIGHT, TALL, MARGIN, LABEL;
function setPage(width, height) {
  const unit = Math.min(width, height) / 630;
  WIDTH = width / unit;
  HEIGHT = height / unit;
  TALL = height >= width;
  MARGIN = WIDTH * 0.07; // 7cqw
  LABEL = TALL ? 28 : 34;
}
const UNITS = 2000; // of widths.json, to the height of a letter
const web = (name) => fs.readFileSync(path.join(__dirname, '../../web', name), 'utf8');
// Anek Tamil at 85% width and weight 700, as the kurals have on the website
const font = {
  fontFiles: [path.join(__dirname, 'AnekTamil-Bold.ttf')], loadSystemFonts: false, defaultFontFamily: 'Anek Tamil Medium'
};

// These are browser modules without imports, so they run here once their exports are plain
const { wallpapers, mix, lettering, tints, sizes, kuralOn } = new Function(
  `${web('wallpapers.js').replace(/^export /gm, '')}\nreturn { wallpapers, mix, lettering, tints, sizes, kuralOn };`)();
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
      .filter(s => !/::|:not|detailed|decade|long|tiny|data-(grey|font|paal|flip)/.test(s))
      .map(selector => ({ selector, values, weight: (selector.match(/[.[]/g) || []).length }));
  });
const wideRules = parse(css.replace(/^@container[^{]*\{[\s\S]*?^\}/gm, '').split('\n:is([data-grey')[0]);
const tallRules = [...wideRules, ...parse(css.match(/^@container \(max-aspect-ratio: 1\/1\) \{([\s\S]*?)^\}/m)[1])];
const rules = () => TALL ? tallRules : wideRules;

// What the rules say about an element, given its classes and the wall's art and arrangement
function styleOf(classes, { art, alt }) {
  const onWall = (part) => part.replace(/\.(wall|scene|stage)/g, '')
    .replace(`[data-bg="${art}"]`, '').replace('[data-alt]', alt ? '' : '!') === '';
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

const PAINT = /^(fill|stroke|stroke-(width|linecap|linejoin|dasharray)|opacity|stop-color)$/;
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

// Puts each <svg> of the art where the stylesheet has it
function placeArt(look, vars) {
  const html = wallpapers.find(w => w.id === look.art).draw();
  const pieces = [...html.matchAll(/<svg class="([^"]+)" viewBox="([^"]+)"[^>]*>([\s\S]*?)<\/svg>/g)].map(([, className, viewBox, content]) => {
    const style = styleOf(className.split(' '), look);
    if (style.display === 'none') return '';
    const [minX, minY, w, h] = viewBox.split(' ').map(Number);
    let left, top, width, height;
    if (style['--size']) {
      width = height = length(style['--size']);
      left = length(style.left, WIDTH) - width / 2;
      top = length(style.top, HEIGHT) - height / 2;
    } else {
      width = length(style.width, WIDTH);
      height = length(style.height, HEIGHT) ?? width * h / w;
      width ??= height * w / h;
      const inset = length(style.inset);
      left = length(style.left, WIDTH) ?? inset ?? WIDTH - width - length(style.right, WIDTH);
      top = length(style.top, HEIGHT) ?? inset ?? HEIGHT - height - length(style.bottom, HEIGHT);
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
    const top = length(style.top) ?? HEIGHT - width - length(style.bottom);
    pieces.unshift(`<linearGradient id="sun" x1=".3" x2=".7" y2="1"><stop stop-color="${blend(vars['--sun'], 70, '#fff')}"/><stop offset="1" stop-color="${vars['--sun']}"/></linearGradient>
      <circle cx="${left + width / 2}" cy="${top + width / 2}" r="${width / 2}" fill="url(#sun)"/>`);
  }
  return look.flip ? `<g transform="translate(${WIDTH} 0) scale(-1 1)">${pieces.join('')}</g>` : pieces.join('');
}

// Valluvar takes the room left under the kural, or on a tall picture under its label, on a temple border
function placeValluvar(look, vars, top) {
  const edge = HEIGHT * 0.045, bottom = HEIGHT - edge * 1.9;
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
const widthOf = (words, size) => lettersOf(words).reduce((sum, letter) => sum + widths[letter], 0) * size / UNITS;
// rim: a colour round the letters, which keeps line art clear of them
function textAt(words, x, y, size, fill, rim) {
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

// On a tall picture the lines wrap, so the letters can stay large
function wrap(lines, size) {
  return lines.map(line => line.split(' ').reduce((rows, word) => {
    const longer = `${rows.at(-1)} ${word}`;
    if (rows.length && widthOf(longer, size) <= WIDTH - 2 * MARGIN) rows[rows.length - 1] = longer;
    else rows.push(word);
    return rows;
  }, []));
}

// The lettering poster over its label
function poster(lines, label, layout, vars) {
  const room = TALL ? { width: WIDTH * 0.88, height: HEIGHT * 0.7 } : { width: WIDTH * 0.7, height: HEIGHT * 0.74 };
  const footer = TALL ? label : [label.join('   ')];
  const { height, texts, art, turn, scale } = lettering(layout, lines, (words) => widthOf(words, 1), room);
  const colours = [vars['--first'], vars['--second']], pop = blend(vars['--bloom'], 80, vars['--first']);
  const middle = HEIGHT * (TALL ? 0.46 : 0.5), step = LABEL * 1.35;
  return `<g transform="translate(${WIDTH / 2} ${middle}) rotate(${turn}) scale(${scale}) translate(-500 ${-height / 2})">
      <g class="poster" fill="none" stroke="${vars['--field']}" stroke-width="3">${art}</g>
      ${texts.map(({ text, size, x, y, line, chief }) => textAt(text, x, y + size * 0.97, size, chief ? pop : colours[line])).join('')}</g>
    ${footer.map((line, i) => {
      const size = fitted(line, LABEL * 0.8);
      return textAt(line, (WIDTH - widthOf(line, size)) / 2, HEIGHT * 0.94 - (footer.length - 1 - i) * step, size, vars['--field']);
    }).join('')}`;
}

// In greys the art has shades an e-ink screen shows well, as [data-grey="16"] in wallpaper.css
const GREY = { '--wall': '#fff', '--first': '#000', '--second': '#444', '--field': '#000', '--line-art': '#777', '--bloom': '#666', '--green': '#666', '--green-edge': '#000',
  '--sun': '#bbb', '--wash': '#ddd', '--mist': '#777', '--figure': '#000', '--skin': '#fff', '--cloth': '#fff', '--leaf': '#fff', '--shade': '#fff' };
const DARK_GREY = { ...GREY, '--wall': '#000', '--first': '#fff', '--second': '#bbb', '--field': '#fff', '--line-art': '#999', '--bloom': '#bbb', '--wash': '#000', '--shade': '#000' };
const canBeDark = ({ art, tint }) => ['kumkum', 'night'].includes(tint) && ['mandala', 'kumkum', 'sandal', 'kolam', 'letters'].includes(art);

// title: at the top in the middle. lines: the large words, one or two lines. label: the small ones under them. part: smaller still, the paal and iyal.
// seed: gives the look, of which art and tint can be set. width, height: in pixels
function drawSvg({ title, lines, label, part, seed, art, tint, grey, width = LINK.width, height = LINK.height }) {
  setPage(width, height);
  const look = mix(seed);
  if (art) look.art = art;
  if (tint) look.tint = tint;
  const vars = {
    ...Object.fromEntries(rules().find(r => r.selector === `[data-tint="${look.tint}"]`).values),
    '--green-edge': rules().find(r => r.selector === '.wall' && r.values[0][0] === '--green-edge').values[0][1],
    ...(grey && (canBeDark(look) ? DARK_GREY : GREY))
  };
  const wall = vars['--wall'];

  const INDENT = 1.6; // of the second line, in letter heights
  let block = Math.max(...lines.map((line, i) => widthOf(line, 60) + i * INDENT * 60));
  let size = 60 * Math.min(lines.length === 1 ? 1.6 : 1, (WIDTH - 2 * MARGIN) / block);
  let rows = lines.map((text, i) => ({ text, x: i * INDENT * size, y: i * 1.5 * size, i }));
  let verseHeight = lines.length * size * 1.5;
  const centred = ['mandala', 'kumkum'].includes(look.art);
  const PART = LABEL * 0.85, labelHeight = label.length * LABEL * 1.5 + (part ? PART * 1.5 : 0);
  const gap = HEIGHT * { lotus: 0.08, valluvar: 0.05 }[look.art] || HEIGHT * 0.04;
  const clear = title ? TALL ? HEIGHT * 0.03 + LABEL * 1.9 : HEIGHT * 0.14 : 0; // where the title ends
  const across = Math.max(0, ...label.map(line => widthOf(line, fitted(line, LABEL))));
  if (TALL) {
    const highest = Math.max(clear, length(styleOf([], look)['padding-top'] ?? '9cqh'));
    const room = HEIGHT * (centred ? 0.8 : 0.6) - highest - gap - labelHeight; // the art has the rest
    for (size = Math.min(WIDTH * 0.095, HEIGHT * 0.06); ; size *= 0.95) {
      const wrapped = wrap(lines, size);
      let y = 0;
      rows = wrapped.flatMap((parts, i) => parts.map((text, j) => {
        y += j ? 1.4 * size : i ? 1.75 * size : 0;
        return { text, x: 0, y, i };
      }));
      verseHeight = y + 1.4 * size;
      block = Math.max(across, ...rows.map(({ text }) => widthOf(text, size))) * 60 / size;
      if (size < 12 || (verseHeight <= room && rows.every(({ text }) => widthOf(text, size) <= WIDTH - 2 * MARGIN))) break;
    }
  }
  const top = centred ? (HEIGHT + clear - verseHeight - gap - labelHeight) / 2
    : Math.max(clear, length(styleOf([], look)['padding-top'] ?? '9cqh'));
  const start = centred ? (WIDTH - block * size / 60) / 2 : MARGIN;
  // The label stands on the side the flowers or Valluvar leave free
  const atEnd = ['lotus', 'valluvar'].includes(look.art) !== look.flip;
  const baseline = 0.68 * 1.5;

  const words = look.art === 'letters' ? poster(lines, part ? [...label, part] : label, look.layout, vars) : rows.map(({ text, x, y, i }) =>
    textAt(text, start + x, top + y + baseline * size, size, vars[i ? '--second' : '--first'], grey && wall)).join('') +
    (part ? [...label, part] : label).map((line, i) => {
      const size = fitted(line, i < label.length ? LABEL : PART), width = widthOf(line, size);
      const x = TALL ? start : centred ? (WIDTH - width) / 2 : atEnd ? WIDTH - MARGIN - width : MARGIN;
      return textAt(line, x, top + verseHeight + gap + i * 1.5 * LABEL + baseline * size, size, vars['--field'], grey && wall);
    }).join('');

  // The mandala hangs from the top there, so a patch of the ground keeps the title clear
  const patch = look.art === 'kumkum' && !look.alt ? `<radialGradient id="patch"><stop offset=".6" stop-color="${wall}"/><stop offset="1" stop-color="${wall}" stop-opacity="0"/></radialGradient>
    <ellipse cx="${WIDTH / 2}" cy="${HEIGHT * 0.03 + LABEL * 0.7}" rx="170" ry="36" fill="url(#patch)"/>` : '';
  const heading = title && patch + textAt(title, (WIDTH - widthOf(title, LABEL)) / 2, HEIGHT * 0.03 + LABEL, LABEL, vars['--field'], grey && wall);
  const shade = vars['--shade'] || vars['--line-art'];
  const ground = look.art === 'kumkum' && !grey
    ? `<radialGradient id="ground" gradientUnits="userSpaceOnUse" cx="${WIDTH / 2}" cy="${HEIGHT / 2}" r="${Math.hypot(WIDTH, HEIGHT) / 2}"><stop stop-color="${blend(wall, 92, '#fff')}"/><stop offset=".95" stop-color="${blend(wall, 80, shade)}"/></radialGradient>
       <rect width="100%" height="100%" fill="url(#ground)"/>`
    : `<rect width="100%" height="100%" fill="${wall}"/>`;
  const scene = look.art === 'valluvar' ? placeValluvar(look, vars, top + verseHeight + (TALL ? gap + labelHeight : 0)) : placeArt(look, vars);
  return document(`<style>${paintRules(vars)}</style>${ground}
    <g class="wall" data-bg="${look.art}"${look.alt ? ' data-alt=""' : ''}>${scene}</g>${title ? heading : ''}${words}`, width, height);
}

async function drawPicture(subject) {
  const picture = await renderAsync(drawSvg(subject), { font });
  const png = await encodePng(picture.pixels, picture.width, picture.height, subject.grey && 16);
  return Buffer.from(await png.arrayBuffer());
}

module.exports = { drawPicture, drawSvg, LINK, tints, sizes, kuralOn, arts: wallpapers.map(w => w.id) };
