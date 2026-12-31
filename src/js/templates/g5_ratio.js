// templates/g5_ratio.js: Grade 5, "Ratio" (Dimensions Math 5B chapter 13).
// A ratio compares amounts: 3 : 5 means 3 units for every 5 units. The method:
// write the ratio in the order asked, then simplify by dividing both numbers
// by the same number; for word problems, draw the ratio as units in a bar
// model, find 1 unit, then the units asked for:
//   A : B = 3 : 5, 64 altogether → 8 units → 64, 1 unit → 8, A → 3 × 8 = 24
//
// Tiers: 1 a ratio in simplest form (12 red and 18 blue → 2 : 3), and
//          equivalent ratios (3 : 5 = 12 : □)
//        2 two people in a ratio, with the total or one person's amount given
//        3 the difference given (B has 16 more than A), or three people
//          (A : B : C = 2 : 3 : 4)

(() => {
  const { randInt, pick, shuffle, gcd, names } = MG.tpl;
  const VERSION = 1;
  const DIGITS = 4;

  // Things of one colour or another, drawn as shapes so the colour shows the
  // same on every device. New ones go at the end (frame ids are positions).
  const COLOURED = [['marbles', 'marble'], ['balloons', 'balloon'], ['fish', 'fish'], ['flowers', 'flower'], ['sweets', 'sweet']];
  const COLOURS = ['red', 'blue', 'green', 'yellow', 'orange', 'pink'];
  const THINGS = ['stickers', 'marbles', 'cards', 'shells', 'stamps', 'beads', 'coins', 'books'];
  const THING_EMOJI = { stickers: '⭐', marbles: 'shape:marble:blue', cards: '🃏', shells: '🐚', stamps: '✉️', beads: '📿', coins: '🪙', books: '📚' };
  const PERSON = '🧑';
  const unitsWord = (n) => (n === 1 ? 'unit' : 'units');
  const ratioStr = (t) => t.join(' : ');

  // ---------- tier 1: simplest form ----------
  function simplest(rng) {
    for (;;) {
      const p = randInt(1, 9, rng); const q = randInt(1, 9, rng);
      if (p === q || gcd(p, q) !== 1) continue;
      const g = randInt(2, 9, rng);
      const a = p * g; const b = q * g;
      if (a > 60 || b > 60) continue;
      const ti = randInt(0, COLOURED.length - 1, rng);
      const [thing, shape] = COLOURED[ti];
      const [c1, c2] = shuffle(COLOURS, rng);
      const flip = rng() < 0.4; // ask the second colour first
      const [x, y] = flip ? [b, a] : [a, b];
      const [cx, cy] = flip ? [c2, c1] : [c1, c2];
      const [sx, sy] = flip ? [q, p] : [p, q];
      const wrong = [[sy, sx], [x, y], [2 * sx, 2 * sy], [sx + 1, sy]].filter(([m, n]) => !(m === sx && n === sy));
      const labels = [];
      for (const w of wrong) { const l = ratioStr(w); if (!labels.includes(l) && l !== ratioStr([sx, sy])) labels.push(l); }
      const options = shuffle([ratioStr([sx, sy]), ...labels.slice(0, 3)], rng).map((l) => ({ id: l.replace(/ : /g, '_'), label: l }));
      return {
        form: 'simplest', answer: `${sx}:${sy}`,
        text: `A box has ${a} ${c1} ${thing} and ${b} ${c2} ${thing}.`,
        question: `What is the ratio of ${cx} ${thing} to ${cy} ${thing}, in simplest form?`,
        steps: [
          {
            id: 'ratio_order',
            kind: 'tiles',
            prompt: `Write the ratio in the order asked: ${cx} first, then ${cy}.`,
            eq: ['□', ':', '□'],
            tiles: shuffle([x, y, a + b], rng),
            answer: [x, y],
            nudge: `The question says ${cx} to ${cy}. There are ${x} ${cx} ${thing}.`,
            work: { eq: [x, ':', y] },
          },
          {
            id: 'common_factor',
            kind: 'number',
            prompt: `Find the greatest number that goes into both ${x} and ${y}.`,
            eq: [x, 'and', y, '→', '□'],
            answer: g,
            nudge: `Which times table has both ${x} and ${y} in it? Pick the biggest one.`,
            work: null,
          },
          {
            id: 'divide_both',
            kind: 'tiles',
            prompt: `Divide both numbers of the ratio by ${g}.`,
            eq: [x, ':', y, '=', '□', ':', '□'],
            tiles: shuffle([sx, sy, ...[...new Set([g, sx + sy, x, y])].filter((t) => t !== sx && t !== sy).slice(0, 2)], rng),
            answer: [sx, sy],
            nudge: `${x} ÷ ${g} and ${y} ÷ ${g}.`,
            work: { eq: [x, ':', y, '=', sx, ':', sy] },
          },
        ],
        solve: { id: 'solve', kind: 'choice', prompt: `The ratio of ${cx} ${thing} to ${cy} ${thing}, in simplest form:`, options, correct: `${sx}_${sy}`, nudge: 'Keep the order asked. Divide both numbers by the greatest number that goes into both.' },
        final: [x, ':', y, '=', sx, ':', sy],
        picture: { kind: 'groups', groups: [{ n: a, emoji: `shape:${shape}:${c1}`, cap: `${c1}` }, { n: b, emoji: `shape:${shape}:${c2}`, cap: `${c2}` }] },
        frame: `s:${ti}`,
      };
    }
  }

  // ---------- tier 1: equivalent ratios, 3 : 5 = 12 : □ ----------
  function equivalent(rng) {
    for (;;) {
      const p = randInt(1, 9, rng); const q = randInt(1, 9, rng);
      if (p === q || gcd(p, q) !== 1) continue;
      const k = randInt(2, 9, rng);
      const firstKnown = rng() < 0.6;
      const [known, other] = firstKnown ? [p, q] : [q, p];
      const eq = firstKnown ? [p, ':', q, '=', k * p, ':', '?'] : [p, ':', q, '=', '?', ':', k * q];
      return {
        form: 'equivalent', answer: k * other, eq,
        text: '', question: 'Find the missing number.',
        steps: [
          {
            id: 'times_what',
            kind: 'number',
            prompt: `${known} became ${k * known}. What was ${known} multiplied by?`,
            eq: [known, '×', '□', '=', k * known],
            answer: k,
            nudge: `How many ${known}s make ${k * known}?`,
            work: null,
          },
          {
            id: 'same_times',
            kind: 'number',
            prompt: `Multiply the other number by ${k} too.`,
            eq: [other, '×', k, '=', '□'],
            answer: k * other,
            nudge: 'Both numbers of a ratio are multiplied by the same number.',
            work: { eq: eq.map((t) => (t === '?' ? k * other : t)) },
          },
        ],
        solve: { id: 'solve', kind: 'number', prompt: 'Find the missing number.', eq: eq.map((t) => (t === '?' ? '□' : t)), answer: k * other, maxDigits: 2, nudge: 'Both numbers are multiplied by the same number.' },
        final: eq.map((t) => (t === '?' ? k * other : t)),
        picture: { kind: 'ratio', rows: [{ name: 'first', units: p, label: firstKnown ? k * p : '?' }, { name: 'second', units: q, label: firstKnown ? '?' : k * q }], ratio: [p, q] },
      };
    }
  }

  // ---------- tiers 2 and 3: word problems with units ----------
  // rows: [{ name, units }], known: what the story gives ('total', a row index
  // or 'diff'), ask: what it asks ('total' or a row index), u: 1 unit.
  function wordProblem({ rows, known, ask, u, thing, text, question, frame, form }) {
    const all = rows.reduce((n, r) => n + r.units, 0);
    const big = rows.reduce((m, r, i) => (r.units > rows[m].units ? i : m), 0);
    const small = rows.reduce((m, r, i) => (r.units < rows[m].units ? i : m), 0);
    const knownUnits = known === 'total' ? all : known === 'diff' ? rows[big].units - rows[small].units : rows[known].units;
    const knownValue = knownUnits * u;
    const askUnits = ask === 'total' ? all : rows[ask].units;
    const answer = askUnits * u;
    const model = {
      rows: rows.map((r, i) => ({ name: r.name, units: r.units, ask: ask === i })),
      total: known === 'total' ? { label: knownValue } : ask === 'total' ? { label: '?' } : null,
      diff: known === 'diff' ? { label: knownValue, from: rows[small].units, to: rows[big].units } : null,
    };
    // The diff bracket sits above row 0, so the bigger row goes first.
    if (known === 'diff' && big !== 0) model.rows = [model.rows[big], ...model.rows.filter((_, i) => i !== big)];
    const knownWhat = known === 'total' ? `the ${knownValue} ${thing} altogether` : known === 'diff' ? `the ${knownValue} more` : `${rows[known].name}'s ${knownValue} ${thing}`;
    const steps = [
      {
        id: 'bars',
        kind: 'bars',
        prompt: `Draw the ratio ${ratioStr(rows.map((r) => r.units))} as a bar model with equal units.`,
        rows: model.rows.map((r) => ({ name: r.name, units: r.units, extras: 0, extraLabel: '', extraW: 0.5 })),
        extras: false,
        maxUnits: Math.max(8, ...rows.map((r) => r.units + 2)),
        model,
        nudge: `The ratio is ${ratioStr(rows.map((r) => r.units))}: ${rows.map((r) => `${r.name} gets ${r.units} ${unitsWord(r.units)}`).join(', ')}.`,
        work: { bars: model },
      },
      {
        id: 'units',
        kind: 'number',
        prompt: `How many units are ${knownWhat}?`,
        eq: ['□', 'units', '→', knownValue],
        answer: knownUnits,
        maxDigits: 2,
        nudge: known === 'total' ? `Add up all the units: ${rows.map((r) => r.units).join(' + ')}.`
          : known === 'diff' ? `${rows[big].name} has ${rows[big].units} units and ${rows[small].name} has ${rows[small].units}. How many more?`
            : `Count ${rows[known].name}'s units.`,
        work: null,
      },
      {
        id: 'one_unit',
        kind: 'number',
        prompt: 'Find 1 unit.',
        eq: [1, 'unit', '→', knownValue, '÷', knownUnits, '=', '□'],
        answer: u,
        maxDigits: DIGITS,
        nudge: `${knownUnits} units are worth ${knownValue}. Share ${knownValue} equally into ${knownUnits}.`,
        work: { eq: [1, 'unit', '→', u] },
      },
      {
        id: 'ask',
        kind: 'number',
        prompt: ask === 'total' ? `Altogether is ${all} units. Find how many altogether.` : `${rows[ask].name} is ${askUnits} ${unitsWord(askUnits)}. Find ${rows[ask].name}'s ${thing}.`,
        eq: [askUnits, unitsWord(askUnits), '→', askUnits, '×', u, '=', '□'],
        answer,
        maxDigits: DIGITS,
        nudge: `1 unit is ${u}. Multiply by ${askUnits}.`,
        work: null,
      },
    ];
    const cards = rows.map((r, i) => ({ emoji: PERSON, name: r.name, line: known === i ? `${knownValue} ${thing}` : '', ask: ask === i }));
    const footer = known === 'total' ? `${knownValue} ${thing} altogether` : known === 'diff' ? `${rows[big].name} has ${knownValue} more` : ask === 'total' ? 'How many altogether?' : `Ratio ${ratioStr(rows.map((r) => r.units))}`;
    return {
      form, answer, text, question, steps, frame,
      solve: { id: 'solve', kind: 'number', prompt: question, eq: ['□'], answer, maxDigits: DIGITS, nudge: 'Draw the ratio as units. Find 1 unit first.' },
      final: [askUnits, unitsWord(askUnits), '→', answer],
      picture: { kind: 'cards', cards, footer: { emoji: THING_EMOJI[thing], text: footer } },
    };
  }

  // A ratio of coprime numbers, each 1 to 7, all different.
  function terms(n, rng) {
    for (;;) {
      const t = Array.from({ length: n }, () => randInt(1, 7, rng));
      if (new Set(t).size !== n || t.reduce((g, x) => gcd(g, x)) !== 1) continue;
      return t;
    }
  }

  function twoPeople(rng) {
    const [a, b] = names(2, rng);
    const ti = randInt(0, THINGS.length - 1, rng);
    const thing = THINGS[ti];
    const [p, q] = terms(2, rng);
    const u = randInt(3, 40, rng);
    const rows = [{ name: a, units: p }, { name: b, units: q }];
    const ratio = `The ratio of ${a}'s ${thing} to ${b}'s ${thing} is ${p} : ${q}.`;
    const kind = pick(['total', 'part', 'part'], rng);
    if (kind === 'total') {
      const ask = randInt(0, 1, rng);
      return wordProblem({ rows, known: 'total', ask, u, thing, form: 'total', frame: `t:${ti}`,
        text: `${ratio} They have ${(p + q) * u} ${thing} altogether.`, question: `How many ${thing} does ${rows[ask].name} have?` });
    }
    const known = randInt(0, 1, rng);
    const ask = rng() < 0.5 ? 'total' : 1 - known;
    return wordProblem({ rows, known, ask, u, thing, form: 'part', frame: `p:${ti}`,
      text: `${ratio} ${rows[known].name} has ${rows[known].units * u} ${thing}.`,
      question: ask === 'total' ? `How many ${thing} do they have altogether?` : `How many ${thing} does ${rows[ask].name} have?` });
  }

  function difference(rng) {
    const [a, b] = names(2, rng);
    const ti = randInt(0, THINGS.length - 1, rng);
    const thing = THINGS[ti];
    const [p, q] = terms(2, rng);
    const u = randInt(3, 40, rng);
    const rows = [{ name: a, units: p }, { name: b, units: q }];
    const big = p > q ? 0 : 1;
    const ask = pick([0, 1, 'total'], rng);
    return wordProblem({ rows, known: 'diff', ask, u, thing, form: 'diff', frame: `d:${ti}`,
      text: `The ratio of ${a}'s ${thing} to ${b}'s ${thing} is ${p} : ${q}. ${rows[big].name} has ${Math.abs(p - q) * u} more ${thing} than ${rows[1 - big].name}.`,
      question: ask === 'total' ? `How many ${thing} do they have altogether?` : `How many ${thing} does ${rows[ask].name} have?` });
  }

  function threePeople(rng) {
    const ns = names(3, rng);
    const ti = randInt(0, THINGS.length - 1, rng);
    const thing = THINGS[ti];
    const t = terms(3, rng);
    const u = randInt(2, 25, rng);
    const rows = ns.map((name, i) => ({ name, units: t[i] }));
    const ask = randInt(0, 2, rng);
    return wordProblem({ rows, known: 'total', ask, u, thing, form: 'three', frame: `3:${ti}`,
      text: `${ns[0]}, ${ns[1]} and ${ns[2]} share ${(t[0] + t[1] + t[2]) * u} ${thing} in the ratio ${ratioStr(t)}.`,
      question: `How many ${thing} does ${ns[ask]} get?` });
  }

  const TIER = {
    1: [simplest, equivalent],
    2: [twoPeople],
    3: [difference, threePeople, difference],
  };

  function generate(tier, rng = Math.random) {
    const p = pick(TIER[tier], rng)(rng);
    const prompt = p.eq ? { kind: 'equation', eq: p.eq, question: p.question } : { kind: 'story', text: p.text, question: p.question };
    return {
      skill: 'g5.ratio',
      tier,
      version: VERSION,
      prompt,
      speak: p.eq ? `${p.eq.join(' ').replace(/:/g, 'to').replace('?', 'what number')}. ${p.question}` : `${p.text} ${p.question}`,
      data: { form: p.form, frame: p.frame, answer: p.answer },
      steps: p.steps,
      solve: p.solve,
      final: { eq: p.final },
      picture: p.picture,
    };
  }

  MG.templates['g5.ratio'] = { version: VERSION, tiers: 3, generate };
})();
