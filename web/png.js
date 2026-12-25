// Small PNG files. The wallpapers are line art in a few colours, so 256 colours, or a few greys,
// look the same as millions and take a fraction of the room. The server uses this file too

const crcTable = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let bit = 0; bit < 8; bit++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n;
});
function chunk(type, data) {
  const out = new Uint8Array(data.length + 12), view = new DataView(out.buffer);
  view.setUint32(0, data.length);
  out.set([...type].map(c => c.charCodeAt(0)), 4);
  out.set(data, 8);
  let crc = 0xffffffff;
  for (let i = 4; i < data.length + 8; i++) crc = crcTable[(crc ^ out[i]) & 255] ^ (crc >>> 8);
  view.setUint32(data.length + 8, ~crc);
  return out;
}

// Colours that agree in the first 6 bits of red, green and blue count as one
const slot = (pixels, i) => (pixels[i] >> 2) << 12 | (pixels[i + 1] >> 2) << 6 | pixels[i + 2] >> 2;

// The colours are cut into groups, always the most uneven group next, and each group gets its
// average. Returns the palette, and the number in it of each slot
function choosePalette(pixels, most = 256) {
  const count = new Uint32Array(1 << 18), sums = new Float64Array(3 << 18);
  for (let i = 0; i < pixels.length; i += 4) {
    const s = slot(pixels, i);
    count[s]++;
    for (let c = 0; c < 3; c++) sums[s * 3 + c] += pixels[i + c];
  }
  const colours = [];
  count.forEach((n, s) => n && colours.push({ s, n, rgb: [0, 1, 2].map(c => sums[s * 3 + c] / n) }));

  const measure = (list) => {
    let total = 0, unevenness = -1, channel = 0;
    for (const { n } of list) total += n;
    const mean = [0, 1, 2].map(c => list.reduce((sum, { n, rgb }) => sum + n * rgb[c], 0) / total);
    for (let c = 0; c < 3; c++) {
      // The square root keeps rare colours, such as a small flower, from being lost in a large ground
      const spread = list.reduce((sum, { n, rgb }) => sum + Math.sqrt(n) * (rgb[c] - mean[c]) ** 2, 0);
      if (spread > unevenness) [unevenness, channel] = [spread, c];
    }
    return { list, mean, channel, unevenness };
  };
  const groups = [measure(colours)];
  while (groups.length < most) {
    const widest = groups.reduce((best, group, i) => group.unevenness > groups[best].unevenness ? i : best, 0);
    const { list, mean, channel, unevenness } = groups[widest];
    if (unevenness < 1e-6) break;
    groups.splice(widest, 1, measure(list.filter(({ rgb }) => rgb[channel] <= mean[channel])), measure(list.filter(({ rgb }) => rgb[channel] > mean[channel])));
  }
  const numbers = new Uint8Array(1 << 18);
  groups.forEach(({ list }, i) => list.forEach(({ s }) => { numbers[s] = i; }));
  return { palette: Uint8Array.from(groups.flatMap(({ mean }) => mean.map(Math.round))), numbers };
}

// pixels: red, green, blue and opacity of each, all opaque. greys: 2, 4 or 16, or none for colour
export async function encodePng(pixels, width, height, greys) {
  const bits = greys ? Math.log2(greys) : 8, perByte = 8 / bits;
  const row = 1 + Math.ceil(width / perByte); // a row starts with the number of its filter, 0
  const packed = new Uint8Array(row * height);
  const colours = greys ? null : choosePalette(pixels);
  for (let y = 0, i = 0; y < height; y++) {
    for (let x = 0; x < width; x++, i += 4) {
      const value = colours ? colours.numbers[slot(pixels, i)]
        : Math.round((0.2126 * pixels[i] + 0.7152 * pixels[i + 1] + 0.0722 * pixels[i + 2]) / 255 * (greys - 1));
      packed[y * row + 1 + Math.floor(x / perByte)] |= value << (perByte - 1 - x % perByte) * bits;
    }
  }
  const header = new Uint8Array(13), view = new DataView(header.buffer);
  view.setUint32(0, width);
  view.setUint32(4, height);
  header.set([bits, colours ? 3 : 0], 8); // bits to a pixel, then palette or greys
  const zipped = new Response(new Blob([packed]).stream().pipeThrough(new CompressionStream('deflate')));
  const parts = [chunk('IHDR', header), ...(colours ? [chunk('PLTE', colours.palette)] : []),
    chunk('IDAT', new Uint8Array(await zipped.arrayBuffer())), chunk('IEND', new Uint8Array(0))];
  return new Blob([Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10), ...parts], { type: 'image/png' });
}
