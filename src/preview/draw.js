// Draws the picture shown when a link is shared. WhatsApp and others do not run the website, so
// the server draws the same wallpaper: the art and its mix come from web/wallpapers.js, the
// colours and places from web/wallpaper.css
const fs = require('fs');
const path = require('path');
const { renderAsync } = require('@resvg/resvg-js');
const widths = require('./widths.json');

const WIDTH = 1200, HEIGHT = 630;
const MARGIN = 84; // 7cqw
const LABEL = 34;
const UNITS = 2000; // of widths.json, to the height of a letter
const web = (name) => fs.readFileSync(path.join(__dirname, '../../web', name), 'utf8');
// Anek Tamil at 85% width and weight 700, as the kurals have on the website
const font = {
  fontFiles: [path.join(__dirname, 'AnekTamil-Bold.ttf')], loadSystemFonts: false, defaultFontFamily: 'Anek Tamil Medium'
};

// wallpapers.js is a browser module without imports, so it runs here once its exports are plain
const { wallpapers, mix, lettering } = new Function(
  `${web('wallpapers.js').replace(/^export /gm, '')}\nreturn { wallpapers, mix, lettering };`)();

/* ---------- The part of wallpaper.css that applies to a wide picture of one kural ---------- */

// Selectors with :is() are written out one by one, as the drawing tool does not know it
function expand(selector) {
  const found = selector.match(/^(.*?):is\(([^)]*)\)(.*)$/);
  return found ? found[2].split(',').flatMap(choice => expand(found[1] + choice.trim() + found[3])) : [selector];
}
const splitSelectors = (text) => text.split(/,(?![^(]*\))/).flatMap(s => expand(s.trim()));

const rules = web('wallpaper.css')
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/^@container[^{]*\{[\s\S]*?^\}/gm, '')
  .split('\n:is([data-grey')[0]
  .match(/[^{}]+\{[^{}]*\}/g)
  .flatMap(rule => {
    const [, selectors, body] = rule.match(/([^{}]+)\{([^{}]*)\}/);
    const values = body.split(/;(?![^(]*\))/).map(d => d.match(/^\s*([\w-]+)\s*:\s*([\s\S]+?)\s*$/)).filter(Boolean)
      .map(([, name, value]) => [name, value]);
    return splitSelectors(selectors)
      .filter(s => !/::|:not|detailed|decade|long|tiny|data-(grey|font|paal|flip)/.test(s))
      .map(selector => ({ selector, values, weight: (selector.match(/[.[]/g) || []).length }));
  });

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
  return Object.fromEntries(rules.filter(fits).sort((a, b) => a.weight - b.weight).flatMap(r => r.values));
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
  .replace(/([\d.]+)%/g, (_, n) => n * base / 100).replace(/min\(/g, 'Math.min(')}`)();

const PAINT = /^(fill|stroke|stroke-(width|linecap|linejoin|dasharray)|opacity|stop-color)$/;
// The drawing tool crashes the whole server on a shape with opacity that lies outside the picture.
// Only a whole piece of art, which never does, keeps opacity; for its parts the paint is see-through
const isPiece = (selector) => /^(\.wall)?(\[[^\]]+\])* ?(\.[\w-]+)+$/.test(selector);
const paintRules = (vars) => rules.map(({ selector, values }) => {
  const paint = values.filter(([name]) => PAINT.test(name)).flatMap(([name, value]) =>
    name === 'opacity' && !isPiece(selector) ? [['fill-opacity', value], ['stroke-opacity', value]] : [[name, value]]);
  return paint.length ? `${selector}{${paint.map(([name, value]) => `${name}:${resolve(value, vars)}`).join(';')}}` : '';
}).join('');

/* ---------- The art ---------- */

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
    return `<g class="${className}" transform="translate(${x} ${y}) scale(${scale})">${content}</g>`;
  });
  if (look.art === 'pond') {
    const style = styleOf(['sun'], look), width = length(style.width);
    const left = length(style.left) ?? WIDTH - width - length(style.right);
    pieces.unshift(`<linearGradient id="sun" x1=".3" x2=".7" y2="1"><stop stop-color="${blend(vars['--sun'], 70, '#fff')}"/><stop offset="1" stop-color="${vars['--sun']}"/></linearGradient>
      <circle cx="${left + width / 2}" cy="${length(style.top) + width / 2}" r="${width / 2}" fill="url(#sun)"/>`);
  }
  return look.flip ? `<g transform="translate(${WIDTH} 0) scale(-1 1)">${pieces.join('')}</g>` : pieces.join('');
}

// Valluvar takes the room left under the kural, on a temple border
function placeValluvar(look, vars, top) {
  const edge = HEIGHT * 0.045, bottom = HEIGHT - edge * 1.9;
  const size = Math.min(bottom - top, HEIGHT * 0.54), scale = size / 480;
  const x = look.flip ? WIDTH - MARGIN - size / 2 : MARGIN + size / 2;
  const [kolam, figure] = [...wallpapers.find(w => w.id === 'valluvar').draw().matchAll(/<svg class="(\w+)"[^>]*>([\s\S]*?)<\/svg>/g)]
    .map(([, className, content]) => `<g class="${className}">${content}</g>`);
  const teeth = Math.ceil(WIDTH / (edge * 0.93)), wide = WIDTH / teeth;
  const border = Array.from({ length: teeth }, (_, i) =>
    `M${i * wide} ${HEIGHT - edge + 1}L${(i + 0.5) * wide} ${HEIGHT - edge * 2}L${(i + 1) * wide} ${HEIGHT - edge + 1}Z`).join('');
  return `<clipPath id="seat"><path d="M-240 -240H240V231H-240Z"/></clipPath><g class="art" transform="translate(${x} ${bottom - size / 2}) scale(${scale})">
      ${kolam.replace('class="sun"', `class="sun" ${look.alt ? 'transform="translate(0 -112) scale(.6)"' : 'clip-path="url(#seat)"'}`).replace('<path ', `<path style="stroke-width:${1.25 / scale}" `)}${figure}</g>
    <path d="${border}M0 ${HEIGHT - edge}H${WIDTH}V${HEIGHT}H0Z" fill="${vars['--field']}"/>
    <path d="M0 ${HEIGHT - edge * 0.64}H${WIDTH}" stroke="${vars['--sun']}" stroke-width="${edge * 0.12}"/>`;
}

/* ---------- The words ---------- */

const esc = (text) => String(text).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const document = (content) => `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}">${content}</svg>`;

