// Sticker book, streak, the week's numbers, mastery and the most-missed step.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { loadMG } = require('./helpers');

const MG = loadMG(['js/util.js', 'js/progress.js', 'js/rewards.js']);
const R = MG.rewards;
const P = MG.progress;

test('a sticker every 25 stars, in list order', () => {
  assert.strictEqual(R.stickers(0).count, 0);
  assert.strictEqual(R.stickers(24).toNext, 1);
  assert.strictEqual(R.stickers(25).count, 1);
  assert.strictEqual(R.stickers(25).earned[0].name, R.STICKERS[0].name);
  assert.strictEqual(R.stickers(60).intoNext, 10);
  const all = R.stickers(R.STARS_PER_STICKER * R.STICKERS.length + 40);
  assert.strictEqual(all.count, R.STICKERS.length);
  assert.strictEqual(all.next, null);
  assert.strictEqual(new Set(R.STICKERS.map((s) => s.name)).size, R.STICKERS.length, 'names distinct');
});

test('a new sticker only when a multiple of 25 is crossed', () => {
  assert.strictEqual(R.newSticker(22, 24), null);
  assert.strictEqual(R.newSticker(23, 26).name, R.STICKERS[0].name);
  assert.strictEqual(R.newSticker(49, 50).name, R.STICKERS[1].name);
});

const at = (day, hour, extra = {}) => ({ created_at: new Date(2026, 11, day, hour, 0, 0).toISOString(), stars: 3, duration_ms: 60000, ...extra });
const many = (day, n) => Array.from({ length: n }, (_, i) => at(day, 9 + (i % 8)));

test('streak: days with 5 problems count, missed days pause it', () => {
  const today = R.dayKey(new Date(2026, 11, 22, 12).toISOString());
  const s = R.streak([...many(15, 5), ...many(16, 6), ...many(17, 2), ...many(21, 5), ...many(22, 3)], today);
  assert.strictEqual(s.days, 3, 'the 15th, 16th and 21st; a 2-problem day and the gap do not reset it');
  assert.strictEqual(s.todayCount, 3);
  assert.strictEqual(s.todayDone, false);
  assert.strictEqual(R.streak([...many(22, 5)], today).todayDone, true);
  assert.strictEqual(R.streak([], today).days, 0);
});

test('the last 7 days: problems, stars, minutes', () => {
  const now = new Date(2026, 11, 22, 12).toISOString();
  const w = R.week([...many(10, 4), ...many(20, 3), at(22, 8, { stars: 1, duration_ms: 90000 })], now);
  assert.deepStrictEqual({ ...w }, { problems: 4, stars: 10, minutes: 5 });
});

test('mastered: 8 of the last 10 solve problems right first try at the top tier', () => {
  const solve = (tier, stars) => ({ mode: 'solve', tier, stars, created_at: '2026-12-01T00:00:00Z' });
  const learn = Array.from({ length: 3 }, () => ({ mode: 'process', tier: 1, stars: 3, created_at: '2026-11-01T00:00:00Z' }));
  const eight = [...learn, ...Array.from({ length: 8 }, () => solve(3, 3)), solve(3, 1), solve(3, 0)];
  assert.strictEqual(P.skillSummary(eight).mastered, true);
  assert.strictEqual(P.skillSummary(eight).status, 'mastered');
  const lowTier = [...learn, ...Array.from({ length: 10 }, () => solve(2, 3))];
  assert.strictEqual(P.skillSummary(lowTier).status, 'solve');
  assert.strictEqual(P.skillSummary(learn.slice(0, 1)).status, 'learning');
  assert.strictEqual(P.skillSummary([]).status, 'new');
});

test('most-missed learn step, with right-side steps counted as one', () => {
  const a = (steps) => ({ mode: 'process', steps });
  const s = (id, wrong = 0, shown = false) => ({ id, wrong, nudges: 0, shown });
  const m = P.mostMissed([
    a([s('whole', 1), s('sign'), s('related')]),
    a([s('left'), s('r_whole', 1, true), s('r_sign', 1)]),
    { mode: 'solve', steps: [s('solve', 5)] },
  ]);
  assert.deepStrictEqual({ ...m }, { id: 'whole', misses: 3, attempts: 2 });
  assert.strictEqual(P.mostMissed([a([s('x')])]), null);
});

test('stickers already earned never change: the first ones stay in place', () => {
  const first = ['Unicorn', 'Rocket', 'Rainbow', 'Dinosaur', 'Donut', 'Octopus', 'Football', 'Guitar', 'Butterfly', 'Pizza'];
  assert.strictEqual(R.FIXED, first.length);
  assert.deepStrictEqual(R.STICKERS.slice(0, R.FIXED).map((s) => s.name).join(','), first.join(','));
  assert.ok(R.STICKERS.some((s) => s.name === 'Rhino') && R.STICKERS.filter((s) => /Puppy|Dog|Poodle/.test(s.name)).length >= 3, 'dogs and a rhino');
  assert.strictEqual(new Set(R.STICKERS.map((s) => s.emoji)).size, R.STICKERS.length, 'pictures distinct');
  assert.ok(R.STICKERS.every((s) => !s.emoji.includes('\u200d')), 'no joined emoji');
});
