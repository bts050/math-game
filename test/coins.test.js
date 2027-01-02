// Coins and prizes: what a problem pays, the wallet, and how backups combine
// spends (coins never double, spent coins never come back).
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { loadMG } = require('./helpers');

const MG = loadMG(['js/util.js', 'js/coins.js', 'js/backup.js']);
const { forAttempt, wallet, canAsk, canGive, ask, decide, checkPrize, EXAMPLES } = MG.coins;

const step = (wrong = 0, shown = false) => ({ id: 's', wrong, nudges: 0, shown });

test('a problem pays 1 coin per star, more at higher levels and for a fixed mistake', () => {
  assert.strictEqual(forAttempt({ mode: 'process', tier: 1, stars: 3, steps: [step(), step()] }), 3);
  assert.strictEqual(forAttempt({ mode: 'process', tier: 2, stars: 3, steps: [step()] }), 4);
  assert.strictEqual(forAttempt({ mode: 'process', tier: 3, stars: 3, steps: [step()] }), 5);
  assert.strictEqual(forAttempt({ mode: 'process', tier: 1, stars: 2, steps: [step(1), step()] }), 3, 'fixed it: 2 stars + 1');
  assert.strictEqual(forAttempt({ mode: 'process', tier: 1, stars: 1, steps: [step(2, true)] }), 1, 'shown the answer: no fix coin');
  assert.strictEqual(forAttempt({ mode: 'solve', tier: 3, stars: 3, first_try_correct: true }), 5);
  assert.strictEqual(forAttempt({ mode: 'solve', tier: 1, stars: 1, first_try_correct: false }), 2, 'right on the second try');
  assert.strictEqual(forAttempt({ mode: 'solve', tier: 3, stars: 0, first_try_correct: false }), 0, 'wrong twice pays nothing');
  // a perfect easy problem never pays more than a perfect hard one
  assert.ok(forAttempt({ mode: 'process', tier: 1, stars: 3, steps: [] }) < forAttempt({ mode: 'process', tier: 3, stars: 3, steps: [] }));
});

test('old attempts (before coins) pay 1 coin per star, once', () => {
  const old = [{ id: 'a', stars: 3 }, { id: 'b', stars: 2 }, { id: 'c', stars: 0 }];
  const fresh = [{ id: 'd', stars: 3, coins: 5 }];
  assert.strictEqual(wallet(old).earned, 5);
  assert.strictEqual(wallet([...old, ...fresh]).earned, 10);
});

test('the wallet: given prizes come off, asked ones are held, the rest changes nothing', () => {
  const at = [{ id: 'a', stars: 3, coins: 50 }, { id: 'b', stars: 3, coins: 50 }];
  const p = { id: 'p', name: 'Treat', emoji: '🍪', cost: 40 };
  const s1 = ask('k', p, '2027-01-02T10:00:00Z', 's1');
  let w = wallet(at, [s1]);
  assert.deepEqual([w.earned, w.spent, w.held, w.balance, w.free].join(), '100,0,40,100,60');
  assert.ok(canAsk(w, 60) && !canAsk(w, 61), 'asked coins are held');
  assert.ok(canGive(w, s1));
  const given = decide(s1, 'given', '2027-01-02T11:00:00Z');
  w = wallet(at, [given, decide(ask('k', p, 'x', 's2'), 'declined', 'y'), decide(ask('k', p, 'x', 's3'), 'cancelled', 'y')]);
  assert.deepEqual([w.spent, w.held, w.balance, w.free].join(), '40,0,60,60');
  assert.ok(!canGive(w, given), 'a request is given once');
  assert.ok(!canGive(wallet([{ id: 'a', coins: 10 }], [s1]), s1), 'not enough coins');
});

test('prizes a grown-up types are checked', () => {
  assert.strictEqual(checkPrize({ name: ' Park ', cost: '30', emoji: '🚲' }).prize.name, 'Park');
  assert.strictEqual(checkPrize({ name: 'Park', cost: '30', emoji: '🚲' }).prize.cost, 30);
  assert.strictEqual(checkPrize({ name: 'Park', cost: '30', emoji: 'x' }).prize.emoji, MG.coins.PRIZE_EMOJI[0]);
  assert.strictEqual(checkPrize({ name: '', cost: 30 }).ok, false);
  assert.strictEqual(checkPrize({ name: 'A', cost: 0 }).ok, false);
  assert.strictEqual(checkPrize({ name: 'A', cost: 2.5 }).ok, false);
  assert.strictEqual(checkPrize({ name: 'A', cost: 10000 }).ok, false);
  assert.strictEqual(new Set(EXAMPLES.map((p) => p.id)).size, EXAMPLES.length);
  for (const p of EXAMPLES) assert.ok(checkPrize(p).ok, p.name);
});

