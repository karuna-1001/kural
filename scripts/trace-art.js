// Turns drawings in one colour on picture sheets into the vector files of web/art, with the VectorCraft app
// and ImageMagick: node scripts/trace-art.js folder-of-sheets [names]. The sheets are not in this repository; they are
// pictures free to use, named n11.png and so on. A file has one shape and no colour: wallpaper.css gives it one
const { execFileSync, execFile } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { Resvg } = require('@resvg/resvg-js');
const run = require('util').promisify(execFile);

const [folder, ...only] = process.argv.slice(2);
const CLI = process.env.VECTORCRAFT || '/Applications/VectorCraft.app/Contents/MacOS/vectorcraft-cli';
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'trace-art-')), made = path.join(__dirname, '../web/art');

// Each drawing: its sheet, x, y, width and height there, and a part of its neighbour to leave out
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
  divider: [21, 86, 1582, 756, 226],
  'peacock-lotus': [19, 36, 750, 412, 186], 'peacock-round': [5, 586, 860, 236, 248], 'peacock-pair': [13, 48, 628, 252, 164],
  tamil: [19, 468, 798, 370, 284], thirukkural: [18, 300, 798, 262, 184], 'olai-emblem': [20, 578, 820, 262, 270], 'clay-horse': [5, 322, 852, 222, 256],
  drummer: [9, 130, 884, 216, 250], banana: [8, 624, 448, 234, 292], coconut: [12, 350, 308, 168, 246], offerings: [12, 452, 918, 240, 160],
  stove: [14, 54, 606, 222, 226], churn: [10, 668, 764, 166, 322], mortar: [9, 546, 438, 196, 240], 'flower-bowl': [8, 608, 860, 244, 172],
  pallanguzhi: [16, 296, 862, 272, 210], fan: [17, 350, 824, 226, 260, [550, 1040, 26, 44]]
};
// Each border: likewise, and the least and most width after which it may repeat. Its file holds one repeat
const borders = {
  'kolam-net': [10, 0, 204, 864, 118, 100, 114], hanging: [14, 66, 122, 330, 90, 54, 62], elephant: [12, 80, 130, 300, 68, 86, 96],
  'kolam-loop': [11, 480, 104, 318, 94, 56, 66], 'kolam-row': [17, 90, 64, 680, 118, 105, 115], 'temple-lotus': [17, 410, 298, 416, 106, 130, 146],
  'temple-lotus-2': [19, 44, 334, 780, 76, 98, 112], 'lotus-vine': [19, 44, 206, 780, 76, 170, 195],
  braid: [13, 100, 132, 274, 92, 34, 42], steps: [13, 454, 138, 322, 72, 100, 114], 'lotus-band': [14, 462, 126, 326, 72, 42, 54], leaves: [15, 580, 268, 236, 96, 44, 58],
  thoranam: [6, 24, 40, 790, 136, 255, 290], garland: [8, 24, 96, 800, 100, 195, 215], 'kolam-eight': [19, 44, 64, 770, 90, 50, 60], 'kolam-fine': [7, 20, 46, 820, 90, 75, 130],
  'lotus-curl': [10, 4, 64, 856, 102, 205, 220], 'lotus-tiles': [9, 4, 142, 856, 72, 64, 78], 'paisley-vine': [6, 24, 198, 790, 104, 125, 145],
  'peacock-row': [5, 36, 64, 800, 124, 122, 140], 'peacock-vine': [16, 38, 142, 262, 90, 130, 146], 'temple-band': [8, 24, 262, 814, 104, 128, 146],
  'music-row': [5, 36, 378, 790, 114, 124, 138], 'kolam-buds': [15, 46, 268, 262, 104, 68, 82], 'lotus-creeper': [16, 562, 146, 264, 78, 122, 142]
};
// What does not repeat evenly: x, y, width and height as above, and its mirror image makes the repeat
const mirrored = { twig: [12, 463, 124, 350, 80] };
const sheet = (number) => path.join(folder, `n${number}.png`);
const SMOOTH = ['-colorspace', 'Gray', '-filter', 'Mitchell'], EDGE = ['-blur', '0x1.5', '-level', '25%,95%'];

