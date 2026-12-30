const path = require('path');
const fs = require('fs');
const request = require('./request');

describe('website', () => {
  test.each(['/', '/kural/1', '/adhikaram/133', '/search?q=x', '/wallpaper', '/wallpaper/1', '/wallpaper/adhikaram/40'])('serves the page at %s', async (url) => {
    const res = await request.get(url);
    expect(res.status).toBe(200);
    expect(res.type).toBe('text/html');
    expect(res.text).toContain('<main id="main"');
  });

  test('can be added to a home screen: the manifest and all its icons are served', async () => {
    const res = await request.get('/manifest.webmanifest');
    expect(res.type).toBe('application/manifest+json');
    const { icons } = JSON.parse(res.text ?? res.body);
    for (const { src, type } of icons) {
      const icon = await request.get(src);
      expect([icon.status, icon.type]).toEqual([200, type]);
    }
  });

  test('every file kept for use without internet exists', async () => {
    const { text } = await request.get('/sw.js');
    const files = text.match(/SHELL = \[(.*)\]/)[1].match(/[^', ]+/g);
    expect(files.length).toBeGreaterThan(5);
    for (const file of files) expect((await request.get(file)).status).toBe(200);
  });

  test('every drawing a wallpaper asks for is there, and small', async () => {
    const { allPictures: names } = require('../src/preview/draw');
    expect(names.length).toBeGreaterThan(50);
    for (const name of names) {
      const res = await request.get(`/art/${name}.svg`);
      expect([name, res.status, res.type]).toEqual([name, 200, 'image/svg+xml']);
      expect(res.body.length).toBeLessThan(80000);
      expect(res.body.toString()).not.toMatch(/#[0-9a-f]{3}|fill=|stroke=/i); // its colours are the wallpaper's
    }
    expect(fs.readdirSync(path.join(__dirname, '../web/art')).sort()).toEqual(names.map(name => `${name}.svg`).sort());
  });

  test('the style guide shows every drawing, once', async () => {
    const { text } = await request.get('/style-guide.html');
    expect(text).toContain('src="/style-guide.js"');
    const source = (await request.get('/style-guide.js')).text, list = source.slice(source.indexOf('const drawings ='), source.indexOf('const roles ='));
    const shown = [...list.matchAll(/\['([a-z0-9-]+)', '[^']*[\u0b80-\u0bff]/g)].map(([, name]) => `${name}.svg`);
    expect(shown.sort()).toEqual(fs.readdirSync(path.join(__dirname, '../web/art')).sort());
    const files = source.match(/^const files = .*$/m)[0]; // it has gaps where a drawing was taken out
    expect(new Function(`${list}\n${files}\nreturn files;`)().map(name => `${name}.svg`).sort()).toEqual(shown);
  });

  test('every text of the style guide has its Tamil', async () => {
    const [source, page] = await Promise.all(['.js', '.html'].map(async end => (await request.get(`/style-guide${end}`)).text));
    const tamil = require('../web/messages/guide-ta.json'), lists = source.slice(source.indexOf('const drawings ='), source.indexOf('// The language is'));
    const { drawings, unused, dropped, roles } = new Function(`${lists}; return { drawings, unused, dropped, roles };`)();
    const texts = [...drawings.flatMap(([title, text]) => [title, text]), ...unused.filter(Boolean).flat(), ...dropped.flat(), ...Object.values(roles),
      ...[...source.matchAll(/(?:say|add)\('([^']+)'/g)].map(m => m[1]), ...[...source.matchAll(/add\('[^']+', '([^']+)'/g)].map(m => m[1]), ...[...page.matchAll(/data-say>([^<]+)</g)].map(m => m[1])];
    expect(texts.length).toBeGreaterThan(100);
    expect(texts.filter(text => !/[\u0b80-\u0bff]/.test(tamil[text]))).toEqual([]);
  });

  test('unknown addresses still get a JSON 404', async () => {
    const res = await request.get('/api/nothing');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });
});

describe('shared links', () => {
  const tag = (html, name) => html.match(new RegExp(`<meta property="og:${name}" content="([^"]*)">`))?.[1];

  test('a kural and a chapter have their own title and picture, on every address', async () => {
    for (const [url, title, picture] of [
      ['/kural/391', 'குறள் 391, கல்வி', '/preview/kural/391.png'],
      ['/wallpaper/391', 'குறள் 391, கல்வி', '/preview/kural/391.png'],
      ['/adhikaram/40', 'கல்வி, 40-ஆம் அதிகாரம்', '/preview/adhikaram/40.png'],
      ['/', 'திருக்குறள்', '/preview/home.png'],
      ['/kural/9999', 'திருக்குறள்', '/preview/home.png']
    ]) {
      const { text } = await request.get(url).set('Host', 'example.test');
      expect(text).toContain(`<title>${title}</title>`);
      expect(tag(text, 'title')).toBe(title);
      expect(tag(text, 'image')).toBe(`http://example.test${picture}`);
    }
  });

  test('nothing in the address or host can add to the page', async () => {
    const { text } = await request.get('/kural/1').set('Host', 'a"><script>x</script>');
    expect(text).not.toContain('<script>x');
  });

  // 41 kurals in a row have the 41 drawings, 82 later in their other arrangement, and 1282 has the longest line
  test.each(['home', 'adhikaram/133', 'kural/1282', ...Array.from({ length: 41 }, (_, i) => [i + 1, i + 83]).flat().map(n => `kural/${n}`)])('draws %s', async (picture) => {
    const res = await request.get(`/preview/${picture}.png`);
    expect([res.status, res.type]).toEqual([200, 'image/png']);
    expect([res.body.readUInt32BE(16), res.body.readUInt32BE(20)]).toEqual([1200, 630]);
  });

  // The lettering comes every 37th kural, each time in the next of its eleven layouts
  test.each(Array.from({ length: 11 }, (_, i) => 15 + 41 * i))('draws the lettering of kural %i', async (number) => {
    expect((await request.get(`/preview/kural/${number}.png`)).type).toBe('image/png');
  });

  test('the lettering has all words of a line in the same style, in order', () => {
    const source = fs.readFileSync(path.join(__dirname, '../web/wallpapers.js'), 'utf8').replace(/^export /gm, '');
    const { layouts, lettering } = new Function(`${source}; return { layouts, lettering };`)();
    const lines = ['அகர முதல எழுத்தெல்லாம் ஆதி', 'பகவன் முதற்றே உலகு'];
    for (const layout of layouts) {
      const { texts } = lettering(layout, lines, words => words.length * 0.6, { width: 700, height: 500 });
      expect(lines.map((_, line) => texts.filter(t => t.line === line).map(t => t.text).join(' '))).toEqual(lines);
    }
  });

  test('shows the commentary without the words it quotes from the kural', () => {
    const source = fs.readFileSync(path.join(__dirname, '../web/commentary.js'), 'utf8').replace(/^export /gm, '');
    const { meaningOf } = new Function(`${source}; return { meaningOf };`)();
    const { explanationOf } = require('../src/preview/explanations');
    const shown = (number) => meaningOf(explanationOf(number, 'parimelazhagar').text);
    expect(shown(1)).toBe('எழுத்துக்கள் எல்லாம் அகரமாகிய முதலை உடையன; அதுபோல உலகம் ஆதிபகவனாகிய முதலை உடைத்து.');
    expect(shown(2)).toContain('பயன் யாது? மெய்யுணர்வினை');
    expect(shown(118)).toBe('முன்னே தான்சமனாகநின்று பின் தன்கண் வைத்த பாரத்தை வரையறுக்குந் துலாம்போல அமைந்து இலக்கணங்களான் அமைந்து ஒருபக்கத்துக் கோடாமை சான்றோர்க்கு அழகாம்.');
    expect(shown(1182)).toMatch(/^\(யான் ஆற்றியுளேன் ஆகவும்\) இப்பசப்புத்தான்/); // his own remark
    for (let number = 1; number <= 1330; number++) {
      expect(shown(number)).not.toMatch(/=|^[;,:]|[;,]\s*[;,:]/);
      expect(shown(number).length).toBeGreaterThan(30);
    }
    for (const id of ['drewlazarus', 'gupope']) expect(meaningOf(explanationOf(1, id).text)).toBe(explanationOf(1, id).text);
  });

  // The rows of one that a scanner read correctly
  test('makes QR codes', () => {
    const source = fs.readFileSync(path.join(__dirname, '../web/qr.js'), 'utf8').replace(/^export /gm, '');
    const { qrOf } = new Function(`${source}; return { qrOf };`)();
    const hash = (text) => require('crypto').createHash('sha256').update(qrOf(text).map(row => row.map(Number).join('')).join('\n')).digest('hex').slice(0, 16);
    expect(qrOf('https://kural-psi.vercel.app/kural/391')).toHaveLength(29);
    expect(qrOf('https://kural-psi.vercel.app/kural/1330?qr')).toHaveLength(29); // the key makes the code no denser
    expect(hash('https://kural-psi.vercel.app/kural/391')).toBe('c2581a1c0f4454b8');
    expect(hash('https://kural-psi.vercel.app/kural/1330?words=t1-7')).toBe('b020b1cb2640be0a');
    expect(() => qrOf('x'.repeat(135))).toThrow('too long');
  });

  test('there is no picture of a kural that does not exist', async () => {
    expect((await request.get('/preview/kural/1331.png')).status).toBe(404);
    expect((await request.get('/preview/other/1.png')).status).toBe(404);
  });
});

test('the Tamil and English interface have the same texts, with the same blanks to fill', () => {
  const outline = (value) => typeof value === 'string'
    ? (value.match(/\{\w+\}/g) || []).sort()
    : Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, outline(inner)]));
  expect(outline(require('../web/messages/en.json'))).toEqual(outline(require('../web/messages/ta.json')));
});

describe('autoplay', () => {
  const source = ['sounds.js', 'play.js'].map(file => fs.readFileSync(path.join(__dirname, '../web', file), 'utf8').replace(/^import .*$/gm, '').replace(/^export /gm, '')).join('\n');
  const { followerOf, soundNames } = new Function(`${source}; return { followerOf, soundNames };`)();

  test('goes to the next kural, round the chapter, or to any other', () => {
    expect([1, 1330].map(n => followerOf(n, 'next'))).toEqual([2, 1]);
    expect([391, 400, 1330].map(n => followerOf(n, 'chapter'))).toEqual([392, 391, 1321]);
    const any = Array.from({ length: 1329 }, (_, i) => followerOf(5, 'random', () => i / 1329 + 1e-9));
    expect(new Set(any).size).toBe(1329);
    expect(any).not.toContain(5);
  });

  test('has a small file for every piece of music', () => {
    const music = soundNames.filter(name => !['rain', 'stream', 'none'].includes(name));
    expect(music.length).toBeGreaterThan(0);
    for (const name of music) expect(fs.statSync(path.join(__dirname, `../web/sounds/${name}.mp3`)).size).toBeLessThan(600 * 1024);
  });

  test('has a name in both languages for every sound', () => {
    for (const lang of ['ta', 'en']) expect(Object.keys(require(`../web/messages/${lang}.json`).play.sounds).sort()).toEqual([...soundNames].sort());
  });
});

test('GET /api/chapters nests all 133 chapters in order', async () => {
  const { body } = await request.get('/api/chapters');
  expect(body.divisions).toHaveLength(3);
  const chapters = body.divisions.flatMap(d => d.sections).flatMap(s => s.chapters);
  expect(chapters.map(c => c.number)).toEqual(Array.from({ length: 133 }, (_, i) => i + 1));
});

describe('search used by the website', () => {
  const search = async (q) => (await request.get('/api/couplets/search').query({ q, limit: 100 }))
    .body.couplets.map(c => c.number);

  test('finds the couplets of a chapter by its Tamil or English name', async () => {
    const learning = Array.from({ length: 10 }, (_, i) => 391 + i);
    expect(await search('கல்வி')).toEqual(expect.arrayContaining(learning));
    expect(await search('hospitality')).toEqual(expect.arrayContaining([81, 90]));
  });

  test('finds a phrase that runs across both lines, whatever its spacing', async () => {
    expect(await search('ஆதி பகவன் முதற்றே')).toEqual([1]);
    expect(await search('எழுத் தெல்லாம் ஆதி')).toEqual([1]);
  });

  test('in=verse leaves out matches found only in a commentary', async () => {
    const { body } = await request.get('/api/couplets/search').query({ q: 'கல்வி', in: 'verse' });
    const numbers = body.couplets.map(c => c.number);
    expect(numbers).toContain(383);
    expect(numbers).not.toContain(2);
    expect((await request.get('/api/couplets/search').query({ q: 'கல்வி', in: 'x' })).status).toBe(400);
  });

  test('punctuation and spaces alone match nothing', async () => {
    expect(await search('. , .')).toEqual([]);
  });
});

describe('when the website has an address of its own', () => {
  beforeAll(() => { process.env.SITE_URL = 'https://kural.example.com/'; });
  afterAll(() => { delete process.env.SITE_URL; });

  test('its pages are sent there', async () => {
    for (const address of ['/', '/kural/619', '/search?q=x', '//other.example/x']) {
      const res = await request.get(address);
      expect([res.status, res.headers.location]).toEqual([302, `https://kural.example.com${address}`]);
    }
  });

  test('the API, its documentation and the pictures of links stay', async () => {
    expect((await request.get('/api/couplets/1')).status).toBe(200);
    expect((await request.get('/api-docs/')).status).toBe(200);
    expect((await request.get('/preview/kural/1.png')).type).toBe('image/png');
    expect((await request.get('/api/nothing')).status).toBe(404);
  });
});
