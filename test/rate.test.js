// Rate: thousands of problems per tier, every step works out, and the steps
// follow the method (1 unit first, then multiply or divide).
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { loadMG } = require('./helpers');

const MG = loadMG(['js/util.js', 'js/skills.js', 'js/templates/shared.js', 'js/templates/g5_rate.js']);
const N = 3000;
const MINUS = '−';

function side(t) {
  let v = t[0];
  for (let i = 1; i < t.length; i += 2) {
    const x = t[i + 1];
    v = t[i] === '+' ? v + x : t[i] === MINUS ? v - x : t[i] === '×' ? v * x : t[i] === '÷' ? v / x : NaN;
  }
  return v;
}
function holds(eq) {
  const i = eq.indexOf('=');
  return side(eq.slice(0, i)) === side(eq.slice(i + 1));
}

test('Rate: every tier makes good problems, and the steps follow the method', () => {
  const tpl = MG.templates['g5.rate'];
  const kinds = { 1: ['findRate', 'useRateAmount', 'useRateUnits'], 2: ['unitaryAmount', 'unitaryUnits'], 3: ['chargeCost', 'chargeUnits', 'betterBuy'] };
  assert.strictEqual(MG.skills.byId('g5.rate').status, 'ready');
  for (const tier of [1, 2, 3]) {
    const seen = new Set();
    for (let i = 0; i < N; i++) {
      const p = tpl.generate(tier);
      const { form, answer } = p.data;
      seen.add(form);
      assert.ok(p.steps.length >= 2 && p.speak && p.prompt.question && p.data.frame);
      for (const st of [...p.steps, p.solve]) {
        assert.ok(st.prompt && st.nudge, `${st.id} has a prompt and a nudge`);
        if (st.kind === 'number') {
          assert.ok(Number.isInteger(st.answer) && st.answer > 0 && st.answer < 10000, `${st.id} answer ${st.answer}`);
          assert.strictEqual(st.eq.filter((t) => t === '□').length, 1);
          if (st.eq.length > 1) assert.ok(holds(st.eq.map((t) => (t === '□' ? st.answer : t))), `${st.id}: ${st.eq.join(' ')} with ${st.answer}`);
        } else {
          assert.ok(st.options.some((o) => o.id === st.correct));
          assert.strictEqual(new Set(st.options.map((o) => o.label)).size, st.options.length);
        }
      }
      const last = p.steps[p.steps.length - 1];
      if (form === 'betterBuy') {
        assert.strictEqual(last.correct, answer);
        assert.strictEqual(p.solve.correct, answer);
        const [a, b] = p.steps.map((s) => s.answer);
        assert.strictEqual(answer, a < b ? 'A' : 'B');
      } else {
        assert.ok(holds(p.final.eq), `final ${p.final.eq.join(' ')}`);
        assert.strictEqual(last.answer, answer, 'the last step is the answer');
        assert.strictEqual(p.solve.answer, answer);
      }
      if (tier === 2) assert.strictEqual(p.steps[0].id, 'one_rate', 'find 1 unit first');
      if (form.startsWith('useRate') || form === 'findRate') assert.strictEqual(p.steps[0].id, 'rate_op');
      if (form === 'useRateAmount') assert.strictEqual(p.steps[0].correct, '×');
      if (form === 'useRateUnits') assert.strictEqual(p.steps[0].correct, '÷');
    }
    assert.strictEqual([...seen].sort().join(), [...kinds[tier]].sort().join(), `kinds at tier ${tier}`);
  }
});
