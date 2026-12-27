// Turns a wallpaper on the page into image, PDF and PowerPoint files, all in the browser
import { encodePng } from './png.js';

const text = async (url) => {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} ${res.status}`);
  return res.text();
};
const dataUrl = async (url) => {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} ${res.status}`);
  const blob = await res.blob();
  return new Promise((resolve, reject) => {
    const reader = Object.assign(new FileReader(), { onload: () => resolve(reader.result), onerror: reject });
    reader.readAsDataURL(blob);
  });
};

/* ---------- Image ---------- */

// An SVG image cannot load anything, so the styles and fonts go inside it
const stylesFor = new Map();
async function loadStyles(families) {
  const fontsUrl = document.querySelector('link[rel="stylesheet"][href*="fonts.googleapis"]').href;
  const [google, others, ...own] = await Promise.all([text(fontsUrl), text('/fonts.css'), text('/style.css'), text('/wallpaper.css')]);
  const faces = `${google}\n${others}`.split(/(?=\/\* [\w-]+ \*\/)/).filter(face => /^\/\* (tamil|latin) \*\//.test(face) && families.includes(face.match(/font-family: '([^']+)'/)[1]));
  const urls = [...new Set(faces.map(face => face.match(/url\((https:[^)]+)\)/)[1]))];
  const files = new Map(await Promise.all(urls.map(async url => [url, await dataUrl(url)])));
  return faces.join('').replace(/url\((https:[^)]+)\)/g, (_, url) => `url(${files.get(url)})`) + own.join('');
}
// Only the typefaces the element uses, as each one adds to the size
const styles = (element) => {
  const wall = getComputedStyle(element.querySelector('.wall'));
  const families = wall.getPropertyValue('--kural') + wall.getPropertyValue('--plain') + wall.getPropertyValue('--text');
  if (!stylesFor.has(families)) stylesFor.set(families, loadStyles(families).catch((err) => { stylesFor.delete(families); throw err; }));
  return stylesFor.get(families);
};

// Draws the element, laid out at its own size, on a canvas of width by height
export async function drawImage(element, width, height, greys) {
  const css = await styles(element);
  const copy = element.cloneNode(true);
  const [w, h] = [element.offsetWidth, element.offsetHeight];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">
    <style><![CDATA[${css}]]></style><foreignObject width="${w}" height="${h}">${new XMLSerializer().serializeToString(copy)}</foreignObject></svg>`;
  const image = new Image();
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await image.decode();
  await new Promise(done => setTimeout(done, 60)); // some browsers apply the fonts a moment later

  const canvas = Object.assign(document.createElement('canvas'), { width, height });
  const context = canvas.getContext('2d', { willReadFrequently: !!greys });
  context.drawImage(image, 0, 0, width, height);
  if (greys) {
    const pixels = context.getImageData(0, 0, width, height), { data } = pixels;
    for (let i = 0; i < data.length; i += 4) {
      const light = (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255;
      data[i] = data[i + 1] = data[i + 2] = Math.round(Math.round(light * (greys - 1)) * 255 / (greys - 1));
    }
    context.putImageData(pixels, 0, 0);
  }
  return canvas;
}

export const pngOf = (canvas, greys) => {
  const { width, height } = canvas;
  return encodePng(canvas.getContext('2d').getImageData(0, 0, width, height).data, width, height, greys);
};
const canvasBlob = (canvas, type) => new Promise((resolve, reject) =>
  canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('The image is too large')), type, 0.93));
const bytesOf = async (blob) => new Uint8Array(await blob.arrayBuffer());

/* ---------- PDF: one picture to a page ---------- */

// Greys are stored exactly; JPEG would blur them into other shades
async function pdfPicture(canvas, greys) {
  const { width, height } = canvas;
  if (!greys) return { filter: 'DCTDecode', space: 'DeviceRGB', bytes: await bytesOf(await canvasBlob(canvas, 'image/jpeg')) };
  const { data } = canvas.getContext('2d').getImageData(0, 0, width, height);
  const grey = new Uint8Array(width * height);
  for (let i = 0; i < grey.length; i++) grey[i] = data[i * 4];
  const zipped = new Response(new Blob([grey]).stream().pipeThrough(new CompressionStream('deflate')));
  return { filter: 'FlateDecode', space: 'DeviceGray', bytes: new Uint8Array(await zipped.arrayBuffer()) };
}

export async function makePdf(canvases, greys) {
  const parts = [], offsets = [];
  let length = 0;
  const add = (part) => {
    const bytes = typeof part === 'string' ? new TextEncoder().encode(part) : part;
    parts.push(bytes);
    length += bytes.length;
  };
  const object = (id, ...content) => {
    offsets[id] = length;
    add(`${id} 0 obj\n`);
    content.forEach(add);
    add('\nendobj\n');
  };
  add('%PDF-1.4\n');
  add(new Uint8Array([37, 226, 227, 207, 211, 10])); // marks the file as binary
  object(1, '<</Type/Catalog/Pages 2 0 R>>');
  object(2, `<</Type/Pages/Count ${canvases.length}/Kids[${canvases.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}]>>`);
  for (const [i, canvas] of canvases.entries()) {
    const id = 3 + i * 3, { width, height } = canvas;
    const [w, h] = [width * 0.75, height * 0.75]; // pixels to points
    const picture = await pdfPicture(canvas, greys);
    const draw = `q ${w} 0 0 ${h} 0 0 cm /I Do Q`;
    object(id, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${w} ${h}]/Resources<</XObject<</I ${id + 1} 0 R>>>>/Contents ${id + 2} 0 R>>`);
    object(id + 1, `<</Type/XObject/Subtype/Image/Width ${width}/Height ${height}/ColorSpace/${picture.space}/BitsPerComponent 8/Filter/${picture.filter}/Length ${picture.bytes.length}>>stream\n`, picture.bytes, '\nendstream');
    object(id + 2, `<</Length ${draw.length}>>stream\n${draw}\nendstream`);
  }
  const start = length;
  add(`xref\n0 ${offsets.length}\n0000000000 65535 f \n${offsets.slice(1).map(o => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}`);
  add(`trailer\n<</Size ${offsets.length}/Root 1 0 R>>\nstartxref\n${start}\n%%EOF\n`);
  return new Blob(parts, { type: 'application/pdf' });
}

