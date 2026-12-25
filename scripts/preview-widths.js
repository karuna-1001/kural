// Writes src/preview/widths.json: how wide each Tamil letter is in the preview font. The drawing
// tool gets this wrong for letters made of two shapes, such as வை. Run it again only if the font
// changes. It needs hb-shape, from HarfBuzz (brew install harfbuzz)
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, '../src/preview');
const consonants = [...'கஙசஞடணதநபமயரலவழளறனஜஷஸஹஶ'];
const signs = ['', ...'்ாிீுூெேைொோௌ'];
const ascii = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i));
const letters = [...consonants.flatMap(c => signs.map(s => c + s)), ...'அஆஇஈஉஊஎஏஐஒஓஔஃ', ...ascii, ...'–—‘’“”…'];

const shaped = execFileSync('hb-shape', [path.join(dir, 'AnekTamil-Bold.ttf'), '--output-format=json', '--no-glyph-names'],
  { input: letters.join('\n'), encoding: 'utf8' }).trim().split('\n').map(line => JSON.parse(line));
if (shaped.length !== letters.length) throw new Error('hb-shape left out a letter');
const widths = Object.fromEntries(letters.map((letter, i) => {
  if (shaped[i].some(glyph => glyph.g === 0)) throw new Error(`The font has no ${letter}`);
  return [letter, shaped[i].reduce((sum, glyph) => sum + glyph.ax, 0)];
}));
fs.writeFileSync(path.join(dir, 'widths.json'), `${JSON.stringify(widths)}\n`);
console.log(`${letters.length} letters`);
