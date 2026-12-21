// Generates thousands of problems per skill and tier and checks that every
// one is solvable, in range, and that its steps agree with its answer.
// Run: node --test
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { loadMG } = require('./helpers');

const MG = loadMG(['js/util.js', 'js/skills.js', 'js/templates/shared.js', 'js/templates/g1_story.js', 'js/templates/g1_missing.js']);
const MINUS = '−';
const N = 2000;

// Evaluate a finished equation like [12, '−', 5, '=', 7] or [11, '+', 4, '=', 19, '−', 4].
function evalSide(tokens) {
  let v = tokens[0];
  for (let i = 1; i < tokens.length; i += 2) v = tokens[i] === '+' ? v + tokens[i + 1] : v - tokens[i + 1];
  return v;
}
function holds(eq) {
  const i = eq.indexOf('=');
  return evalSide(eq.slice(0, i)) === evalSide(eq.slice(i + 1));
}
const numbersIn = (eq) => eq.filter((t) => typeof t === 'number');

function checkCommon(p, skill, tier) {
  assert.strictEqual(p.skill, skill);
  assert.strictEqual(p.tier, tier);
  assert.ok(p.steps.length >= 2, 'has process steps');
  assert.ok(p.speak && p.prompt.question, 'has read-aloud text and a question');
  for (const st of [...p.steps, p.solve]) {
    assert.ok(st.prompt, `${st.id} has a prompt`);
    assert.ok(st.nudge, `${st.id} has a nudge`);
    if (st.kind === 'choice') {
      assert.ok(st.options.some((o) => o.id === st.correct), `${st.id} correct option exists`);
      assert.strictEqual(new Set(st.options.map((o) => o.id)).size, st.options.length);
      const labels = st.options.filter((o) => o.label).map((o) => o.label);
      assert.strictEqual(new Set(labels).size, labels.length, `${st.id} labels are distinct`);
    }
    if (st.kind === 'number') {
      assert.ok(Number.isInteger(st.answer) && st.answer >= 0 && st.answer < 1000, `${st.id} answer ${st.answer}`);
      assert.strictEqual(st.eq.filter((t) => t === '□').length, 1, `${st.id} has one box`);
      if (st.eq.length > 1) assert.ok(holds(st.eq.map((t) => (t === '□' ? st.answer : t))), `${st.id} equation holds`);
    }
    if (st.kind === 'tiles') {
      for (const n of st.answer) assert.ok(st.tiles.includes(n), 'answer tiles are offered');
      assert.ok(st.tiles.length >= 3, 'at least one extra tile');
    }
  }
  assert.ok(holds(p.final.eq), `final equation holds: ${p.final.eq.join(' ')}`);
  assert.ok(numbersIn(p.final.eq).every((n) => Number.isInteger(n) && n >= 0), 'whole numbers, none negative');
  JSON.parse(JSON.stringify(p)); // storable as plain data
}

test('Story to equation: every tier makes good problems', () => {
  const tpl = MG.templates['g1.story_to_equation'];
  for (const tier of [1, 2, 3]) {
    for (let i = 0; i < N; i++) {
      const p = tpl.generate(tier);
      checkCommon(p, 'g1.story_to_equation', tier);
      const max = tier === 3 ? 100 : 20;
      assert.ok(p.data.whole <= max && p.data.parts.every((x) => x >= 1), `range at tier ${tier}`);
      assert.ok(!/\{\w\}/.test(p.prompt.text + p.prompt.question), 'story fully filled in');
      const [model, sign, eq, ans] = p.steps;
      const bond = model.options.find((o) => o.id === model.correct).bond;
      // The sign follows the bond: whole missing → add, part missing → take away.
      assert.strictEqual(sign.correct, bond.whole === '?' ? '+' : MINUS);
      assert.strictEqual(eq.eq[1], sign.correct);
      if (sign.correct === MINUS) assert.strictEqual(eq.answer[0], bond.whole, 'take-away starts with the whole');
      assert.strictEqual(ans.answer, p.solve.answer);
      assert.strictEqual(ans.answer, p.data.answer);
      if (tier === 1) assert.ok(['together', 'away', 'rest'].includes(p.data.type));
    }
  }
});

test('Story to equation: tier 2 is mostly "find the starting number"', () => {
  const tpl = MG.templates['g1.story_to_equation'];
  let start = 0;
  for (let i = 0; i < 600; i++) if (tpl.generate(2).data.type.startsWith('start')) start++;
  assert.ok(start > 300, `${start} of 600`);
});

test('Missing numbers: every tier makes good problems', () => {
  const tpl = MG.templates['g1.missing_numbers'];
  for (const tier of [1, 2, 3]) {
    for (let i = 0; i < N; i++) {
      const p = tpl.generate(tier);
      checkCommon(p, 'g1.missing_numbers', tier);
      assert.ok(numbersIn(p.final.eq).every((n) => n <= 20), 'within 20');
      if (tier === 2) {
        assert.strictEqual(p.solve.kind, 'choice');
        assert.ok(p.prompt.eq.includes('○'));
        assert.strictEqual(p.final.eq[1], p.solve.correct);
      } else {
        assert.strictEqual(p.prompt.eq.filter((t) => t === '□').length, 1);
        // filling the box in the original equation makes it true
        assert.ok(holds(p.prompt.eq.map((t) => (t === '□' ? p.solve.answer : t))));
        // the last step's answer is the box
        assert.strictEqual(p.steps[p.steps.length - 1].answer, p.solve.answer);
      }
      if (tier === 3) {
        const i = p.prompt.eq.indexOf('=');
        assert.ok(!p.prompt.eq.slice(0, i).includes('□'), 'left side has no box');
      }
    }
  }
});
