// Percentage: thousands of problems per tier, every step works out, and the
// steps follow the method (hundredths; 10% or 1% first).
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { loadMG } = require('./helpers');

const MG = loadMG(['js/util.js', 'js/skills.js', 'js/templates/shared.js', 'js/templates/g5_percentage.js']);
const N = 3000;
const MINUS = '−';

// Numbers with + − × ÷ left to right; "n/d" fractions; "45 hundredths" is 0.45;
// "30 %" is 0.3, and "% of" multiplies.
function side(t) {
  const v = [];
  for (let i = 0; i < t.length; i++) {
    const x = t[i];
    if (typeof x === 'string' && /^\d+\/\d+$/.test(x)) { const [n, d] = x.split('/').map(Number); v.push(n / d); continue; }
    if (typeof x === 'number' && t[i + 1] === 'hundredths') { v.push(x / 100); i++; continue; }
    if (typeof x === 'number' && t[i + 1] === '%') { v.push(x / 100); i++; if (t[i + 1] === 'of') { v.push('×'); i++; } continue; }
    v.push(x);
  }
  let r = v[0];
  for (let i = 1; i < v.length; i += 2) {
    const op = v[i]; const y = v[i + 1];
    r = op === '+' ? r + y : op === MINUS ? r - y : op === '×' ? r * y : op === '÷' ? r / y : NaN;
  }
  return r;
}
function holds(eq) {
  const parts = [];
  let cur = [];
  for (const t of eq) { if (t === '=') { parts.push(cur); cur = []; } else cur.push(t); }
  parts.push(cur);
  const vals = parts.map(side);
  return vals.every((x) => Math.abs(x - vals[0]) < 1e-9);
}

test('Percentage: every tier makes good problems, and the steps follow the method', () => {
  const tpl = MG.templates['g5.percentage'];
  const kinds = { 1: ['fracToPct', 'decToPct'], 2: ['pctOf', 'outOf'], 3: ['discount', 'discountBack'] };
  assert.strictEqual(MG.skills.byId('g5.percentage').status, 'ready');
  for (const tier of [1, 2, 3]) {
    const seen = new Set();
    for (let i = 0; i < N; i++) {
      const p = tpl.generate(tier);
      const { form, answer } = p.data;
      seen.add(form);
      assert.ok(p.steps.length >= 1 && p.speak && p.prompt.question);
      if (tier > 1 || form !== 'decToPct') assert.ok(p.steps.length >= 2, `${form} has steps`);
      assert.ok(Number.isInteger(answer) && answer > 0, `${form}: ${answer}`);
      for (const st of [...p.steps, p.solve]) {
        assert.ok(st.prompt && st.nudge, `${st.id} has a prompt and a nudge`);
        if (st.kind === 'number') {
          assert.ok(Number.isInteger(st.answer) && st.answer > 0 && st.answer < 10000, `${st.id} answer ${st.answer}`);
          assert.strictEqual(st.eq.filter((t) => t === '□').length, 1);
          if (st.eq.includes('=') && st.id !== 'solve') assert.ok(holds(st.eq.map((t) => (t === '□' ? st.answer : t))), `${st.id}: ${st.eq.join(' ')} with ${st.answer}`);
        } else {
          assert.ok(st.options.some((o) => o.id === st.correct));
          assert.strictEqual(new Set(st.options.map((o) => o.label)).size, st.options.length);
        }
      }
      assert.ok(holds(p.final.eq), `final ${p.final.eq.join(' ')}`);
      assert.strictEqual(p.steps[p.steps.length - 1].answer, answer, 'the last step is the answer');
      assert.strictEqual(p.solve.answer, answer);
      if (form === 'pctOf') assert.strictEqual(p.steps[0].id, 'base_pct', '10% or 1% first');
      if (form === 'discount') assert.strictEqual(p.steps[p.steps.length - 1].id, 'sale_price');
      if (form === 'discountBack') {
        const [, , off] = p.steps[0].eq;
        const sale = Number(p.prompt.text.match(/\$(\d+)/)[1]);
        assert.strictEqual(sale, answer * (100 - off) / 100, 'the sale price is what is left');
      }
    }
    assert.strictEqual([...seen].sort().join(), [...kinds[tier]].sort().join(), `kinds at tier ${tier}`);
  }
});
