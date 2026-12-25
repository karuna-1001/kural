// The kurals with their chapters, iyals and paals, straight from data/*.yml. The website reads this
// as /kurals.json. Commentary and translations are left out: they come from the API
const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');

const load = (file, key) => yaml.load(fs.readFileSync(path.join(__dirname, `../data/${file}.yml`), 'utf8'))[key];
const list = (entries, more) => Object.entries(entries).map(([number, entry]) => ({
  number: +number, name: entry.name, translation: entry.translation, ...more?.(+number, entry)
}));

const easy = load('couplets', 'couplets'), traditional = load('couplets-traditional', 'couplets');
const chapters = load('chapters', 'chapters'), sections = load('sections', 'sections');
const only = (entries, key, number) => Object.fromEntries(Object.entries(entries).filter(([, entry]) => entry[key] === number));

const book = {
  sources: {
    tamil: 'github.com/tk120404/thirukkural, Apache-2.0, corrected',
    tamil_traditional: 'ta.wikisource.org, திருக்குறள் பரிமேலழகர் உரை, CC BY-SA 4.0, corrected'
  },
  divisions: list(load('divisions', 'divisions'), division => ({
    sections: list(only(sections, 'division_number', division), section => ({
      chapters: list(only(chapters, 'section_number', section), (_, { couplet_range: [first, last] }) => ({
        kurals: Array.from({ length: last - first + 1 }, (_, i) => ({ number: first + i, tamil: easy[first + i], tamil_traditional: traditional[first + i] }))
      }))
    }))
  }))
};

// Each kural with its own chapter, section and division, by number
const kurals = new Map(book.divisions.flatMap(division => division.sections.flatMap(section =>
  section.chapters.flatMap(chapter => chapter.kurals.map(kural => [kural.number, { ...kural, chapter, section, division }])))));

module.exports = { book, kurals };
