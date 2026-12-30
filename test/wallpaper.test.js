const request = require('./request');
const { kuralOn } = require('../src/preview/draw');

const get = (query) => request.get(`/api/wallpaper${query}`);
const shape = ({ body }) => ({ width: body.readUInt32BE(16), height: body.readUInt32BE(20), bits: body[24], greys: body[25] === 0 });

describe('GET /api/wallpaper', () => {
  test('gives the kural of the day in India, until midnight there', async () => {
    const res = await get('');
    const [year, month, date] = new Date(Date.now() + 5.5 * 36e5).toISOString().split(/[-T]/).map(Number);
    expect([res.status, res.type]).toEqual([200, 'image/png']);
    expect(res.headers['content-disposition']).toBe(`inline; filename="kural-${kuralOn(year, month - 1, date)}-1920x1080.png"`);
    expect(+res.headers['cache-control'].match(/max-age=(\d+)/)[1]).toBeLessThanOrEqual(86400);
  });

  test('gives a kural in the size, background and colours asked for', async () => {
    const res = await get('?kural=33&size=phone&background=lotus&colour=indigo&download=1');
    expect(shape(res)).toEqual({ width: 1170, height: 2532, bits: 8, greys: false });
    expect(res.headers['content-disposition']).toBe('attachment; filename="kural-33-1170x2532-indigo.png"');
    expect(res.body.length).toBeLessThan(400000);
  });

  test('gives sixteen greys, 4 bits each, also in an odd width', async () => {
    expect(shape(await get('?kural=1&width=601&height=800&colour=grey'))).toEqual({ width: 601, height: 800, bits: 4, greys: true });
  });

  test('a random kural is not kept by browsers', async () => {
    const res = await get('?kural=random&width=300&height=300');
    expect([res.status, res.headers['cache-control']]).toEqual([200, 'no-store']);
  });

  test.each(['kural=0', 'kural=1331', 'kural=x', 'kural=1&kural=2', 'size=huge', 'width=500', 'size=phone&width=500&height=500', 'width=100&height=100',
    'width=3841&height=2000', 'width=3000&height=3000', 'width=2000&height=300', 'colour=pink', 'background=cat', 'colour=grey&colour=leaf', 'explanation=muva',
    'words=0', 'words=2-', 'words=a', 'whole=1', 'words=1&whole=2', 'layout=star', 'layout=big&background=lotus', 'place=left', 'place=panel', 'place=scene&background=silk', 'place=open&background=pongal', 'place=scene&layout=big', 'qr=1', 'small=1'
  ])('refuses %s', async (query) => {
    const res = await get(`?${query}`);
    expect([res.status, res.body.error]).toEqual([400, 'Validation failed']);
  });

  test('in a rush, equal pictures are drawn once and the rest wait or are turned away', async () => {
    const same = await Promise.all(Array.from({ length: 10 }, () => get('?kural=7&width=400&height=400')));
    expect(same.every(res => res.status === 200)).toBe(true);
    const { pictureOf } = require('../src/preview/pictures');
    const drawing = { lines: ['அறம்'], label: [], width: 300, height: 300 };
    const many = await Promise.allSettled(Array.from({ length: 70 }, (_, seed) => pictureOf({ ...drawing, seed })));
    const refused = many.filter(r => r.status === 'rejected');
    expect(refused).toHaveLength(9); // one is drawn and 60 wait
    expect(refused.every(r => r.reason.status === 503)).toBe(true);
    expect(await pictureOf({ ...drawing, seed: 99 })).toBeInstanceOf(Buffer); // and it goes on afterwards
  });
});

test('when the drawing process stops, only the picture being drawn is lost', async () => {
  const childProcess = require('child_process');
  const helpers = [], { fork } = childProcess;
  childProcess.fork = (...args) => helpers[helpers.push(fork(...args)) - 1];
  let pictures;
  jest.isolateModules(() => { pictures = require('../src/preview/pictures'); });
  const drawing = { lines: ['பொருள்'], label: [], seed: 1, width: 300 };
  const lost = expect(pictures.pictureOf({ ...drawing, height: 300 })).rejects.toThrow('could not be drawn');
  const next = pictures.pictureOf({ ...drawing, height: 301 }); // waits for the first
  await new Promise(done => setImmediate(done));
  helpers[0].kill('SIGKILL');
  await lost;
  expect(await next).toBeInstanceOf(Buffer);
  expect(helpers).toHaveLength(2);
  childProcess.fork = fork;
});

