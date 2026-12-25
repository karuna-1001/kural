// Draws each picture once and keeps the latest, because drawing is the heaviest work the server has.
// It is done by a helper process: the drawing tool can crash, and that must not stop the website
const path = require('path');
const { fork } = require('child_process');

const KEPT_BYTES = 60e6, MOST_WAITING = 60;
const HELPER_BYTES = 250e6; // a helper that has grown larger is replaced; a small server has 512 MB in all
const kept = new Map(); // oldest use first
const underway = new Map();
const waiting = [];
let bytes = 0, drawing = false;

let helper, answer; // answer: { resolve, reject } of the picture being drawn
function startHelper() {
  const started = fork(path.join(__dirname, 'helper.js'), { serialization: 'advanced', execArgv: ['--expose-gc'] });
  started.on('message', ({ png, error, memory }) => {
    if (memory > HELPER_BYTES) {
      helper = undefined;
      started.kill();
    }
    if (error) answer.reject(new Error(error));
    else answer.resolve(Buffer.from(png));
  });
  const ended = (reason) => {
    if (helper !== started) return;
    helper = undefined; // the next picture starts another
    answer?.reject(new Error(`The picture could not be drawn (${reason})`));
  };
  started.on('error', (err) => ended(err.message));
  started.on('exit', (code, signal) => ended(signal || code));
  started.unref(); // it does not keep the server from stopping
  started.channel.unref();
  return started;
}
const drawPicture = (subject) => new Promise((resolve, reject) => {
  helper ??= startHelper();
  answer = { resolve, reject };
  helper.send(subject, (err) => err && reject(err));
});

// One picture at a time, which leaves the server room for everything else
async function inTurn(work) {
  if (drawing) {
    if (waiting.length >= MOST_WAITING) throw Object.assign(new Error('Too many pictures are being drawn. Try again in a minute'), { status: 503 });
    await new Promise(go => waiting.push(go)); // the one that finishes hands over its place
  }
  drawing = true;
  try {
    return await work();
  } finally {
    if (waiting.length) waiting.shift()();
    else drawing = false;
  }
}

async function draw(key, subject) {
  try {
    const png = await inTurn(() => drawPicture(subject));
    kept.set(key, png);
    bytes += png.length;
    for (const [old, { length }] of kept) {
      if (bytes <= KEPT_BYTES) break;
      kept.delete(old);
      bytes -= length;
    }
    return png;
  } finally {
    underway.delete(key);
  }
}

async function pictureOf(subject) {
  const key = JSON.stringify(subject), png = kept.get(key);
  if (png) {
    kept.delete(key);
    kept.set(key, png); // now the newest
    return png;
  }
  if (!underway.has(key)) underway.set(key, draw(key, subject));
  return underway.get(key);
}

module.exports = { pictureOf };
