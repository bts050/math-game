// Sticker book, streak, the week's numbers, mastery and the most-missed step.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { loadMG } = require('./helpers');

const MG = loadMG(['js/util.js', 'js/progress.js', 'js/rewards.js']);
const R = MG.rewards;
const P = MG.progress;

// attempts one minute apart, 3 stars each; old: true leaves out the
// `sticker` field, like attempts saved before stickers were recorded
let clock = 0;
const play = (n, { old = false, stars = 3, sticker } = {}) => Array.from({ length: n }, () => {
  clock += 1;
  const a = { id: 'a' + String(clock).padStart(6, '0'), created_at: new Date(Date.UTC(2026, 11, 1) + clock * 60000).toISOString(), stars };
  if (!old) a.sticker = sticker === undefined ? null : sticker;
  return a;
});
const names = (book) => book.earned.map((x) => x.name).join(',');

test('a sticker every 25 stars; a new kid gets the puppy, then the rhino', () => {
  assert.strictEqual(R.book([]).count, 0);
  assert.strictEqual(R.book([]).next.name, 'Puppy');
  assert.strictEqual(R.book(play(8)).toNext, 1);
  const b = R.book(play(20));
  assert.strictEqual(names(b), 'Puppy,Rhino');
  assert.strictEqual(b.intoNext, 10);
  assert.strictEqual(b.stars, 60);
  const all = R.book(play(R.STICKERS.length * 9 + 5));
  assert.strictEqual(all.count, R.STICKERS.length, 'every sticker can be earned');
  assert.strictEqual(all.next, null);
});

test('stickers earned before the list grew stay exactly as they were, however many', () => {
  const FIRST = ['Unicorn', 'Rocket', 'Rainbow', 'Dinosaur', 'Donut', 'Octopus', 'Football', 'Guitar', 'Butterfly', 'Pizza', 'Whale', 'Castle', 'Sunflower', 'Lion', 'Paint set'];
  for (const n of [1, 3, 10, 12, 15]) {
    const old = play(Math.ceil((25 * n) / 3), { old: true });
    assert.strictEqual(names(R.book(old)), FIRST.slice(0, n).join(','), n + ' old stickers');
    // then playing on: the old ones stay, new ones come next, dogs first
    const b = R.book([...old, ...play(17)]);
    assert.strictEqual(names(b).split(',').slice(0, n).join(','), FIRST.slice(0, n).join(','));
    assert.deepStrictEqual(b.earned.slice(n).map((x) => x.name).join(','), 'Puppy,Rhino');
  }
});

test('an older backup restored, or attempts merged in later, keeps earned stickers', () => {
  const old = play(30, { old: true }); // 90 stars: Unicorn, Rocket, Rainbow
  const later = play(20); // 60 more
  const both = R.book([...later, ...old]); // order of the list does not matter
  assert.strictEqual(names(both), 'Unicorn,Rocket,Rainbow,Puppy,Rhino,Poodle');
  assert.strictEqual(names(R.book(old)), 'Unicorn,Rocket,Rainbow', 'restoring only the old backup');
});

test('the sticker recorded on an attempt is the one in the book', () => {
  const before = play(8);
  const next = play(1)[0];
  const s = R.newSticker(before, next);
  assert.strictEqual(s.name, 'Puppy');
  assert.strictEqual(R.newSticker(play(3), play(1)[0]), null);
  // a recorded sticker wins, even if it is not next in the list
  const rec = [...play(8), ...play(1, { sticker: 'Rhino' }), ...play(8), ...play(1)];
  assert.strictEqual(names(R.book(rec)), 'Rhino,Puppy');
  // a recorded sticker already in the book (or unknown) falls back to the next free one
  const dup = [...play(8), ...play(1, { sticker: 'Rhino' }), ...play(8), ...play(1, { sticker: 'Rhino' }), ...play(8), ...play(1, { sticker: 'Nope' })];
  assert.strictEqual(names(R.book(dup)), 'Rhino,Puppy,Poodle');
});

test('sticker list: unique names and pictures, dogs and a rhino, no joined emoji', () => {
  assert.strictEqual(new Set(R.STICKERS.map((x) => x.name)).size, R.STICKERS.length);
  assert.strictEqual(new Set(R.STICKERS.map((x) => x.emoji)).size, R.STICKERS.length);
  assert.ok(R.STICKERS.every((x) => !x.emoji.includes('\u200d')));
  assert.strictEqual(R.FIRST_ORDER.length, 40);
  assert.ok(R.FIRST_ORDER.every(Boolean), 'every old sticker is still in the list');
  for (const n of ['Puppy', 'Dog', 'Poodle', 'Guide dog', 'Rhino']) assert.ok(R.STICKERS.some((x) => x.name === n), n);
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
