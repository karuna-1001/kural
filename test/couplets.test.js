const request = require('supertest');
const app = require('../src/server');

const search = (params) => request(app).get('/api/couplets/search').query(params);
const numbers = (res) => res.body.couplets.map(c => c.number);

describe('search', () => {
  test('finds couplets by English text, ignoring case', async () => {
    const res = await search({ q: 'PRIMAL DEITY' });
    expect(res.status).toBe(200);
    expect(numbers(res)).toEqual([1]);
  });

  test('finds couplets by Tamil text', async () => {
    expect(numbers(await search({ q: 'கற்றதனால்' }))).toEqual([2]);
  });

  test('finds couplets by the traditional spelling and returns both forms', async () => {
    const res = await search({ q: 'நீரின் றமையா' });
    expect(numbers(res)).toEqual([20]);
    expect(res.body.couplets[0].tamil[0]).toBe('நீர்இன்று அமையாது உலகெனின் யார்யார்க்கும்');
    expect(res.body.couplets[0].tamil_traditional[0]).toBe('நீரின் றமையா துலகெனின் யார்யார்க்கும்');
  });

  test('ignores spaces around the search text', async () => {
    expect(numbers(await search({ q: '  primal deity  ' }))).toEqual([1]);
  });

  test.each(['((', '[a', 'a\\', '.*', '(a+)+$'])('treats %s as plain text', async (q) => {
    const res = await search({ q });
    expect(res.status).toBe(200);
    expect(numbers(res)).toEqual([]);
  });

  test.each([
    [1, 1, 380],
    [2, 381, 1080],
    [3, 1081, 1330]
  ])('division %i returns exactly couplets %i-%i', async (division, first, last) => {
    const total = last - first + 1;
    const found = [];
    for (let page = 1; page <= Math.ceil(total / 100); page++) {
      const res = await search({ division, limit: 100, page });
      expect(res.body.pagination.totalResults).toBe(total);
      expect(res.body.couplets.every(c => c.division.number === division)).toBe(true);
      found.push(...numbers(res));
    }
    expect(found).toEqual(Array.from({ length: total }, (_, i) => first + i));
  });

  test('combines the division filter with the search text', async () => {
    expect(numbers(await search({ q: 'கற்றதனால்', division: 1 }))).toEqual([2]);
    expect(numbers(await search({ q: 'கற்றதனால்', division: 2 }))).toEqual([]);
  });

  test('rejects repeated q parameters', async () => {
    const res = await request(app).get('/api/couplets/search?q=god&q=rain');
    expect(res.status).toBe(400);
  });

  test('couplet numbers still work and other words are rejected', async () => {
    expect((await request(app).get('/api/couplets/2')).body.number).toBe(2);
    expect((await request(app).get('/api/couplets/abc')).status).toBe(400);
  });
});

describe('complete works', () => {
  test.each([1, 675, 1330])('couplet %i has a commentary and both English texts', async (number) => {
    const { body } = await request(app)
      .get(`/api/couplets/${number}?translators=parimelazhagar,gupope,drewlazarus`);
    expect(body.tamil_interpretations).toHaveLength(1);
    expect(body.translations.en.map(w => w.translator_id).sort()).toEqual(['drewlazarus', 'gupope']);
    for (const work of [...body.tamil_interpretations, ...body.translations.en]) expect(work.text).toBeTruthy();
  });
});

describe('translator ids', () => {
  test('lists every translator with its id from the data files', async () => {
    const { translators } = (await request(app).get('/api/translators')).body;
    const ids = (lang) => translators[lang].map(t => t.id).sort();
    expect(ids('en')).toEqual(['drewlazarus', 'gupope', 'pssundaram']);
    expect(ids('hi')).toEqual(['chakravarti']);
    expect(ids('ta')).toEqual(['parimelazhagar', 'varadarasan']);
  });

  test('filters by Tamil and Hindi authors', async () => {
    const { body } = await request(app)
      .get('/api/couplets/1?translators=parimelazhagar,chakravarti');
    expect(body.tamil_interpretations.map(t => t.translator_id)).toEqual(['parimelazhagar']);
    expect(Object.keys(body.translations)).toEqual(['hi']);
    expect(body.translations.hi[0].translator_id).toBe('chakravarti');
  });
});
