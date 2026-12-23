// Avatars: ids are stored on each kid, so the first ones never change.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { loadMG } = require('./helpers');

const MG = loadMG(['js/util.js', 'js/avatars.js']);
const L = MG.avatars.LIST;

test('the first avatars keep their ids and order; ids and pictures are unique', () => {
  const first = ['fox', 'panda', 'tiger', 'frog', 'octopus', 'unicorn', 'turtle', 'lion', 'koala', 'penguin', 'monkey', 'dino', 'owl', 'whale', 'bee', 'robot'];
  assert.strictEqual(L.slice(0, first.length).map((a) => a.id).join(','), first.join(','));
  assert.strictEqual(new Set(L.map((a) => a.id)).size, L.length);
  assert.strictEqual(new Set(L.map((a) => a.emoji)).size, L.length);
  assert.ok(L.every((a) => !a.emoji.includes('\u200d') && /^#[0-9a-f]{6}$/.test(a.color)));
  for (const id of ['dog', 'poodle', 'hound', 'guide_dog', 'rhino']) assert.ok(L.some((a) => a.id === id), id);
  assert.strictEqual(MG.avatars.byId('nope').id, 'fox');
});
