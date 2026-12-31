// templates/g5_rate.js: Grade 5, "Rate" (Dimensions Math 5B chapter 14).
// A rate is an amount for each 1 unit of something else: 12 pages per minute,
// $3 per kg. The method: find the amount for 1 unit first (divide), then
// multiply for any number of units, or divide to find how many units:
//   48 liters in 6 minutes → 1 minute: 48 ÷ 6 = 8 → 7 minutes: 8 × 7 = 56
//
// Tiers: 1 find the rate (48 liters in 6 minutes → 8 liters per minute), or
//          use a rate (12 pages per minute: how many in 5 minutes? how long
//          for 60 pages?)
//        2 find 1 unit first, then the amount for other units or the units
//          for another amount (4 kg cost $12: how much for 7 kg?)
//        3 charges with a first part and each extra unit (a taxi: $4 for the
//          first 2 km, $3 for each extra km), forward and backward, and which
//          shop is the better buy

(() => {
  const { MINUS, randInt, pick, shuffle } = MG.tpl;
  const VERSION = 1;
  const DIGITS = 4;

  // Machines that work at a steady rate. New ones go at the end (frame ids
  // are positions).
  const WORK = [
    { who: 'A tap', verb: 'fills', base: 'fill', thing: 'liters', head: 'Liters', per: 'minute', emoji: '🚰' },
    { who: 'A printer', verb: 'prints', base: 'print', thing: 'pages', head: 'Pages', per: 'minute', emoji: '🖨️' },
    { who: 'A machine', verb: 'makes', base: 'make', thing: 'cups', head: 'Cups', per: 'hour', emoji: '🥤' },
    { who: 'A train', verb: 'travels', base: 'travel', thing: 'km', head: 'km', per: 'hour', emoji: '🚆' },
    { who: 'An oven', verb: 'bakes', base: 'bake', thing: 'cookies', head: 'Cookies', per: 'hour', emoji: '🍪' },
    { who: 'A pump', verb: 'moves', base: 'move', thing: 'liters', head: 'Liters', per: 'minute', emoji: '⛽' },
  ];
  // Things sold by weight or length.
  const SHOP = [
    { item: 'apples', unit: 'kg', units: 'kg', emoji: '🍎' },
    { item: 'ribbon', unit: 'meter', units: 'meters', emoji: '🎀' },
    { item: 'juice', unit: 'liter', units: 'liters', emoji: '🧃' },
    { item: 'rice', unit: 'kg', units: 'kg', emoji: '🍚' },
    { item: 'cloth', unit: 'meter', units: 'meters', emoji: '🧵' },
  ];
  // Charges: a first part, then each extra unit.
  const CHARGE = [
    { who: 'A taxi', unit: 'km', units: 'km', head: 'km', what: 'a ride', emoji: '🚕' },
    { who: 'A car park', unit: 'hour', units: 'hours', head: 'Hours', what: 'parking', emoji: '🅿️' },
    { who: 'A bike shop', unit: 'hour', units: 'hours', head: 'Hours', what: 'renting a bike', emoji: '🚲' },
  ];

  const cap = (w) => (w === 'kg' || w === 'km' ? w : w[0].toUpperCase() + w.slice(1)); // a table heading
  const pl = (n, one, many) => (n === 1 ? one : many);
  const num = (id, prompt, eq, answer, nudge, work = null) => ({ id, kind: 'number', prompt, eq, answer, nudge, maxDigits: DIGITS, work });
  const opChoice = (id, prompt, options, correct, nudge) => ({ id, kind: 'choice', prompt, options, correct, nudge, work: null });
  const table = (head, rows) => ({ kind: 'ratetable', head, rows });

  // A context for a rate problem: words for the amount and for the units.
  function context(rng) {
    if (rng() < 0.6) {
      const i = randInt(0, WORK.length - 1, rng);
      const w = WORK[i];
      return {
        frame: `w:${i}`, emoji: w.emoji, money: false,
        amt: (a) => `${a} ${w.thing}`, unitsOf: (n) => `${n} ${pl(n, w.per, `${w.per}s`)}`,
        perWord: w.per, heads: [`${w.per[0].toUpperCase()}${w.per.slice(1)}s`, w.head],
        fact: (a, n) => `${w.who} ${w.verb} ${a} ${w.thing} in ${n} ${pl(n, w.per, `${w.per}s`)}.`,
        rateFact: (r) => `${w.who} ${w.verb} ${r} ${w.thing} per ${w.per}.`,
        askRate: `How many ${w.thing} per ${w.per} is that?`,
        askAmount: (m) => `At this rate, how many ${w.thing} does it ${w.base} in ${m} ${pl(m, w.per, `${w.per}s`)}?`,
        askUnits: (b) => `At this rate, how many ${w.per}s does it take to ${w.base} ${b} ${w.thing}?`,
      };
    }
    const i = randInt(0, SHOP.length - 1, rng);
    const s = SHOP[i];
    return {
      frame: `s:${i}`, emoji: s.emoji, money: true,
      amt: (a) => `$${a}`, unitsOf: (n) => `${n} ${pl(n, s.unit, s.units)}`,
      perWord: s.unit, heads: [cap(s.units), 'Cost ($)'],
      fact: (a, n) => `${n} ${pl(n, s.unit, s.units)} of ${s.item} ${n === 1 ? 'costs' : 'cost'} $${a}.`,
      rateFact: (r) => `${s.item[0].toUpperCase()}${s.item.slice(1)} costs $${r} per ${s.unit}.`,
      askRate: `What is the cost per ${s.unit}?`,
      askAmount: (m) => `How much do ${m} ${pl(m, s.unit, s.units)} of ${s.item} cost?`,
      askUnits: (b) => `How many ${s.units} of ${s.item} can you buy with $${b}?`,
    };
  }

  const perOne = (c, a, n, r) => num('one_rate', `Find the amount for 1 ${c.perWord}.`, [a, '÷', n, '=', '□'], r,
    `Share ${c.amt(a)} equally into ${c.unitsOf(n)}.`, { eq: [1, c.perWord, '→', r] });

  // Tier 1: find the rate.
  function findRate(rng) {
    const c = context(rng);
    const r = randInt(2, c.money ? 15 : 60, rng);
    const n = randInt(2, 9, rng);
    const a = r * n;
    return {
      form: 'findRate', answer: r, c,
      text: c.fact(a, n), question: c.askRate,
      steps: [
        opChoice('rate_op', `The rate is the amount for 1 ${c.perWord}. Which do you work out to find it?`,
          shuffle([{ id: 'div', label: `${a} ÷ ${n}` }, { id: 'rdiv', label: `${n} ÷ ${a}` }, { id: 'mul', label: `${a} × ${n}` }], rng), 'div',
          `${c.amt(a)} is for ${c.unitsOf(n)}. 1 ${c.perWord} gets an equal share: divide.`),
        perOne(c, a, n, r),
      ],
      solveEq: [a, '÷', n, '=', '□'],
      final: [a, '÷', n, '=', r],
      picture: table(c.heads, [[n, c.money ? `$${a}` : a], [1, '?']]),
    };
  }

  // Tier 1: use a rate, forward (× ) or backward (÷).
  function useRate(rng) {
    const c = context(rng);
    const r = randInt(2, c.money ? 15 : 60, rng);
    const m = randInt(2, 12, rng);
    const forward = rng() < 0.5;
    const b = r * m;
    return {
      form: forward ? 'useRateAmount' : 'useRateUnits', answer: forward ? b : m, c,
      text: c.rateFact(r), question: forward ? c.askAmount(m) : c.askUnits(b),
      steps: [
        opChoice('rate_op', forward ? `The rate is ${c.amt(r)} for 1 ${c.perWord}. Do you multiply or divide to find the amount for ${c.unitsOf(m)}?`
          : `The rate is ${c.amt(r)} for 1 ${c.perWord}. Do you multiply or divide to find how many ${c.perWord}s make ${c.amt(b)}?`,
        [{ id: '×', label: '×', sub: 'multiply', big: true }, { id: '÷', label: '÷', sub: 'divide', big: true }], forward ? '×' : '÷',
          forward ? `Each ${c.perWord} adds ${c.amt(r)}. ${m} of them: multiply.` : `How many ${c.amt(r)}s fit into ${c.amt(b)}? Divide.`),
        forward
          ? num('rate_calc', `Find the amount for ${c.unitsOf(m)}.`, [r, '×', m, '=', '□'], b, `${m} groups of ${r}.`)
          : num('rate_calc', `Find how many ${c.perWord}s.`, [b, '÷', r, '=', '□'], m, `How many ${r}s make ${b}?`),
      ],
      solveEq: forward ? [r, '×', m, '=', '□'] : [b, '÷', r, '=', '□'],
      final: forward ? [r, '×', m, '=', b] : [b, '÷', r, '=', m],
      picture: table(c.heads, forward ? [[1, c.money ? `$${r}` : r], [m, '?']] : [[1, c.money ? `$${r}` : r], ['?', c.money ? `$${b}` : b]]),
    };
  }

  // Tier 2: 1 unit first, then other units (or the units for another amount).
  function unitary(rng) {
    for (;;) {
      const c = context(rng);
      const r = randInt(2, c.money ? 15 : 50, rng);
      const n = randInt(2, 9, rng);
      const m = randInt(2, 12, rng);
      if (m === n) continue;
      const a = r * n; const b = r * m;
      const forward = rng() < 0.55;
      const steps = [perOne(c, a, n, r)];
      steps.push(forward
        ? num('times_m', `Now find the amount for ${c.unitsOf(m)}.`, [r, '×', m, '=', '□'], b, `1 ${c.perWord} is ${c.amt(r)}. Multiply by ${m}.`)
        : num('how_many', `How many ${c.perWord}s make ${c.amt(b)}?`, [b, '÷', r, '=', '□'], m, `How many ${r}s make ${b}?`));
      return {
        form: forward ? 'unitaryAmount' : 'unitaryUnits', answer: forward ? b : m, c,
        text: c.fact(a, n), question: forward ? c.askAmount(m) : c.askUnits(b),
        steps,
        solveEq: ['□'],
        final: forward ? [r, '×', m, '=', b] : [b, '÷', r, '=', m],
        picture: table(c.heads, [[n, c.money ? `$${a}` : a], [1, '?'], forward ? [m, '?'] : ['?', c.money ? `$${b}` : b]]),
      };
    }
  }

  // Tier 3: a first part, then each extra unit, forward or backward.
  function charges(rng) {
    const i = randInt(0, CHARGE.length - 1, rng);
    const g = CHARGE[i];
    const k = randInt(1, 3, rng); // units in the first part
    const first = randInt(3, 12, rng);
    const each = randInt(2, 9, rng);
    const extra = randInt(2, 12, rng);
    const total = k + extra;
    const cost = first + extra * each;
    const forward = rng() < 0.5;
    const rule = `${g.who} charges $${first} for the first ${k === 1 ? g.unit : `${k} ${g.units}`} and $${each} for each extra ${g.unit}.`;
    const steps = forward ? [
      num('extra_units', `The first ${k === 1 ? g.unit : `${k} ${g.units}`} cost $${first}. How many extra ${g.units}?`, [total, MINUS, k, '=', '□'], extra, `Take the first ${k} away from ${total}.`),
      num('extra_cost', `Each extra ${g.unit} costs $${each}. Find the cost of the extra ${g.units}.`, [extra, '×', each, '=', '□'], extra * each, `${extra} groups of $${each}.`),
      num('total_cost', `Add the $${first} for the first ${k === 1 ? g.unit : `${k} ${g.units}`}.`, [first, '+', extra * each, '=', '□'], cost, `$${first} plus $${extra * each}.`),
    ] : [
      num('extra_cost', `Take away the cost of the first ${k === 1 ? g.unit : `${k} ${g.units}`}. What is left for the extra ${g.units}?`, [cost, MINUS, first, '=', '□'], extra * each, `$${cost} take away $${first}.`),
      num('extra_units', `Each extra ${g.unit} costs $${each}. How many extra ${g.units}?`, [extra * each, '÷', each, '=', '□'], extra, `How many $${each}s make $${extra * each}?`),
      num('total_units', `Add the first ${k === 1 ? g.unit : `${k} ${g.units}`}.`, [k, '+', extra, '=', '□'], total, `${k} plus the ${extra} extra.`),
    ];
    return {
      form: forward ? 'chargeCost' : 'chargeUnits', answer: forward ? cost : total, c: { frame: `c:${i}` },
      text: forward ? rule : `${rule} ${g.what[0].toUpperCase()}${g.what.slice(1)} cost $${cost}.`,
      question: forward ? `How much does ${g.what} of ${total} ${g.units} cost?` : `How many ${g.units} was it?`,
      steps,
      solveEq: ['□'],
      final: forward ? [first, '+', extra * each, '=', cost] : [k, '+', extra, '=', total],
      picture: table(['', g.head, 'Cost ($)'], [[`First ${k}`, k, `$${first}`], ['Each extra', 1, `$${each}`], ['Total', forward ? total : '?', forward ? '?' : `$${cost}`]]),
    };
  }

  // Tier 3: which shop is the better buy?
  function betterBuy(rng) {
    for (;;) {
      const i = randInt(0, SHOP.length - 1, rng);
      const s = SHOP[i];
      const r1 = randInt(2, 15, rng); const r2 = randInt(2, 15, rng);
      const n1 = randInt(2, 9, rng); const n2 = randInt(2, 9, rng);
      if (r1 === r2 || n1 === n2) continue;
      const a1 = r1 * n1; const a2 = r2 * n2;
      if ((a1 < a2) === (r1 < r2) && rng() < 0.7) continue; // usually the smaller price is not the better buy
      const cheap = r1 < r2 ? 'A' : 'B';
      return {
        form: 'betterBuy', answer: cheap, c: { frame: `b:${i}` },
        text: `Shop A sells ${n1} ${s.units} of ${s.item} for $${a1}. Shop B sells ${n2} ${s.units} for $${a2}.`,
        question: `Which shop is cheaper per ${s.unit}?`,
        steps: [
          num('one_rate', `Find Shop A's cost for 1 ${s.unit}.`, [a1, '÷', n1, '=', '□'], r1, `Share $${a1} equally into ${n1} ${s.units}.`),
          num('one_rate_b', `Find Shop B's cost for 1 ${s.unit}.`, [a2, '÷', n2, '=', '□'], r2, `Share $${a2} equally into ${n2} ${s.units}.`),
          opChoice('cheaper', `Shop A: $${r1} per ${s.unit}. Shop B: $${r2} per ${s.unit}. Which is cheaper?`,
            [{ id: 'A', label: 'Shop A' }, { id: 'B', label: 'Shop B' }], cheap, 'Compare the cost for 1, not the whole price.'),
        ],
        solve: opChoice('solve', `Which shop is cheaper per ${s.unit}?`, [{ id: 'A', label: 'Shop A' }, { id: 'B', label: 'Shop B' }], cheap, 'Find the cost of 1 at each shop first.'),
        final: [cheap === 'A' ? r1 : r2, '<', cheap === 'A' ? r2 : r1],
        picture: table(['', cap(s.units), 'Cost ($)'], [['Shop A', n1, `$${a1}`], ['Shop B', n2, `$${a2}`]]),
      };
    }
  }

  const TIER = {
    1: [findRate, useRate],
    2: [unitary],
    3: [charges, betterBuy, charges],
  };

  function generate(tier, rng = Math.random) {
    const p = pick(TIER[tier], rng)(rng);
    return {
      skill: 'g5.rate',
      tier,
      version: VERSION,
      prompt: { kind: 'story', text: p.text, question: p.question },
      speak: `${p.text} ${p.question}`,
      data: { form: p.form, frame: p.c.frame, answer: p.answer },
      steps: p.steps,
      solve: p.solve || { id: 'solve', kind: 'number', prompt: p.question, eq: p.solveEq, answer: p.answer, maxDigits: DIGITS, nudge: 'Find the amount for 1 first.' },
      final: { eq: p.final },
      picture: p.picture,
    };
  }

  MG.templates['g5.rate'] = { version: VERSION, tiers: 3, generate };
})();
