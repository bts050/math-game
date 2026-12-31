// Generates thousands of problems per skill and tier and checks that every
// one is solvable, in range, and that its steps agree with its answer.
// Run: node --test
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { loadMG } = require('./helpers');

const MG = loadMG(['js/util.js', 'js/skills.js', 'js/templates/shared.js', 'js/templates/g1_story.js', 'js/templates/g1_missing.js', 'js/templates/g1_bonds.js', 'js/templates/g1_make10.js', 'js/templates/g1_from10.js', 'js/templates/g1_compare.js', 'js/templates/g1_within100.js']);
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

test('Comparing with bars: every tier makes good problems', () => {
  const tpl = MG.templates['g1.comparing_bars'];
  const kinds = { 1: ['diffMore', 'diffFewer'], 2: ['diffMore', 'diffFewer', 'findBig', 'findSmall'], 3: ['diffMore', 'diffFewer', 'findBig', 'findSmall'] };
  for (const tier of [1, 2, 3]) {
    const seen = new Set();
    for (let i = 0; i < N; i++) {
      const p = tpl.generate(tier);
      checkCommon(p, 'g1.comparing_bars', tier);
      const { type, big, small, diff, answer } = p.data;
      seen.add(type);
      assert.ok(kinds[tier].includes(type), type);
      const max = tier === 3 ? 100 : 20;
      assert.ok(big > small && small >= 2 && diff === big - small && big <= max, `range at tier ${tier}: ${big} ${small}`);
      if (tier === 3) assert.ok(big >= 25 && diff >= 3);
      assert.strictEqual(answer, { diffMore: diff, diffFewer: diff, findBig: big, findSmall: small }[type]);
      const [more, model, sign, eq, ans] = p.steps;
      // the one who has more is the right answer to who has more
      const who = more.options.find((o) => o.id === more.correct).label;
      assert.ok(p.prompt.text.includes(who));
      // the right bar model: the top bar is that person, and longer
      const bars = model.options.find((o) => o.id === model.correct).bars;
      assert.strictEqual(bars.rows[0].name, who);
      assert.ok(bars.rows[0].segments[0].w > bars.rows[1].segments[0].w, 'top bar is longer');
      assert.strictEqual(bars.diff.label, type.startsWith('diff') ? '?' : diff);
      const wrong = model.options.find((o) => o.id !== model.correct).bars;
      assert.notDeepStrictEqual(JSON.stringify(wrong), JSON.stringify(bars));
      // + only when the longer bar is missing
      assert.strictEqual(sign.correct, type === 'findBig' ? '+' : MINUS);
      assert.strictEqual(eq.eq[1], sign.correct);
      assert.strictEqual(ans.answer, answer);
      assert.strictEqual(p.solve.answer, answer);
      // the question never gives the answer away
      assert.ok(!new RegExp(`\\b${answer}\\b`).test(p.prompt.text), `answer ${answer} not in ${p.prompt.text}`);
    }
    assert.deepStrictEqual([...seen].sort().join(), [...kinds[tier]].sort().join(), `all kinds at tier ${tier}`);
  }
});

for (const [skill, op, kinds] of [
  ['g1.make_ten', '+', { 1: ['countOn'], 2: ['make10', 'three'], 3: ['which', 'nextTen'] }],
  ['g1.subtract_from_ten', MINUS, { 1: ['countBack'], 2: ['from10', 'enoughOnes'], 3: ['fromTen', 'from10', 'enoughOnes'] }],
]) {
  test(`${skill}: every tier makes good problems, and the steps follow the method`, () => {
    const tpl = MG.templates[skill];
    for (const tier of [1, 2, 3]) {
      const seen = new Set();
      for (let i = 0; i < N; i++) {
        const p = tpl.generate(tier);
        checkCommon(p, skill, tier);
        const { form, answer } = p.data;
        seen.add(form);
        const [a, , b] = p.final.eq;
        assert.strictEqual(p.final.eq[1], op);
        assert.strictEqual(answer, evalSide(p.final.eq.slice(0, p.final.eq.indexOf('='))));
        assert.ok(answer >= 1 && answer <= 100 && a <= 100);
        if (tier < 3) assert.ok(Math.max(a, b, answer) <= 20, 'within 20');
        const last = p.steps[p.steps.length - 1];
        assert.strictEqual(last.answer, answer, 'the last step is the answer');
        assert.strictEqual(p.solve.answer, answer);
        // every number step's equation holds (checked in checkCommon); the method's own rules:
        const byId = (id) => p.steps.find((s) => s.id === id);
        if (form === 'countOn' || form === 'countBack') {
          const counts = p.steps.filter((s) => s.id === 'count');
          assert.strictEqual(counts.length, op === '+' ? Math.min(a, b) : b);
          assert.ok(counts.every((s) => s.eq[2] === 1), 'one at a time');
          const start = byId('start');
          assert.strictEqual(start.options.find((o) => o.id === start.correct).label, String(op === '+' ? Math.max(a, b) : a));
        }
        if (form === 'three') {
          const sums = byId('pair').options.map((o) => o.label.split(' and ').map(Number).reduce((s, x) => s + x));
          assert.strictEqual(sums.filter((s) => s === 10).length, 1, 'one pair makes 10');
          assert.strictEqual(byId('pair').options.find((o) => o.id === byId('pair').correct).label.split(' and ').map(Number).reduce((s, x) => s + x), 10);
        }
        if (['make10', 'which', 'nextTen'].includes(form)) {
          const T = byId('need').eq[4];
          assert.strictEqual(T % 10, 0);
          assert.ok(byId('split').answer >= 1, 'something left to add');
          assert.strictEqual(byId('ten_plus').eq[0], T);
          assert.strictEqual(form === 'which', !!byId('which'));
          if (byId('which')) assert.strictEqual(byId('which').options.find((o) => o.id === 'big').label, String(Math.max(a, b)));
        }
        if (['from10', 'fromTen'].includes(form)) {
          assert.strictEqual(byId('enough').correct, 'no');
          assert.ok(a % 10 < b, 'not enough ones');
          assert.strictEqual(byId('from_ten').answer, 10 - b);
        }
        if (form === 'enoughOnes') {
          assert.strictEqual(byId('enough').correct, 'yes');
          assert.ok(a % 10 > b);
        }
      }
      assert.strictEqual([...seen].sort().join(), [...kinds[tier]].sort().join(), `kinds at tier ${tier}`);
    }
  });
}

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

