const express = require('express');
const router = express.Router();
const db = require('../db');
const { validateLanguage } = require('../middleware/validators');

// Get all available translators
router.get('/', validateLanguage, async (req, res, next) => {
  try {
    const lang = req.query.lang;

    const couplets = await new Promise((resolve, reject) => {
      db.find({}, (err, docs) => err ? reject(err) : resolve(docs));
    });

    if (!couplets || couplets.length === 0) {
      return res.json({
        success: true,
        translators: { en: [], hi: [], ta: [] }
      });
    }

    const translatorsMap = { en: new Map(), hi: new Map(), ta: new Map() };

    couplets.forEach(couplet => {
      if (couplet.translations) {
        Object.entries(couplet.translations).forEach(([language, translations]) => {
          translations.forEach(translation => {
            if (translation.author) {
              const id = translation.author.toLowerCase().replace(/[^a-z0-9]/g, '');
              if (!translatorsMap[language].has(id)) {
                translatorsMap[language].set(id, {
                  id: id,
                  name: translation.author,
                  year: translation.year,
                  language: language,
                  type: 'translation'
                });
              }
            }
          });
        });
      }

      if (couplet.tamil_interpretations) {
        couplet.tamil_interpretations.forEach(interpretation => {
          if (interpretation.author) {
            const id = interpretation.author.toLowerCase().replace(/[^a-z0-9]/g, '');
            if (!translatorsMap.ta.has(id)) {
              translatorsMap.ta.set(id, {
                id: id,
                name: interpretation.author,
                year: interpretation.year,
                language: 'ta',
                type: 'commentary'
              });
            }
          }
        });
      }
    });

    const result = {
      en: Array.from(translatorsMap.en.values()).sort((a, b) => a.year - b.year),
      hi: Array.from(translatorsMap.hi.values()).sort((a, b) => a.year - b.year),
      ta: Array.from(translatorsMap.ta.values()).sort((a, b) => a.year - b.year)
    };

    if (lang && ['en', 'hi', 'ta'].includes(lang)) {
      return res.json({
        success: true,
        translators: { [lang]: result[lang] }
      });
    }

    res.json({
      success: true,
      translators: result
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
