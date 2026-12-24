const { execFileSync } = require('child_process');
const path = require('path');

module.exports = () => {
  execFileSync(process.execPath, [path.join(__dirname, '../scripts/build-db.js')]);
};