// The drawing tool leaves too little room after letters made of two shapes, such as வை, so each
// letter is put in its place from widths.json (made by scripts/preview-widths.js)
const letters = new Intl.Segmenter('ta', { granularity: 'grapheme' });
const lettersOf = (words) => Array.from(letters.segment(words.normalize('NFC')), ({ segment }) => {
  if (!(segment in widths)) throw new Error(`No width for “${segment}” in “${words}”`);
  return segment;
});
const widthOf = (words, size) => lettersOf(words).reduce((sum, letter) => sum + widths[letter], 0) * size / UNITS;
function textAt(words, x, y, size, fill) {
  let at = x;
  return `<g fill="${fill}" font-size="${size}">${lettersOf(words).map(letter => {
    const text = letter === ' ' ? '' : `<text x="${at.toFixed(2)}" y="${y}">${esc(letter)}</text>`;
    at += widths[letter] * size / UNITS;
    return text;
  }).join('')}</g>`;
}

// The lettering poster over its label
function poster(lines, label, layout, vars) {
  const room = { width: WIDTH * 0.7, height: HEIGHT * 0.74 }, footer = label.join('   ');
  const { height, texts, art, turn, scale } = lettering(layout, lines, (words) => widthOf(words, 1), room);
  const colours = [vars['--first'], vars['--second'], blend(vars['--bloom'], 80, vars['--first'])];
  const middle = HEIGHT * 0.5;
  return `<g transform="translate(${WIDTH / 2} ${middle}) rotate(${turn}) scale(${scale}) translate(-500 ${-height / 2})">
      <g class="poster" fill="none" stroke="${vars['--field']}" stroke-width="3">${art}</g>
      ${texts.map(({ text, size, x, y, i, chief }) => textAt(text, x, y + size * 0.97, size, colours[chief ? 2 : i % 3])).join('')}</g>
    ${textAt(footer, (WIDTH - widthOf(footer, LABEL * 0.8)) / 2, HEIGHT * 0.94, LABEL * 0.8, vars['--field'])}`;
}

