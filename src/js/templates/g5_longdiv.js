// templates/g5_longdiv.js: Grade 5, "Long division" (Dimensions Math 5A
// chapter 3: dividing by a 2-digit number). Problems like 854 ÷ 18.
// The kid works the long division one checked step at a time, the way it is
// written on paper, and the work area draws it as it grows:
//   1. which part of the dividend to divide first (8 is less than 18, so 85)
//   2. for each digit of the quotient:
//        divide    how many 18s are in 85? (round 18 to 20 to estimate, then check)
//        multiply  4 × 18 = 72
//        subtract  85 − 72 = 13 (always less than 18)
//        bring down the next digit: 134
//   3. the answer as quotient and remainder: 854 ÷ 18 = 47 R 8
// Quick solve picks the answer from four, with the usual slips as the others.
//
// Tiers: 1 a 1-digit quotient (2- or 3-digit dividend), about half with no remainder
//        2 a 3-digit dividend, 2-digit quotient (854 ÷ 18)
//        3 a 4-digit dividend (a 0 in the quotient can come up)

(() => {
  const { randInt, pick, shuffle } = MG.tpl;
  const VERSION = 1;

  const snap = (L) => JSON.parse(JSON.stringify(L));
  const roundTen = (d) => Math.round(d / 10) * 10;

  // the numbers for a tier: divisor d, dividend N
  function numbers(tier, rng) {
    for (;;) {
      const d = randInt(11, tier === 3 ? 59 : 49, rng);
      if (d % 10 === 0) continue;
      let q, N;
      if (tier === 1) {
        q = randInt(2, 9, rng);
        N = q * d + (rng() < 0.5 ? 0 : randInt(1, d - 1, rng));
      } else if (tier === 2) {
        q = randInt(11, 99, rng);
        if (q % 10 === 0) continue;
        N = q * d + randInt(0, d - 1, rng);
        if (N < 100 || N > 999) continue;
      } else {
        q = randInt(20, 909, rng);
        N = q * d + randInt(0, d - 1, rng);
        if (N < 1000 || N > 9999) continue;
      }
      return { d, N, q: Math.floor(N / d), r: N % d };
    }
  }

  function estimateNudge(partial, d) {
    const q = Math.floor(partial / d);
    if (q === 0) return `${partial} is less than ${d}, so there are no ${d}s in it. Write 0.`;
    const t = roundTen(d);
    const est = Math.max(0, Math.min(9, Math.floor(partial / t)));
    let check = `Check: ${est} × ${d} = ${est * d}`;
    if (est * d > partial) check += `, more than ${partial}, so try one less.`;
    else if (partial - est * d >= d) check += `, and ${partial - est * d} is still ${d} or more, so try one more.`;
    else check += '.';
    return `Round ${d} to ${t}. ${partial} ÷ ${t} is about ${est}. ${check}`;
  }

  function multiplyNudge(q, d) {
    const tens = d - (d % 10);
    const ones = d % 10;
    return `${q} × ${tens} = ${q * tens} and ${q} × ${ones} = ${q * ones}. Add them.`;
  }

  function generate(tier, rng = Math.random) {
    const { d, N, q, r } = numbers(tier, rng);
    const D = String(N);
    const n = D.length;

    // the first part of the dividend that has at least one d in it
    let k = 1;
    while (Number(D.slice(0, k)) < d) k++;

    const L = { d, D, q: Array(n).fill(null), lines: [], hi: null, down: null };
    const startWork = { ld: snap(L) };
    const steps = [];

    const short = D.slice(0, k - 1);
    steps.push({
      id: 'ld_start',
      kind: 'choice',
      prompt: `${d} is the divisor. Where do you start dividing ${N}?`,
      options: shuffle([{ id: 'right', label: D.slice(0, k) }, { id: 'short', label: short }], rng),
      correct: 'right',
      nudge: `${short} is less than ${d}, so there is not one ${d} in it. Use one more digit.`,
      work: { ld: snap({ ...L, hi: [0, k - 1] }) },
    });

    let pos = k - 1;
    let partial = Number(D.slice(0, k));
    for (;;) {
      const qd = Math.floor(partial / d);
      const prod = qd * d;
      const rem = partial - prod;
      const hi = [pos - String(partial).length + 1, pos];

      L.q[pos] = qd;
      steps.push({
        id: 'ld_divide',
        kind: 'number',
        prompt: `How many ${d}s are in ${partial}?`,
        eq: ['□'],
        answer: qd,
        maxDigits: 1,
        nudge: estimateNudge(partial, d),
        work: { ld: snap({ ...L, hi: L.lines.length ? null : hi }) },
      });

      L.lines.push({ text: prod, end: pos, minus: true, rule: true });
      steps.push({
        id: 'ld_multiply',
        kind: 'number',
        prompt: `Multiply: ${qd} × ${d}. Write it under ${partial}.`,
        eq: [qd, '×', d, '=', '□'],
        answer: prod,
        maxDigits: 4,
        nudge: qd === 0 ? `0 times any number is 0.` : multiplyNudge(qd, d),
        work: { ld: snap(L) },
      });

      L.lines.push({ text: rem, end: pos });
      steps.push({
        id: 'ld_subtract',
        kind: 'number',
        prompt: `Subtract: ${partial} − ${prod}.`,
        eq: [partial, '−', prod, '=', '□'],
        answer: rem,
        maxDigits: 3,
        nudge: `Take ${prod} away from ${partial}. What is left must be less than ${d}.`,
        work: { ld: snap(L) },
      });

      if (pos === n - 1) break;
      pos += 1;
      const digit = Number(D[pos]);
      partial = rem * 10 + digit;
      L.lines[L.lines.length - 1] = { text: partial, end: pos };
      steps.push({
        id: 'ld_bring_down',
        kind: 'number',
        prompt: `Bring down the next digit, ${digit}. What number do you have now?`,
        eq: ['□'],
        answer: partial,
        maxDigits: 3,
        nudge: rem === 0
          ? `Nothing was left, so the number is just the ${digit} you bring down.`
          : `Write the ${digit} next to the ${rem}, as its ones digit.`,
        work: { ld: snap({ ...L, down: pos }) },
      });
    }

    // the answer: the quotient and the remainder
    const lastProd = Math.floor(partial / d) * d;
    const extra = MG.tpl.distractor([q, r, lastProd, partial], 1, Math.max(q, d) + 9, rng);
    steps.push(r === 0
      ? {
        id: 'ld_answer',
        kind: 'tiles',
        prompt: 'Nothing is left over, so there is no remainder. Write the quotient.',
        eq: [N, '÷', d, '=', '□'],
        tiles: shuffle([q, ...[...new Set([lastProd, extra, q + 1, q + 2])].filter((x) => x !== q).slice(0, 3)], rng),
        answer: [q],
        nudge: 'The quotient is the number on top.',
        work: null,
      }
      : {
        id: 'ld_answer',
        kind: 'tiles',
        prompt: 'Write the answer: the quotient, then the remainder.',
        eq: [N, '÷', d, '=', '□', 'R', '□'],
        tiles: shuffle([q, r, ...[...new Set([lastProd, extra, q + 1, r + 1, q + 2, q + 3])].filter((x) => x !== q && x !== r).slice(0, 2)], rng),
        answer: [q, r],
        nudge: 'The quotient is the number on top. The remainder is the number left at the bottom.',
        work: null,
      });

    // Quick solve: the answer and three slips
    const label = (qq, rr) => (rr ? `${qq} R ${rr}` : `${qq}`);
    const right = label(q, r);
    const slips = [];
    if (q > 1) slips.push(label(q - 1, r + d)); // stopped one short: the remainder is too big
    slips.push(label(q + 1, 0)); // rounded up
    for (let i = 1; slips.length < 6; i++) slips.push(label(q, (r + i * 3) % d || d - 1));
    const options = [right, ...[...new Set(slips)].filter((s) => s !== right).slice(0, 3)];

    const final = r ? [N, '÷', d, '=', q, 'R', r] : [N, '÷', d, '=', q];
    return {
      skill: 'g5.long_division',
      tier,
      version: VERSION,
      prompt: { kind: 'equation', eq: [N, '÷', d, '=', '?'], question: 'Use long division. If there is a remainder, find it too.' },
      speak: `${N} divided by ${d}. Use long division. If there is a remainder, find it too.`,
      data: { form: `ld${n}`, d, N, q, r },
      startWork,
      steps,
      solve: {
        id: 'solve',
        kind: 'choice',
        prompt: 'Which is the answer?',
        options: shuffle(options.map((o, i) => ({ id: i === 0 ? 'right' : `slip${i}`, label: o })), rng),
        correct: 'right',
        nudge: 'Work it out on the scratch pad: divide, multiply, subtract, bring down. The remainder must be less than the divisor.',
      },
      final: { eq: final },
      picture: { kind: 'longdiv', layout: startWork.ld },
    };
  }

  MG.templates['g5.long_division'] = { version: VERSION, tiers: 3, generate };
})();
