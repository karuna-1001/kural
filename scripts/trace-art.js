// Turns drawings in one colour on picture sheets into the vector files of web/art, with the VectorCraft app
// and ImageMagick: node scripts/trace-art.js folder-of-sheets [names]. The sheets are not in this repository; they are
// pictures free to use, named n11.png and so on. A file has one shape and no colour: wallpaper.css gives it one
const { execFileSync, execFile } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const run = require('util').promisify(execFile);

const [folder, ...only] = process.argv.slice(2);
const CLI = process.env.VECTORCRAFT || '/Applications/VectorCraft.app/Contents/MacOS/vectorcraft-cli';
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'trace-art-')), made = path.join(__dirname, '../web/art');

// Each drawing: its sheet, and x, y, width and height there
const drawings = {
  valluvar: [11, 66, 298, 200, 240], gopuram: [11, 332, 296, 200, 244], pongal: [11, 54, 618, 226, 226], vilakku: [11, 646, 610, 122, 242],
  cart: [12, 46, 358, 236, 150], music: [12, 596, 332, 216, 204], bull: [12, 324, 622, 222, 194], kalasam: [12, 622, 620, 160, 196],
  agal: [13, 350, 620, 164, 180], car: [14, 366, 324, 150, 224], medallion: [15, 584, 460, 236, 236],
  annam: [16, 330, 50, 206, 246], doll: [16, 350, 348, 176, 420], dancer: [16, 46, 340, 260, 426], horse: [16, 596, 786, 232, 330],
  olai: [18, 308, 480, 246, 190], star: [20, 308, 84, 248, 250], mandala: [20, 582, 84, 248, 250], statue: [20, 54, 384, 208, 384],
  'annam-2': [20, 310, 398, 246, 356], 'agal-kolam': [20, 322, 842, 218, 244]
};
// Each border: likewise, and the least and most width after which it may repeat. Its file holds one repeat
const borders = {
  'kolam-net': [10, 0, 204, 864, 118, 100, 114], hanging: [14, 66, 122, 330, 90, 54, 62], elephant: [12, 80, 130, 300, 68, 86, 96],
  'kolam-loop': [11, 480, 104, 318, 94, 56, 66], 'kolam-row': [17, 90, 64, 680, 118, 105, 115], 'temple-lotus': [17, 410, 298, 416, 106, 130, 146],
  'temple-lotus-2': [19, 44, 334, 780, 76, 98, 112], 'lotus-vine': [19, 44, 206, 780, 76, 170, 195]
};
const sheet = (number) => path.join(folder, `n${number}.png`);
const SMOOTH = ['-colorspace', 'Gray', '-filter', 'Mitchell'], EDGE = ['-blur', '0x1.5', '-level', '25%,95%'];

// Filled shapes, as VectorCraft breaks lines drawn as strokes. Temple steps need sharper corners
async function vector(name, picture, width, view) {
  const sharp = name.startsWith('temple'), raw = path.join(work, `${name}.svg`);
  const params = { mode: 'blackAndWhite', threshold: 135, paths: sharp ? 70 : 15, corners: sharp ? 100 : 30, noise: 30, fills: true, strokes: false, ignoreWhite: true };
  await run(CLI, ['run', '--in', picture, '--cmd', 'select.all', '--cmd', 'imageTrace.makeAndExpand', '--params', JSON.stringify({ params }), '--export', raw]);
  const svg = fs.readFileSync(raw, 'utf8'), scale = svg.match(/viewBox="([^"]+)"/)[1].split(' ')[2] / width;
  const d = [...svg.matchAll(/ d="([^"]+)"/g)].map(([, shape]) => shape.replace(/-?\d*\.\d+/g, n => String(Math.round(n / scale))).replace(/\s*([MLCZ])\s*/g, '$1')).join('');
  fs.writeFileSync(path.join(made, `${name}.svg`), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view.join(' ')}"><path fill-rule="evenodd" d="${d}"/></svg>`);
}

async function drawing(name) {
  const [number, x, y, w, h] = drawings[name], UP = 6, picture = path.join(work, `${name}.png`);
  execFileSync('magick', [sheet(number), '-crop', `${w}x${h}+${x}+${y}`, '+repage', ...SMOOTH, '-resize', `${UP * 100}%`, ...EDGE, picture]);
  await vector(name, picture, w * UP, [0, 0, w * UP, h * UP]);
}

// Finds the width whose two edges are most alike, puts three repeats side by side and keeps the middle one
async function border(name) {
  const [number, x, y, w, h, least, most] = borders[name], UP = least > 150 ? 4 : 6, picture = path.join(work, `${name}.png`);
  const grey = execFileSync('magick', [sheet(number), '-crop', `${w}x${h}+${x}+${y}`, '+repage', '-colorspace', 'Gray', '-depth', '8', 'gray:-'], { maxBuffer: 1e8 });
  let best = { error: Infinity };
  for (let wide = least; wide <= most; wide++) for (let from = 5; from + wide < w - 5; from++) {
    let error = 0;
    for (let k = -5; k < 5; k++) for (let row = 0; row < h; row++) error += (grey[row * w + from + k] - grey[row * w + from + wide + k]) ** 2;
    if (error < best.error) best = { error, wide, from };
  }
  const { wide, from } = best;
  execFileSync('magick', [sheet(number), '-crop', `${wide}x${h}+${x + from}+${y}`, '+repage', '-write', 'mpr:one', '+delete', '-size', `${wide * 3}x${h}`, 'tile:mpr:one',
    ...SMOOTH, '-resize', `${UP * 100}%`, ...EDGE, picture]);
  await vector(name, picture, wide * 3 * UP, [wide * UP, 0, wide * UP, h * UP]);
}

(async () => {
  for (const name of [...Object.keys(drawings), ...Object.keys(borders)].filter(name => !only.length || only.includes(name))) {
    await (drawings[name] ? drawing : border)(name);
    console.log(name);
  }
  fs.rmSync(work, { recursive: true });
})();
