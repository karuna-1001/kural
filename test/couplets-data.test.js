const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');
const db = require('../src/db');

const DATA_DIR = path.join(__dirname, '../data');
const load = (file) => yaml.load(fs.readFileSync(path.join(DATA_DIR, file), 'utf8'));
const { couplets } = load('couplets.yml');
const { couplets: traditional } = load('couplets-traditional.yml');
const { chapters } = load('chapters.yml');

const ALL_NUMBERS = Array.from({ length: 1330 }, (_, i) => i + 1);

describe.each([
  ['couplets.yml', couplets],
  ['couplets-traditional.yml', traditional]
])('%s', (file, couplets) => {
  // Couplets where check(lines) is false, so a failure names them
  const failing = (check) => ALL_NUMBERS.filter(n => !check(couplets[n]));

  test('has every couplet from 1 to 1330 and nothing else', () => {
    expect(Object.keys(couplets).map(Number)).toEqual(ALL_NUMBERS);
  });

  test('has two non-empty lines for each couplet', () => {
    expect(failing(lines => Array.isArray(lines) && lines.length === 2 &&
      lines.every(line => typeof line === 'string' && line.trim() !== ''))).toEqual([]);
  });

  test('has no duplicate verses', () => {
    const seen = new Map();
    const duplicates = [];
    for (const n of ALL_NUMBERS) {
      const letters = couplets[n].join('').replace(/[\s?]/g, '');
      if (seen.has(letters)) duplicates.push([seen.get(letters), n]);
      seen.set(letters, n);
    }
    expect(duplicates).toEqual([]);
  });

  test('is trimmed NFC text', () => {
    expect(failing(lines => lines.every(line =>
      line === line.normalize('NFC') && line === line.trim()))).toEqual([]);
  });

  // The imported source had unassigned code points and stray vowel signs
  test('contains only well-formed Tamil words, with "?" allowed at the end', () => {
    const word = '(?:[அ-ஔஃ]|[க-ஹ][ா-ௌ்]?)+';
    const line = new RegExp(`^${word}(?: ${word})*\\??$`);
    expect(failing(lines => lines.every(l => line.test(l) && !/\p{Cn}/u.test(l)))).toEqual([]);
  });
});

// The traditional text is not checked for this: it keeps its source's spacing
test('couplets.yml splits each couplet into four words and three words', () => {
  const uneven = ALL_NUMBERS.filter(n =>
    couplets[n][0].split(' ').length !== 4 || couplets[n][1].split(' ').length !== 3);
  expect(uneven).toEqual([74]); // spaced this way in the source
});

describe('built database', () => {
  const find = (query) => new Promise((resolve, reject) => {
    db.find(query, (err, docs) => err ? reject(err) : resolve(docs));
  });

  test('contains all 1330 couplets with both forms of the text', async () => {
    const docs = (await find({})).sort((a, b) => a.number - b.number);
    expect(docs.map(d => d.number)).toEqual(ALL_NUMBERS);
    for (const doc of docs) {
      expect(doc.tamil).toEqual(couplets[doc.number]);
      expect(doc.tamil_traditional).toEqual(traditional[doc.number]);
    }
  });

  test('has 10 couplets in each of the 133 chapters', async () => {
    const byChapter = {};
    for (const doc of await find({})) {
      (byChapter[doc.chapter.number] ??= []).push(doc.number);
    }
    expect(Object.keys(byChapter)).toHaveLength(133);
    for (const [chapter, numbers] of Object.entries(byChapter)) {
      const [start] = chapters[chapter].couplet_range;
      expect(numbers.sort((a, b) => a - b)).toEqual(Array.from({ length: 10 }, (_, i) => start + i));
    }
  });
});
