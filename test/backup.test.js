// Tests for the backup format and the combine rules. Run: node --test
// (deepEqual, not deepStrictEqual: arrays made inside the sandbox come from another realm.)
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { loadMG } = require('./helpers');

const MG = loadMG(['js/util.js', 'js/backup.js']);
const { build, validate, planMerge, fileName } = MG.backup;

const kid = (id, extra = {}) => ({ id, display_name: id, avatar: 'fox', band: 'g1', grade: 1, created_at: '2026-12-01T00:00:00Z', updated_at: '2026-12-01T00:00:00Z', ...extra });
const attempt = (id, kidId) => ({ id, kid_id: kidId, skill_id: 'g1.make_ten', stars: 3 });
const empty = () => ({ kids: [], sessions: [], attempts: [], skill_overrides: [] });

test('a built backup validates', () => {
  const b = build({ kids: [kid('a')], attempts: [attempt('t1', 'a')] }, { schemaVersion: 1, deviceName: 'tablet', appVersion: 'x', now: '2026-12-20T10:00:00Z' });
  assert.deepEqual(b.data.sessions, []);
  assert.strictEqual(validate(JSON.parse(JSON.stringify(b)), { maxSchemaVersion: 1 }).ok, true);
});

test('validate rejects other files and newer schemas', () => {
  assert.strictEqual(validate({ hello: 1 }, { maxSchemaVersion: 1 }).ok, false);
  assert.strictEqual(validate(null, { maxSchemaVersion: 1 }).ok, false);
  const b = build(empty(), { schemaVersion: 2, now: 'x' });
  const r = validate(b, { maxSchemaVersion: 1 });
  assert.strictEqual(r.ok, false);
  assert.match(r.error, /newer version/);
  const broken = build({ attempts: [{ id: 'x' }] }, { schemaVersion: 1, now: 'x' });
  assert.strictEqual(validate(broken, { maxSchemaVersion: 1 }).ok, false);
});

test('restoring onto an empty device adds everything', () => {
  const inc = { ...empty(), kids: [kid('a')], attempts: [attempt('t1', 'a'), attempt('t2', 'a')] };
  const p = planMerge(empty(), inc);
  assert.strictEqual(p.counts.kids.added, 1);
  assert.strictEqual(p.counts.attempts.added, 2);
  assert.strictEqual(p.put.attempts.length, 2);
});

test('restoring the same backup twice adds nothing (nothing counted twice)', () => {
  const data = { ...empty(), kids: [kid('a')], attempts: [attempt('t1', 'a')] };
  const p = planMerge(data, data);
  for (const s of Object.keys(p.put)) assert.strictEqual(p.put[s].length, 0, s);
  assert.strictEqual(p.counts.attempts.same, 1);
});

test('combining tablet and phone keeps both histories', () => {
  const tablet = { ...empty(), kids: [kid('a')], attempts: [attempt('t1', 'a')] };
  const phone = { ...empty(), kids: [kid('a')], attempts: [attempt('t1', 'a'), attempt('p1', 'a')] };
  const p = planMerge(tablet, phone);
  assert.deepEqual(p.put.attempts.map((a) => a.id), ['p1']);
});

test('a kid edited more recently wins; an older copy does not', () => {
  const dev = { ...empty(), kids: [kid('a', { display_name: 'Old', updated_at: '2026-12-01T00:00:00Z' })] };
  const newer = { ...empty(), kids: [kid('a', { display_name: 'New', updated_at: '2026-12-05T00:00:00Z' })] };
  assert.strictEqual(planMerge(dev, newer).put.kids[0].display_name, 'New');
  assert.strictEqual(planMerge(newer, dev).put.kids.length, 0);
});

test('an open session takes the ended copy from the backup', () => {
  const dev = { ...empty(), kids: [kid('a')], sessions: [{ id: 's1', kid_id: 'a', started_at: '1', ended_at: null }] };
  const inc = { ...empty(), sessions: [{ id: 's1', kid_id: 'a', started_at: '1', ended_at: '2' }] };
  assert.strictEqual(planMerge(dev, inc).counts.sessions.updated, 1);
});

test('skill overrides match by kid and skill; newest wins', () => {
  const dev = { ...empty(), kids: [kid('a')], skill_overrides: [{ kid_id: 'a', skill_id: 'g1.make_ten', unlocked: false, updated_at: '2026-12-01' }] };
  const inc = { ...empty(), skill_overrides: [{ kid_id: 'a', skill_id: 'g1.make_ten', unlocked: true, updated_at: '2026-12-09' }] };
  const p = planMerge(dev, inc);
  assert.strictEqual(p.counts.skill_overrides.updated, 1);
  assert.strictEqual(p.put.skill_overrides[0].unlocked, true);
});

test('records for an unknown kid are skipped', () => {
  const inc = { ...empty(), attempts: [attempt('t1', 'ghost')] };
  assert.strictEqual(planMerge(empty(), inc).put.attempts.length, 0);
});

test('backup file name uses the date and device name', () => {
  assert.strictEqual(fileName('2026-12-20T10:00:00Z', 'Ben’s Tablet'), 'math-game-backup-2026-12-20-ben-s-tablet.json');
  assert.strictEqual(fileName('2026-12-20T10:00:00Z', ''), 'math-game-backup-2026-12-20.json');
});
