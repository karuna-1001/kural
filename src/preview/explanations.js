// The texts that a wallpaper can have under its kural, as the website offers them. They are read when
// the first picture needs them, as the website's build does not
const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');

const FILES = { parimelazhagar: 'ta/parimelazhagar1234', drewlazarus: 'en/drewlazarus1886', gupope: 'en/gupope1886' };
const read = new Map();
function explanationOf(number, id) {
  if (!read.has(id)) read.set(id, yaml.load(fs.readFileSync(path.join(__dirname, `../../data/translations/${FILES[id]}.yml`), 'utf8')));
  const { translator, commentator, translations, interpretations } = read.get(id);
  return { text: (translations || interpretations)[number].text, by: (translator || commentator).name };
}

module.exports = { explanationOf, explanations: Object.keys(FILES) };
