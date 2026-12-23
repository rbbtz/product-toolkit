const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../src/models.js');
const near = (a, b, e) => assert.ok(Math.abs(a - b) <= e, `${a} is not within ${e} of ${b}`);
test('normal curve matches published values', () => {
  near(M.below(1.96), 0.975, 1e-4);
  near(M.cut(0.975), 1.95996, 1e-3);
  near(M.cut(0.8), 0.84162, 1e-3);
});
test('sample size matches the textbook answer', () => near(M.Test.group(0.1, 0.12), 3841, 3));
test('a simulated test of that size finds the change about 80% of the time', () => {
  const r = M.random(2),
    n = M.Test.group(0.1, 0.13);
  let hit = 0;
  for (let k = 0; k < 600; k++) {
    let a = 0,
      b = 0;
    for (let i = 0; i < n; i++) {
      a += r() < 0.1;
      b += r() < 0.13;
    }
    const p = (a + b) / (2 * n),
      z = (b - a) / n / Math.sqrt((2 * p * (1 - p)) / n);
    if (Math.abs(z) > 1.96) hit++;
  }
  near(hit / 600, 0.8, 0.05);
});
test('the smallest visible change takes exactly the time allowed', () => {
  const s = M.Test.smallest(0.05, 2000, 14);
  near(M.Test.days(0.05, s, 2000), 14, 1);
});
test('steady work gives one certain date', () => {
  const s = M.Ship.run({ left: 20, history: [5, 5, 5] });
  assert.equal(s.at(0.05), 4);
  assert.equal(s.at(0.95), 4);
  assert.equal(M.Ship.run({ left: 5, history: [0, 0] }), null);
});
test('losing exactly the limit leaves profit unchanged', () => {
  const l = M.Price.limit(50, 10, 0.2);
  near(M.Price.profit(50, 10, 0.2, l, 1000), M.Price.profit(50, 10, 0, 0, 1000), 1e-6);
});
test('mix and behavior add up to the whole change', () => {
  const rows = [
      { people1: 800, rate1: 60, people2: 500, rate2: 63 },
      { people1: 200, rate1: 25, people2: 900, rate2: 28 },
    ],
    s = M.Mix.split(rows);
  near(s.behavior + s.mix, s.b - s.a, 1e-12);
  assert.ok(s.b < s.a && s.behavior > 0);
});
test('Erlang C matches a known case', () => {
  near(M.Queue.wait(60, 1, 2).waits, 1 / 3, 1e-9);
  near(M.Queue.wait(30, 1, 1).waits, 0.5, 1e-9);
  assert.equal(M.Queue.wait(60, 2, 2), null);
});
test('reading a test: a known example, and no difference gives no evidence', () => {
  const r = M.Test.read(1000, 100, 1000, 130);
  assert.ok(Math.abs(r.d - 0.03) < 1e-12);
  assert.ok(Math.abs(r.value - 0.0355) < 0.001, r.value);
  assert.ok(r.low > 0 && r.high < 0.06);
  assert.ok(Math.abs(M.Test.read(500, 50, 500, 50).value - 1) < 1e-6);
});
test('the cone narrows to nothing and agrees with the forecast', () => {
  const o = { left: 42, history: [4, 7, 3, 6, 0, 8, 5, 4], grow: 1 },
    c = M.Ship.cone({ ...o, weeks: 40 }),
    r = M.Ship.run(o);
  assert.equal(c[0].half, 42);
  assert.equal(c[40].high, 0);
  const w = r.at(0.5);
  assert.ok(c[w + 1].half === 0 && c[w - 2].half > 0);
});
test('cutting to the size that fits gives 85 in 100, and one more item does not', () => {
  const o = { left: 42, history: [4, 7, 3, 6, 0, 8, 5, 4], grow: 1 },
    n = M.Ship.fits(10, o),
    ch = (left) => M.Ship.chance(M.Ship.run({ ...o, left, runs: 2000 }).weeks, 10);
  assert.ok(n > 0 && n < 42 && ch(n) >= 0.85 && ch(n + 1) < 0.85);
});
test('quiet hours need fewer people than busy ones', () => {
  const d = M.Queue.day(60, 8, 1, [0.2, 1, 0]);
  assert.ok(d[0].people < d[1].people);
  assert.equal(d[1].people, M.Queue.need(60, 8, 1));
  assert.equal(d[2].people, 0);
});
test('a simulated hour never double books a desk', () => {
  const h = M.Queue.hour(60, 8, 9);
  for (let d = 0; d < 9; d++) {
    const mine = h.filter((x) => x.d === d).sort((a, b) => a.begin - b.begin);
    for (let i = 1; i < mine.length; i++) assert.ok(mine[i].begin >= mine[i - 1].end - 1e-9);
  }
  assert.ok(h.every((x) => x.begin >= x.t));
});