// ---- backups ----
const kid = { id: 'k', display_name: 'K', updated_at: '2027-01-01T00:00:00Z' };
const base = () => ({ kids: [kid], sessions: [], attempts: [{ id: 'a1', kid_id: 'k', stars: 3, coins: 100 }], skill_overrides: [], prizes: [...EXAMPLES], spends: [] });
const merge = (dev, inc) => {
  const plan = MG.backup.planMerge(dev, inc);
  const out = {};
  for (const s of MG.backup.STORES) {
    const m = new Map((dev[s] || []).map((r) => [r.id || `${r.kid_id}|${r.skill_id}`, r]));
    for (const r of plan.put[s]) m.set(r.id || `${r.kid_id}|${r.skill_id}`, r);
    out[s] = [...m.values()];
  }
  return out;
};

test('restoring a backup twice never doubles coins, and spent coins stay spent', () => {
  const prize = EXAMPLES[0];
  const dev = base();
  const s = ask('k', prize, '2027-01-02T10:00:00Z', 's1');
  const backup = { ...base(), spends: [s] }; // made while the request was waiting
  dev.spends = [decide(s, 'given', '2027-01-02T12:00:00Z')]; // then the parent said yes
  let now = merge(dev, backup);
  now = merge(now, backup);
  const w = wallet(now.attempts, now.spends);
  assert.strictEqual(w.earned, 100, 'attempts counted once');
  assert.strictEqual(w.spent, prize.cost, 'still given: the coins do not come back');
  assert.strictEqual(w.held, 0);
});

test('a yes on either device wins over a no or a take-back on the other', () => {
  const s = ask('k', EXAMPLES[1], '2027-01-02T10:00:00Z', 's1');
  const given = { ...base(), spends: [decide(s, 'given', '2027-01-02T11:00:00Z')] };
  const declinedLater = { ...base(), spends: [decide(s, 'declined', '2027-01-02T13:00:00Z')] };
  assert.strictEqual(merge(given, declinedLater).spends[0].status, 'given');
  assert.strictEqual(merge(declinedLater, given).spends[0].status, 'given');
  const asked = { ...base(), spends: [s] };
  assert.strictEqual(merge(asked, declinedLater).spends[0].status, 'declined', 'a decision beats waiting');
  assert.strictEqual(merge(declinedLater, asked).spends[0].status, 'declined');
});

test('prizes combine by id: newest wins, a removed prize stays removed, examples are not doubled', () => {
  const dev = base();
  const removed = { ...EXAMPLES[2], removed_at: '2027-01-03T00:00:00Z', updated_at: '2027-01-03T00:00:00Z' };
  dev.prizes = dev.prizes.map((p) => (p.id === removed.id ? removed : p));
  const out = merge(dev, base());
  assert.strictEqual(out.prizes.length, EXAMPLES.length);
  assert.ok(out.prizes.find((p) => p.id === removed.id).removed_at);
  const priced = merge(base(), { ...base(), prizes: [{ ...EXAMPLES[0], cost: 99, updated_at: '2027-01-05T00:00:00Z' }] });
  assert.strictEqual(priced.prizes.find((p) => p.id === EXAMPLES[0].id).cost, 99);
});

test('an old backup (no prizes or spends) still reads, and spends need a kid', () => {
  const old = { app: 'math-game', format: 1, schema_version: 1, exported_at: 'x', data: { kids: [kid], sessions: [], attempts: [], skill_overrides: [] } };
  assert.strictEqual(MG.backup.validate(old, { maxSchemaVersion: 2 }).ok, true);
  const bad = { ...old, schema_version: 2, data: { ...old.data, spends: [{ id: 's' }] } };
  assert.strictEqual(MG.backup.validate(bad, { maxSchemaVersion: 2 }).ok, false);
  const stranger = MG.backup.planMerge(base(), { ...base(), kids: [], spends: [{ id: 's9', kid_id: 'nobody', status: 'given', cost: 5 }] });
  assert.strictEqual(stranger.put.spends.length, 0);
});
