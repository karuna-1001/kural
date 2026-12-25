const request = require('supertest');
const app = require('../src/server');

describe('website', () => {
  test.each(['/', '/kural/1', '/adhikaram/133', '/search?q=x', '/wallpaper', '/wallpaper/1', '/wallpaper/adhikaram/40'])('serves the page at %s', async (url) => {
    const res = await request(app).get(url);
    expect(res.status).toBe(200);
    expect(res.type).toBe('text/html');
    expect(res.text).toContain('<main id="main"');
  });

  test('can be added to a home screen: the manifest and all its icons are served', async () => {
    const res = await request(app).get('/manifest.webmanifest');
    expect(res.type).toBe('application/manifest+json');
    const { icons } = JSON.parse(res.text ?? res.body);
    for (const { src, type } of icons) {
      const icon = await request(app).get(src);
      expect([icon.status, icon.type]).toEqual([200, type]);
    }
  });

  test('every file kept for use without internet exists', async () => {
    const { text } = await request(app).get('/sw.js');
    const files = text.match(/SHELL = \[(.*)\]/)[1].match(/[^', ]+/g);
    expect(files.length).toBeGreaterThan(5);
    for (const file of files) expect((await request(app).get(file)).status).toBe(200);
  });

  test('unknown addresses still get a JSON 404', async () => {
    const res = await request(app).get('/api/nothing');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });
});

test('the Tamil and English interface have the same texts, with the same blanks to fill', () => {
  const outline = (value) => typeof value === 'string'
    ? (value.match(/\{\w+\}/g) || []).sort()
    : Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, outline(inner)]));
  expect(outline(require('../web/messages/en.json'))).toEqual(outline(require('../web/messages/ta.json')));
});

test('GET /api/chapters nests all 133 chapters in order', async () => {
  const { body } = await request(app).get('/api/chapters');
  expect(body.divisions).toHaveLength(3);
  const chapters = body.divisions.flatMap(d => d.sections).flatMap(s => s.chapters);
  expect(chapters.map(c => c.number)).toEqual(Array.from({ length: 133 }, (_, i) => i + 1));
});

describe('search used by the website', () => {
  const search = async (q) => (await request(app).get('/api/couplets/search').query({ q, limit: 100 }))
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
    const { body } = await request(app).get('/api/couplets/search').query({ q: 'கல்வி', in: 'verse' });
    const numbers = body.couplets.map(c => c.number);
    expect(numbers).toContain(383);
    expect(numbers).not.toContain(2);
    expect((await request(app).get('/api/couplets/search').query({ q: 'கல்வி', in: 'x' })).status).toBe(400);
  });

  test('punctuation and spaces alone match nothing', async () => {
    expect(await search('. , .')).toEqual([]);
  });
});
