// templates/g1_tensones.js: Grade 1, "Tens and ones" (Dimensions Math 1B
// chapters 12 and 16: numbers to 40, then to 100). A 2-digit number is some
// tens and some ones: 34 is 3 tens and 4 ones, 30 and 4. The tens digit is
// written first. The method: find the tens and what they are worth, then the
// ones, and put them together; to compare, look at the tens first.
//
// Tiers: 1 numbers to 40: tens and ones make a number (3 tens 4 ones → 34),
//          and a number split into tens and ones (34 → 3 tens 4 ones)
//        2 numbers to 100: the same, plus 1 more, 1 less, 10 more, 10 less
//        3 the ones told first (6 ones and 4 tens → 46), which number is
//          greater or smaller, 10 more or less, splitting numbers like 70

(() => {
  const { MINUS, randInt, pick, shuffle } = MG.tpl;
  const VERSION = 1;
  const tensWord = (t) => (t === 1 ? 'ten' : 'tens');
  const onesWord = (o) => (o === 1 ? 'one' : 'ones');
  const tensOnes = (t, o) => `${t} ${tensWord(t)} and ${o} ${onesWord(o)}`;

  // Tens worth: 3 tens is 30.
  const tensValue = (t) => ({
    id: 'tens_value',
    kind: 'number',
    prompt: `Each ten is 10. How much are ${t} ${tensWord(t)} worth?`,
    eq: [t, tensWord(t), '=', '□'],
    answer: 10 * t,
    nudge: `Count by tens ${t} ${t === 1 ? 'time' : 'times'}: ${Array.from({ length: t }, (_, i) => 10 * (i + 1)).join(', ')}.`,
    work: null,
  });

  // Tens and ones together: 30 + 4 = 34.
  const together = (t, o) => ({
    id: 'tens_ones_add',
    kind: 'number',
    prompt: 'Put the tens and the ones together.',
    eq: [10 * t, '+', o, '=', '□'],
    answer: 10 * t + o,
    nudge: `Write the tens digit, ${t}, first. Then the ones digit, ${o}.`,
    work: { bond: { whole: 10 * t + o, parts: [10 * t, o] } },
  });

  // Tens and ones make a number: 3 tens and 4 ones → 34.
  function build(lo, hi) {
    return (rng) => {
      const n = randInt(lo, hi, rng);
      const t = Math.floor(n / 10); const o = n % 10;
      return {
        form: 'build', n, answer: n,
        text: `${tensOnes(t, o)}.`,
        question: 'What number is that?',
        steps: [tensValue(t), together(t, o)],
        solve: { kind: 'number', prompt: 'What number is that?', eq: [t, tensWord(t), o, onesWord(o), '=', '□'], answer: n, nudge: 'Write the tens digit first, then the ones digit.' },
        final: [10 * t, '+', o, '=', n],
        picture: { kind: 'blocks', items: [{ tens: t, ones: o, label: '?' }] },
      };
    };
  }

  // The ones told first: 6 ones and 4 tens → 46, not 64.
  function onesFirst(rng) {
    for (;;) {
      const n = randInt(11, 99, rng);
      const t = Math.floor(n / 10); const o = n % 10;
      if (o === t || o === 0) continue;
      return {
        form: 'onesFirst', n, answer: n,
        text: `${o} ${onesWord(o)} and ${t} ${tensWord(t)}.`,
        question: 'What number is that?',
        steps: [
          {
            id: 'tens_first',
            kind: 'choice',
            prompt: 'The tens digit is written first. Which digit goes first?',
            options: shuffle([t, o], rng).map((x) => ({ id: String(x), label: String(x) })),
            correct: String(t),
            nudge: `How many tens are there? That digit goes first, even if the ones are told first.`,
            work: null,
          },
          tensValue(t),
          together(t, o),
        ],
        solve: { kind: 'number', prompt: 'What number is that?', eq: [o, onesWord(o), t, tensWord(t), '=', '□'], answer: n, nudge: 'The tens digit is written first, even when the ones are told first.' },
        final: [10 * t, '+', o, '=', n],
        picture: { kind: 'blocks', items: [{ tens: t, ones: o, label: '?' }] },
      };
    }
  }

  // A number split into tens and ones: 34 → 3 tens and 4 ones, 30 + 4.
  function split(lo, hi, zeroOnes = false) {
    return (rng) => {
      const n = zeroOnes && rng() < 0.4 ? 10 * randInt(Math.ceil(lo / 10), Math.floor(hi / 10), rng) : randInt(lo, hi, rng);
      const t = Math.floor(n / 10); const o = n % 10;
      const wrong = [[o, t], [t + 1, o], [t, o + 1], [t - 1, o], [n, 0]]
        .filter(([a, b]) => a >= 1 && b >= 0 && b <= 9 && !(a === t && b === o));
      const seen = new Set();
      const picks = [];
      for (const w of shuffle(wrong, rng)) {
        const k = tensOnes(w[0], w[1]);
        if (seen.has(k)) continue;
        seen.add(k); picks.push(w);
        if (picks.length === 2) break;
      }
      const options = shuffle([[t, o], ...picks], rng).map(([a, b]) => ({ id: `${a}_${b}`, label: `${a} ${tensWord(a)} ${b} ${onesWord(b)}` }));
      return {
        form: 'split', n, answer: n,
        text: `Split ${n} into tens and ones.`,
        question: 'How many tens and how many ones?',
        steps: [
          {
            id: 'tens_digit',
            kind: 'number',
            prompt: `The first digit of ${n} tells how many tens. How many tens?`,
            eq: [n, '→', '□', 'tens'],
            answer: t,
            nudge: `Look at the first digit of ${n}.`,
            work: null,
          },
          tensValue(t),
          {
            id: 'ones_left',
            kind: 'number',
            prompt: `${n} is ${10 * t} and some ones. How many ones?`,
            eq: [n, '=', 10 * t, '+', '□'],
            answer: o,
            nudge: o === 0 ? `${n} ends in 0. Are there any ones left?` : `Look at the last digit of ${n}.`,
            work: { bond: { whole: n, parts: [10 * t, o] } },
          },
        ],
        solve: { kind: 'choice', prompt: `Split ${n} into tens and ones.`, options, correct: `${t}_${o}`, nudge: 'The first digit is the tens. The last digit is the ones.' },
        final: [n, '=', 10 * t, '+', o],
        picture: { kind: 'blocks', items: [{ tens: null, ones: null, label: n }] },
      };
    };
  }

  // 1 more, 1 less, 10 more, 10 less: which digit changes?
  function moreLess(rng) {
    for (;;) {
      const n = randInt(11, 99, rng);
      const t = Math.floor(n / 10); const o = n % 10;
      const by = pick([1, 10], rng);
      const up = rng() < 0.5;
      // Stay inside 10 to 99 and never change both digits (49 + 1 waits for later).
      if (by === 1 && (up ? o === 9 : o === 0)) continue;
      if (by === 10 && (up ? t === 9 : t === 1)) continue;
      const m = up ? n + by : n - by;
      const word = `${by} ${up ? 'more' : 'less'}`;
      const digit = by === 10 ? 'tens' : 'ones';
      const before = by === 10 ? t : o;
      const after = by === 10 ? Math.floor(m / 10) : m % 10;
      const op = up ? '+' : MINUS;
      return {
        form: 'moreLess', n, by, up, answer: m,
        text: `What is ${word} than ${n}?`,
        question: 'Write the new number.',
        steps: [
          {
            id: 'which_digit',
            kind: 'choice',
            prompt: `${word} than ${n}: which digit changes?`,
            options: [{ id: 'tens', label: 'The tens' }, { id: 'ones', label: 'The ones' }],
            correct: digit,
            nudge: by === 10 ? '10 more or 10 less is one more ten or one less ten.' : '1 more or 1 less is one more one or one less one.',
            work: null,
          },
          {
            id: 'new_digit',
            kind: 'number',
            prompt: `${n} has ${before} ${digit === 'tens' ? tensWord(before) : onesWord(before)}. How many ${digit} now?`,
            eq: [before, op, 1, '=', '□'],
            answer: after,
            nudge: up ? `Count on 1 from ${before}.` : `Count back 1 from ${before}.`,
            work: null,
          },
          {
            id: 'new_number',
            kind: 'number',
            prompt: `Write the new number. The ${digit === 'tens' ? 'ones' : 'tens'} digit stays the same.`,
            eq: [n, op, by, '=', '□'],
            answer: m,
            nudge: by === 10 ? `Change the tens digit to ${after}, keep the ones digit ${o}.` : `Keep the tens digit ${t}, change the ones digit to ${after}.`,
            work: null,
          },
        ],
        solve: { kind: 'number', prompt: `What is ${word} than ${n}?`, eq: [n, op, by, '=', '□'], answer: m, nudge: by === 10 ? 'Change the tens digit.' : 'Change the ones digit.' },
        final: [n, op, by, '=', m],
        picture: { kind: 'jump', start: n, jumps: [`${op}${by}`], dir: up ? 'right' : 'left' },
      };
    }
  }

  // Which is greater (or smaller)? Compare the tens first, then the ones.
  function compare(rng) {
    for (;;) {
      const a = randInt(11, 99, rng);
      // Same tens (so the ones decide) about half the time.
      const b = rng() < 0.45 ? 10 * Math.floor(a / 10) + randInt(0, 9, rng) : randInt(11, 99, rng);
      if (a === b || b < 11) continue;
      const sameTens = Math.floor(a / 10) === Math.floor(b / 10);
      const greater = rng() < 0.5;
      const want = greater ? Math.max(a, b) : Math.min(a, b);
      const word = greater ? 'greater' : 'smaller';
      const opts = [a, b].map((x) => ({ id: String(x), label: String(x) }));
      const big = Math.max(a, b);
      const steps = [
        {
          id: 'compare_tens',
          kind: 'choice',
          prompt: `Look at the tens first. Which number has more tens, or are the tens the same?`,
          options: [...opts.map((o) => ({ ...o, sub: `${Math.floor(Number(o.id) / 10)} ${tensWord(Math.floor(Number(o.id) / 10))}` })), { id: 'same', label: 'Same tens' }],
          correct: sameTens ? 'same' : String(big),
          nudge: `${a} has ${Math.floor(a / 10)} ${tensWord(Math.floor(a / 10))}. ${b} has ${Math.floor(b / 10)} ${tensWord(Math.floor(b / 10))}.`,
          work: null,
        },
      ];
      if (sameTens) {
        steps.push({
          id: 'compare_ones',
          kind: 'choice',
          prompt: 'The tens are the same, so look at the ones. Which number has more ones?',
          options: opts.map((o) => ({ ...o, sub: `${Number(o.id) % 10} ${onesWord(Number(o.id) % 10)}` })),
          correct: String(big),
          nudge: `${a} has ${a % 10} ${onesWord(a % 10)}. ${b} has ${b % 10} ${onesWord(b % 10)}.`,
          work: null,
        });
      }
      steps.push({
        id: 'pick_number',
        kind: 'choice',
        prompt: `So which number is ${word}?`,
        options: opts,
        correct: String(want),
        nudge: greater ? `The number with more ${sameTens ? 'ones' : 'tens'} is greater.` : `The number with fewer ${sameTens ? 'ones' : 'tens'} is smaller.`,
        work: null,
      });
      return {
        form: 'compare', n: a, m: b, answer: want, sameTens, greater,
        text: `Which is ${word}, ${a} or ${b}?`,
        question: `Which number is ${word}?`,
        steps,
        solve: { kind: 'choice', prompt: `Which is ${word}, ${a} or ${b}?`, options: opts, correct: String(want), nudge: 'Compare the tens first. If they are the same, compare the ones.' },
        final: [a, a > b ? '>' : '<', b],
        picture: { kind: 'blocks', items: [a, b].map((x) => ({ tens: Math.floor(x / 10), ones: x % 10, label: x })) },
      };
    }
  }

  const TIER = {
    1: [build(11, 40), split(11, 40)],
    2: [build(11, 99), split(11, 99), moreLess, build(11, 99), split(11, 99)],
    3: [onesFirst, compare, moreLess, split(20, 99, true), onesFirst, compare],
  };

  function generate(tier, rng = Math.random) {
    const p = pick(TIER[tier], rng)(rng);
    return {
      skill: 'g1.tens_ones',
      tier,
      version: VERSION,
      prompt: { kind: 'story', text: p.text, question: p.question },
      speak: `${p.text} ${p.question}`,
      data: { form: p.form, n: p.n, m: p.m, by: p.by, up: p.up, greater: p.greater, answer: p.answer },
      steps: p.steps,
      solve: { id: 'solve', ...p.solve },
      final: { eq: p.final },
      picture: p.picture,
    };
  }

  MG.templates['g1.tens_ones'] = { version: VERSION, tiers: 3, generate };
})();
