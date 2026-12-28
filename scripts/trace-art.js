// Turns one drawing of a picture sheet into vector line art like the rest of the wallpapers': one thin line, equally wide
// everywhere, with flat fills that have no colours of their own but the names of paints in wallpaper.css, so that each
// wallpaper gives it its colours: node scripts/trace-art.js sheet.png x,y,width,height colours [paints] [holes] > web/art/name.svg
// (needs ImageMagick). colours: how many to look for; they are listed with the paint each gets. paints: others to use, such as
// 2=gold,5=ink. holes: places as x,y;x,y in the drawing where the paper shows through. "line" for colours: lines alone
const { execFileSync } = require('child_process');
const [, , file, area, count = '8', paints = '', holes = ''] = process.argv, LINE = count === 'line';
const [x, y, w, h] = area.split(',').map(Number), UP = 5, W = w * UP, H = h * UP;
const pixels = (...how) => execFileSync('magick', [file, '-crop', `${w}x${h}+${x}+${y}`, '+repage', ...how, '-depth', '8', 'rgb:-'], { maxBuffer: 1e9 });
const range = (n) => Array.from({ length: n }, (_, i) => i);
const small = pixels(), large = pixels('-filter', 'Mitchell', '-resize', `${W}x${H}!`);
const at = (data, i) => [data[i * 3], data[i * 3 + 1], data[i * 3 + 2]];
const far = (a, b) => 2 * (a[0] - b[0]) ** 2 + 4 * (a[1] - b[1]) ** 2 + 3 * (a[2] - b[2]) ** 2;

// The sheet around the drawing, from the edges inwards, is left out
const outside = new Uint8Array(W * H), queue = [];
const paper = (i) => Math.min(...at(large, i)) > 236;
const look = (i) => { if (!outside[i] && paper(i)) { outside[i] = 1; queue.push(i); } };
for (const i of range(W)) { look(i); look((H - 1) * W + i); }
for (const i of range(H)) { look(i * W); look(i * W + W - 1); }
for (const hole of holes.split(';').filter(Boolean)) { const [a, b] = hole.split(',').map(v => Math.round(v * UP)); look(b * W + a); }
while (queue.length) {
  const i = queue.pop(), col = i % W;
  if (col) look(i - 1);
  if (col < W - 1) look(i + 1);
  if (i >= W) look(i - W);
  if (i < W * (H - 1)) look(i + W);
}

// and so is the blur between it and the dark line round the drawing
const light = (c) => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
for (let round = 0; round < UP * 2; round++) {
  const more = [];
  for (let i = W; i < W * (H - 1); i++) if (!outside[i] && (outside[i - 1] || outside[i + 1] || outside[i - W] || outside[i + W]) && light(at(large, i)) > 140) more.push(i);
  for (const i of more) outside[i] = 1;
}

if (LINE) for (let i = 0; i < W * H; i++) outside[i] = light(at(large, i)) > 175 ? 1 : 0;

// The colours that stand for all others: each next one is the farthest from those before, then all settle in the middle of theirs
// Only from even places, as the blur between two colours is none of the drawing's
const even = (i) => i >= w && i < w * (h - 1) && [i - 1, i + 1, i - w, i + w].every(j => far(at(small, i), at(small, j)) < 5000);
const sample = range(w * h).filter(even).map(i => at(small, i)).filter(c => Math.min(...c) <= 236);
let colours = [(LINE ? [[0, 0, 0]] : sample).reduce((a, b) => a[0] + a[1] + a[2] < b[0] + b[1] + b[2] ? a : b), ...(LINE ? [] : [[255, 255, 255]])];
const nearest = (c) => { let best = 0, least = Infinity; for (let k = 0; k < colours.length; k++) { const d = far(c, colours[k]); if (d < least) { least = d; best = k; } } return best; };
const settle = (rounds) => { for (let r = 0; r < rounds; r++) {
  const sums = colours.map(() => [0, 0, 0, 0]);
  for (const c of sample) { const s = sums[nearest(c)]; c.forEach((v, i) => { s[i] += v; }); s[3]++; }
  colours = colours.map((c, k) => sums[k][3] ? sums[k].slice(0, 3).map(v => v / sums[k][3]) : c);
} };
while (colours.length < (LINE ? 1 : +count)) {
  const errors = colours.map(() => [0, 0, 0, 0, 0]);
  for (const c of sample) { const k = nearest(c), d = far(c, colours[k]), e = errors[k]; e[4] += d; c.forEach((v, i) => { e[i] += v * d; }); e[3] += d; }
  const worst = errors.reduce((a, b) => a[4] > b[4] ? a : b);
  colours.push(worst.slice(0, 3).map(v => v / worst[3]));
  settle(4);
}
settle(8);
// The light and dark shades of a colour are one flat colour
for (let i = 1; i < colours.length; i++) for (let j = colours.length - 1; j > i; j--) if (far(colours[i], colours[j]) < 5000) colours.splice(j, 1);
settle(4);

