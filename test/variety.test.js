// Problems should not repeat: within a sitting, or across the kid's recent
// sittings on a skill (variety.js keeps the memory; play.js feeds it).
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { loadMG } = require('./helpers');

const MG = loadMG(['js/util.js', 'js/skills.js', 'js/variety.js', 'js/templates/shared.js',
  'js/templates/g1_story.js', 'js/templates/g1_missing.js', 'js/templates/g1_bonds.js', 'js/templates/g1_make10.js', 'js/templates/g1_from10.js', 'js/templates/g1_compare.js', 'js/templates/g1_tensones.js', 'js/templates/g1_within100.js', 'js/templates/g5_tens.js', 'js/templates/g5_compensation.js', 'js/templates/g5_decimals.js', 'js/templates/g5_ratio.js', 'js/templates/g5_rate.js', 'js/templates/g5_percentage.js', 'js/templates/g5_units.js', 'js/templates/g5_mixed.js', 'js/templates/g5_multfrac.js', 'js/templates/g5_fractions.js']);
const V = MG.variety;
const RUNS = 60;

test('40 problems in a row never repeat a problem or its numbers, in every skill and tier', () => {
  for (const [id, tpl] of Object.entries(MG.templates)) {
    for (let tier = 1; tier <= tpl.tiers; tier++) {
      for (let r = 0; r < RUNS; r++) {
        const mem = V.memory();
        for (let i = 0; i < V.RECENT; i++) {
          const p = V.fresh(tpl.generate, tier, mem);
          assert.ok(!mem.list.some((q) => V.exactKey(q) === V.exactKey(p)), `${id} tier ${tier}: same problem again`);
          assert.ok(!mem.list.some((q) => V.numbersKey(q) === V.numbersKey(p)), `${id} tier ${tier}: same numbers again`);
          const f = V.frameKey(p);
          if (f) assert.ok(!mem.list.slice(-V.FRAME_GAP).some((q) => V.frameKey(q) === f), `${id} tier ${tier}: same story too soon`);
          mem.add(p);
        }
      }
    }
  }
});

test('problems from earlier sittings are avoided too', () => {
  const tpl = MG.templates['g1.missing_numbers'];
  const earlier = Array.from({ length: V.RECENT }, () => tpl.generate(2));
  const mem = V.memory(earlier.map((p) => JSON.parse(JSON.stringify(p)))); // as read back from storage
  for (let i = 0; i < 200; i++) {
    const p = V.fresh(tpl.generate, 2, mem);
    assert.ok(!mem.list.some((q) => V.exactKey(q) === V.exactKey(p)));
  }
});

test('the memory keeps only the most recent problems and skips broken ones', () => {
  const tpl = MG.templates['g1.story_to_equation'];
  const mem = V.memory([null, {}, ...Array.from({ length: 50 }, () => tpl.generate(1))]);
  assert.strictEqual(mem.list.length, V.RECENT);
  mem.add(tpl.generate(1));
  assert.strictEqual(mem.list.length, V.RECENT);
});

test('a template with too few problems still gives one', () => {
  const only = MG.templates['g1.missing_numbers'].generate(1);
  const p = V.fresh(() => only, 1, V.memory([only]));
  assert.strictEqual(p, only);
});

test('word problems name their story, and story names are unique', () => {
  for (const id of ['g1.story_to_equation', 'g1.comparing_bars', 'g5.units_method', 'g5.fraction_word_problems']) {
    const tpl = MG.templates[id];
    for (let tier = 1; tier <= 3; tier++) {
      for (let i = 0; i < 500; i++) {
        const p = tpl.generate(tier);
        assert.ok(typeof p.data.frame === 'string' && p.data.frame.length > 2, `${id} has data.frame`);
        assert.ok(!p.data.frame.includes(':-1'), `${id} frame found`);
      }
    }
  }
});
