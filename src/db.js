const path = require('path');
const util = require('util');

// NeDB 1.x relies on util helpers that newer Node.js versions removed
if (!util.isDate && typeof util.types?.isDate === 'function') {
  util.isDate = util.types.isDate;
}
if (!util.isRegExp) {
  util.isRegExp = function isRegExp(obj) {
    return Object.prototype.toString.call(obj) === '[object RegExp]';
  };
}

const Datastore = require('nedb');

// Open the database file only here. NeDB rewrites the file when it loads, so
// a second Datastore on the same file races with this one and crashes startup.
const db = new Datastore({
  filename: path.join(__dirname, '../data/thirukkural.db'),
  autoload: true,
  serialize: (obj) => JSON.stringify(obj, (key, value) =>
    value instanceof Date ? value.toISOString() : value
  ),
  deserialize: (str) => JSON.parse(str, (key, value) =>
    typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}.\d{3}Z$/.test(value)
      ? new Date(value) : value
  )
});

db.ensureIndex({ fieldName: 'number', unique: true });
db.ensureIndex({ fieldName: 'division.number' });
db.ensureIndex({ fieldName: 'section.number' });
db.ensureIndex({ fieldName: 'chapter.number' });

module.exports = db;