/* ---------- ZIP, uncompressed: pictures are compressed already ---------- */

const crcTable = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n;
});
const crc32 = (bytes) => {
  let crc = ~0;
  for (const byte of bytes) crc = crcTable[(crc ^ byte) & 255] ^ (crc >>> 8);
  return ~crc >>> 0;
};
// Little-endian fields, given as [size in bytes, value]
const record = (...fields) => {
  const view = new DataView(new ArrayBuffer(fields.reduce((sum, [size]) => sum + size, 0)));
  let at = 0;
  for (const [size, value] of fields) {
    if (size === 2) view.setUint16(at, value, true); else view.setUint32(at, value, true);
    at += size;
  }
  return new Uint8Array(view.buffer);
};

// files: [name, text or blob]. Names are plain ASCII
export async function makeZip(files, type = 'application/zip') {
  const parts = [], directory = [];
  let offset = 0;
  for (const [name, content] of files) {
    const path = new TextEncoder().encode(name);
    const bytes = typeof content === 'string' ? new TextEncoder().encode(content) : await bytesOf(content);
    // version, flags, method, time, date (1 January 1980), checksum, sizes, name length, extra length
    const common = [[2, 20], [2, 0], [2, 0], [2, 0], [2, 33], [4, crc32(bytes)], [4, bytes.length], [4, bytes.length], [2, path.length], [2, 0]];
    const header = record([4, 0x04034b50], ...common);
    parts.push(header, path, bytes);
    directory.push(record([4, 0x02014b50], [2, 20], ...common, [2, 0], [2, 0], [2, 0], [4, 0], [4, offset]), path);
    offset += header.length + path.length + bytes.length;
  }
  const size = directory.reduce((sum, part) => sum + part.length, 0);
  const end = record([4, 0x06054b50], [2, 0], [2, 0], [2, files.length], [2, files.length], [4, size], [4, offset], [2, 0]);
  return new Blob([...parts, ...directory, end], { type });
}

/* ---------- PowerPoint: one picture to a slide ---------- */

