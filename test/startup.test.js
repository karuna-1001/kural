const { execFileSync } = require('child_process');
const path = require('path');
const request = require('supertest');

let app;

beforeAll(() => {
  execFileSync('node', [path.join(__dirname, '../scripts/build-db.js')]);
  app = require('../src/server');
});

// Both routes read the same NeDB file; opening it twice crashed the server.
test('couplets and translators routes load and serve together', async () => {
  const couplet = await request(app).get('/api/couplets/1');
  expect(couplet.status).toBe(200);
  expect(couplet.body.number).toBe(1);

  const translators = await request(app).get('/api/translators');
  expect(translators.status).toBe(200);
  expect(translators.body.translators.en.length).toBeGreaterThan(0);
});

test('opens the database file only once', () => {
  const Datastore = require('nedb');
  const db = require('../src/db');
  expect(db).toBeInstanceOf(Datastore);

  const fs = require('fs');
  const routesDir = path.join(__dirname, '../src/routes');
  for (const file of fs.readdirSync(routesDir)) {
    const source = fs.readFileSync(path.join(routesDir, file), 'utf8');
    expect(source).not.toMatch(/new Datastore/);
  }
});