test('the API documentation lists every size, colour and background', () => {
  const { arts, places, sizes, tints } = require('../src/preview/draw');
  const { explanations } = require('../src/preview/explanations');
  const { parameters } = require('../src/swagger.json').paths['/api/wallpaper'].get;
  const listed = (name) => parameters.find(p => p.name === name).schema.enum;
  expect(listed('size')).toEqual(Object.keys(sizes));
  expect(listed('colour')).toEqual([...tints, 'grey']);
  expect(listed('background')).toEqual(arts);
  expect(listed('place')).toEqual(places);
  expect(listed('explanation')).toEqual([...explanations, 'none']);
});

test('has Parimelazhagar\'s explanation unless another or none is asked for', async () => {
  const [usual, his, english, none] = await Promise.all(['', '&explanation=parimelazhagar', '&explanation=drewlazarus', '&explanation=none']
    .map(async more => (await get(`?kural=5&width=400&height=400${more}`)).body));
  expect(usual.equals(his)).toBe(true);
  expect(usual.equals(english) || usual.equals(none) || english.equals(none)).toBe(false);
});

test('the font has every letter of every explanation', () => {
  const { explain } = require('../src/preview/draw');
  const { explanationOf, explanations } = require('../src/preview/explanations');
  for (const id of explanations) for (let number = 1; number <= 1330; number++) {
    expect(explain(explanationOf(number, id), 500, 20).height).toBeGreaterThan(0);
  }
});

test('every kural can be laid out on a phone, a square and a screen', async () => {
  const { drawSvg } = require('../src/preview/draw');
  const { cardFor } = require('../src/preview/cards');
  const { explanationOf } = require('../src/preview/explanations');
  for (let number = 1; number <= 1330; number++) {
    const { drawing } = await cardFor('kural', String(number)), explanation = explanationOf(number, 'parimelazhagar');
    const [width, height] = [[1170, 2532], [1080, 1080], [1920, 1080]][number % 3];
    expect(drawSvg({ ...drawing, explanation, width, height })).toContain('</svg>');
  }
}, 30000);

test('the words of a scene are in the middle, between the names and the band', () => {
  const source = require('fs').readFileSync(require('path').join(__dirname, '../web/wallpapers.js'), 'utf8').replace(/^export /gm, '');
  const { spaced } = new Function(`${source}; return { spaced };`)();
  for (const [room, kural, explanation] of [[600, 180, 160], [500, 200, 0], [900, 300, 240]]) {
    const { edge, between } = spaced(room, kural, explanation, 844);
    expect(2 * edge + between + kural + explanation).toBeCloseTo(room);
    expect(between > 0).toBe(explanation > 0);
  }
  expect(spaced(400, 200, 190, 844)).toBeUndefined(); // too many words
});

describe('words, layout and QR code', () => {
  const shaped = 'width=400&height=600';
  test('sets only some words large', async () => {
    const [part, whole] = [await get(`?kural=1&words=1-2&${shaped}`), await get(`?kural=1&${shaped}`)];
    expect([part.status, whole.status]).toEqual([200, 200]);
    expect(part.body.equals(whole.body)).toBe(false);
  });

  test.each(['words=3-2', 'words=7-8'])('refuses %s, as kural 1 has seven words', async (query) => {
    const res = await get(`?kural=1&${query}`);
    expect([res.status, res.body.error]).toEqual([400, 'words must be from 1 to 7 for this kural']);
  });

  test('the QR code can be left out', async () => {
    const [plain, coded] = [await get(`?kural=1&qr=none&${shaped}`), await get(`?kural=1&${shaped}`)];
    expect(plain.status).toBe(200);
    expect(plain.body.equals(coded.body)).toBe(false);
  });

  const { layouts } = require('../src/preview/draw');
  test.each(layouts)('draws the layout %s', async (layout) => {
    expect((await get(`?kural=391&layout=${layout}&${shaped}`)).type).toBe('image/png');
  });
});

