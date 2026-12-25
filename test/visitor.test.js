const request = require('./request');

const left = async (address) => +(await request.get('/api/couplets/1').set('CF-Connecting-IP', address)).headers['ratelimit-remaining'];
afterEach(() => { delete process.env.RENDER; });

test('on Render each visitor has a limit of their own', async () => {
  process.env.RENDER = 'true';
  expect([await left('203.0.113.1'), await left('203.0.113.1'), await left('203.0.113.2')]).toEqual([999, 998, 999]);
});

test('elsewhere nobody can get a new limit by sending the header', async () => {
  const first = await left('203.0.113.3');
  expect(await left('203.0.113.4')).toBe(first - 1);
});
