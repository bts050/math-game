// templates/g5_mixed.js: Grade 5, "Add and subtract mixed numbers"
// (Dimensions Math 5A chapter 4).
// The method: find the smallest common denominator, rename the fractions,
// add or subtract the whole numbers and the fractions apart, then tidy up:
//   2 2/3 + 1 3/4: 12ths → 8/12 + 9/12 = 17/12 = 1 5/12, so 3 + 1 5/12 = 4 5/12
//   4 1/4 − 1 2/3: 3/12 − 8/12? Not enough twelfths, so take 1 whole as 12/12:
//                  3 15/12 − 1 8/12 = 2 7/12
// and write the fraction in simplest form.
//
// Tiers: 1 same denominators, or one a multiple of the other; no regrouping
//        2 unlike denominators; about half need regrouping
//        3 unlike denominators; always regrouping

(() => {
  const { MINUS, randInt, pick, shuffle, gcd, lcm, denWord, mixed, sayFractions } = MG.tpl;
  const VERSION = 1;

  const DENS = [2, 3, 4, 5, 6, 8, 9, 10, 12];

  // A proper fraction in simplest form with denominator d.
  function numer(d, rng) {
    for (;;) {
      const n = randInt(1, d - 1, rng);
      if (gcd(n, d) === 1) return n;
    }
  }

  // Simplest form of r/L as a choice step, with the usual slips as the other
  // options: only the top divided, only the bottom divided, not all the way.
  function simplifyStep(w, r, L, rng) {
    const g = gcd(r, L);
    const right = `${r / g}/${L / g}`;
    const opts = new Set([right]);
    const small = [2, 3, 5].find((f) => g % f === 0 && f < g);
    if (small) opts.add(`${r / small}/${L / small}`);
    opts.add(`${r / g}/${L}`);
    opts.add(`${r}/${L / g}`);
    const options = shuffle([...opts].slice(0, 4), rng).map((label) => ({ id: label === right ? 'right' : `w${label}`, label }));
    return {
      id: 'simplify',
      kind: 'choice',
      prompt: `Write ${r}/${L} in simplest form.`,
      options,
      correct: 'right',
      nudge: `Find a number that goes into both ${r} and ${L}, and divide the top and the bottom by it. Keep going until nothing else goes into both.`,
      work: { eq: [mixed(w, r, L), '=', mixed(w, r / g, L / g)] },
    };
  }

  function make(tier, rng) {
    for (;;) {
      const op = rng() < 0.5 ? '+' : MINUS;
      const d1 = pick(DENS, rng);
      const d2 = pick(DENS, rng);
      const L = lcm(d1, d2);
      const related = d1 % d2 === 0 || d2 % d1 === 0;
      if (L > 24) continue;
      if (tier === 1 ? !related : related) continue;
      const n1 = numer(d1, rng);
      const n2 = numer(d2, rng);
      const a = n1 * (L / d1);
      const b = n2 * (L / d2);
      const w1 = randInt(op === '+' ? 1 : 2, 9, rng);
      const w2 = randInt(1, op === '+' ? 9 : w1 - 1, rng);
      if (op === MINUS && w2 >= w1) continue;
      if (a === b) continue;
      const regroup = op === '+' ? a + b > L : a < b;
      if (op === '+' && a + b === L) continue; // the fractions make exactly 1
      if (tier === 1 && regroup) continue;
      if (tier === 3 && !regroup) continue;
      if (tier === 2 && regroup !== (rng() < 0.5)) continue;
      // the answer
      const total = op === '+' ? (w1 + w2) * L + a + b : (w1 - w2) * L + a - b;
      const W = Math.floor(total / L);
      const r = total % L;
      if (W < 1 || r === 0) continue;
      if (op === MINUS && w1 * L + a === 2 * (w2 * L + b)) continue; // the answer would be the number taken away
      return { op, d1, d2, L, n1, n2, a, b, w1, w2, regroup, W, r };
    }
  }

  function build(x, rng) {
    const { op, d1, d2, L, n1, n2, a, b, w1, w2, regroup, W, r } = x;
    const plus = op === '+';
    const word = denWord(L);
    const q1 = mixed(w1, n1, d1);
    const q2 = mixed(w2, n2, d2);
    const steps = [];
    if (d1 !== d2) {
      steps.push({
        id: 'common',
        kind: 'number',
        prompt: `Find the smallest common denominator of ${n1}/${d1} and ${n2}/${d2}.`,
        eq: [d1, 'and', d2, '→', '□'],
        answer: L,
        maxDigits: 2,
        nudge: `Count in ${Math.max(d1, d2)}s: ${[1, 2, 3, 4].map((k) => k * Math.max(d1, d2)).join(', ')}… Which is the first one ${Math.min(d1, d2)} goes into?`,
        work: null,
      });
    }
    for (const [n, d, to] of [[n1, d1, a], [n2, d2, b]]) {
      if (d === L) continue;
      steps.push({
        id: 'rename',
        kind: 'number',
        prompt: `Rename ${n}/${d} in ${word}.`,
        eq: [`${n}/${d}`, '=', '□', word],
        answer: to,
        maxDigits: 2,
        nudge: `${d} × ${L / d} = ${L}, so multiply the top by ${L / d} too: ${n} × ${L / d}.`,
        work: { eq: [`${n}/${d}`, '=', `${to}/${L}`] },
      });
    }
    let top = w1;
    let a2 = a;
    if (!plus) {
      steps.push({
        id: 'enough',
        kind: 'choice',
        prompt: `Can you take ${b}/${L} away from ${a}/${L}?`,
        options: [{ id: 'yes', label: 'Yes' }, { id: 'no', label: 'No' }],
        correct: regroup ? 'no' : 'yes',
        nudge: `Compare the tops: ${a} ${word} and ${b} ${word}. Is there enough to take ${b} away?`,
        work: null,
      });
      if (regroup) {
        top = w1 - 1;
        a2 = a + L;
        steps.push({
          id: 'regroup',
          kind: 'number',
          prompt: `Take 1 whole from ${w1}. 1 whole is ${L}/${L}. Add it to the ${a}/${L}.`,
          eq: [`${L}/${L}`, '+', `${a}/${L}`, '=', '□', word],
          answer: a2,
          maxDigits: 2,
          nudge: `${L} ${word} and ${a} ${word} more.`,
          work: { eq: [mixed(w1, a, L), '=', `${top} ${a2}/${L}`] },
        });
      }
    }
    const wholes = plus ? w1 + w2 : top - w2;
    const parts = plus ? a + b : a2 - b;
    steps.push(
      {
        id: 'wholes',
        kind: 'number',
        prompt: `${plus ? 'Add' : 'Subtract'} the whole numbers.`,
        eq: [top, op, w2, '=', '□'],
        answer: wholes,
        maxDigits: 2,
        nudge: plus ? `${top} and ${w2} more.` : `${top} take away ${w2}.${regroup ? ` (${w1} gave 1 whole to the fractions.)` : ''}`,
        work: null,
      },
      {
        id: 'fractions',
        kind: 'number',
        prompt: `${plus ? 'Add' : 'Subtract'} the fractions.`,
        eq: [`${a2}/${L}`, op, `${b}/${L}`, '=', '□', word],
        answer: parts,
        maxDigits: 2,
        nudge: `The bottoms stay ${L}. ${plus ? 'Add' : 'Subtract'} the tops: ${a2} ${op} ${b}.`,
        work: { eq: [wholes, '+', `${parts}/${L}`] },
      },
    );
    if (plus && regroup) {
      steps.push({
        id: 'regroup',
        kind: 'number',
        prompt: `${parts}/${L} is more than 1 whole. Take ${L}/${L} out as 1 whole. How many ${word} are left?`,
        eq: [`${parts}/${L}`, MINUS, `${L}/${L}`, '=', '□', word],
        answer: r,
        maxDigits: 2,
        nudge: `${parts} ${word} take away ${L} ${word}.`,
        work: { eq: [`${parts}/${L}`, '=', `1 ${r}/${L}`] },
      });
    }
    const g = gcd(r, L);
    if (g > 1) steps.push(simplifyStep(W, r, L, rng));
    const fin = r / g;
    const fd = L / g;
    steps.push({
      id: 'whole_answer',
      kind: 'number',
      prompt: plus && regroup ? `${wholes} + 1 ${fin}/${fd}. Write the answer as a mixed number: what is its whole number?` : 'Write the answer as a mixed number: what is its whole number?',
      eq: [q1, op, q2, '=', '□', `${fin}/${fd}`],
      answer: W,
      maxDigits: 2,
      nudge: plus && regroup ? `The fractions made 1 more whole: ${wholes} + 1.` : `The whole numbers came to ${wholes}.`,
      work: null,
    });
    return { q1, q2, steps, answer: mixed(W, fin, fd) };
  }

  // Four mixed-number answers: the right one and three slips.
  function solveOptions(x, answer, rng) {
    const { op, d1, d2, L, n1, n2, a, b, w1, w2, W, r, regroup } = x;
    const plus = op === '+';
    const simp = (w, n, d) => {
      if (n <= 0 || d <= 0) return null;
      const g = gcd(n, d);
      return mixed(w, n / g, d / g);
    };
    const slips = [
      // tops and bottoms both added or subtracted
      plus ? simp(w1 + w2, n1 + n2, d1 + d2) : (n1 > n2 && d1 > d2 ? simp(w1 - w2, n1 - n2, d1 - d2) : null),
      // forgot to regroup: took the small top from the big one
      !plus && regroup ? simp(w1 - w2, b - a, L) : null,
      // the whole number one out
      simp(W + (rng() < 0.5 ? 1 : -1), r, L),
      simp(W + 1, r, L),
      simp(W - 1, r, L),
    ];
    const set = new Set([answer]);
    for (const s of slips) if (s && !s.startsWith('0') && !s.startsWith('-') && set.size < 4) set.add(s);
    let k = 1;
    while (set.size < 4) set.add(simp(W + 1 + k++, r, L));
    return shuffle([...set], rng).map((label) => ({ id: label === answer ? 'right' : `w${label}`, label }));
  }

  function generate(tier, rng = Math.random) {
    const x = make(tier, rng);
    const { q1, q2, steps, answer } = build(x, rng);
    const eq = [q1, x.op, q2, '=', '?'];
    const question = x.op === '+' ? 'Add the mixed numbers.' : 'Subtract the mixed numbers.';
    const opts = solveOptions(x, answer, rng);
    return {
      skill: 'g5.mixed_numbers',
      tier,
      version: VERSION,
      prompt: { kind: 'equation', eq, question },
      speak: sayFractions(`${q1} ${x.op === '+' ? 'plus' : 'minus'} ${q2}. ${question}`),
      data: { form: x.op === '+' ? (x.regroup ? 'addRegroup' : 'add') : (x.regroup ? 'subRegroup' : 'sub'), eq, answer },
      steps,
      solve: {
        id: 'solve',
        kind: 'choice',
        prompt: 'Which is the answer?',
        options: opts,
        correct: 'right',
        nudge: 'Rename the fractions with a common denominator first. Then do the whole numbers and the fractions.',
      },
      final: { eq: [q1, x.op, q2, '=', answer] },
      picture: { kind: 'fracbars', items: [[x.w1, x.n1, x.d1], [x.w2, x.n2, x.d2]], op: x.op },
    };
  }

  MG.templates['g5.mixed_numbers'] = { version: VERSION, tiers: 3, generate };
})();
