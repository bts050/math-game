// templates/g1_bonds.js: Grade 1, "Number bonds" (Dimensions Math 1A
// chapters 2 and 5). A number bond shows a whole (the top circle) and two
// parts. The method: first tell whether the "?" is a part or the whole, then
// put the parts together (whole missing) or count on from the part you know
// (part missing), and check with the related fact.
//
// Tiers: 1 bonds within 10: missing part (7 is 3 and ?) or missing whole
//        2 teen numbers as 10 and ones (16 is 10 and ?, 10 and 4 make ?),
//          mixed with tier 1 kinds
//        3 bonds within 20 that cross 10 (14 is 6 and ?: 6 and 4 make 10,
//          10 and 4 make 14, so 4 + 4 = 8), mixed with tier 2 kinds

(() => {
  const { MINUS, randInt, pick } = MG.tpl;
  const VERSION = 1;

  const partOrWhole = (isWhole) => ({
    id: 'part_or_whole',
    kind: 'choice',
    prompt: 'Look at the number bond. Is the ? a part or the whole?',
    options: [{ id: 'part', label: 'A part' }, { id: 'whole', label: 'The whole' }],
    correct: isWhole ? 'whole' : 'part',
    nudge: 'The whole is the top circle. The two parts are the circles below it.',
    work: null,
  });

  // Where the "?" goes among the parts: first or second.
  const partsWith = (known, first) => (first ? ['?', known] : [known, '?']);

  // Missing part within 10: count on from the part, check with the related fact.
  function part(rng) {
    const W = randInt(3, 10, rng);
    const a = randInt(1, W - 1, rng);
    const b = W - a;
    const first = rng() < 0.5;
    return {
      form: 'part', whole: W, parts: partsWith(a, first), answer: b,
      steps: [
        partOrWhole(false),
        {
          id: 'find_part',
          kind: 'number',
          prompt: `The part ${a} and the missing part make the whole, ${W}.`,
          eq: [a, '+', '□', '=', W],
          answer: b,
          nudge: `Start at ${a} and count on to ${W}. How many did you count?`,
          work: { bond: { whole: W, parts: first ? [b, a] : [a, b] } },
        },
        {
          id: 'related',
          kind: 'number',
          prompt: 'Check with the related fact: whole take away a part.',
          eq: [W, MINUS, a, '=', '□'],
          answer: b,
          nudge: `Count back ${a} from ${W}.`,
          work: null,
        },
      ],
    };
  }

  // Missing whole within 10: put the parts together.
  function whole(rng) {
    const W = randInt(3, 10, rng);
    const a = randInt(1, W - 1, rng);
    const b = W - a;
    return {
      form: 'whole', whole: '?', parts: [a, b], answer: W,
      steps: [
        partOrWhole(true),
        {
          id: 'whole',
          kind: 'number',
          prompt: 'Put the two parts together to make the whole.',
          eq: [a, '+', b, '=', '□'],
          answer: W,
          nudge: `Start at ${Math.max(a, b)} and count on ${Math.min(a, b)}.`,
          work: { bond: { whole: W, parts: [a, b] } },
        },
      ],
    };
  }

  // A teen number as 10 and ones: 16 is 10 and ?
  function tenOnes(rng) {
    const W = randInt(11, 19, rng);
    const first = rng() < 0.5;
    return {
      form: 'tenOnes', whole: W, parts: partsWith(10, first), answer: W - 10,
      steps: [
        partOrWhole(false),
        {
          id: 'split',
          kind: 'number',
          prompt: `${W} is 1 ten and some ones. How many ones?`,
          eq: [10, '+', '□', '=', W],
          answer: W - 10,
          nudge: `Look at the ones digit of ${W}.`,
          work: { bond: { whole: W, parts: first ? [W - 10, 10] : [10, W - 10] } },
        },
      ],
    };
  }

  // 10 and ones make a teen number: 10 and 4 make ?
  function tenWhole(rng) {
    const k = randInt(1, 9, rng);
    const parts = rng() < 0.5 ? [10, k] : [k, 10];
    return {
      form: 'tenWhole', whole: '?', parts, answer: 10 + k,
      steps: [
        partOrWhole(true),
        {
          id: 'whole',
          kind: 'number',
          prompt: 'Put the two parts together: 1 ten and some ones.',
          eq: [parts[0], '+', parts[1], '=', '□'],
          answer: 10 + k,
          nudge: `1 ten and ${k} ones: write 1 for the ten, then ${k} for the ones.`,
          work: { bond: { whole: 10 + k, parts } },
        },
      ],
    };
  }

  // Missing part across 10: 14 is 6 and ? → 6 + 4 = 10, 10 + 4 = 14, 4 + 4 = 8.
  function crossPart(rng) {
    for (;;) {
      const W = randInt(11, 18, rng);
      const a = randInt(2, 9, rng);
      const b = W - a;
      if (b < 2 || b > 9) continue;
      const toTen = 10 - a;
      const past = W - 10;
      const first = rng() < 0.5;
      return {
        form: 'crossPart', whole: W, parts: partsWith(a, first), answer: b,
        steps: [
          partOrWhole(false),
          {
            id: 'need',
            kind: 'number',
            prompt: `Count on from the part ${a}. First get to 10.`,
            eq: [a, '+', '□', '=', 10],
            answer: toTen,
            nudge: `${a} and what make 10?`,
            work: null,
          },
          {
            id: 'past_ten',
            kind: 'number',
            prompt: `Now go from 10 to the whole, ${W}.`,
            eq: [10, '+', '□', '=', W],
            answer: past,
            nudge: `${W} is 1 ten and ${past} ones.`,
            work: null,
          },
          {
            id: 'add_parts',
            kind: 'number',
            prompt: 'Add the two jumps to find the missing part.',
            eq: [toTen, '+', past, '=', '□'],
            answer: b,
            nudge: `Start at ${Math.max(toTen, past)} and count on ${Math.min(toTen, past)}.`,
            work: { bond: { whole: W, parts: first ? [b, a] : [a, b] } },
          },
        ],
      };
    }
  }

  // Missing whole across 10: 8 and 5 → 8 + 2 = 10, 5 is 2 and 3, 10 + 3 = 13.
  function crossWhole(rng) {
    for (;;) {
      const a = randInt(2, 9, rng);
      const b = randInt(2, 9, rng);
      if (a + b <= 10) continue;
      const big = Math.max(a, b);
      const small = Math.min(a, b);
      const need = 10 - big;
      const rest = small - need;
      return {
        form: 'crossWhole', whole: '?', parts: [a, b], answer: a + b,
        steps: [
          partOrWhole(true),
          {
            id: 'need',
            kind: 'number',
            prompt: `Make 10 first. How many more does ${big} need to make 10?`,
            eq: [big, '+', '□', '=', 10],
            answer: need,
            nudge: `${big} and what make 10?`,
            work: null,
          },
          {
            id: 'split',
            kind: 'number',
            prompt: `Split the other part, ${small}, into ${need} and the rest.`,
            eq: [need, '+', '□', '=', small],
            answer: rest,
            nudge: `${small} take away ${need}.`,
            work: { bond: { whole: small, parts: [need, rest] } },
          },
          {
            id: 'ten_plus',
            kind: 'number',
            prompt: 'Add the rest to the 10 to find the whole.',
            eq: [10, '+', rest, '=', '□'],
            answer: 10 + rest,
            nudge: `1 ten and ${rest} ones.`,
            work: { bond: { whole: a + b, parts: [a, b] } },
          },
        ],
      };
    }
  }

  function generate(tier, rng = Math.random) {
    const make = tier === 1 ? pick([part, whole], rng)
      : tier === 2 ? pick([tenOnes, tenWhole, part, tenOnes, tenWhole], rng)
        : pick([crossPart, crossPart, crossWhole, tenOnes, part], rng);
    const p = make(rng);
    // The bond as an equation: part + part = whole, with "?" for the unknown.
    const eq = p.whole === '?' ? [p.parts[0], '+', p.parts[1], '=', '?'] : [p.parts[0], '+', p.parts[1], '=', p.whole];
    const fill = (t) => (t === '?' ? p.answer : t);
    const question = p.whole === '?' ? 'Find the whole.' : 'Find the missing part.';
    const sayBond = p.whole === '?'
      ? `${p.parts[0]} and ${p.parts[1]} make what number?`
      : `${p.whole} is ${p.parts.map((x) => (x === '?' ? 'what number' : x)).join(' and ')}?`;
    return {
      skill: 'g1.number_bonds',
      tier,
      version: VERSION,
      prompt: { kind: 'equation', eq, question },
      speak: `Number bond. ${sayBond} ${question}`,
      data: { form: p.form, eq, answer: p.answer },
      steps: p.steps,
      solve: {
        id: 'solve',
        kind: 'number',
        prompt: question,
        eq: eq.map((t) => (t === '?' ? '□' : t)),
        answer: p.answer,
        nudge: p.whole === '?' ? 'Put the two parts together.' : 'Count on from the part you know to the whole.',
      },
      final: { eq: eq.map(fill) },
      picture: { kind: 'bond', bond: { whole: p.whole, parts: p.parts } },
    };
  }

  MG.templates['g1.number_bonds'] = { version: VERSION, tiers: 3, generate };
})();
