// Long division (grade 5): thousands of problems per tier. Each one's steps
// must be the real long division, step by step, and end at the right answer.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { loadMG } = require('./helpers');

const MG = loadMG(['js/util.js', 'js/skills.js', 'js/longdiv.js', 'js/pictures.js', 'js/templates/shared.js', 'js/templates/g5_longdiv.js']);
const tpl = MG.templates['g5.long_division'];
const N = 2000;

// [a, op, b, '=', c] with × or −
function holds(eq) {
  const [a, op, b, , c] = eq;
  return op === '×' ? a * b === c : op === '−' ? a - b === c : false;
}

test('the skill is ready and in the catalogue', () => {
  const s = MG.skills.byId('g5.long_division');
  assert.strictEqual(s.status, 'ready');
  assert.strictEqual(s.band, 'g5');
});

test('every tier: the steps are the long division, and they end at the answer', () => {
  for (const tier of [1, 2, 3]) {
    let withRem = 0;
    for (let i = 0; i < N; i++) {
      const p = tpl.generate(tier);
      const { d, N: n, q, r } = p.data;
      assert.ok(d >= 11 && d <= 59 && d % 10 !== 0, `divisor ${d}`);
      assert.strictEqual(q * d + r, n);
      assert.ok(r >= 0 && r < d);
      if (r) withRem++;
      const digits = String(n).length;
      if (tier === 1) assert.ok(q >= 2 && q <= 9 && digits <= 3, `tier 1: ${n} ÷ ${d}`);
      if (tier === 2) assert.ok(digits === 3 && q >= 10 && q <= 99, `tier 2: ${n} ÷ ${d}`);
      if (tier === 3) assert.strictEqual(digits, 4);

      const steps = p.steps;
      assert.strictEqual(steps[0].id, 'ld_start');
      const start = steps[0].options.find((o) => o.id === steps[0].correct).label;
      assert.ok(Number(start) >= d, 'start with a part that has a divisor in it');
      const short = steps[0].options.find((o) => o.id !== steps[0].correct).label;
      assert.ok(Number(short) < d && String(n).startsWith(short));

      // walk the steps: divide, multiply, subtract, (bring down)
      let quotient = '';
      let partial = Number(start);
      let k = 1;
      for (;;) {
        const [dv, mu, su] = steps.slice(k, k + 3);
        assert.deepStrictEqual([dv.id, mu.id, su.id].join(), 'ld_divide,ld_multiply,ld_subtract');
        assert.strictEqual(dv.answer, Math.floor(partial / d), `digit for ${partial} ÷ ${d}`);
        assert.ok(dv.answer >= 0 && dv.answer <= 9);
        quotient += dv.answer;
        assert.ok(holds(mu.eq.map((t) => (t === '□' ? mu.answer : t))), 'multiply holds');
        assert.ok(holds(su.eq.map((t) => (t === '□' ? su.answer : t))), 'subtract holds');
        assert.strictEqual(su.eq[0], partial);
        assert.ok(su.answer < d, 'what is left is less than the divisor');
        for (const st of [dv, mu, su]) assert.ok(String(st.answer).length <= (st.maxDigits || 3), `${st.id} fits the keypad`);
        k += 3;
        if (steps[k].id !== 'ld_bring_down') { partial = su.answer; break; }
        partial = steps[k].answer;
        assert.ok(partial % 10 === Number(String(n)[quotient.length + start.length - 1]), 'brings down the next digit');
        assert.strictEqual(Math.floor(partial / 10), su.answer);
        k += 1;
      }
      assert.strictEqual(Number(quotient), q, 'the digits make the quotient');
      assert.strictEqual(partial, r, 'the last number is the remainder');

      const ans = steps[k];
      assert.strictEqual(ans.id, 'ld_answer');
      assert.strictEqual(k, steps.length - 1);
      assert.deepStrictEqual(ans.answer.join(), (r ? [q, r] : [q]).join());
      assert.ok(ans.tiles.length >= 3, 'extra tiles');
      for (const v of ans.answer) assert.ok(ans.tiles.filter((t) => t === v).length >= ans.answer.filter((x) => x === v).length, 'answer tiles offered');
      for (const st of steps) assert.ok(st.prompt && st.nudge, `${st.id} has a prompt and a nudge`);

      // Quick solve: four different answers, one right
      const labels = p.solve.options.map((o) => o.label);
      assert.strictEqual(labels.length, 4);
      assert.strictEqual(new Set(labels).size, 4);
      assert.strictEqual(p.solve.options.find((o) => o.id === p.solve.correct).label, r ? `${q} R ${r}` : `${q}`);

      assert.deepStrictEqual(p.final.eq.join(' '), r ? `${n} ÷ ${d} = ${q} R ${r}` : `${n} ÷ ${d} = ${q}`);
      JSON.parse(JSON.stringify(p));
    }
    if (tier === 1) assert.ok(withRem > N * 0.3 && withRem < N * 0.7, `about half with a remainder: ${withRem}`);
  }
});

test('the drawing grows with the steps and ends with the whole working', () => {
  for (const tier of [1, 2, 3]) {
    for (let i = 0; i < 300; i++) {
      const p = tpl.generate(tier);
      const { d, N: n, q, r } = p.data;
      const D = String(n);
      // every stage draws, and the question screen shows the empty layout
      assert.match(MG.pictures.html(p.picture), /class="ld"/);
      assert.strictEqual(p.picture.layout.lines.length, 0);
      let lines = 0;
      for (const st of p.steps) {
        if (!st.work) continue;
        const L = st.work.ld;
        assert.ok(L.lines.length >= lines, 'never loses a line');
        lines = L.lines.length;
        for (const line of L.lines) {
          const start = line.end - String(line.text).length + 1;
          assert.ok(start >= 0 && line.end < D.length, `line ${line.text} fits under ${D}`);
        }
        const html = MG.longdiv.html(L);
        assert.ok(!/undefined|NaN|null/.test(html), html.slice(0, 200));
      }
      const last = [...p.steps].reverse().find((st) => st.work).work.ld;
      assert.strictEqual(Number(last.q.filter((x) => x !== null).join('')), q, 'the quotient is on top');
      assert.strictEqual(Number(last.lines[last.lines.length - 1].text), r, 'the remainder is at the bottom');
      assert.strictEqual(last.d, d);
    }
  }
});
