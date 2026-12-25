const http = require('http');
const request = require('supertest');
const app = require('../src/server');

// One server for the test file. Left to itself, supertest starts one for each request on a port that
// macOS may also have given to another program on 127.0.0.1, and that program then answers
const server = http.createServer(app);
beforeAll(done => { server.listen(0, '127.0.0.1', done); });
afterAll(done => { server.close(done); });

module.exports = request(server);