let labels = new Int8Array(W * H);
for (let i = 0; i < W * H; i++) labels[i] = outside[i] ? -1 : nearest(at(large, i));
// A thin strip whose colour is between those at its two sides is blur, and a speck is noise. They go to their neighbours
for (let round = 0; round < 3; round++) {
  const seen = new Uint8Array(W * H), next = labels.slice();
  for (let start = 0; start < W * H; start++) if (!seen[start] && labels[start] >= 0) {
    const own = labels[start], part = [start], touches = new Map();
    let edge = 0;
    seen[start] = 1;
    for (let k = 0; k < part.length; k++) for (const j of [part[k] - 1, part[k] + 1, part[k] - W, part[k] + W]) {
      if (j < 0 || j >= W * H) continue;
      if (labels[j] === own) { if (!seen[j]) { seen[j] = 1; part.push(j); } } else { edge++; touches.set(labels[j], (touches.get(labels[j]) || 0) + 1); }
    }
    const thick = 2 * part.length / (edge || 1), sides = [...touches].sort((a, b) => b[1] - a[1]).map(([label]) => label).filter(label => label >= 0).slice(0, 3);
    if (!sides.length) continue;
    const speck = part.length < 2.5 * UP * UP;
    const between = thick < 1.1 * UP && own && sides.some((a, i) => sides.slice(i + 1).some(b => {
      const [p, q, c] = [colours[a], colours[b], colours[own]], whole = far(p, q), one = far(p, c), two = far(q, c);
      return Math.sqrt(one) + Math.sqrt(two) < 1.25 * Math.sqrt(whole);
    }));
    if (speck || between) for (const i of part) next[i] = sides.reduce((a, b) => far(at(large, i), colours[a]) <= far(at(large, i), colours[b]) ? a : b);
  }
  labels = next;
}
// Each pixel takes the colour most common around it, which removes the blur between two colours
for (let round = 0; round < 2; round++) {
  const next = labels.slice(), R = 3;
  for (let r = R; r < H - R; r++) for (let c = R; c < W - R; c++) {
    const votes = new Uint8Array(colours.length + 1);
    for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) votes[labels[(r + a) * W + c + b] + 1]++;
    let best = 0;
    for (let k = 1; k < votes.length; k++) if (votes[k] > votes[best]) best = k;
    next[r * W + c] = best - 1;
  }
  labels = next;
}

// The paint of each colour, by its hue. The darkest is that of the lines
const darkest = colours.reduce((a, c, i) => light(c) < light(colours[a]) ? i : a, 0);
const paintOf = ([r, g, b], i) => {
  const most = Math.max(r, g, b), least = Math.min(r, g, b), grey = (most - least) / (most || 1), light1 = light([r, g, b]);
  if (i === darkest || light1 < 62) return 'ink';
  if (light1 > 205 && grey < 0.3) return 'paper';
  if (g >= r) return 'leaf';
  if (grey < 0.35) return 'earth';
  const hue = 60 * (g - b) / (most - least);
  return light1 < 105 ? 'earth' : hue < 24 ? 'bloom' : 'gold';
};
const PAINTS = ['ink', 'paper', 'earth', 'leaf', 'gold', 'bloom', 'skin'];
const chosen = Object.fromEntries(paints.split(',').filter(Boolean).map(p => p.split('=')));
const names = colours.map((c, i) => chosen[i] || paintOf(c, i));
colours.forEach((c, i) => console.error(i, c.map(Math.round).join(' '), names[i]));
for (let i = 0; i < W * H; i++) if (labels[i] >= 0) labels[i] = PAINTS.indexOf(names[labels[i]]);

