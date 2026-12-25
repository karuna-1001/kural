const express = require('express');
const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');

const router = express.Router();
const load = (name) => yaml.load(
  fs.readFileSync(path.join(__dirname, `../../data/${name}.yml`), 'utf8')
)[name];

// { 1: {...}, 2: {...} } → [{ number: 1, ... }, { number: 2, ... }]
const toList = (entries) => Object.entries(entries).map(([number, entry]) => ({
  number: Number(number), ...entry
}));

const chapters = toList(load('chapters'));
const sections = toList(load('sections'));
const divisions = toList(load('divisions')).map(division => ({
  ...division,
  sections: sections.filter(s => s.division_number === division.number).map(section => ({
    ...section,
    chapters: chapters.filter(c => c.section_number === section.number)
  }))
}));

// The whole hierarchy: division → sections → chapters
router.get('/', (req, res) => {
  res.json({ success: true, divisions });
});

module.exports = router;
