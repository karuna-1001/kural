const express = require('express');
const router = express.Router();
const db = require('../db');
const {
  validateCoupletNumber,
  validatePagination,
  validateFilters,
  validateTranslators,
  validateSearch
} = require('../middleware/validators');

// Database helpers
const findAsync = (query) => new Promise((resolve, reject) => {
  db.find(query, (err, docs) => err ? reject(err) : resolve(docs));
});

const countAsync = (query) => new Promise((resolve, reject) => {
  db.count(query, (err, count) => err ? reject(err) : resolve(count));
});

const findOneAsync = (query) => new Promise((resolve, reject) => {
  db.findOne(query, (err, doc) => err ? reject(err) : resolve(doc));
});

// Treat user input as plain text, not as a regular expression
const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// The two forms of a couplet divide words differently, so compare without spaces or punctuation
const squash = (text) => text.replace(/[\s.,;:!?'"“”‘’]/g, '');

// Helper to filter translations
const filterTranslations = (couplet, translatorIds) => {
  if (!translatorIds || translatorIds.length === 0) return couplet;

  const filtered = { ...couplet };

  if (filtered.translations) {
    const filteredTranslations = {};
    Object.entries(filtered.translations).forEach(([lang, translations]) => {
      const langFiltered = translations.filter(t => translatorIds.includes(t.translator_id));
      if (langFiltered.length > 0) {
        filteredTranslations[lang] = langFiltered;
      }
    });
    filtered.translations = filteredTranslations;
  }

  if (filtered.tamil_interpretations) {
    filtered.tamil_interpretations = filtered.tamil_interpretations.filter(interp =>
      translatorIds.includes(interp.translator_id)
    );
  }

  return filtered;
};

// Get all couplets with pagination
router.get('/',
  validatePagination,
  validateTranslators,
  async (req, res, next) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;
    const translators = req.query.translators ? req.query.translators.split(',').map(t => t.trim()) : [];

    try {
      let couplets = await findAsync({});
      couplets = couplets
        .sort((a, b) => a.number - b.number)
        .slice(skip, skip + limit);

      if (translators.length > 0) {
        couplets = couplets.map(c => filterTranslations(c, translators));
      }

      const total = await countAsync({});

      res.json({
        success: true,
        couplets,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(total / limit),
          totalCouplets: total,
          hasNext: skip + limit < total,
          hasPrev: page > 1
        }
      });
    } catch (err) {
      next(err);
    }
  });

// Search couplets. Must stay above /:number, which would match it first
router.get('/search',
  validateSearch,
  validatePagination,
  validateFilters,
  validateTranslators,
  async (req, res, next) => {
    const searchTerm = req.query.q?.trim().normalize('NFC');
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;
    const translators = req.query.translators ? req.query.translators.split(',').map(t => t.trim()) : [];
    const chapterNumber = req.query.chapter ? parseInt(req.query.chapter) : null;
    const sectionNumber = req.query.section ? parseInt(req.query.section) : null;
    const divisionNumber = req.query.division ? parseInt(req.query.division) : null;

    try {
      let query = {};

      if (searchTerm) {
        const pattern = new RegExp(escapeRegExp(searchTerm), 'i');
        query.$or = [
          { tamil: pattern },
          { tamil_traditional: pattern },
          { 'chapter.name': pattern },
          { 'chapter.transliteration': pattern },
          { 'chapter.translation': pattern }
        ];

        if (req.query.in !== 'verse') {
          query.$or.push(
            { 'translations.en.text': pattern },
            { 'translations.en.explanation': pattern },
            { 'tamil_interpretations.text': pattern }
          );
        }

        // Several words may be spaced differently or run across both lines
        const squashed = squash(searchTerm);
        if (/\s/.test(searchTerm) && squashed) {
          query.$or.push({
            $where() {
              return [this.tamil, this.tamil_traditional]
                .some(lines => squash(lines.join('')).includes(squashed));
            }
          });
        }
      }

      if (chapterNumber) query['chapter.number'] = chapterNumber;
      if (sectionNumber) query['section.number'] = sectionNumber;
      if (divisionNumber) query['division.number'] = divisionNumber;

      const [allCouplets, total] = await Promise.all([
        findAsync(query),
        countAsync(query)
      ]);

      let couplets = allCouplets
        .sort((a, b) => a.number - b.number)
        .slice(skip, skip + limit);

      if (translators.length > 0) {
        couplets = couplets.map(c => filterTranslations(c, translators));
      }

      res.json({
        success: true,
        couplets,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(total / limit),
          totalResults: total,
          hasNext: skip + limit < total,
          hasPrev: page > 1
        },
        filters: {
          division: divisionNumber,
          chapter: chapterNumber,
          section: sectionNumber,
          searchTerm,
          translators: translators.length > 0 ? translators : null
        }
      });
    } catch (err) {
      next(err);
    }
  }
);

// Get a specific couplet
router.get('/:number',
  validateCoupletNumber,
  validateTranslators,
  async (req, res, next) => {
    const coupletNumber = parseInt(req.params.number);
    const translators = req.query.translators ? req.query.translators.split(',').map(t => t.trim()) : [];

    try {
      let couplet = await findOneAsync({ number: coupletNumber });

      if (!couplet) {
        return res.status(404).json({
          success: false,
          error: 'Couplet not found'
        });
      }

      if (translators.length > 0) {
        couplet = filterTranslations(couplet, translators);
      }

      res.json({ success: true, ...couplet });
    } catch (err) {
      next(err);
    }
  });

module.exports = router;