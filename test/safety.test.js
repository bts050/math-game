// Tests for bringing removed players back and the parent PIN rules. Run: node --test
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { loadMG } = require('./helpers');

const MG = loadMG(['js/util.js', 'js/safety.js', 'js/backup.js']);
const { daysLeft, expired, isRemoved, validPin, resetHoursLeft } = MG.safety;
const { planMerge } = MG.backup;

test('a removed player can be brought back for 30 days, then expires', () => {
  const at = '2026-12-01T12:00:00.000Z';
  assert.strictEqual(daysLeft(at, at), 30);
  assert.strictEqual(daysLeft(at, '2026-12-31T11:59:00.000Z'), 1);
  assert.strictEqual(expired({ removed_at: at }, '2026-12-31T11:59:00.000Z'), false);
  assert.strictEqual(expired({ removed_at: at }, '2026-12-31T12:00:00.000Z'), true);
});

test('normal players, odd dates and a clock set back never expire', () => {
  assert.strictEqual(isRemoved({ id: 'a' }), false);
  assert.strictEqual(isRemoved({ removed_at: null }), false);
  assert.strictEqual(expired({ id: 'a' }, '2030-01-01T00:00:00Z'), false);
  assert.strictEqual(expired({ removed_at: 'garbage' }, '2030-01-01T00:00:00Z'), false);
  assert.strictEqual(daysLeft('2026-12-31T00:00:00Z', '2026-01-01T00:00:00Z'), 30);
});

test('a PIN is exactly 4 digits', () => {
  assert.ok(validPin('0427'));
  for (const bad of ['', '123', '12345', '12a4', null]) assert.strictEqual(validPin(bad), false);
});

test('a forgotten PIN can be replaced after 24 hours, not before', () => {
  const at = '2026-12-01T12:00:00Z';
  assert.strictEqual(resetHoursLeft(null, at), null);
  assert.strictEqual(resetHoursLeft(at, at), 24);
  assert.strictEqual(resetHoursLeft(at, '2026-12-02T11:30:00Z'), 1);
  assert.strictEqual(resetHoursLeft(at, '2026-12-02T12:00:00Z'), 0);
});

test('the note for grown-ups: unprotected first, then a backup that is due', () => {
  const base = { players: 2, problems: 5, persisted: true, installed: true, lastBackup: '2026-12-20T00:00:00Z', now: '2026-12-24T00:00:00Z' };
  const note = (x) => MG.safety.saveNotice({ ...base, ...x });
  assert.strictEqual(note({}), null);
  assert.strictEqual(note({ players: 0, persisted: false }), null);
  assert.strictEqual(note({ persisted: false, installed: false }), 'unprotected');
  assert.strictEqual(note({ persisted: false }), null, 'installed with a fresh backup is fine');
  assert.strictEqual(note({ persisted: false, lastBackup: null }), 'unprotected');
  assert.strictEqual(note({ lastBackup: null }), 'backup');
  assert.strictEqual(note({ lastBackup: '2026-12-01T00:00:00Z' }), 'backup');
  assert.strictEqual(note({ lastBackup: null, problems: 0 }), null, 'nothing to back up yet');
  assert.strictEqual(note({ persisted: null }), null, 'the browser does not say');
});

const NOW = '2026-12-24T00:00:00Z';
const kid = (extra = {}) => ({ id: 'a', display_name: 'A', updated_at: '2026-12-01T00:00:00Z', ...extra });
const only = (k) => ({ kids: [k], sessions: [], attempts: [], skill_overrides: [] });

test('a backup never removes a player who is still on the device', () => {
  const gone = kid({ removed_at: '2026-12-20T00:00:00Z', updated_at: '2026-12-20T00:00:00Z' });
  assert.strictEqual(planMerge(only(kid()), only(gone), NOW).put.kids.length, 0);
});

test('an older backup brings a removed player back', () => {
  const gone = kid({ display_name: 'Newer name', removed_at: '2026-12-20T00:00:00Z', updated_at: '2026-12-20T00:00:00Z' });
  const [k] = planMerge(only(gone), only(kid()), NOW).put.kids;
  assert.strictEqual(k.removed_at, null);
  assert.strictEqual(k.display_name, 'Newer name');
  assert.strictEqual(k.updated_at, NOW);
});

test('a player removed in the backup arrives removed, with the full 30 days', () => {
  const gone = kid({ removed_at: '2026-01-01T00:00:00Z' });
  const none = { kids: [], sessions: [], attempts: [], skill_overrides: [] };
  const [k] = planMerge(none, only(gone), NOW).put.kids;
  assert.strictEqual(k.removed_at, NOW);
  assert.strictEqual(daysLeft(k.removed_at, NOW), 30);
});
