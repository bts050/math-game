// Math words that kids can tap: finding them in text and marking them up.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { loadMG } = require('./helpers');

const MG = loadMG(['js/util.js', 'js/skills.js', 'js/bars.js', 'js/templates/shared.js', 'js/templates/g1_story.js', 'js/templates/g5_units.js', 'js/templates/g5_mixed.js', 'js/templates/g5_multfrac.js',
  'js/templates/g1_missing.js', 'js/templates/g1_bonds.js', 'js/templates/g1_make10.js', 'js/templates/g1_from10.js', 'js/templates/g1_tensones.js', 'js/templates/g5_fractions.js', 'js/templates/g5_longdiv.js', 'js/templates/g5_decimals.js', 'js/templates/g5_ratio.js', 'js/templates/g5_rate.js', 'js/templates/g5_percentage.js', 'js/glossary.js']);
const G = MG.glossary;

test('finds words, plurals and two-word terms, in order', () => {
  assert.deepEqual([...G.termsIn('Which number bond fits the story?')], ['bond']);
  assert.deepEqual([...G.termsIn('The box is a part. Add the two parts to make the whole.')], ['part', 'whole']);
  assert.deepEqual([...G.termsIn('Use the related fact.')], ['related']);
  assert.deepEqual([...G.termsIn('Number bonds and Related Facts')], ['bond', 'related']);
});

test('does not match inside other words', () => {
  assert.deepEqual([...G.termsIn('Take them apart, partly, wholesome, bonds of friendship')], []);
  assert.deepEqual([...G.termsIn('')], []);
});

test('markup escapes text and turns words into buttons', () => {
  const html = G.markup('Is <b> the whole or a Part?');
  assert.match(html, /&lt;b&gt;/);
  assert.match(html, /<button type="button" class="term" data-term="whole"[^>]*>whole<\/button>/);
  assert.match(html, /data-term="part"[^>]*>Part<\/button>/);
  assert.equal(G.markup('no math words here'), 'no math words here');
});

test('every word has a meaning, read-aloud text and a picture', () => {
  for (const t of Object.values(G.terms)) {
    assert.ok(t.def && t.say && t.word, t.id);
    assert.match(t.picture(), /<svg/, t.id);
  }
});

test('the ready skills introduce every intro word somewhere in a learn step', () => {
  const seen = new Set();
  for (const id of ['g1.story_to_equation', 'g1.missing_numbers', 'g1.number_bonds', 'g1.tens_ones', 'g5.decimals', 'g5.ratio', 'g5.rate', 'g5.percentage', 'g5.units_method', 'g5.fraction_word_problems', 'g5.long_division', 'g5.mixed_numbers', 'g5.multiply_fractions']) {
    const tpl = MG.templates[id];
    for (let tier = 1; tier <= tpl.tiers; tier++) {
      for (let i = 0; i < 300; i++) {
        for (const st of tpl.generate(tier).steps) G.termsIn(st.prompt).forEach((w) => seen.add(w));
      }
    }
  }
  for (const t of Object.values(G.terms)) if (t.intro) assert.ok(seen.has(t.id), `${t.id} never appears in a step prompt`);
});