test('Number bonds: every tier makes good problems, and the steps follow the method', () => {
  const tpl = MG.templates['g1.number_bonds'];
  const kinds = { 1: ['part', 'whole'], 2: ['tenOnes', 'tenWhole', 'part'], 3: ['crossPart', 'crossWhole', 'tenOnes', 'part'] };
  for (const tier of [1, 2, 3]) {
    const seen = new Set();
    for (let i = 0; i < N; i++) {
      const p = tpl.generate(tier);
      checkCommon(p, 'g1.number_bonds', tier);
      const { form, answer } = p.data;
      seen.add(form);
      const { whole, parts } = p.picture.bond;
      assert.strictEqual([whole, ...parts].filter((x) => x === '?').length, 1, 'one unknown in the bond');
      const W = whole === '?' ? answer : whole;
      const [a, b] = parts.map((x) => (x === '?' ? answer : x));
      assert.strictEqual(a + b, W, 'the parts make the whole');
      assert.ok(a >= 1 && b >= 1 && W <= 20);
      if (tier === 1) assert.ok(W <= 10, 'within 10');
      assert.strictEqual(p.steps[0].id, 'part_or_whole');
      assert.strictEqual(p.steps[0].correct, whole === '?' ? 'whole' : 'part');
      assert.strictEqual(p.steps[p.steps.length - 1].answer, answer, 'the last step is the answer');
      assert.strictEqual(p.solve.answer, answer);
      if (form.startsWith('ten')) assert.ok(parts.includes(10) && W > 10);
      if (form.startsWith('cross')) {
        assert.ok(a < 10 && b < 10 && W > 10, 'crosses 10');
        assert.strictEqual(p.steps.find((s) => s.id === 'need').eq[4], 10);
      }
      const bonds = p.steps.filter((s) => s.work && s.work.bond);
      assert.ok(bonds.length >= 1, 'the bond is filled in the work area');
      const done = bonds[bonds.length - 1].work.bond;
      assert.ok(form === 'crossWhole' || (done.whole === W && done.parts[0] + done.parts[1] === W && !done.parts.includes('?')));
    }
    assert.strictEqual([...seen].sort().join(), [...kinds[tier]].sort().join(), `kinds at tier ${tier}`);
  }
});

test('Add and subtract within 100: tens with tens, ones with ones, and the ten first when the ones go past it', () => {
  const tpl = MG.templates['g1.within_100'];
  const kinds = { 1: ['onesOnly', 'tensOnly'], 2: ['onesOnly', 'tensOnly', 'twoDigit'], 3: ['regroup', 'twoDigit'] };
  for (const tier of [1, 2, 3]) {
    const seen = new Set();
    for (let i = 0; i < N; i++) {
      const p = tpl.generate(tier);
      checkCommon(p, 'g1.within_100', tier);
      const { form, answer } = p.data;
      seen.add(form);
      const [a, op, b] = p.final.eq;
      const max = tier === 1 ? 40 : 99;
      assert.ok(a <= max && b <= max && answer <= max && answer >= 0, `${a} ${op} ${b} = ${answer} within ${max}`);
      assert.strictEqual(p.steps[p.steps.length - 1].answer, answer, 'the last step is the answer');
      assert.strictEqual(p.solve.answer, answer);
      const ones = op === '+' ? (a % 10) + (b % 10) : (a % 10) - (b % 10);
      if (form === 'regroup') {
        assert.ok(op === '+' ? ones > 10 : ones < 0, 'the ones go past a ten');
        assert.ok(b >= 10 && a >= 10);
        assert.strictEqual(p.steps[0].id, 'tens_and_ones');
        assert.ok(p.steps.some((s) => s.id === (op === '+' ? 'to_next_ten' : 'back_to_ten')));
        assert.strictEqual(p.steps.find((s) => s.id === (op === '+' ? 'to_next_ten' : 'back_to_ten')).eq[4] % 10, 0, 'goes to a ten');
      } else {
        assert.ok(ones >= 0 && ones <= 9, 'the ones stay inside a ten');
      }
      if (form === 'tensOnly') assert.strictEqual(b % 10, 0);
      if (form === 'onesOnly') assert.ok(b <= 9);
      assert.strictEqual(p.picture.kind, 'blocks');
    }
    assert.strictEqual([...seen].sort().join(), [...kinds[tier]].sort().join(), `kinds at tier ${tier}`);
  }
});
