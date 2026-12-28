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
  valluvar: [11, 60, 298, 216, 240], gopuram: [11, 332, 296, 200, 244], pongal: [11, 54, 618, 226, 226], vilakku: [11, 646, 610, 122, 242],
  cart: [12, 46, 358, 236, 150], music: [12, 596, 332, 216, 204], bull: [12, 324, 622, 222, 194], kalasam: [12, 622, 620, 160, 196],
  agal: [13, 350, 620, 164, 180], car: [14, 366, 324, 150, 224], medallion: [15, 584, 460, 236, 236],
  annam: [16, 330, 50, 206, 246], doll: [16, 336, 348, 194, 420], dancer: [16, 46, 340, 260, 426], horse: [16, 596, 786, 232, 330],
  olai: [18, 308, 480, 246, 190], star: [20, 308, 84, 248, 250], mandala: [20, 582, 84, 248, 250], statue: [20, 54, 384, 208, 384],
  'annam-2': [20, 310, 398, 246, 356], 'agal-kolam': [20, 322, 842, 218, 244],
  'kolam-diamond': [20, 28, 80, 264, 264], 'kolam-square': [13, 76, 340, 192, 204], 'kolam-flower': [13, 580, 332, 220, 220],
  'kolam-bloom': [17, 298, 504, 266, 268], 'kolam-big': [8, 10, 440, 276, 298], 'mandala-2': [17, 566, 504, 272, 270], paisley: [16, 42, 796, 214, 312],
  palm: [20, 570, 384, 266, 396], bell: [14, 622, 312, 134, 242], karagam: [16, 570, 286, 270, 492], silambam: [12, 180, 876, 220, 246],
  'corner-kolam': [21, 80, 588, 446, 446], 'corner-lotus': [21, 626, 582, 450, 456], 'corner-temple': [21, 1166, 588, 444, 446], 'corner-paisley': [17, 570, 800, 266, 292],
  divider: [21, 86, 1582, 756, 226]
};
// Each border: likewise, and the least and most width after which it may repeat. Its file holds one repeat
const borders = {
  'kolam-net': [10, 0, 204, 864, 118, 100, 114], hanging: [14, 66, 122, 330, 90, 54, 62], elephant: [12, 80, 130, 300, 68, 86, 96],
  'kolam-loop': [11, 480, 104, 318, 94, 56, 66], 'kolam-row': [17, 90, 64, 680, 118, 105, 115], 'temple-lotus': [17, 410, 298, 416, 106, 130, 146],
  'temple-lotus-2': [19, 44, 334, 780, 76, 98, 112], 'lotus-vine': [19, 44, 206, 780, 76, 170, 195],
  braid: [13, 100, 132, 274, 92, 34, 42], steps: [13, 454, 138, 322, 72, 100, 114], 'lotus-band': [14, 462, 126, 326, 72, 42, 54], leaves: [15, 580, 268, 236, 96, 44, 58],
  thoranam: [6, 24, 40, 790, 136, 255, 290], garland: [8, 24, 96, 800, 100, 195, 215], 'kolam-eight': [19, 44, 64, 770, 90, 50, 60], 'kolam-fine': [7, 20, 46, 820, 90, 75, 130],
  'lotus-curl': [10, 4, 64, 856, 102, 205, 220], 'lotus-tiles': [9, 4, 142, 856, 72, 64, 78], 'paisley-vine': [6, 24, 198, 790, 104, 125, 145]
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
  const [number, x, y, w, h] = drawings[name], UP = number === 21 ? 3 : 6, /* that sheet is twice as large */ picture = path.join(work, `${name}.png`);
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
