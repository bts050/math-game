// templates/g5_units.js: Units method (Dimensions Math 5A ch. 2, 2-5 Word Problems).
// The kid draws the bar model with equal units, then follows the book's own
// scaffold: "5 units → 475", "1 unit → 475 ÷ 5 = 95", then the person asked for.
//
// Tier 1: two people, "times as many", with the total or the difference.
// Tier 2: three people, all measured from the one with the fewest (or a chain:
//         A is 2 times B, B is 3 times C).
// Tier 3: "more than" or "less than" mixed with units: a person with k more,
//         or a price that is k less ("3 suitcases and 2 carry-ons cost $547; a
//         carry-on costs $24 less than a suitcase").
//
// Step kinds used: bars (build the model: units, and extra pieces at tier 3),
// number, tiles. See templates/shared.js.

(() => {
  const { randInt, pick, shuffle, distractor } = MG.tpl;
  const MINUS = MG.tpl.MINUS;
  const VERSION = 1;
  const DIGITS = 4;

  const NAMES = ['Ali', 'Bella', 'Chen', 'Dev', 'Emma', 'Farah', 'Gabe', 'Hana', 'Ivan', 'Jia', 'Kofi', 'Lena', 'Mateo', 'Nora', 'Omar', 'Priya', 'Ravi', 'Sofia', 'Tomas', 'Yuki'];
  const THINGS = ['stamps', 'stickers', 'marbles', 'beads', 'cards', 'shells', 'coins', 'books', 'pencils', 'postcards', 'badges', 'keychains'];
  const ITEMS = [
    ['suitcase', 'suitcases', 'carry-on bag', 'carry-on bags', '🧳', '👜'],
    ['jacket', 'jackets', 'shirt', 'shirts', '🧥', '👕'],
    ['chair', 'chairs', 'stool', 'stools', '🪑', '🪑'],
    ['scooter', 'scooters', 'skateboard', 'skateboards', '🛴', '🛹'],
    ['tent', 'tents', 'sleeping bag', 'sleeping bags', '⛺', '🛌'],
    ['backpack', 'backpacks', 'lunch box', 'lunch boxes', '🎒', '🍱'],
    ['guitar', 'guitars', 'ukulele', 'ukuleles', '🎸', '🪕'],
  ];
  // Pictures for the question screen (see pictures.js).
  const THING_EMOJI = { stamps: '📮', stickers: '⭐', marbles: '🔵', beads: '📿', cards: '🃏', shells: '🐚', coins: '🪙', books: '📚', pencils: '✏️', postcards: '💌', badges: '📛', keychains: '🔑' };
  const PEOPLE = ['🧒', '👧', '👦'];
  const peopleCards = (rows, lines) => rows.map((r, i) => ({ emoji: PEOPLE[i % PEOPLE.length], name: r.name, line: lines[i] || '', ask: !!r.ask }));
  const TIMES = { 2: 'twice', 3: '3 times', 4: '4 times', 5: '5 times', 6: '6 times' };

  const names = (n, rng) => shuffle(NAMES, rng).slice(0, n);
  const unitsWord = (n) => (n === 1 ? 'unit' : 'units');

  // The book's scaffold, shared by every tier. `rows` are the target bar rows,
  // `unitsTotal` the units in all, `unitsValue` what those units are worth,
  // `unitValue` the answer to "1 unit", `ask` the row asked for.
  function scaffold({ rows, unitsTotal, unitsValue, unitValue, askRow, valueSteps, unitsQ, unitsNudge }) {
    const steps = [];
    steps.push({
      id: 'units',
      kind: 'number',
      prompt: unitsQ,
      eq: ['□', 'units'],
      answer: unitsTotal,
      maxDigits: 2,
      nudge: unitsNudge,
      work: null,
    });
    steps.push(...valueSteps);
    steps.push({
      id: 'one_unit',
      kind: 'number',
      prompt: 'Find 1 unit.',
      eq: [1, 'unit', '→', unitsValue, '÷', unitsTotal, '=', '□'],
      answer: unitValue,
      maxDigits: DIGITS,
      nudge: `${unitsTotal} units are worth ${unitsValue}. Share ${unitsValue} equally into ${unitsTotal}.`,
      work: { eq: [1, 'unit', '→', unitValue] },
    });
    const row = rows[askRow];
    const rowValue = row.units * unitValue + (row.extras || 0) * (row.extraValue || 0);
    if (row.units > 1 && !row.extras) {
      steps.push({
        id: 'ask',
        kind: 'number',
        prompt: `${row.name} is ${row.units} units. Find ${row.name}.`,
        eq: [row.units, 'units', '→', row.units, '×', unitValue, '=', '□'],
        answer: rowValue,
        maxDigits: DIGITS,
        nudge: `1 unit is ${unitValue}. ${row.name} has ${row.units} of those units.`,
        work: null,
      });
    } else if (row.extras) {
      steps.push({
        id: 'ask',
        kind: 'number',
        prompt: `${row.name} is 1 unit and ${row.extraValue} more. Find ${row.name}.`,
        eq: [unitValue, '+', row.extraValue, '=', '□'],
        answer: rowValue,
        maxDigits: DIGITS,
        nudge: `1 unit is ${unitValue}. Add the extra piece, ${row.extraValue}.`,
        work: null,
      });
    }
    return { steps, answer: rowValue };
  }

  // The bars step: build each row with units (and extra pieces at tier 3).
  function barsStep(rows, model, nudge) {
    return {
      id: 'bars',
      kind: 'bars',
      prompt: 'Draw the bar model with equal units.',
      rows: rows.map((r) => ({ name: r.name, units: r.units, extras: r.extras || 0, extraLabel: r.extraLabel || '', extraW: r.extraW || 0.5 })),
      extras: rows.some((r) => r.extras),
      maxUnits: Math.max(8, ...rows.map((r) => r.units + 2)),
      model,
      nudge,
      work: { bars: model },
    };
  }

  // ---------- tier 1: two people ----------
  function tier1(rng) {
    const [a, b] = names(2, rng);
    const thing = pick(THINGS, rng);
    const m = randInt(2, 5, rng);
    const unit = randInt(6, 60, rng);
    const total = rng() < 0.6;
    const askBig = rng() < 0.5;
    const rows = [{ name: a, units: m }, { name: b, units: 1 }];
    rows[askBig ? 0 : 1].ask = true;
    const value = total ? (m + 1) * unit : (m - 1) * unit;
    const units = total ? m + 1 : m - 1;
    const text = total
      ? `${a} has ${TIMES[m]} as many ${thing} as ${b}. They have ${value} ${thing} altogether.`
      : `${a} has ${TIMES[m]} as many ${thing} as ${b}. ${a} has ${value} more ${thing} than ${b}.`;
    const question = `How many ${thing} does ${askBig ? a : b} have?`;
    const model = {
      rows: rows.map((r) => ({ ...r })),
      total: total ? { label: value } : null,
      diff: total ? null : { label: value, from: 1, to: m },
    };
    const tiles = shuffle([value, m, distractor([value, m, unit], 2, value + 20, rng)], rng);
    const valueSteps = [{
      id: 'units_value',
      kind: 'tiles',
      prompt: total ? `Which number is all ${units} units?` : units === 1 ? 'Which number is the 1 extra unit worth?' : `Which number are the ${units} extra units worth?`,
      eq: [units, unitsWord(units), '→', '□'],
      tiles,
      answer: [value],
      nudge: total ? `All the units together are the total: ${a} and ${b} altogether.` : `The extra units are how many more ${a} has than ${b}.`,
      work: { eq: [units, unitsWord(units), '→', value] },
    }];
    const s = scaffold({
      rows, unitsTotal: units, unitsValue: value, unitValue: unit, askRow: askBig ? 0 : 1, valueSteps,
      unitsQ: total ? 'How many units are there altogether?' : `How many more units does ${a} have than ${b}?`,
      unitsNudge: total ? `Count every unit: ${a}'s and ${b}'s.` : `${a} has ${m} units and ${b} has 1. How many more?`,
    });
    const steps = [
      barsStep(rows, model, `${b} has the fewest, so ${b} is 1 unit. ${a} has ${TIMES[m]} as many, so ${m} units.`),
      ...s.steps,
    ];
    const picture = {
      kind: 'cards',
      cards: peopleCards(rows, [`${TIMES[m]} as many as ${b}`, '']),
      footer: { emoji: THING_EMOJI[thing], text: total ? `${value} ${thing} altogether` : `${a} has ${value} more` },
    };
    return { text, question, steps, answer: s.answer, picture, data: { frame: `t1:${thing}`, type: total ? 'timesTotal' : 'timesDiff', m, unit, value, ask: askBig ? a : b } };
  }

  // ---------- tier 2: three people ----------
  function tier2(rng) {
    const [a, b, c] = names(3, rng);
    const thing = pick(THINGS, rng);
    const unit = randInt(5, 60, rng);
    const chain = rng() < 0.4;
    let ma, mb, text;
    if (chain) {
      // a = x times b, b = y times c
      const [x, y] = pick([[2, 2], [2, 3], [3, 2]], rng);
      mb = y; ma = x * y;
      text = `${a} has ${TIMES[x]} as many ${thing} as ${b}. ${b} has ${TIMES[y]} as many ${thing} as ${c}.`;
    } else {
      [ma, mb] = shuffle([2, 3, 4, 5], rng).slice(0, 2).sort((p, q) => q - p);
      text = `${a} has ${TIMES[ma]} as many ${thing} as ${c}. ${b} has ${TIMES[mb]} as many ${thing} as ${c}.`;
    }
    const units = ma + mb + 1;
    const value = units * unit;
    text += ` They have ${value} ${thing} altogether.`;
    const rows = [{ name: a, units: ma }, { name: b, units: mb }, { name: c, units: 1 }];
    const askRow = randInt(0, 2, rng);
    rows[askRow].ask = true;
    const model = { rows: rows.map((r) => ({ ...r })), total: { label: value }, diff: null };
    const valueSteps = [{
      id: 'units_value',
      kind: 'tiles',
      prompt: `Which number is all ${units} units?`,
      eq: [units, 'units', '→', '□'],
      tiles: shuffle([value, ma, distractor([value, ma, unit], 2, value + 30, rng)], rng),
      answer: [value],
      nudge: 'All the units together are the total for all three.',
      work: { eq: [units, 'units', '→', value] },
    }];
    const s = scaffold({
      rows, unitsTotal: units, unitsValue: value, unitValue: unit, askRow, valueSteps,
      unitsQ: 'How many units are there altogether?',
      unitsNudge: `Add up the units: ${ma} + ${mb} + 1.`,
    });
    const nudge = chain
      ? `${c} has the fewest: 1 unit. ${b} has ${TIMES[mb]} as many as ${c}: ${mb} units. ${a} has ${TIMES[ma / mb]} as many as ${b}.`
      : `${c} has the fewest: 1 unit. ${a} is ${ma} units and ${b} is ${mb} units.`;
    const lines = chain ? [`${TIMES[ma / mb]} as many as ${b}`, `${TIMES[mb]} as many as ${c}`, ''] : [`${TIMES[ma]} as many as ${c}`, `${TIMES[mb]} as many as ${c}`, ''];
    const picture = { kind: 'cards', cards: peopleCards(rows, lines), footer: { emoji: THING_EMOJI[thing], text: `${value} ${thing} altogether` } };
    return { text, question: `How many ${thing} does ${rows[askRow].name} have?`, steps: [barsStep(rows, model, nudge), ...s.steps], answer: s.answer, picture, data: { frame: `t2:${thing}`, type: chain ? 'chain' : 'three', ma, mb, unit, value, ask: rows[askRow].name } };
  }

  // ---------- tier 3: units with "more than" / "less than" ----------
  function tier3(rng) {
    return rng() < 0.5 ? tier3More(rng) : tier3Prices(rng);
  }

  // a = m times b; c has k more than b.
  function tier3More(rng) {
    const [a, b, c] = names(3, rng);
    const thing = pick(THINGS, rng);
    const m = randInt(2, 4, rng);
    const unit = randInt(10, 60, rng);
    let k = randInt(4, 30, rng);
    if (k === unit) k += 1;
    const units = m + 2;
    const total = units * unit + k;
    const text = `${a} has ${TIMES[m]} as many ${thing} as ${b}. ${c} has ${k} more ${thing} than ${b}. They have ${total} ${thing} altogether.`;
    const extraW = Math.min(0.8, Math.max(0.35, k / unit));
    const rows = [{ name: a, units: m }, { name: b, units: 1 }, { name: c, units: 1, extras: 1, extraValue: k, extraLabel: String(k), extraW }];
    const askRow = randInt(0, 2, rng);
    rows[askRow].ask = true;
    const model = { rows: rows.map((r) => ({ ...r })), total: { label: total }, diff: null };
    const valueSteps = [{
      id: 'units_value',
      kind: 'number',
      prompt: `Take away the extra piece. What are the ${units} units worth?`,
      eq: [units, 'units', '→', total, MINUS, k, '=', '□'],
      answer: total - k,
      maxDigits: DIGITS,
      nudge: `Without the extra ${k}, everything is equal units. Take ${k} from ${total}.`,
      work: { eq: [units, 'units', '→', total - k] },
    }];
    const s = scaffold({
      rows, unitsTotal: units, unitsValue: total - k, unitValue: unit, askRow, valueSteps,
      unitsQ: 'How many units are there altogether? (Don’t count the extra piece.)',
      unitsNudge: `${a} has ${m} units, ${b} has 1 and ${c} has 1, plus a piece that is not a unit.`,
    });
    const nudge = `${b} is 1 unit. ${a} has ${TIMES[m]} as many: ${m} units. ${c} is 1 unit and an extra piece of ${k}.`;
    const picture = { kind: 'cards', cards: peopleCards(rows, [`${TIMES[m]} as many as ${b}`, '', `${k} more than ${b}`]), footer: { emoji: THING_EMOJI[thing], text: `${total} ${thing} altogether` } };
    return { text, question: `How many ${thing} does ${rows[askRow].name} have?`, steps: [barsStep(rows, model, nudge), ...s.steps], answer: s.answer, picture, data: { frame: `more:${thing}`, type: 'more', m, k, unit, total, ask: rows[askRow].name } };
  }

  // p big items and q small items cost T; a small item costs k less.
  function tier3Prices(rng) {
    const [big, bigs, small, smalls, bigEmoji, smallEmoji] = pick(ITEMS, rng);
    const p = randInt(2, 4, rng);
    const q = randInt(1, 3, rng);
    const unit = randInt(15, 120, rng);
    const k = randInt(4, Math.min(40, unit - 2), rng);
    const units = p + q;
    const extra = p * k;
    const total = units * unit + extra;
    const qWords = q === 1 ? `1 ${small}` : `${q} ${smalls}`;
    const text = `${p} ${bigs} and ${qWords} cost $${total} altogether. Each ${small} costs $${k} less than each ${big}.`;
    const askBig = rng() < 0.6;
    const question = `How much does 1 ${askBig ? big : small} cost?`;
    const extraW = Math.min(0.7, Math.max(0.3, k / unit));
    const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
    const rows = [
      { name: cap(bigs), units: p, extras: p, extraValue: k, extraLabel: String(k), extraW },
      { name: cap(q === 1 ? small : smalls), units: q },
    ];
    // what's asked is one item, not the whole row
    const model = { rows: rows.map((r, i) => ({ ...r, ask: i === (askBig ? 0 : 1) })), total: { label: `$${total}` }, diff: null };
    const steps = [
      barsStep(rows, model, `A ${small} is 1 unit. A ${big} is 1 unit and $${k} more. Draw ${p} of those and ${q} ${q === 1 ? small : smalls}.`),
      {
        id: 'units',
        kind: 'number',
        prompt: 'How many units are there altogether? (Don’t count the extra pieces.)',
        eq: ['□', 'units'],
        answer: units,
        maxDigits: 2,
        nudge: `Every ${big} and every ${small} has 1 unit.`,
        work: null,
      },
      {
        id: 'extras',
        kind: 'number',
        prompt: 'What are all the extra pieces worth?',
        eq: [p, '×', k, '=', '□'],
        answer: extra,
        maxDigits: DIGITS,
        nudge: `There are ${p} extra pieces of $${k}, one for each ${big}.`,
        work: null,
      },
      {
        id: 'units_value',
        kind: 'number',
        prompt: `Take away the extra pieces. What are the ${units} units worth?`,
        eq: [units, 'units', '→', total, MINUS, extra, '=', '□'],
        answer: total - extra,
        maxDigits: DIGITS,
        nudge: `Take all the extra pieces, $${extra}, away from $${total}.`,
        work: { eq: [units, 'units', '→', total - extra] },
      },
      {
        id: 'one_unit',
        kind: 'number',
        prompt: 'Find 1 unit.',
        eq: [1, 'unit', '→', total - extra, '÷', units, '=', '□'],
        answer: unit,
        maxDigits: DIGITS,
        nudge: `${units} units are worth $${total - extra}. Share it equally into ${units}.`,
        work: { eq: [1, 'unit', '→', unit] },
      },
    ];
    if (askBig) {
      steps.push({
        id: 'ask',
        kind: 'number',
        prompt: `A ${big} is 1 unit and $${k} more. Find the cost of 1 ${big}.`,
        eq: [unit, '+', k, '=', '□'],
        answer: unit + k,
        maxDigits: DIGITS,
        nudge: `1 unit is $${unit}. Add the extra $${k}.`,
        work: null,
      });
    }
    const picture = {
      kind: 'cards',
      cards: [
        { emoji: bigEmoji.repeat(p), name: `${p} ${bigs}`, line: askBig ? `1 ${big} costs ?` : '', ask: askBig },
        { emoji: smallEmoji.repeat(q), name: qWords, line: `$${k} less each`, ask: !askBig },
      ],
      footer: { emoji: '💲', text: `$${total} altogether` },
    };
    return { text, question, steps, answer: askBig ? unit + k : unit, picture, data: { frame: `prices:${big}`, type: 'prices', p, q, k, unit, total, ask: askBig ? big : small } };
  }

  function generate(tier, rng = Math.random) {
    const g = tier === 1 ? tier1(rng) : tier === 2 ? tier2(rng) : tier3(rng);
    return {
      skill: 'g5.units_method',
      tier,
      version: VERSION,
      prompt: { kind: 'story', text: g.text, question: g.question },
      speak: `${g.text} ${g.question}`,
      data: { ...g.data, answer: g.answer },
      steps: g.steps,
      solve: { id: 'solve', kind: 'number', prompt: 'What is the answer?', eq: ['□'], answer: g.answer, maxDigits: DIGITS, nudge: 'Draw the bars: who is 1 unit? How many units are there in all?' },
      final: { eq: [g.answer] },
      picture: g.picture,
    };
  }

  MG.templates['g5.units_method'] = { version: VERSION, tiers: 3, generate };
})();
