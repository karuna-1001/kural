const fs = require('fs');
const os = require('os');
const path = require('path');
const { buildWeb } = require('../scripts/build-web');
const { book, kurals } = require('../src/book');
const request = require('./request');

const read = (...parts) => fs.readFileSync(path.join(...parts), 'utf8');

test('kurals.json has every kural once, in order, with both forms and the names around it', async () => {
  const { body } = await request.get('/kurals.json');
  expect(body).toEqual(JSON.parse(JSON.stringify(book)));
  expect([...kurals.keys()]).toEqual(Array.from({ length: 1330 }, (_, i) => i + 1));
  for (const { tamil, tamil_traditional, chapter, section, division } of kurals.values()) {
    expect([tamil.length, tamil_traditional.length]).toEqual([2, 2]);
    for (const part of [chapter, section, division]) expect(part.name && part.translation).toBeTruthy();
  }
});

test('kurals.json agrees with the API', async () => {
  for (const number of [1, 380, 381, 1080, 1081, 1330]) {
    const { body } = await request.get(`/api/couplets/${number}`);
    const { tamil, tamil_traditional, chapter, section, division } = kurals.get(number);
    expect(body).toMatchObject({ tamil, tamil_traditional });
    expect([body.chapter.number, body.section.number, body.division.number]).toEqual([chapter.number, section.number, division.number]);
  }
});

describe('the website on its own', () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'kural-web-'));
  beforeAll(() => buildWeb({ API_URL: 'https://api.example.com/', VERCEL_PROJECT_PRODUCTION_URL: 'kural.example.com' }, out));
  afterAll(() => fs.rmSync(out, { recursive: true }));

  test('has a page for every address, which knows the API and what a shared link shows', () => {
    for (const address of ['', 'search', 'wallpaper', 'kural/1', 'kural/1330', 'wallpaper/1330', 'adhikaram/133', 'wallpaper/adhikaram/133']) {
      expect(read(out, address, 'index.html')).toContain('<meta name="api" content="https://api.example.com">');
    }
    const page = read(out, 'kural/391/index.html');
    expect(page).toContain('<title>குறள் 391, கல்வி</title>');
    expect(page).toContain('content="https://api.example.com/preview/kural/391.png"');
    expect(page).toContain('content="https://kural.example.com/kural/391"');
    expect(JSON.parse(read(out, 'kurals.json'))).toEqual(JSON.parse(JSON.stringify(book)));
  });

  test('is not built without the address of the API', async () => {
    await expect(buildWeb({}, out)).rejects.toThrow('Set API_URL');
  });
});
