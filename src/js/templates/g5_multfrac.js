// templates/g5_multfrac.js: Grade 5, "Multiply fractions" (Dimensions Math
// 5A chapter 5).
// The methods:
//   a fraction of a whole number: 3/4 × 12 → 1/4 of 12 is 12 ÷ 4 = 3, so 3/4 is 3 × 3 = 9
//   a fraction times a fraction:  2/3 × 3/5 → tops 2 × 3 = 6, bottoms 3 × 5 = 15,
//                                 6/15 in simplest form is 2/5
//   a fraction times a whole number that does not share equally:
//                                 3/4 × 5 = 15/4 → 15 ÷ 4 = 3 wholes, 3/4 left → 3 3/4
//   a mixed number times a whole number:
//                                 2 1/3 × 6 → 2 × 6 = 12, 1/3 of 6 = 2, 12 + 2 = 14
//
// Tiers: 1 a fraction of a whole number (the answer is a whole number)
//        2 a fraction times a fraction
//        3 a fraction times a whole number as a mixed number, and a mixed
//          number times a whole number

(() => {
  const { MINUS, randInt, pick, shuffle, gcd, denWord, mixed, sayFractions } = MG.tpl;
  const VERSION = 1;

  function proper(dens, rng) {
    for (;;) {
      const d = pick(dens, rng);
      const n = randInt(1, d - 1, rng);
      if (gcd(n, d) === 1) return [n, d];
    }
  }

  const simplest = (n, d) => {
    const g = gcd(n, d);
    return `${n / g}/${d / g}`;
  };

  // Four labels with the right one first; shuffled into choice options.
  function options(right, others, rng) {
    const set = new Set([right]);
    for (const o of others) if (o && !/^0|^-|\/0$/.test(o) && set.size < 4) set.add(o);
    for (let k = 2; set.size < 4; k++) set.add(/\//.test(right) ? right.replace(/\d+$/, (m) => String(+m * k)) : String(+right + k));
    return shuffle([...set], rng).map((label) => ({ id: label === right ? 'right' : `w${label}`, label }));
  }

  // 3/4 × 12
  function ofWhole(rng) {
    const [n, d] = proper([2, 3, 4, 5, 6, 8, 10], rng);
    const k = randInt(2, d <= 5 ? 9 : 6, rng);
    const W = d * k;
    const first = rng() < 0.7;
    const eq = first ? [`${n}/${d}`, '×', W, '=', '?'] : [W, '×', `${n}/${d}`, '=', '?'];
    const answer = n * k;
    return {
      form: 'ofWhole', eq, answer: String(answer),
      question: `Find ${n}/${d} of ${W}.`,
      steps: [
        {
          id: 'one_part',
          kind: 'number',
          prompt: `First find 1/${d} of ${W}.`,
          eq: [W, '÷', d, '=', '□'],
          answer: k,
          maxDigits: 2,
          nudge: `1/${d} means ${W} shared into ${d} equal parts.`,
          work: { eq: [`1/${d}`, 'of', W, '=', k] },
        },
        {
          id: 'n_parts',
          kind: 'number',
          prompt: `${n}/${d} is ${n} of those parts.`,
          eq: [n, '×', k, '=', '□'],
          answer,
          maxDigits: 3,
          nudge: `1 part is ${k}. How much are ${n} parts?`,
          work: null,
        },
      ],
      others: [String(W * n), String(W * d), String(k), String(answer + k), String(Math.max(1, answer - k))],
      picture: [[0, n, d], W],
    };
  }

  // 2/3 × 3/5
  function fracFrac(rng) {
    const [n1, d1] = proper([2, 3, 4, 5, 6, 8, 9, 10], rng);
    const [n2, d2] = proper([2, 3, 4, 5, 6, 8, 9, 10], rng);
    const N = n1 * n2;
    const D = d1 * d2;
    const answer = simplest(N, D);
    const steps = [
      {
        id: 'tops',
        kind: 'number',
        prompt: 'Multiply the numerators (the tops).',
        eq: [n1, '×', n2, '=', '□'],
        answer: N,
        maxDigits: 2,
        nudge: `The new top is ${n1} × ${n2}.`,
        work: null,
      },
      {
        id: 'bottoms',
        kind: 'number',
        prompt: 'Multiply the denominators (the bottoms).',
        eq: [d1, '×', d2, '=', '□'],
        answer: D,
        maxDigits: 3,
        nudge: `The new bottom is ${d1} × ${d2}: the whole is cut into that many equal parts.`,
        work: { eq: [`${n1}/${d1}`, '×', `${n2}/${d2}`, '=', `${N}/${D}`] },
      },
    ];
    const g = gcd(N, D);
    if (g > 1) {
      const small = [2, 3, 5].find((f) => g % f === 0 && f < g);
      steps.push({
        id: 'simplify',
        kind: 'choice',
        prompt: `Write ${N}/${D} in simplest form.`,
        options: options(answer, [small && `${N / small}/${D / small}`, `${N / g}/${D}`, `${N}/${D / g}`], rng),
        correct: 'right',
        nudge: `Find a number that goes into both ${N} and ${D}, and divide the top and the bottom by it. Keep going until nothing else goes into both.`,
        work: null,
      });
    }
    return {
      form: g > 1 ? 'fracFracSimplify' : 'fracFrac',
      eq: [`${n1}/${d1}`, '×', `${n2}/${d2}`, '=', '?'],
      answer,
      question: 'Multiply the fractions.',
      steps,
      others: [
        n1 * d2 !== n2 * d1 ? simplest(n1 * d2, d1 * n2) : null, // turned one upside down
        (d1 === d2 && n1 + n2 < d1) ? simplest(n1 + n2, d1) : simplest(n1 + n2, d1 + d2), // added
        simplest(N, d1 + d2),
        `${N}/${D}` !== answer ? `${N + 1}/${D}` : `${N}/${D + 1}`,
        `${N + 1}/${D}`,
      ],
      picture: [[0, n1, d1], [0, n2, d2]],
    };
  }

  // 3/4 × 5 = 15/4 = 3 3/4
  function improper(rng) {
    for (;;) {
      const [n, d] = proper([3, 4, 5, 6, 8, 9, 10], rng);
      const W = randInt(2, 9, rng);
      const P = n * W;
      const q = Math.floor(P / d);
      const r = P % d;
      if (q < 1 || r === 0 || gcd(r, d) !== 1 || gcd(W, d) !== 1) continue;
      const answer = mixed(q, r, d);
      const word = denWord(d);
      return {
        form: 'improper',
        eq: [`${n}/${d}`, '×', W, '=', '?'],
        answer,
        question: 'Multiply. Write the answer as a mixed number.',
        steps: [
          {
            id: 'tops',
            kind: 'number',
            prompt: `${n}/${d} × ${W} is ${W} lots of ${n} ${word}. How many ${word} is that?`,
            eq: [`${n}/${d}`, '×', W, '=', '□', word],
            answer: P,
            maxDigits: 2,
            nudge: `Multiply the top by the whole number: ${n} × ${W}. The bottom stays ${d}.`,
            work: { eq: [`${n}/${d}`, '×', W, '=', `${P}/${d}`] },
          },
          {
            id: 'how_many_wholes',
            kind: 'number',
            prompt: `${d} ${word} make 1 whole. How many wholes are in ${P}/${d}?`,
            eq: [P, '÷', d, '→', '□', 'wholes'],
            answer: q,
            maxDigits: 2,
            nudge: `How many ${d}s go into ${P}? Count in ${d}s: ${d}, ${2 * d}, ${3 * d}…`,
            work: null,
          },
          {
            id: 'left_over',
            kind: 'number',
            prompt: `How many ${word} are left over?`,
            eq: [P, MINUS, q * d, '=', '□'],
            answer: r,
            maxDigits: 2,
            nudge: `${q} wholes use ${q * d} ${word}. What is left of the ${P}?`,
            work: { eq: [`${P}/${d}`, '=', answer] },
          },
        ],
        others: [mixed(q, r, d * W), `${P}/${d * W}` !== answer ? simplest(n, d * W) : null, mixed(q + 1, r, d), mixed(r, q, d), mixed(q - 1 || q + 2, r, d)],
        picture: [[0, n, d], W],
      };
    }
  }

  // 2 1/3 × 6 = 14
  function mixedWhole(rng) {
    const [n, d] = proper([2, 3, 4, 5, 6], rng);
    const w = randInt(1, 4, rng);
    const k = randInt(2, d <= 3 ? 5 : 3, rng);
    const W = d * k;
    const answer = w * W + n * k;
    return {
      form: 'mixedWhole',
      eq: [mixed(w, n, d), '×', W, '=', '?'],
      answer: String(answer),
      question: 'Multiply.',
      steps: [
        {
          id: 'whole_part',
          kind: 'number',
          prompt: `The mixed number ${mixed(w, n, d)} is ${w} and ${n}/${d}. Multiply the whole number first.`,
          eq: [w, '×', W, '=', '□'],
          answer: w * W,
          maxDigits: 3,
          nudge: `${w} lots of ${W}.`,
          work: null,
        },
        {
          id: 'frac_part',
          kind: 'number',
          prompt: `Now find ${n}/${d} of ${W}.`,
          eq: [`${n}/${d}`, '×', W, '=', '□'],
          answer: n * k,
          maxDigits: 2,
          nudge: `1/${d} of ${W} is ${W} ÷ ${d} = ${k}. ${n}/${d} is ${n} of those.`,
          work: null,
        },
        {
          id: 'add_parts',
          kind: 'number',
          prompt: 'Add the two answers.',
          eq: [w * W, '+', n * k, '=', '□'],
          answer,
          maxDigits: 3,
          nudge: `${w * W} and ${n * k} more.`,
          work: null,
        },
      ],
      others: [String(w * W + n), String(w * W), String(answer + k), String(w * W + W * n), String(answer - 1)],
      picture: [[w, n, d], W],
    };
  }

  function generate(tier, rng = Math.random) {
    const p = tier === 1 ? ofWhole(rng) : tier === 2 ? fracFrac(rng) : (rng() < 0.5 ? improper : mixedWhole)(rng);
    const [first, second] = p.picture;
    return {
      skill: 'g5.multiply_fractions',
      tier,
      version: VERSION,
      prompt: { kind: 'equation', eq: p.eq, question: p.question },
      speak: sayFractions(`${p.eq.slice(0, 3).join(' ').replace('×', 'times')}. ${p.question}`),
      data: { form: p.form, eq: p.eq, answer: p.answer },
      steps: p.steps,
      solve: {
        id: 'solve',
        kind: 'choice',
        prompt: 'Which is the answer?',
        options: options(p.answer, p.others, rng),
        correct: 'right',
        nudge: {
          ofWhole: 'Find 1 part first: divide by the bottom. Then multiply by the top.',
          fracFrac: 'Multiply the tops, then multiply the bottoms.',
          fracFracSimplify: 'Multiply the tops and the bottoms, then write it in simplest form.',
          improper: 'Multiply the top by the whole number, then change it to a mixed number.',
          mixedWhole: 'Multiply the whole number part and the fraction part, then add.',
        }[p.form],
      },
      final: { eq: [...p.eq.slice(0, 4), p.answer] },
      picture: {
        kind: 'fracbars',
        items: [first, typeof second === 'number' ? null : second].filter(Boolean),
        times: typeof second === 'number' ? second : null,
        op: '×',
      },
    };
  }

  MG.templates['g5.multiply_fractions'] = { version: VERSION, tiers: 3, generate };
})();