// How thick most lines of a drawing are, in its own units. Whoever draws it large makes its lines thinner by this
function lineOf(svg) {
  const width = +svg.match(/viewBox="([^"]+)"/)[1].split(' ')[2], { pixels, width: w, height: h } = new Resvg(svg, { fitTo: { mode: 'width', value: Math.round(width / 2) } }).render();
  const inked = (x, y) => x >= 0 && y >= 0 && x < w && y < h && pixels[(y * w + x) * 4 + 3] > 128, found = [];
  for (let y = 1; y < h; y += 3) for (let x = 1; x < w; x += 3) if (inked(x, y)) {
    found.push(2 * Math.min(...[[1, 0, 1], [0, 1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2]].map(([across, down, step]) => {
      let long = 1;
      for (const way of [1, -1]) for (let i = way; Math.abs(i) < 60 && inked(x + across * i, y + down * i); i += way) long++;
      return long * step;
    })));
  }
  return Math.round(found.sort((a, b) => a - b)[Math.floor(found.length / 4)]);
}

// Filled shapes, as VectorCraft breaks lines drawn as strokes. Temple steps need sharper corners
async function vector(name, picture, width, view) {
  const sharp = name.startsWith('temple'), raw = path.join(work, `${name}.svg`);
  const params = { mode: 'blackAndWhite', threshold: 135, paths: sharp ? 70 : 15, corners: sharp ? 100 : 30, noise: 30, fills: true, strokes: false, ignoreWhite: true };
  await run(CLI, ['run', '--in', picture, '--cmd', 'select.all', '--cmd', 'imageTrace.makeAndExpand', '--params', JSON.stringify({ params }), '--export', raw]);
  const svg = fs.readFileSync(raw, 'utf8'), scale = svg.match(/viewBox="([^"]+)"/)[1].split(' ')[2] / width;
  const d = [...svg.matchAll(/ d="([^"]+)"/g)].map(([, shape]) => shape.replace(/-?\d*\.\d+/g, n => String(Math.round(n / scale))).replace(/\s*([MLCZ])\s*/g, '$1')).join('');
  const file = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view.join(' ')}"><path fill-rule="evenodd" d="${d}"/></svg>`;
  fs.writeFileSync(path.join(made, `${name}.svg`), file.replace('><path', ` data-line="${lineOf(file)}"><path`));
}

async function drawing(name) {
  const [number, x, y, w, h, out] = drawings[name], UP = number === 21 ? 3 : 6, /* that sheet is twice as large */ picture = path.join(work, `${name}.png`);
  const clean = out ? ['-fill', 'white', '-draw', `rectangle ${out[0]},${out[1]} ${out[0] + out[2]},${out[1] + out[3]}`] : [];
  execFileSync('magick', [sheet(number), ...clean, '-crop', `${w}x${h}+${x}+${y}`, '+repage', ...SMOOTH, '-resize', `${UP * 100}%`, ...EDGE, picture]);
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

async function mirror(name) {
  const [number, x, y, w, h] = mirrored[name], UP = 5, picture = path.join(work, `${name}.png`);
  execFileSync('magick', [sheet(number), '-crop', `${w}x${h}+${x}+${y}`, '+repage', '(', '+clone', '-flop', ')', '+append', '+repage', '-write', 'mpr:one', '+delete',
    '-size', `${w * 6}x${h}`, 'tile:mpr:one', ...SMOOTH, '-resize', `${UP * 100}%`, ...EDGE, picture]);
  await vector(name, picture, w * 6 * UP, [w * 2 * UP, 0, w * 2 * UP, h * UP]);
}

(async () => {
  for (const name of [...Object.keys(drawings), ...Object.keys(borders), ...Object.keys(mirrored)].filter(name => !only.length || only.includes(name))) {
    await (drawings[name] ? drawing : borders[name] ? border : mirror)(name);
    console.log(name);
  }
  fs.rmSync(work, { recursive: true });
})();
