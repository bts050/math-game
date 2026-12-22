// Fraction word problems (grade 5): thousands of generated problems per tier,
// checked against the numbers they were made from.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { loadMG } = require('./helpers');

const MG = loadMG(['js/util.js', 'js/skills.js', 'js/bars.js', 'js/templates/shared.js', 'js/templates/g5_fractions.js']);
const tpl = MG.templates['g5.fraction_word_problems'];
const N = 2000;

function evalSide(tokens) {
  const t = tokens.filter((x) => typeof x === 'number' || ['+', '−', '×', '÷'].includes(x));
  let v = t[0];
  for (let i = 1; i < t.length; i += 2) {
    const n = t[i + 1];
    v = t[i] === '+' ? v + n : t[i] === '−' ? v - n : t[i] === '×' ? v * n : v / n;
  }
  return v;
}

function checkSteps(p) {
  for (const st of [...p.steps, p.solve]) {
    assert.ok(st.prompt && st.nudge, `${st.id} has a prompt and a nudge`);
    assert.ok(!/\{\w+\}/.test(st.prompt + st.nudge), `${st.id} filled in`);
    if (st.kind === 'number') {
      assert.ok(Number.isInteger(st.answer) && st.answer > 0, `${st.id} answer ${st.answer}`);
      assert.ok(String(st.answer).length <= (st.maxDigits || 3), `${st.id} answer ${st.answer} fits the keypad`);
      assert.strictEqual(st.eq.filter((t) => t === '□').length, 1, `${st.id} has one box`);
      const filled = st.eq.map((t) => (t === '□' ? st.answer : t));
      const after = filled.includes('→') ? filled.slice(filled.indexOf('→') + 1) : filled;
      const eq = after.indexOf('=');
      if (eq > 0) assert.strictEqual(evalSide(after.slice(0, eq)), evalSide(after.slice(eq + 1)), `${st.id}: ${filled.join(' ')}`);
    }
    if (st.kind === 'choice') {
      assert.ok(st.options.some((o) => o.id === st.correct));
      for (const o of st.options) assert.match(MG.bars.svg(o.bars), /<svg/);
    }
    if (st.kind === 'bars') {
      assert.strictEqual(st.rows.length, 1);
      assert.ok(st.rows[0].units <= st.maxUnits);
      assert.strictEqual(MG.bars.widthOf(st.model.rows[0]), st.rows[0].units, 'model matches the units to draw');
    }
  }
  const last = p.steps[p.steps.length - 1];
  assert.strictEqual(last.answer, p.data.answer, 'last step is the answer');
  assert.strictEqual(p.solve.answer, p.data.answer);
  assert.ok(p.final.eq.includes(p.data.answer));
  assert.ok(!/\{\w+\}/.test(p.prompt.text + p.prompt.question), 'story filled in');
  assert.ok(!p.speak.includes('/'), 'fractions read as words');
  JSON.parse(JSON.stringify(p));
}

test('tier 1: one-step fractions and scoops', () => {
  const types = new Set();
  for (let i = 0; i < N; i++) {
    const p = tpl.generate(1);
    checkSteps(p);
    const d = p.data;
    types.add(d.type);
    if (d.type === 'scoops') {
      assert.strictEqual(d.answer, (d.C * d.d) / d.n);
      assert.ok(p.prompt.text.includes(`${d.n}/${d.d}`));
    } else {
      assert.strictEqual(p.steps[0].rows[0].units, d.d);
      const whole = d.d * d.u;
      if (d.type === 'oneBack') {
        assert.strictEqual(d.answer, whole);
        assert.ok(p.prompt.text.includes(String(d.n * d.u)));
      } else {
        assert.ok(p.prompt.text.includes(String(whole)), 'the whole is in the story');
        assert.strictEqual(d.answer, (d.type === 'oneLeft' ? d.d - d.n : d.n) * d.u);
      }
    }
  }
  assert.deepStrictEqual([...types].sort(), ['oneBack', 'oneLeft', 'onePart', 'scoops']);
});

function checkRest(p) {
  const d = p.data;
  assert.strictEqual(p.steps[0].rows[0].units, d.d1);
  const choice = p.steps.find((s) => s.id === 'resplit');
  assert.strictEqual(choice.correct, 'rest');
  const segs = choice.options.find((o) => o.id === 'rest').bars.rows[0].segments;
  assert.strictEqual(segs.filter((s) => s.shade === 1).length, d.n1, 'first part shaded');
  assert.strictEqual(segs.filter((s) => s.shade === 2).length, d.t2, 'second part shaded');
  assert.strictEqual(segs.filter((s) => !s.shade).length, d.L, 'parts left');
  assert.ok(Math.abs(MG.bars.widthOf({ segments: segs }) - d.d1) < 1e-9, 'same bar');
  // the numbers work: t2 is n2/d2 of what was left
  assert.strictEqual(d.t2 * d.d2, d.R * d.n2);
  assert.strictEqual(d.R, (d.d1 - d.n1) * d.k);
  assert.ok(d.k >= 1 && d.k <= 3 && d.L >= 1);
  const hasParts = p.steps.some((s) => s.id === 'parts');
  assert.strictEqual(hasParts, d.k > 1, 'cut into parts only when needed');
}

test('tier 2: "of the rest", forward', () => {
  for (let i = 0; i < N; i++) {
    const p = tpl.generate(2);
    checkSteps(p);
    checkRest(p);
    const d = p.data;
    assert.ok(p.prompt.text.includes(`${d.n1}/${d.d1}`) && p.prompt.text.includes(`${d.n2}/${d.d2}`), 'both fractions are in the story');
    assert.ok(p.prompt.text.includes(String(d.T * d.u)), 'the whole is in the story');
    assert.strictEqual(d.answer, (d.type === 'rest_left' ? d.L : d.t2) * d.u);
  }
});

test('tier 3: "of the rest", backward from what was left or used altogether', () => {
  const types = new Set();
  for (let i = 0; i < N; i++) {
    const p = tpl.generate(3);
    checkSteps(p);
    checkRest(p);
    const d = p.data;
    types.add(d.type);
    assert.strictEqual(d.answer, d.T * d.u, 'asks for the whole');
    const known = (d.type === 'back_left' ? d.L : d.T - d.L) * d.u;
    assert.ok(p.prompt.text.includes(String(known)), 'the known amount is in the story');
    assert.ok(!new RegExp(`\\b${d.answer}\\b`).test(p.prompt.text) || known === d.answer, 'the answer is not in the story');
  }
  assert.deepStrictEqual([...types].sort(), ['back_both', 'back_left']);
});

test('fractions are drawn stacked and read as words', () => {
  assert.match(MG.util.fractions('sold 5/9 of them'), /<span class="frac"[^>]*><span class="frac-n">5<\/span><span class="frac-d">9<\/span><\/span>/);
  assert.strictEqual(tpl.sayFractions('5/9 then 1/4 and 1/2'), '5 ninths then 1 fourth and 1 half');
});