// The middle of each line is found by thinning it until one pixel is left (Zhang and Suen), and drawn again in one width
const ink = Uint8Array.from(labels, label => label === 0 ? 1 : 0), WIDE = Math.max(w, h) * 0.0056 * UP;
for (const i of range(W)) ink[i] = ink[(H - 1) * W + i] = 0;
for (const i of range(H)) ink[i * W] = ink[i * W + W - 1] = 0;
const AROUND = [-W, 1 - W, 1, W + 1, W, W - 1, -1, -W - 1];
const thin = ink.slice();
for (let changed = true; changed;) {
  changed = false;
  for (const half of [0, 1]) {
    const gone = [];
    for (let i = W; i < W * (H - 1); i++) if (thin[i]) {
      const n = AROUND.map(d => thin[i + d]), sum = n.reduce((a, b) => a + b);
      if (sum < 2 || sum > 6 || n.filter((v, k) => !v && n[(k + 1) % 8]).length !== 1) continue;
      if (half ? n[0] * n[2] * n[6] || n[0] * n[4] * n[6] : n[0] * n[2] * n[4] || n[2] * n[4] * n[6]) continue;
      gone.push(i);
    }
    for (const i of gone) thin[i] = 0;
    changed ||= gone.length > 0;
  }
}
// How far each pixel of ink is from its edge
const deep = Float32Array.from(ink, v => v ? 1e6 : 0);
const near = (i, steps) => { for (const [d, far1] of steps) deep[i] = Math.min(deep[i], deep[i + d] + far1); };
for (let i = W; i < W * (H - 1); i++) if (ink[i]) near(i, [[-1, 1], [-W, 1], [-W - 1, 1.414], [1 - W, 1.414]]);
for (let i = W * (H - 1) - 1; i >= W; i--) if (ink[i]) near(i, [[1, 1], [W, 1], [W + 1, 1.414], [W - 1, 1.414]]);
const depths = range(W * H).filter(i => thin[i]).map(i => deep[i]).sort((a, b) => a - b), usual = depths[Math.floor(depths.length / 2)] || 1;

// Short side shoots, which come from bumps in the edge, are cut back, and what is left of a true end grows again
const ends = (set) => range(W * H).filter(i => set[i] && AROUND.filter(d => set[i + d]).length < 2);
const cut = thin.slice(), SHOOT = Math.round(usual * 1.6);
for (let k = 0; k < SHOOT; k++) for (const i of ends(cut)) cut[i] = 0;
for (let k = 0, tips = ends(cut); k < SHOOT; k++) tips = tips.flatMap(i => AROUND.map(d => i + d).filter(j => thin[j] && !cut[j] && (cut[j] = 1)));

const kept = new Uint8Array(W * H);
const dot = (i, radius) => {
  const x0 = i % W, y0 = Math.floor(i / W), R = Math.ceil(radius);
  for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) if (a * a + b * b <= radius * radius && x0 + a >= 0 && x0 + a < W && y0 + b >= 0 && y0 + b < H) kept[i + b * W + a] = 1;
};
// Dark areas, such as hair, and small dots, such as eyes, are no lines and stay as they are
const seenInk = new Uint8Array(W * H);
for (let start = 0; start < W * H; start++) if (ink[start] && !seenInk[start]) {
  const part = [start];
  seenInk[start] = 1;
  for (let k = 0; k < part.length; k++) for (const d of AROUND) if (ink[part[k] + d] && !seenInk[part[k] + d]) { seenInk[part[k] + d] = 1; part.push(part[k] + d); }
  if (part.length < 14 * usual * usual) for (const i of part) kept[i] = 1;
}
for (let i = 0; i < W * H; i++) {
  if (cut[i]) dot(i, WIDE / 2);
  if (!LINE && ink[i] && deep[i] > usual * 1.8) dot(i, deep[i] - usual * 0.6);
}
// What was ink beside the thin line goes to the paint next to it, or to the outside
const spread = [];
for (let i = 0; i < W * H; i++) if (kept[i]) labels[i] = 0; else if (ink[i] || labels[i] === 0) labels[i] = -2; else spread.push(i);
for (let k = 0; k < spread.length; k++) for (const d of [-1, 1, -W, W]) {
  const j = spread[k] + d;
  if (labels[j] === -2) { labels[j] = labels[spread[k]]; spread.push(j); }
}
for (let i = 0; i < W * H; i++) if (labels[i] === -2) labels[i] = 0;

