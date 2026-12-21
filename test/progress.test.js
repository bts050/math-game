// Tests for stars, tier moves and solve-mode unlocking. Run: node --test
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { loadMG } = require('./helpers');

const MG = loadMG(['js/util.js', 'js/progress.js']);
const P = MG.progress;
const step = (o = {}) => ({ wrong: 0, nudges: 0, shown: false, ...o });

test('learn-mode stars', () => {
  assert.strictEqual(P.processStars([step(), step(), step()]), 3);
  assert.strictEqual(P.processStars([step({ wrong: 1 }), step(), step()]), 2);
  assert.strictEqual(P.processStars([step({ nudges: 1 }), step(), step()]), 2);
  assert.strictEqual(P.processStars([step({ wrong: 1 }), step({ nudges: 1 }), step()]), 1);
  assert.strictEqual(P.processStars([step({ shown: true }), step(), step()]), 1);
});

test('solve-mode stars', () => {
  assert.strictEqual(P.solveStars(1, true), 3);
  assert.strictEqual(P.solveStars(2, true), 1);
  assert.strictEqual(P.solveStars(2, false), 0);
});

test('setup is graded apart from the answer', () => {
  assert.strictEqual(P.setupCorrect([step(), step(), step({ wrong: 2 })]), true);
  assert.strictEqual(P.setupCorrect([step({ wrong: 1 }), step(), step()]), false);
});

test('3 perfect in a row moves up; 2 misses move down with a hint', () => {
  let s = { tier: 1, maxTier: 3, right: 0, miss: 0 };
  s = P.moveTier(s, 3); s = P.moveTier(s, 3);
  assert.strictEqual(s.tier, 1);
  s = P.moveTier(s, 3);
  assert.strictEqual(s.tier, 2);
  s = P.moveTier(s, 1);
  assert.strictEqual(s.autoHint, false);
  s = P.moveTier(s, 0);
  assert.strictEqual(s.tier, 1);
  assert.strictEqual(s.autoHint, true);
  // a 2-star problem breaks both streaks
  s = P.moveTier({ tier: 2, maxTier: 3, right: 2, miss: 0 }, 2);
  assert.strictEqual(s.right, 0);
  // never above the top tier
  s = P.moveTier({ tier: 3, maxTier: 3, right: 2, miss: 0 }, 3);
  assert.strictEqual(s.tier, 3);
});

test('solve mode unlocks after 3 three-star learn problems; start tier carries over', () => {
  const a = (stars, mode, t, next) => ({ stars, mode, tier: t, next_tier: next, created_at: `2026-12-21T00:00:0${t}${stars}Z` });
  let sum = P.skillSummary([a(3, 'process', 1, 1), a(2, 'process', 1, 1), a(3, 'process', 1, 1)]);
  assert.strictEqual(sum.solveUnlocked, false);
  assert.strictEqual(sum.toUnlock, 1);
  sum = P.skillSummary([a(3, 'process', 1, 1), a(3, 'process', 1, 1), a(3, 'process', 1, 2)]);
  assert.strictEqual(sum.solveUnlocked, true);
  assert.strictEqual(sum.startTier, 2);
  assert.strictEqual(sum.stars, 9);
  assert.strictEqual(P.skillSummary([]).startTier, 1);
  assert.strictEqual(P.skillSummary([], { kid_id: 'k', skill_id: 's', unlocked: true }).solveUnlocked, true);
});