const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const OFFICE = 'http://schemas.openxmlformats.org';
const NAMES = `xmlns:a="${OFFICE}/drawingml/2006/main" xmlns:r="${OFFICE}/officeDocument/2006/relationships" xmlns:p="${OFFICE}/presentationml/2006/main"`;
const escapeXml = (value) => value.replace(/[&<>"\n]/g, c => `&#${c.charCodeAt(0)};`);
const relations = (...list) => `${XML}<Relationships xmlns="${OFFICE}/package/2006/relationships">${list.map(([type, target], i) =>
  `<Relationship Id="rId${i + 1}" Type="${OFFICE}/officeDocument/2006/relationships/${type}" Target="${target}"/>`).join('')}</Relationships>`;
const group = '<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>';

function theme() {
  const colours = Object.entries({ dk1: '000000', lt1: 'FFFFFF', dk2: '18211D', lt2: 'EEF2EF', accent1: '1D6142', accent2: '234A8A', accent3: 'A01F3C',
    accent4: 'F5BD1F', accent5: '4B8778', accent6: 'B98468', hlink: '234A8A', folHlink: '7E1A2C' })
    .map(([name, value]) => `<a:${name}><a:srgbClr val="${value}"/></a:${name}>`).join('');
  const font = '<a:latin typeface="Arial"/><a:ea typeface=""/><a:cs typeface=""/>';
  const solid = '<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>';
  return `${XML}<a:theme xmlns:a="${OFFICE}/drawingml/2006/main" name="Kural"><a:themeElements><a:clrScheme name="Kural">${colours}</a:clrScheme>
    <a:fontScheme name="Kural"><a:majorFont>${font}</a:majorFont><a:minorFont>${font}</a:minorFont></a:fontScheme>
    <a:fmtScheme name="Kural"><a:fillStyleLst>${solid.repeat(3)}</a:fillStyleLst><a:lnStyleLst>${`<a:ln w="9525">${solid}</a:ln>`.repeat(3)}</a:lnStyleLst>
    <a:effectStyleLst>${'<a:effectStyle><a:effectLst/></a:effectStyle>'.repeat(3)}</a:effectStyleLst><a:bgFillStyleLst>${solid.repeat(3)}</a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>`;
}

// captions describe the pictures to screen readers
export async function makePptx(canvases, captions, greys) {
  const [cx, cy] = [canvases[0].width * 9525, canvases[0].height * 9525]; // pixels to the unit Office uses
  const slides = canvases.map((_, i) => i + 1);
  const [ending, type] = greys ? ['png', 'image/png'] : ['jpeg', 'image/jpeg'];
  const pictures = await Promise.all(canvases.map(canvas => greys ? pngOf(canvas, greys) : canvasBlob(canvas, type)));
  const part = (name, kind) => `<Override PartName="/ppt/${name}.xml" ContentType="application/vnd.openxmlformats-officedocument.${kind}+xml"/>`;
  return makeZip([
    ['[Content_Types].xml', `${XML}<Types xmlns="${OFFICE}/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
      <Default Extension="xml" ContentType="application/xml"/><Default Extension="${ending}" ContentType="${type}"/>${part('presentation', 'presentationml.presentation.main')}
      ${part('slideMasters/slideMaster1', 'presentationml.slideMaster')}${part('slideLayouts/slideLayout1', 'presentationml.slideLayout')}${part('theme/theme1', 'theme')}
      ${slides.map(n => part(`slides/slide${n}`, 'presentationml.slide')).join('')}</Types>`],
    ['_rels/.rels', relations(['officeDocument', 'ppt/presentation.xml'])],
    ['ppt/presentation.xml', `${XML}<p:presentation ${NAMES}><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>
      <p:sldIdLst>${slides.map(n => `<p:sldId id="${255 + n}" r:id="rId${n + 2}"/>`).join('')}</p:sldIdLst><p:sldSz cx="${cx}" cy="${cy}"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>`],
    ['ppt/_rels/presentation.xml.rels', relations(['slideMaster', 'slideMasters/slideMaster1.xml'], ['theme', 'theme/theme1.xml'], ...slides.map(n => ['slide', `slides/slide${n}.xml`]))],
    ['ppt/theme/theme1.xml', theme()],
    ['ppt/slideMasters/slideMaster1.xml', `${XML}<p:sldMaster ${NAMES}><p:cSld><p:bg><p:bgRef idx="1001"><a:schemeClr val="bg1"/></p:bgRef></p:bg><p:spTree>${group}</p:spTree></p:cSld>
      <p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>
      <p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst></p:sldMaster>`],
    ['ppt/slideMasters/_rels/slideMaster1.xml.rels', relations(['slideLayout', '../slideLayouts/slideLayout1.xml'], ['theme', '../theme/theme1.xml'])],
    ['ppt/slideLayouts/slideLayout1.xml', `${XML}<p:sldLayout ${NAMES} type="blank"><p:cSld name="Blank"><p:spTree>${group}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>`],
    ['ppt/slideLayouts/_rels/slideLayout1.xml.rels', relations(['slideMaster', '../slideMasters/slideMaster1.xml'])],
    ...slides.flatMap((n, i) => [
      [`ppt/slides/slide${n}.xml`, `${XML}<p:sld ${NAMES}><p:cSld><p:spTree>${group}<p:pic><p:nvPicPr><p:cNvPr id="2" name="Kural" descr="${escapeXml(captions[i])}"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr>
        <p:blipFill><a:blip r:embed="rId2"/><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic></p:spTree></p:cSld>
        <p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>`],
      [`ppt/slides/_rels/slide${n}.xml.rels`, relations(['slideLayout', '../slideLayouts/slideLayout1.xml'], ['image', `../media/image${n}.${ending}`])],
      [`ppt/media/image${n}.${ending}`, pictures[i]]
    ])
  ], 'application/vnd.openxmlformats-officedocument.presentationml.presentation');
}
