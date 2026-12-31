// Ratio: thousands of problems per tier, the steps follow the method (order,
// simplify, units), and every number step works out.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { loadMG } = require('./helpers');

const MG = loadMG(['js/util.js', 'js/skills.js', 'js/templates/shared.js', 'js/templates/g5_ratio.js']);
const N = 3000;
const gcd = (a, b) => (b ? gcd(b, a % b) : a);

// "64 ÷ 8 = □" style equations: numbers with × and ÷, words and → skipped.
function evalNums(t) {
  let v = null; let op = null;
  for (const x of t) {
    if (typeof x === 'number') v = v === null ? x : op === '×' ? v * x : op === '÷' ? v / x : op === '+' ? v + x : x;
    else if (['×', '÷', '+'].includes(x)) op = x;
  }
  return v;
}

test('Ratio: every tier makes good problems, and the steps follow the method', () => {
  const tpl = MG.templates['g5.ratio'];
  const kinds = { 1: ['simplest', 'equivalent'], 2: ['total', 'part'], 3: ['diff', 'three'] };
  assert.strictEqual(MG.skills.byId('g5.ratio').status, 'ready');
  for (const tier of [1, 2, 3]) {
    const seen = new Set();
    for (let i = 0; i < N; i++) {
      const p = tpl.generate(tier);
      const { form, answer } = p.data;
      seen.add(form);
      assert.ok(p.steps.length >= 2 && p.speak && p.prompt.question);
      for (const st of [...p.steps, p.solve]) {
        assert.ok(st.prompt && st.nudge, `${st.id} has a prompt and a nudge`);
        assert.ok(!/simplest form/i.test(st.prompt + st.nudge) || st.id === 'solve', 'no fraction word card in a ratio step');
        if (st.kind === 'number') {
          assert.ok(Number.isInteger(st.answer) && st.answer > 0, `${st.id} answer ${st.answer}`);
          assert.strictEqual(st.eq.filter((t) => t === '□').length, 1);
          const at = st.eq.indexOf('=');
          if (at > 0 && st.eq[at + 1] === '□' && !st.eq.includes(':')) assert.strictEqual(evalNums(st.eq.slice(st.eq.lastIndexOf('→') + 1, at)), st.answer, `${st.id}: ${st.eq.join(' ')} = ${st.answer}`);
        }
        if (st.kind === 'tiles') {
          assert.ok(st.tiles.length >= 3, `${st.id} has a spare tile`);
          for (const a of st.answer) assert.ok(st.tiles.includes(a));
        }
        if (st.kind === 'choice') {
          assert.ok(st.options.some((o) => o.id === st.correct));
          assert.strictEqual(new Set(st.options.map((o) => o.label)).size, st.options.length);
        }
      }
      if (form === 'simplest') {
        const [x, , y, , sx, , sy] = p.final.eq;
        assert.strictEqual(gcd(sx, sy), 1, 'simplest form');
        assert.ok(sx * y === sy * x && sx !== x, 'the same ratio, made smaller');
        assert.strictEqual(p.steps[0].answer.join(), `${x},${y}`, 'written in the order asked');
        assert.strictEqual(p.solve.correct, `${sx}_${sy}`);
        assert.strictEqual(p.steps[1].answer, x / sx, 'the greatest number that goes into both');
      } else if (form === 'equivalent') {
        const [a, , b, , c, , d] = p.final.eq;
        assert.strictEqual(a * d, b * c, `${p.final.eq.join(' ')} is an equivalent ratio`);
        assert.strictEqual(p.solve.answer, answer);
        assert.strictEqual(p.steps[1].answer, answer);
      } else {
        const bars = p.steps[0];
        assert.strictEqual(bars.kind, 'bars');
        const units = bars.rows.map((r) => r.units);
        assert.strictEqual(units.length, form === 'three' ? 3 : 2);
        assert.ok(units.every((u) => u >= 1 && u <= 7) && new Set(units).size === units.length);
        const [, unitsStep, one, ask] = p.steps;
        const knownValue = unitsStep.eq[3];
        assert.strictEqual(knownValue, unitsStep.answer * one.answer, 'units × 1 unit is what the story gives');
        assert.ok(p.prompt.text.includes(String(knownValue)), 'that number is in the story');
        assert.strictEqual(ask.answer, answer);
        assert.strictEqual(p.solve.answer, answer);
        if (form === 'diff') assert.strictEqual(unitsStep.answer, Math.max(...units) - Math.min(...units));
        if (form === 'three' || form === 'total') {
          if (p.prompt.text.includes('altogether') || form === 'three') assert.strictEqual(unitsStep.answer, units.reduce((s, u) => s + u, 0));
        }
      }
    }
    assert.strictEqual([...seen].sort().join(), [...kinds[tier]].sort().join(), `kinds at tier ${tier}`);
  }
});
