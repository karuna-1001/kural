// The process that draws, for pictures.js. It ends when the server does
const { drawPicture } = require('./draw');

process.on('message', async (subject) => {
  let answer;
  try {
    answer = { png: await drawPicture(subject) };
  } catch (err) {
    answer = { error: err.message };
  }
  global.gc(); // or the memory of many pictures piles up
  process.send({ ...answer, memory: process.memoryUsage().rss });
});
