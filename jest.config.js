module.exports = {
  globalSetup: './test/build-db.js',
  // Every test file opens the same NeDB file, so they can't run in parallel
  maxWorkers: 1
};