// title: at the top in the middle. lines: the large words, one or two lines. label: the small ones under them. part: smaller still, the paal and iyal
function drawSvg({ title, lines, label, part, seed }) {
  const look = mix(seed);
  const vars = {
    ...Object.fromEntries(rules.find(r => r.selector === `[data-tint="${look.tint}"]`).values),
    '--green-edge': rules.find(r => r.selector === '.wall' && r.values[0][0] === '--green-edge').values[0][1]
  };
  const wall = vars['--wall'];

  const INDENT = 1.6; // of the second line, in letter heights
  const block = Math.max(...lines.map((line, i) => widthOf(line, 60) + i * INDENT * 60));
  const size = 60 * Math.min(lines.length === 1 ? 1.6 : 1, (WIDTH - 2 * MARGIN) / block);
  const centred = ['mandala', 'kumkum'].includes(look.art);
  const verseHeight = lines.length * size * 1.5, PART = LABEL * 0.85, labelHeight = label.length * LABEL * 1.5 + (part ? PART * 1.5 : 0);
  const gap = HEIGHT * { lotus: 0.08, valluvar: 0.05 }[look.art] || HEIGHT * 0.04;
  const clear = title ? HEIGHT * 0.14 : 0; // where the title ends
  const top = centred ? (HEIGHT + clear - verseHeight - gap - labelHeight) / 2
    : Math.max(clear, length(styleOf([], look)['padding-top'] ?? '9cqh'));
  const start = centred ? (WIDTH - block * size / 60) / 2 : MARGIN;
  // The label stands on the side the flowers or Valluvar leave free
  const atEnd = ['lotus', 'valluvar'].includes(look.art) !== look.flip;
  const baseline = 0.68 * 1.5;

  const words = look.art === 'letters' ? poster(lines, part ? [...label, part] : label, look.layout, vars) : lines.map((line, i) =>
    textAt(line, start + i * INDENT * size, top + (i * 1.5 + baseline) * size, size, vars[i ? '--second' : '--first'])).join('') +
    (part ? [...label, part] : label).map((line, i) => {
      const size = i < label.length ? LABEL : PART, width = widthOf(line, size);
      const x = centred ? (WIDTH - width) / 2 : atEnd ? WIDTH - MARGIN - width : MARGIN;
      return textAt(line, x, top + verseHeight + gap + i * 1.5 * LABEL + baseline * size, size, vars['--field']);
    }).join('');

  // The mandala hangs from the top there, so a patch of the ground keeps the title clear
  const patch = look.art === 'kumkum' && !look.alt ? `<radialGradient id="patch"><stop offset=".6" stop-color="${wall}"/><stop offset="1" stop-color="${wall}" stop-opacity="0"/></radialGradient>
    <ellipse cx="${WIDTH / 2}" cy="${HEIGHT * 0.03 + LABEL * 0.7}" rx="170" ry="36" fill="url(#patch)"/>` : '';
  const heading = title && patch + textAt(title, (WIDTH - widthOf(title, LABEL)) / 2, HEIGHT * 0.03 + LABEL, LABEL, vars['--field']);
  const shade = vars['--shade'] || vars['--line-art'];
  const ground = look.art === 'kumkum'
    ? `<radialGradient id="ground" gradientUnits="userSpaceOnUse" cx="600" cy="315" r="678"><stop stop-color="${blend(wall, 92, '#fff')}"/><stop offset=".95" stop-color="${blend(wall, 80, shade)}"/></radialGradient>
       <rect width="100%" height="100%" fill="url(#ground)"/>`
    : `<rect width="100%" height="100%" fill="${wall}"/>`;
  const art = look.art === 'valluvar' ? placeValluvar(look, vars, top + verseHeight) : placeArt(look, vars);
  return document(`<style>${paintRules(vars)}</style>${ground}
    <g class="wall" data-bg="${look.art}"${look.alt ? ' data-alt=""' : ''}>${art}</g>${title ? heading : ''}${words}`);
}

const drawPreview = async (subject) => (await renderAsync(drawSvg(subject), { font })).asPng();

module.exports = { drawPreview, drawSvg, WIDTH, HEIGHT };