// Walks round the edges of what is inside, simplifies the walk and rounds its corners
function outlines(inside) {
  const starts = new Map(), add = (a, b) => starts.has(a) ? starts.get(a).push(b) : starts.set(a, [b]), id = (r, c) => r * (W + 1) + c;
  const has = (r, c) => r >= 0 && c >= 0 && r < H && c < W && inside(labels[r * W + c]);
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) if (has(r, c)) {
    if (!has(r - 1, c)) add(id(r, c), id(r, c + 1));
    if (!has(r, c + 1)) add(id(r, c + 1), id(r + 1, c + 1));
    if (!has(r + 1, c)) add(id(r + 1, c + 1), id(r + 1, c));
    if (!has(r, c - 1)) add(id(r + 1, c), id(r, c));
  }
  let path = '';
  for (const [start] of starts) while (starts.get(start)?.length) {
    const loop = [];
    for (let now = start; ;) {
      loop.push([now % (W + 1), Math.floor(now / (W + 1))]);
      const next = starts.get(now);
      now = next.pop();
      if (now === start) break;
    }
    let size = 0;
    loop.forEach(([a, b], i) => { const [c, d] = loop[(i + 1) % loop.length]; size += (a * d - b * c) / 2; });
    if (Math.abs(size) < 1.2 * UP * UP) continue;
    const smooth = loop.map((_, i) => { let a = 0, b = 0; for (let k = -4; k <= 4; k++) { const p = loop[(i + k + loop.length) % loop.length]; a += p[0]; b += p[1]; } return [a / 9, b / 9]; });
    const half = Math.floor(smooth.length / 2);
    const points = [...simple(smooth.slice(0, half + 1)).slice(0, -1), ...simple([...smooth.slice(half), smooth[0]]).slice(0, -1)];
    if (points.length < 3) continue;
    const middle = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], text = ([a, b]) => `${(a / UP).toFixed(1)} ${(b / UP).toFixed(1)}`;
    path += `M${text(middle(points.at(-1), points[0]))}Q${points.map((p, i) => `${text(p)} ${text(middle(p, points[(i + 1) % points.length]))}`).join(' ')}Z`;
  }
  return path;
}
function simple(points, most = 1) {
  const [a, b] = [points[0], points.at(-1)], long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  let worst = 0, where = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const p = points[i], d = Math.abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / long;
    if (d > worst) { worst = d; where = i; }
  }
  return worst <= most ? [a, b] : [...simple(points.slice(0, where + 1), most).slice(0, -1), ...simple(points.slice(where), most)];
}

// First the whole shape in ink, then the paints on it. Those of lines alone are only ink
const used = PAINTS.map(() => 0);
for (const label of labels) if (label >= 0) used[label]++;
const shapes = LINE ? '' : range(PAINTS.length - 1).map(k => k + 1).sort((a, b) => used[b] - used[a])
  .map(k => { const d = outlines(label => label === k); return d && `<path class="p-${PAINTS[k]}" d="${d}"/>`; }).join('');
process.stdout.write(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"><path class="p-ink" d="${outlines(k => LINE ? k === 0 : k >= 0)}"/>${shapes}</svg>\n`.replace(/(\d)\.0(?=\D)/g, '$1'));
