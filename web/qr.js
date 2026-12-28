// QR codes for a web address: bytes, the lightest error correction, L, as a screen is never dirty
// or torn, so the code can be small; versions 1 to 6 (up to 134 letters). It has no imports, as src/preview/draw.js runs it too

// Of each version: error correction bytes in a block, and the data bytes of its blocks
const VERSIONS = [[7, [19]], [10, [34]], [15, [55]], [20, [80]], [26, [108]], [18, [68, 68]]];

const times = (a, b) => { // in the field of 256 numbers that QR codes use
  let product = 0;
  for (; b; b >>= 1, a = a << 1 ^ (a & 128 ? 0x11d : 0)) if (b & 1) product ^= a;
  return product;
};
function correction(data, count) {
  let divisor = [1], root = 1;
  for (let i = 0; i < count; i++, root = times(root, 2)) {
    divisor = [...divisor, 0].map((value, k) => value ^ (k ? times(divisor[k - 1], root) : 0));
  }
  const rest = [...data, ...Array(count).fill(0)];
  data.forEach((_, i) => {
    const factor = rest[i];
    divisor.forEach((value, k) => { rest[i + k] ^= times(value, factor); });
  });
  return rest.slice(data.length);
}

const MASKS = [(x, y) => (x + y) % 2, (x, y) => y % 2, (x) => x % 3, (x, y) => (x + y) % 3, (x, y) => (Math.floor(y / 2) + Math.floor(x / 3)) % 2,
  (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2];

// How hard a pattern is to read, by the four rules of the standard
function penalty(dark) {
  const size = dark.length, columns = dark.map((_, x) => dark.map(row => row[x]));
  let sum = 0;
  for (const line of [...dark, ...columns].map(cells => cells.map(Number).join(''))) {
    for (const [run] of line.matchAll(/0{5,}|1{5,}/g)) sum += run.length - 2;
    sum += 40 * [...line.matchAll(/(?=00001011101|10111010000)/g)].length;
  }
  for (let y = 1; y < size; y++) for (let x = 1; x < size; x++) {
    if (dark[y][x] === dark[y - 1][x] && dark[y][x] === dark[y][x - 1] && dark[y][x] === dark[y - 1][x - 1]) sum += 3;
  }
  return sum + 10 * Math.floor(Math.abs(dark.flat().filter(Boolean).length / size ** 2 - 0.5) * 20);
}

// Rows of dark (true) and light modules
export function qrOf(text) {
  const bytes = [...new TextEncoder().encode(text)];
  const version = 1 + VERSIONS.findIndex(([, blocks]) => blocks.reduce((a, b) => a + b) >= bytes.length + 2);
  if (!version) throw new Error('The address is too long for a QR code');
  const [extra, blocks] = VERSIONS[version - 1], room = blocks.reduce((a, b) => a + b);
  // 4 bits that say “bytes”, 8 that say how many, the bytes, and 4 empty bits: the halves of bytes all along
  const halves = [4, bytes.length >> 4, bytes.length & 15, ...bytes.flatMap(byte => [byte >> 4, byte & 15]), 0];
  const data = Array.from({ length: halves.length / 2 }, (_, i) => halves[2 * i] << 4 | halves[2 * i + 1]);
  for (let i = 0; data.length < room; i++) data.push(i % 2 ? 0x11 : 0xec);
  let from = 0;
  const parts = blocks.map(length => data.slice(from, from += length)), checks = parts.map(part => correction(part, extra));
  const mixed = [parts, checks].flatMap(set => set[0].flatMap((_, i) => set.map(part => part[i])));

  const size = 17 + 4 * version, dark = Array.from({ length: size }, () => Array(size)); // undefined: free for data
  const set = (x, y, value) => { if (x >= 0 && y >= 0 && x < size && y < size) dark[y][x] = !!value; };
  const square = (cx, cy, reach, isDark) => {
    for (let y = -reach; y <= reach; y++) for (let x = -reach; x <= reach; x++) set(cx + x, cy + y, isDark(Math.max(Math.abs(x), Math.abs(y))));
  };
  for (let i = 0; i < size; i++) {
    set(6, i, i % 2 === 0);
    set(i, 6, i % 2 === 0);
  }
  for (const [x, y] of [[3, 3], [size - 4, 3], [3, size - 4]]) square(x, y, 4, far => far !== 2 && far !== 4);
  if (version > 1) square(size - 7, size - 7, 2, far => far !== 1);
  // The level and the mask, twice
  const format = (mask) => {
    const word = 8 | mask; // 8: level L
    let rest = word;
    for (let i = 0; i < 10; i++) rest = rest << 1 ^ (rest >> 9) * 0x537;
    const bits = (word << 10 | rest) ^ 0x5412, bit = (i) => bits >> i & 1;
    for (let i = 0; i < 15; i++) {
      set(8, i < 6 ? i : i < 8 ? i + 1 : size - 15 + i, bit(i));
      set(i < 8 ? size - 1 - i : i === 8 ? 7 : 14 - i, 8, bit(i));
    }
    set(8, size - 8, true);
  };
  format(0);

  // The bits go up and down in columns two wide, from the right
  const places = [];
  for (let right = size - 1, up = true; right > 0; right -= 2, up = !up) {
    if (right === 6) right = 5;
    for (let i = 0; i < size; i++) for (const x of [right, right - 1]) {
      const y = up ? size - 1 - i : i;
      if (dark[y][x] === undefined) places.push([x, y]);
    }
  }
  let best, least = Infinity;
  MASKS.forEach((mask, number) => {
    places.forEach(([x, y], i) => set(x, y, (mixed[i >> 3] >> (7 - i % 8) & 1) ^ (mask(x, y) === 0)));
    format(number);
    const score = penalty(dark);
    if (score < least) [best, least] = [dark.map(row => [...row]), score];
  });
  return best;
}

// Its drawing: a light tile with a clear edge, and the dark modules in one shape
const EDGE = 3;
export function qrPicture(text) {
  const rows = qrOf(text), size = rows.length + 2 * EDGE;
  const path = rows.map((row, y) => [...row.map(cell => cell ? 1 : 0).join('').matchAll(/1+/g)]
    .map(({ index, 0: run }) => `M${index + EDGE} ${y + EDGE}h${run.length}v1h-${run.length}z`).join('')).join('');
  return { size, content: `<rect class="tile" width="${size}" height="${size}" rx="2"/><path class="ink" shape-rendering="crispEdges" d="${path}"/>` };
}