test('every kural can be laid out with one word large and a QR code, in every lettering layout', async () => {
  const { drawSvg, layouts } = require('../src/preview/draw');
  const { cardFor } = require('../src/preview/cards');
  for (let number = 1; number <= 1330; number++) {
    const { drawing } = await cardFor('kural', String(number)), [first] = drawing.lines[0].split(' ');
    const whole = drawing.lines.map(line => line.split(' ').map((word, i) => ({ word, strong: !i })));
    const layout = layouts[number % layouts.length], link = `https://example.com/kural/${number}`;
    expect(drawSvg({ ...drawing, art: 'letters', layout, link, width: 1170, height: 2532 })).not.toMatch(/NaN|undefined|Infinity/);
    expect(drawSvg({ ...drawing, lines: [first], small: whole, partial: true, link, width: 1920, height: 1080 })).not.toMatch(/NaN|undefined|Infinity/);
  }
}, 30000);

describe('scenes', () => {
  const { arts, drawSvg, places, placesOf } = require('../src/preview/draw');
  const { cardFor } = require('../src/preview/cards');
  const { explanationOf } = require('../src/preview/explanations');
  const { kurals } = require('../src/book');
  const subject = async (number) => ({
    ...(await cardFor('kural', String(number))).drawing, link: `https://example.com/kural/${number}`, note: 'மரபு சீர் பிரிப்பு',
    small: kurals.get(number).tamil_traditional.map(line => [{ word: line }]), explanation: explanationOf(number, 'parimelazhagar')
  });
  const shapes = [[1920, 1080], [1170, 2532], [1080, 1080]];

  test.each(arts)('draws %s in each of its places', async (art) => {
    const drawing = await subject(391);
    for (const [width, height] of shapes) {
      const pictures = placesOf(art).map(place => drawSvg({ ...drawing, art, place, width, height }));
      for (const picture of pictures) expect(picture).not.toMatch(/NaN|undefined|Infinity/);
      if (width > height) expect(new Set(pictures).size).toBe(placesOf(art).length);
    }
  });

  test('every kural can have each place, in every shape', async () => {
    for (let number = 1; number <= 1330; number++) {
      const drawing = await subject(number), [width, height] = shapes[number % 3];
      for (const place of places) expect(drawSvg({ ...drawing, place, width, height })).not.toMatch(/NaN|undefined|Infinity/);
    }
  }, 60000);

  test('each gradient a drawing uses is there, also in grey', async () => {
    const drawing = await subject(1);
    // The lotuses of the lotus background have plain colours in place of the pond's gradients
    for (const art of arts.filter(id => id !== 'lotus')) for (const place of placesOf(art)) for (const grey of [false, true]) for (const [width, height] of shapes) {
      const picture = drawSvg({ ...drawing, art, place, grey, width, height });
      const [, rules, shown] = picture.match(/<style>([\s\S]*?)<\/style>([\s\S]*)/), classes = new Set([...shown.matchAll(/class="([^"]+)"/g)].flatMap(m => m[1].split(' ')));
      const painted = [...rules.matchAll(/([^{}]+)\{[^}]*url\(#([\w-]+)\)/g)].filter(([, selector]) => [...selector.matchAll(/\.([\w-]+)/g)].every(m => classes.has(m[1]))).map(m => m[2]);
      const used = [...shown.matchAll(/(?:url\(|href=")#([\w-]+)/g)].map(m => m[1]);
      for (const id of [...painted, ...used]) expect([art, place, grey, id, shown.includes(`id="${id}"`)]).toEqual([art, place, grey, id, true]);
    }
  });

  test('a grey picture has a border or corners, but nothing behind the words', async () => {
    const drawing = await subject(72);
    for (const [width, height] of shapes) for (const art of arts) {
      const picture = drawSvg({ ...drawing, art, grey: true, width, height });
      expect(picture).toContain('<g class="wall" data-bg="none">');
      expect(picture).not.toMatch(/class="(picture paler?|faded|poster)"|url\(#ground\)/);
      for (const tint of ['night', 'leaf']) expect(drawSvg({ ...drawing, art, tint, grey: true, width, height })).toBe(picture);
    }
    expect(drawSvg({ ...drawing, art: 'elephants', grey: true, width: 1200, height: 675 })).toContain('repeat-elephant');
  });

  test('the figure behind the words is pale in colour pictures', async () => {
    const [, rules] = drawSvg({ ...await subject(37), art: 'tamil', place: 'scene', width: 1200, height: 750 }).match(/<style>([\s\S]*?)<\/style>/);
    const strengths = [...rules.matchAll(/(?:^|\})\s*\.picture\s*\{[^}]*fill-opacity:\s*([\d.]+)/g)].map(m => m[1]);
    expect(strengths).toEqual(['.3']);
  });

  test('the API gives a picture for each place', async () => {
    const bodies = [];
    for (const place of places) {
      const res = await get(`?kural=1&background=gopuram&place=${place}&width=600&height=400`);
      expect([res.status, res.type]).toEqual([200, 'image/png']);
      bodies.push(res.body.toString('base64'));
    }
    expect(new Set(bodies).size).toBe(places.length);
  });

  test('the words are easy to read in every colour set, on plain ground and on gradients', () => {
    const css = require('fs').readFileSync(require('path').join(__dirname, '../web/wallpaper.css'), 'utf8');
    const { tints } = require('../src/preview/draw');
    const rgb = (hex) => hex.match(/\w\w/g).map(v => parseInt(v, 16));
    const light = (colour) => colour.map(v => v / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
    const ratio = (a, b) => { const [low, high] = [light(a), light(b)].sort((x, y) => x - y); return (high + 0.05) / (low + 0.05); };
    const weak = []; // the kural is large, so 3 is enough for it
    for (const tint of tints) {
      const vars = Object.fromEntries([...css.match(new RegExp(`^\\[data-tint="${tint}"\\] \\{(.*)\\}`, 'm'))[1].matchAll(/--([\w-]+): (#\w{6})/g)].map(([, name, hex]) => [name, rgb(hex)]));
      const mixed = (name, share) => vars[name].map((v, i) => v * share + vars.wall[i] * (1 - share));
      const ends = { plain: vars.wall, wash: mixed('wash', 0.58), sun: mixed('sun', 0.2), bloom: mixed('bloom', 0.18) };
      for (const [end, ground] of Object.entries(ends)) for (const [ink, least] of [['first', 3], ['second', 3], ['field', 4.5]]) {
        if (ratio(vars[ink], ground) < least) weak.push(`${tint} ${ink} on ${end}: ${ratio(vars[ink], ground).toFixed(2)}`);
      }
    }
    expect(weak).toEqual([]);
  });

  test('656 kurals in a row all look different', () => {
    const source = require('fs').readFileSync(require('path').join(__dirname, '../web/wallpapers.js'), 'utf8').replace(/^export /gm, '');
    const { mix } = new Function(`${source}; return { mix };`)();
    for (const from of [0, 500, 1034]) {
      const looks = Array.from({ length: 656 }, (_, i) => mix(from + i));
      expect(new Set(looks.map(({ art, tint }) => art + tint)).size).toBe(656);
      looks.slice(1).forEach((look, i) => expect([look.art === looks[i].art, look.tint === looks[i].tint]).toEqual([false, false]));
    }
  });
});

test('a line under the small kural says that it is the traditional form', async () => {
  const { drawSvg } = require('../src/preview/draw');
  const { cardFor } = require('../src/preview/cards');
  const { forms } = require('../web/messages/ta.json');
  const { drawing } = await cardFor('kural', '4');
  const small = drawing.lines.map(line => [{ word: line }]), size = { width: 1080, height: 1080 };
  const texts = (svg) => (svg.match(/<text/g) || []).length;
  const without = drawSvg({ ...drawing, small, ...size }), having = drawSvg({ ...drawing, small, note: forms.traditional, ...size });
  expect(texts(having)).toBeGreaterThan(texts(without));
  expect(having).not.toMatch(/NaN|undefined|Infinity/);
});

describe('some words bigger than the others', () => {
  const { drawSvg, layouts } = require('../src/preview/draw');
  const { cardFor } = require('../src/preview/cards');
  const { explanationOf } = require('../src/preview/explanations');
  const source = require('fs').readFileSync(require('path').join(__dirname, '../web/wallpapers.js'), 'utf8').replace(/^export /gm, '');
  const { bigger, lettering, runsOf } = new Function(`${source}; return { bigger, lettering, runsOf };`)();
  const starred = (lines, from, to = from) => {
    let count = 0;
    return lines.map(line => line.split(' ').map(word => ++count >= from && count <= to ? `*${word}` : word).join(' '));
  };
  const shaped = 'kural=1&width=400&height=600';

  test('the API has them with the usual explanation, another or none', async () => {
    const answers = await Promise.all(['', '&words=2', '&words=2&whole=1', '&words=2&whole=1&explanation=parimelazhagar', '&words=2&whole=1&explanation=gupope', '&words=2&whole=1&explanation=none']
      .map(more => get(`?${shaped}${more}`)));
    expect(answers.map(res => res.status)).toEqual(Array(6).fill(200));
    const [usual, part, whole, his, english, none] = answers.map(({ body }) => body.toString('base64'));
    expect(whole).toBe(his);
    expect(new Set([usual, part, whole, english, none]).size).toBe(5);
  });

  test('with only some words there is an explanation when it is asked for', async () => {
    const [plain, none, tamil, english] = await Promise.all(['', '&explanation=none', '&explanation=parimelazhagar', '&explanation=drewlazarus']
      .map(async more => (await get(`?${shaped}&words=1-2${more}`)).body.toString('base64')));
    expect(plain).toBe(none); // as before explanations could be had with words
    expect(new Set([plain, tamil, english]).size).toBe(3);
  });

  test('refuses words the kural does not have', async () => {
    const res = await get('?kural=1&words=8&whole=1');
    expect([res.status, res.body.error]).toEqual([400, 'words must be from 1 to 7 for this kural']);
  });

  test('a line is parted where the size changes', () => {
    expect(runsOf('a *b *c d')).toEqual([{ text: 'a', strong: false }, { text: 'b c', strong: true }, { text: 'd', strong: false }]);
  });

  // The rows of the kural, as { y, size, from, to } for each run of letters in one size
  const runsIn = (svg) => [...svg.matchAll(/<g fill="[^"]+"><g font-size="([\d.]+)">(.*?)<\/g><\/g>/g)].map(([, size, letters]) => {
    const spots = [...letters.matchAll(/x="([\d.-]+)" y="([\d.-]+)"/g)];
    return { size: +size, y: +spots[0][2], from: +spots[0][1], to: +spots.at(-1)[1] };
  });
  test.each([[1920, 1080], [1170, 2532], [1080, 1080], [1072, 1448], [1500, 500]])('in every kural they stand on the line of the others, inside a picture of %i by %i', async (width, height) => {
    const WIDTH = width * 630 / Math.min(width, height);
    for (let number = 1 + width % 5; number <= 1330; number += 5) {
      const { drawing } = await cardFor('kural', String(number)), count = drawing.lines.join(' ').split(' ').length;
      const from = 1 + number % count, to = Math.min(count, from + number % 3), lines = starred(drawing.lines, from, to);
      for (const explanation of [undefined, explanationOf(number, 'parimelazhagar')]) for (const place of ['open', 'scene']) {
        const svg = drawSvg({ ...drawing, lines, explanation, art: place === 'scene' ? 'tamil' : 'mandala', place, width, height });
        expect(svg).not.toMatch(/NaN|undefined|Infinity|\*/);
        const runs = runsIn(svg), large = Math.max(...runs.map(run => run.size));
        const kural = runs.filter(({ size }) => [large, large / bigger].some(own => Math.abs(own - size) < 0.01));
        const rows = Map.groupBy(kural, run => run.y);
        for (const row of rows.values()) row.reduce((before, run) => {
          expect(run.from).toBeGreaterThan(before.to);
          return run;
        });
        for (const run of kural) expect([number, run.from >= 0 && run.to + run.size * 0.3 < WIDTH]).toEqual([number, true]);
        const heights = [...rows].sort(([a], [b]) => a - b).map(([y, row]) => ({ y, size: Math.max(...row.map(run => run.size)) }));
        heights.slice(1).forEach(({ y, size }, i) => expect(y - heights[i].y).toBeGreaterThan(size * 0.9));
      }
    }
  }, 30000);

  test.each(layouts)('the lettering layout %s has them larger, and every word in its order', async (layout) => {
    const width = (text) => text.length * 0.5;
    for (let number = 1; number <= 1330; number += 11) {
      const { drawing: { lines } } = await cardFor('kural', String(number)), count = lines.join(' ').split(' ').length;
      const from = 1 + number % count, to = Math.min(count, from + number % 3);
      const { texts } = lettering(layout, starred(lines, from, to), width, { width: 900, height: 700 });
      expect(texts.map(({ text }) => text).join(' ')).toBe(lines.join(' '));
      let at = 0;
      const sizes = texts.map(({ text, size }) => ({ size, strong: (at += text.split(' ').length) >= from && at <= to }));
      const rest = sizes.filter(({ strong }) => !strong).map(({ size }) => size), chosen = sizes.filter(({ strong }) => strong).map(({ size }) => size);
      if (rest.length) expect(Math.min(...chosen) / Math.max(...rest)).toBeGreaterThan(bigger - 0.01);
    }
  });
});
