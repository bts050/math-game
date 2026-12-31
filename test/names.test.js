// Story names: every problem uses names from the shared list, never two
// look-alike names together, and no he/she words (so any name fits).
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { loadMG } = require('./helpers');

const MG = loadMG(['js/util.js', 'js/skills.js', 'js/templates/shared.js',
  'js/templates/g1_story.js', 'js/templates/g1_missing.js', 'js/templates/g1_bonds.js', 'js/templates/g1_make10.js', 'js/templates/g1_from10.js', 'js/templates/g1_compare.js', 'js/templates/g1_tensones.js', 'js/templates/g1_within100.js', 'js/templates/g5_tens.js', 'js/templates/g5_compensation.js', 'js/templates/g5_decimals.js', 'js/templates/g5_ratio.js', 'js/templates/g5_rate.js', 'js/templates/g5_percentage.js', 'js/templates/g5_units.js', 'js/templates/g5_mixed.js', 'js/templates/g5_multfrac.js', 'js/templates/g5_fractions.js']);
const { NAMES, alike, names } = MG.tpl;
const RUNS = 1500;

test('the name list has no repeats', () => {
  assert.strictEqual(new Set(NAMES).size, NAMES.length);
});

test('names() gives different names that are never alike', () => {
  for (let i = 0; i < 2000; i++) {
    const got = names(3, Math.random);
    assert.strictEqual(got.length, 3);
    for (const a of got) assert.ok(NAMES.includes(a));
    assert.ok(!alike(got[0], got[1]) && !alike(got[0], got[2]) && !alike(got[1], got[2]), got.join(', '));
  }
});

test('every story uses list names only, none alike, and no he or she', () => {
  const used = new Set();
  const nameRe = new RegExp(`\\b(${NAMES.join('|')})\\b`, 'g');
  for (const [id, tpl] of Object.entries(MG.templates)) {
    for (let tier = 1; tier <= tpl.tiers; tier++) {
      for (let r = 0; r < RUNS; r++) {
        const text = JSON.stringify(tpl.generate(tier));
        const inIt = [...new Set(text.match(nameRe) || [])];
        inIt.forEach((n) => used.add(n));
        for (let i = 0; i < inIt.length; i++) {
          for (let j = i + 1; j < inIt.length; j++) assert.ok(!alike(inIt[i], inIt[j]), `${id}: ${inIt[i]} with ${inIt[j]}`);
        }
        assert.ok(!/\b(he|she|his|her|him|hers)\b/i.test(text), `${id} tier ${tier}: he/she word in ${text.slice(0, 200)}`);
      }
    }
  }
  const missing = NAMES.filter((n) => !used.has(n));
  assert.strictEqual(missing.length, 0, `never used: ${missing.join(', ')}`);
});
