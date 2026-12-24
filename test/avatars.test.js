// Avatars: ids are stored on each kid, so the first ones never change.
'use strict';
// Every avatar ever shipped: a kid may be using it, so none may be removed. Add new ids here too.
const SHIPPED = 'fox panda tiger frog octopus unicorn turtle lion koala penguin monkey dino owl whale bee robot dog poodle hound guide_dog rhino cat bunny hamster bear elephant hippo sloth otter hedgehog giraffe zebra llama shark dolphin parrot flamingo dragon butterfly alien bone paws wolf raccoon kangaroo long_neck ladybug crab rocket soccer_ball rainbow donut pizza volleyball hockey baseball basketball football tennis softball lacrosse ping_pong bowling golf skateboard skis'.split(' ');
const test = require('node:test');
const assert = require('node:assert');
const { loadMG } = require('./helpers');

const MG = loadMG(['js/util.js', 'js/avatars.js']);
const L = MG.avatars.LIST;

test('no avatar ever goes missing', () => {
  assert.deepEqual([...L.map((a) => a.id)], SHIPPED);
});

test('the first avatars keep their ids and order; ids and pictures are unique', () => {
  const first = ['fox', 'panda', 'tiger', 'frog', 'octopus', 'unicorn', 'turtle', 'lion', 'koala', 'penguin', 'monkey', 'dino', 'owl', 'whale', 'bee', 'robot'];
  assert.strictEqual(L.slice(0, first.length).map((a) => a.id).join(','), first.join(','));
  assert.strictEqual(new Set(L.map((a) => a.id)).size, L.length);
  assert.strictEqual(new Set(L.map((a) => a.emoji)).size, L.length);
  assert.ok(L.every((a) => !a.emoji.includes('\u200d') && /^#[0-9a-f]{6}$/.test(a.color)));
  for (const id of ['dog', 'poodle', 'hound', 'guide_dog', 'rhino']) assert.ok(L.some((a) => a.id === id), id);
  assert.strictEqual(MG.avatars.byId('nope').id, 'fox');
});
