// templates/g5_fractions.js: Fraction word problems (Dimensions Math 5A ch. 6,
// 6-6 Word Problems), a priority skill: the workbooks show "fraction of the
// rest" problems going wrong, above all when they run backward.
//
// The method is the book's: draw the bar in equal units, shade the first part,
// then re-split only what is left ("5/8 of the rest" cuts the units left into
// smaller equal parts), count the parts, find 1 part, then the parts asked for.
//
// Tier 1: one step: a fraction of an amount (forward or backward), and
//         "how many 3/4-cup scoops make 6 cups?"
// Tier 2: "sold 5/9, then 5/8 of the rest": how many are left (or the second part)?
// Tier 3: the same, backward: "... 30 were left" or "... sold 260 altogether":
//         how many at first?
//
// Step kinds used: bars (draw the units), choice with bar-model options (which
// bar shows "of the rest"?), number. Fractions are written "5/9" in the data;
// play.js and pictures.js draw them stacked.

(() => {
  const { randInt, pick, shuffle } = MG.tpl;
  const MINUS = MG.tpl.MINUS;
  const VERSION = 1;
  const DIGITS = 4;

  const NAMES = ['Ali', 'Bella', 'Chen', 'Dev', 'Emma', 'Farah', 'Gabe', 'Hana', 'Ivan', 'Jia', 'Kofi', 'Lena', 'Mateo', 'Nora', 'Omar', 'Priya', 'Ravi', 'Sofia', 'Tomas', 'Yuki'];
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  const frac = (n, d) => `${n}/${d}`;
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  // "5/9" read aloud as "5 ninths".
  const DEN = { 2: ['half', 'halves'], 3: ['third', 'thirds'], 4: ['fourth', 'fourths'], 5: ['fifth', 'fifths'], 6: ['sixth', 'sixths'], 7: ['seventh', 'sevenths'], 8: ['eighth', 'eighths'], 9: ['ninth', 'ninths'], 10: ['tenth', 'tenths'], 12: ['twelfth', 'twelfths'] };
  const sayFractions = (s) => s.replace(/(\d+)\/(\d+)/g, (m, n, d) => (DEN[d] ? `${n} ${DEN[d][n === '1' ? 0 : 1]}` : `${n} over ${d}`));

  // A fraction n/d in lowest terms with 1 <= n <= maxN.
  function fraction(dens, rng, maxGap = 1) {
    for (;;) {
      const d = pick(dens, rng);
      const n = randInt(1, d - maxGap, rng);
      if (gcd(n, d) === 1) return [n, d];
    }
  }

  // ---------- tier 1: one step ----------

  const ONE = [
    { id: 'stickers', e: '⭐', thing: 'stickers', money: false, text: '{a} had {N} stickers and gave {f} of them to friends.', gave: 'gave away', qPart: 'How many stickers did {a} give away?', qLeft: 'How many stickers did {a} have left?', back: '{a} gave {X} stickers to friends. That was {f} of all {a}’s stickers.', qStart: 'How many stickers did {a} have at first?' },
    { id: 'money', e: '💵', thing: 'money', money: true, text: '{a} had ${N} and spent {f} of it on a bike helmet.', gave: 'spent', qPart: 'How much did the helmet cost?', qLeft: 'How much money did {a} have left?', back: '{a} spent ${X} on a bike helmet. That was {f} of {a}’s money.', qStart: 'How much money did {a} have at first?' },
    { id: 'fruit', e: '🍊', thing: 'oranges', money: false, text: 'A fruit stall had {N} oranges and sold {f} of them in the morning.', gave: 'sold', qPart: 'How many oranges were sold in the morning?', qLeft: 'How many oranges were left?', back: 'A fruit stall sold {X} oranges in the morning. That was {f} of its oranges.', qStart: 'How many oranges did the stall have at first?' },
    { id: 'pages', e: '📖', thing: 'pages', money: false, text: 'A book has {N} pages. {a} has read {f} of them.', gave: 'read', qPart: 'How many pages has {a} read?', qLeft: 'How many pages does {a} still have to read?', back: '{a} has read {X} pages of a book. That is {f} of the book.', qStart: 'How many pages does the book have?' },
    { id: 'beads', e: '📿', thing: 'beads', money: false, text: '{a} had {N} beads and used {f} of them to make a necklace.', gave: 'used', qPart: 'How many beads did {a} use?', qLeft: 'How many beads were left?', back: '{a} used {X} beads to make a necklace. That was {f} of the beads.', qStart: 'How many beads did {a} have at first?' },
  ];

  const SCOOPS = [
    { id: 'flour', e: '🥣', what: 'flour', unit: 'cup', units: 'cups', tool: 'scoop', text: 'A recipe needs {C} cups of flour. {a}’s scoop holds {f} cup.', q: 'How many scoops of flour does {a} need?' },
    { id: 'rice', e: '🍚', what: 'rice', unit: 'cup', units: 'cups', tool: 'serving', text: 'There are {C} cups of rice. Each serving is {f} cup.', q: 'How many servings are there?' },
    { id: 'juice', e: '🧃', what: 'juice', unit: 'litre', units: 'litres', tool: 'glass', text: '{a} has {C} litres of juice and pours it into glasses of {f} litre each.', q: 'How many glasses can {a} fill?' },
  ];

  const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k]));

  const amount = (frame, v) => (frame.money ? `$${v}` : `${v} ${frame.thing}`);

  function tier1(rng) {
    const r = rng();
    if (r < 0.25) return scoops(rng);
    const frame = pick(ONE, rng);
    const a = pick(NAMES, rng);
    const back = r < 0.55;
    let n, d;
    do [n, d] = fraction([3, 4, 5, 6, 7, 8, 9, 10], rng); while (back && n < 2);
    const u = randInt(3, 60, rng);
    const N = d * u;
    const f = frac(n, d);
    const name = frame.money ? 'Money' : cap(frame.thing);
    const model = (askRow) => ({ rows: [{ name, segments: Array.from({ length: d }, (_, i) => ({ w: 1, kind: 'unit', shade: i < n })), ask: askRow }], total: { label: back ? '?' : (frame.money ? `$${N}` : N) }, diff: null });
    const bars = barsStep(name, d, model(false), `${f} means ${d} equal units. Draw ${d} units.`, `Draw the bar with equal units for ${f}.`);
    if (back) {
      const X = n * u;
      const v = { a, f, X };
      const steps = [
        bars,
        {
          id: 'one_unit', kind: 'number', prompt: `${n} ${unitsWord(n)} → ${amount(frame, X)}. Find 1 unit.`,
          eq: [1, 'unit', '→', X, '÷', n, '=', '□'], answer: u, maxDigits: DIGITS,
          nudge: `The ${n} shaded ${unitsWord(n)} are the ${frame.gave === 'spent' ? 'money spent' : 'part we know'}: ${amount(frame, X)}. Share it equally.`,
          work: { eq: [1, 'unit', '→', u] },
        },
        {
          id: 'ask', kind: 'number', prompt: `The whole bar is ${d} units. Find the whole.`,
          eq: [d, '×', u, '=', '□'], answer: N, maxDigits: DIGITS,
          nudge: `1 unit is ${u}. The whole has ${d} units.`, work: null,
        },
      ];
      return {
        text: fill(frame.back, v), question: fill(frame.qStart, v), steps, answer: N, money: frame.money,
        picture: cards(frame.e, [{ name: cap(frame.gave), line: `${amount(frame, X)} = ${f} of all` }, { name: 'At first', line: '', ask: true }]),
        data: { type: 'oneBack', frame: `one:${frame.id}`, n, d, u },
      };
    }
    const askLeft = rng() < 0.5;
    const m = askLeft ? d - n : n;
    const v = { a, f, N: N };
    const steps = [bars, {
      id: 'one_unit', kind: 'number', prompt: `${d} units → ${amount(frame, N)}. Find 1 unit.`,
      eq: [1, 'unit', '→', N, '÷', d, '=', '□'], answer: u, maxDigits: DIGITS,
      nudge: `The whole bar, all ${d} units, is ${amount(frame, N)}. Share it equally into ${d}.`,
      work: { eq: [1, 'unit', '→', u] },
    }];
    if (askLeft) {
      steps.push({
        id: 'left_units', kind: 'number', prompt: `${n} of the ${d} units are shaded. How many units are left?`,
        eq: [d, MINUS, n, '=', '□'], answer: d - n, maxDigits: 2,
        nudge: 'The units that are not shaded are what is left.', work: null,
      });
    }
    steps.push({
      id: 'ask', kind: 'number', prompt: `Find the ${m} ${unitsWord(m)} ${askLeft ? 'left' : frame.gave}.`,
      eq: [m, '×', u, '=', '□'], answer: m * u, maxDigits: DIGITS,
      nudge: `1 unit is ${u}. How many units is that?`, work: null,
    });
    return {
      text: fill(frame.text, v), question: fill(askLeft ? frame.qLeft : frame.qPart, v), steps, answer: m * u, money: frame.money,
      picture: cards(frame.e, [{ name: cap(frame.gave), line: `${f} of all`, ask: !askLeft }, { name: 'Left', line: '', ask: askLeft }], `${amount(frame, N)} at first`),
      data: { type: askLeft ? 'oneLeft' : 'onePart', frame: `one:${frame.id}`, n, d, u },
    };
  }

  // "How many 3/4-cup scoops make 6 cups?": count the 1/4 cups, then group them.
  function scoops(rng) {
    const frame = pick(SCOOPS, rng);
    const a = pick(NAMES, rng);
    let C, n, d;
    do {
      [n, d] = fraction([2, 3, 4, 5, 6, 8], rng);
      C = randInt(2, 6, rng);
    } while ((C * d) % n !== 0 || C * d > 48);
    const f = frac(n, d);
    const pieces = C * d;
    const answer = pieces / n;
    const piece = frac(1, d);
    const v = { a, C, f };
    const model = { rows: Array.from({ length: C }, (_, i) => ({ name: `${cap(frame.unit)} ${i + 1}`, segments: Array.from({ length: d }, () => ({ w: 1, kind: 'unit' })) })), total: null, diff: null };
    const steps = [
      {
        id: 'per_one', kind: 'number', prompt: `How many ${piece} ${frame.unit}s make 1 ${frame.unit}?`,
        eq: ['□', 'pieces'], answer: d, maxDigits: 2,
        nudge: `${piece} means 1 of ${d} equal pieces.`, work: { bars: model },
      },
      {
        id: 'pieces', kind: 'number', prompt: `How many ${piece} ${frame.unit}s are in ${C} ${frame.units}?`,
        eq: [C, '×', d, '=', '□'], answer: pieces, maxDigits: 2,
        nudge: `Each ${frame.unit} has ${d} pieces, and there are ${C} ${frame.units}.`, work: null,
      },
    ];
    if (n > 1) {
      steps.push({
        id: 'groups', kind: 'number', prompt: `Each ${frame.tool} is ${f} ${frame.unit}: ${n} of those pieces. How many ${frame.tool}s?`,
        eq: [pieces, '÷', n, '=', '□'], answer, maxDigits: 2,
        nudge: `Put the ${pieces} pieces into groups of ${n}.`, work: null,
      });
    }
    return {
      text: fill(frame.text, v), question: fill(frame.q, v), steps, answer, money: false,
      picture: cards(frame.e, [{ name: cap(frame.what), line: `${C} ${frame.units}` }, { name: `1 ${frame.tool}`, line: `${f} ${frame.unit}` }, { name: `${cap(frame.tool)}s`, line: '', ask: true }]),
      data: { type: 'scoops', frame: `scoop:${frame.id}`, n, d, C },
    };
  }

  // ---------- tiers 2 and 3: "of the rest" ----------

  const REST = [
    { id: 'shop', e: '👕', thing: 'shirts', money: false, open: 'A shop had {N} shirts.', some: 'A shop had some shirts.', ev: 'It sold {f1} of them on Monday and {f2} of the rest on Tuesday.', first: 'Monday', second: 'Tuesday', fw: 'Monday', sw: 'Tuesday', verb: 'sold', left: 'It had {X} shirts left.', both: 'It sold {X} shirts altogether on the two days.', qLeft: 'How many shirts were left?', qSecond: 'How many shirts were sold on Tuesday?', qStart: 'How many shirts did the shop have at first?' },
    { id: 'cookies', e: '🍪', thing: 'cookies', money: false, open: '{a} baked {N} cookies.', some: '{a} baked some cookies.', ev: '{a} gave {f1} of them to the neighbours, then {f2} of the rest to friends at school.', first: 'Neighbours', second: 'Friends', fw: 'the neighbours', sw: 'friends at school', verb: 'gave', left: '{a} had {X} cookies left.', both: '{a} gave away {X} cookies altogether.', qLeft: 'How many cookies did {a} have left?', qSecond: 'How many cookies did {a} give to friends at school?', qStart: 'How many cookies did {a} bake?' },
    { id: 'money', e: '💵', thing: 'money', money: true, open: '{a} had ${N}.', some: '{a} had some money.', ev: '{a} spent {f1} of it on a book and {f2} of the rest on a game.', first: 'Book', second: 'Game', fw: 'the book', sw: 'the game', verb: 'spent', left: '{a} had ${X} left.', both: '{a} spent ${X} altogether.', qLeft: 'How much money did {a} have left?', qSecond: 'How much did the game cost?', qStart: 'How much money did {a} have at first?' },
    { id: 'stamps', e: '📮', thing: 'stamps', money: false, open: '{a} had {N} stamps.', some: '{a} had some stamps.', ev: '{a} gave {f1} of them to {b} and {f2} of the rest to {c}.', first: '{b}', second: '{c}', fw: '{b}', sw: '{c}', verb: 'gave', left: '{a} had {X} stamps left.', both: '{a} gave away {X} stamps altogether.', qLeft: 'How many stamps did {a} have left?', qSecond: 'How many stamps did {c} get?', qStart: 'How many stamps did {a} have at first?' },
    { id: 'library', e: '📚', thing: 'books', money: false, open: 'A library shelf had {N} books.', some: 'A library shelf had some books.', ev: '{f1} of them were borrowed in the morning and {f2} of the rest in the afternoon.', first: 'Morning', second: 'Afternoon', fw: 'the morning', sw: 'the afternoon', verb: 'borrowed', left: '{X} books were still on the shelf.', both: '{X} books were borrowed altogether.', qLeft: 'How many books were still on the shelf?', qSecond: 'How many books were borrowed in the afternoon?', qStart: 'How many books were on the shelf at first?' },
    { id: 'water', e: '🪣', thing: 'litres', money: false, open: 'A tank held {N} litres of water.', some: 'A tank held some water.', ev: '{f1} of the water was used to wash a car and {f2} of the rest to water the garden.', first: 'Car', second: 'Garden', fw: 'the car', sw: 'the garden', verb: 'used', left: '{X} litres were left in the tank.', both: '{X} litres were used altogether.', qLeft: 'How many litres were left in the tank?', qSecond: 'How many litres were used for the garden?', qStart: 'How many litres did the tank hold at first?' },
  ];

  // Picks n1/d1, then n2/d2 of the rest, so the units left (r) can be cut into
  // k equal parts each (k = 1, 2 or 3) and the parts come out whole.
  function restNumbers(rng) {
    for (;;) {
      const [n1, d1] = fraction([3, 4, 5, 6, 7, 8, 9], rng, 2); // at least 2 units left
      const r = d1 - n1;
      const [n2, d2] = fraction([2, 3, 4, 5, 6, 8, 9], rng);
      const k = d2 / gcd(r, d2);
      if (k > 3) continue;
      const T = d1 * k; // parts in the whole bar
      const R = r * k; // parts left after the first
      const t2 = (R * n2) / d2; // parts in the second
      const L = R - t2; // parts left at the end
      if (L < 2 || T > 30) continue;
      return { n1, d1, r, n2, d2, k, T, R, t2, L };
    }
  }

  // The bar after both: first part shaded, the rest cut into k parts each, the
  // second part shaded in the second colour.
  function restModel(name, x, total, asked) {
    const segs = [];
    for (let i = 0; i < x.d1; i++) {
      if (i < x.n1) segs.push({ w: 1, kind: 'unit', shade: 1 });
      else for (let j = 0; j < x.k; j++) segs.push({ w: 1 / x.k, kind: 'unit', shade: (i - x.n1) * x.k + j < x.t2 ? 2 : 0 });
    }
    return { rows: [{ name, segments: segs, ask: asked }], total: { label: total }, diff: null };
  }

  // The wrong picture: the second fraction taken of the whole bar.
  function wholeModel(name, x, total) {
    const segs = [];
    for (let i = 0; i < x.d2; i++) segs.push({ w: x.d1 / x.d2, kind: 'unit', shade: i < x.n2 ? 2 : 0 });
    return { rows: [{ name, segments: segs }], total: { label: total }, diff: null };
  }

  function restProblem(tier, rng) {
    const frame = pick(REST, rng);
    const [a, b, c] = shuffle(NAMES, rng).slice(0, 3);
    const x = restNumbers(rng);
    const maxU = Math.max(2, Math.floor(1500 / x.T));
    const u = randInt(2, Math.min(maxU, 120), rng); // 1 part
    const N = x.T * u;
    const f1 = frac(x.n1, x.d1);
    const f2 = frac(x.n2, x.d2);
    const P = x.k > 1 ? 'parts' : 'units';
    const P1 = x.k > 1 ? 'part' : 'unit';
    const name = frame.money ? 'Money' : cap(frame.thing);
    const backward = tier === 3;
    const mode = backward ? (rng() < 0.5 ? 'left' : 'both') : (rng() < 0.6 ? 'left' : 'second');
    const known = backward ? (mode === 'left' ? x.L : x.T - x.L) * u : N;
    const v = { a, b, c, N, f1, f2, X: known };
    const fmt = (val) => (frame.money ? `$${val}` : val);
    const totalLabel = backward ? '?' : fmt(N);

    const firstModel = { rows: [{ name, segments: Array.from({ length: x.d1 }, (_, i) => ({ w: 1, kind: 'unit', shade: i < x.n1 ? 1 : 0 })) }], total: { label: totalLabel }, diff: null };
    const right = restModel(name, x, totalLabel, false);
    const wrong = wholeModel(name, x, totalLabel);
    const steps = [
      barsStep(name, x.d1, firstModel, `${f1} means ${x.d1} equal units. Draw ${x.d1} units.`, `Draw the bar with equal units for ${f1}.`),
      {
        id: 'rest_units', kind: 'number', prompt: `${x.n1} ${unitsWord(x.n1)} ${x.n1 === 1 ? 'is' : 'are'} shaded for ${fill(frame.fw, v)}. How many units are left?`,
        eq: [x.d1, MINUS, x.n1, '=', '□'], answer: x.r, maxDigits: 2,
        nudge: `The rest is the units that are not shaded: ${x.d1} units take away ${x.n1}.`, work: null,
      },
      {
        id: 'resplit', kind: 'choice', prompt: `Then ${f2} of the rest, for ${fill(frame.sw, v)}. Which bar shows it?`,
        options: shuffle([{ id: 'rest', bars: right }, { id: 'whole', bars: wrong }], rng), correct: 'rest',
        nudge: `${f2} of the rest means ${f2} of the ${x.r} units left, not ${f2} of the whole bar.`,
        work: { bars: right },
      },
    ];
    if (x.k > 1) {
      steps.push({
        id: 'parts', kind: 'number', prompt: `To take ${f2} of the rest, each unit left was cut into ${x.k} parts. Cut every unit like that: how many parts make the whole bar?`,
        eq: [x.d1, '×', x.k, '=', '□'], answer: x.T, maxDigits: 2,
        nudge: `The bar has ${x.d1} units and each one is ${x.k} parts.`, work: null,
      });
    }
    const leftQ = { id: 'left_parts', kind: 'number', prompt: `How many ${P} are left at the end (not shaded)?`, eq: ['□', P], answer: x.L, maxDigits: 2, nudge: `Count the ${P} that are not shaded. The rest had ${x.R} ${P}, and ${x.t2} were shaded.`, work: null };
    let answer;
    if (!backward) {
      if (mode === 'left') steps.push(leftQ);
      else steps.push({ id: 'second_parts', kind: 'number', prompt: `How many ${P} are shaded for ${fill(frame.sw, v)}?`, eq: ['□', P], answer: x.t2, maxDigits: 2, nudge: `${f2} of the ${x.R} ${P} left. Count the ones in the second colour.`, work: null });
      const m = mode === 'left' ? x.L : x.t2;
      steps.push({
        id: 'one_part', kind: 'number', prompt: `${x.T} ${P} → ${fmt(N)}. Find 1 ${P1}.`,
        eq: [1, P1, '→', N, '÷', x.T, '=', '□'], answer: u, maxDigits: DIGITS,
        nudge: `The whole bar, all ${x.T} ${P}, is ${fmt(N)}. Share it equally.`, work: { eq: [1, P1, '→', u] },
      });
      steps.push({
        id: 'ask', kind: 'number', prompt: `Find the ${m} ${m === 1 ? P1 : P} ${mode === 'left' ? 'left' : `for ${fill(frame.sw, v)}`}.`,
        eq: [m, '×', u, '=', '□'], answer: m * u, maxDigits: DIGITS,
        nudge: `1 ${P1} is ${u}.`, work: null,
      });
      answer = m * u;
    } else {
      const S = mode === 'left' ? x.L : x.T - x.L;
      if (mode === 'left') steps.push(leftQ);
      else {
        if (x.k > 1) steps.push({ ...leftQ, id: 'left_parts', prompt: `First count the ${P} left at the end (not shaded).` });
        steps.push({
          id: 'used_parts', kind: 'number', prompt: `How many ${P} are shaded altogether?`,
          eq: [x.T, MINUS, x.L, '=', '□'], answer: S, maxDigits: 2,
          nudge: `All the ${P} take away the ones not shaded.`, work: null,
        });
      }
      steps.push({
        id: 'one_part', kind: 'number', prompt: `${S} ${S === 1 ? P1 : P} → ${fmt(known)}. Find 1 ${P1}.`,
        eq: [1, P1, '→', known, '÷', S, '=', '□'], answer: u, maxDigits: DIGITS,
        nudge: mode === 'left' ? `The ${P} left are the ${fmt(known)} left. Share it equally.` : `The shaded ${P} are the ${fmt(known)} altogether. Share it equally.`,
        work: { eq: [1, P1, '→', u] },
      });
      steps.push({
        id: 'ask', kind: 'number', prompt: `The whole bar is ${x.T} ${P}. Find how many there were at first.`,
        eq: [x.T, '×', u, '=', '□'], answer: N, maxDigits: DIGITS,
        nudge: `1 ${P1} is ${u}, and the whole bar has ${x.T} ${P}.`, work: null,
      });
      answer = N;
    }

    const text = [fill(backward ? frame.some : frame.open, v), fill(frame.ev, v), backward ? fill(mode === 'left' ? frame.left : frame.both, v) : ''].filter(Boolean).join(' ');
    const question = fill(backward ? frame.qStart : mode === 'left' ? frame.qLeft : frame.qSecond, v);
    const cardsList = [
      { name: fill(frame.first, v), line: `${frame.verb} ${f1} of all` },
      { name: fill(frame.second, v), line: `${frame.verb} ${f2} of the rest`, ask: !backward && mode === 'second' },
    ];
    if (!backward) cardsList.push({ name: 'Left', line: '', ask: mode === 'left' });
    else if (mode === 'left') cardsList.push({ name: 'Left', line: `${fmt(known)}${frame.money ? '' : ` ${frame.thing}`}` });
    const footer = backward
      ? (mode === 'both' ? `${fmt(known)} ${frame.verb} altogether · ? at first` : '? at first')
      : `${fmt(N)}${frame.money ? '' : ` ${frame.thing}`} at first`;
    return {
      text, question, steps, answer, money: frame.money,
      picture: cards(frame.e, cardsList, footer),
      data: { type: backward ? `back_${mode}` : `rest_${mode}`, frame: `rest:${frame.id}`, ...x, u },
    };
  }

  // ---------- shared pieces ----------

  const unitsWord = (n) => (n === 1 ? 'unit' : 'units');

  function barsStep(name, units, model, nudge, prompt) {
    return {
      id: 'bars', kind: 'bars', prompt,
      rows: [{ name, units, extras: 0, extraLabel: '', extraW: 0.5 }],
      extras: false, maxUnits: Math.max(8, units + 2), model, nudge, work: { bars: model },
    };
  }

  function cards(emoji, list, footer) {
    return { kind: 'cards', cards: list.map((c) => ({ emoji, name: c.name, line: c.line || '', ask: !!c.ask })), footer: footer ? { emoji, text: footer } : null };
  }

  function generate(tier, rng = Math.random) {
    const g = tier === 1 ? tier1(rng) : restProblem(tier, rng);
    const box = g.money ? ['$', '□'] : ['□'];
    return {
      skill: 'g5.fraction_word_problems',
      tier,
      version: VERSION,
      prompt: { kind: 'story', text: g.text, question: g.question },
      speak: sayFractions(`${g.text} ${g.question}`),
      data: { ...g.data, answer: g.answer },
      steps: g.steps,
      solve: { id: 'solve', kind: 'number', prompt: 'What is the answer?', eq: box, answer: g.answer, maxDigits: DIGITS, nudge: 'Draw the bar in equal units. For "of the rest", cut only the units that are left.' },
      final: { eq: g.money ? ['$', g.answer] : [g.answer] },
      picture: g.picture,
    };
  }

  MG.templates['g5.fraction_word_problems'] = { version: VERSION, tiers: 3, generate, sayFractions };
})();
