// templates/g1_story.js: Grade 1, "Story to equation" (priority skill).
// The kid reads a story, taps the number bond that fits it, chooses + or −,
// fills the equation boxes in order, then works out the answer. This targets
// the workbook mistakes: + for a take-away story, the answer in the wrong box,
// and not finding the starting number.
//
// Tiers: 1 put together / take away / "the rest" within 20
//        2 find the starting number (some went away, or some came), within 20
//        3 all kinds, within 100 (1B chapters 13 and 17)

(() => {
  const { MINUS, randInt, pick, shuffle, signChoice, distractor } = MG.tpl;
  const VERSION = 1;

  const NAMES = ['Ana', 'Ben', 'Chen', 'Dev', 'Ella', 'Finn', 'Gia', 'Hana', 'Ivy', 'Jay', 'Kona', 'Lia', 'Max', 'Nia', 'Omar', 'Priya', 'Raj', 'Sofia', 'Tom', 'Zoe'];

  // type: together (whole missing), away (part missing), rest (part missing),
  //       startAway (whole missing: had some, gave some, has c left),
  //       startAdd (part missing: had some, got some more, now has c)
  const FRAMES = {
    together: [
      { e: '🎈', pic: ['red', 'blue', 'in all'], thing: 'balloons', text: '{n} has {a} red balloons and {b} blue balloons.', q: 'How many balloons does {n} have in all?' },
      { e: '🦆', pic: ['in the pond', 'swim over', 'now'], thing: 'ducks', text: 'There are {a} ducks in the pond. {b} more ducks swim over.', q: 'How many ducks are in the pond now?' },
      { e: '🍎', pic: ['{n}', '{m}', 'altogether'], thing: 'apples', text: '{n} picked {a} apples. {m} picked {b} apples.', q: 'How many apples did they pick altogether?' },
      { e: '🚗', pic: ['{n} has', 'gets', 'now'], thing: 'cars', text: '{n} has {a} toy cars. {n} gets {b} more toy cars.', q: 'How many toy cars does {n} have now?' },
      { e: '🐞', pic: ['on the leaf', 'on the flower', 'in all'], thing: 'ladybugs', text: 'There are {a} ladybugs on a leaf and {b} ladybugs on a flower.', q: 'How many ladybugs are there in all?' },
      { e: '🌸', pic: ['{n} planted', '{m} planted', 'altogether'], thing: 'flowers', text: '{n} planted {a} flowers. {m} planted {b} flowers.', q: 'How many flowers did they plant altogether?' },
      { e: '🥚', pic: ['Monday', 'Tuesday', 'in all'], thing: 'eggs', text: 'A farmer collected {a} eggs on Monday and {b} eggs on Tuesday.', q: 'How many eggs did the farmer collect in all?' },
      { e: '🧁', pic: ['{n} baked', '{m} baked', 'altogether'], thing: 'cupcakes', text: '{n} baked {a} cupcakes. {m} baked {b} cupcakes.', q: 'How many cupcakes did they bake altogether?' },
    ],
    away: [
      { e: '🐦', pic: ['on the tree', 'flew away', 'left'], thing: 'birds', text: 'There were {a} birds on a tree. {b} birds flew away.', q: 'How many birds are left?' },
      { e: '⭐', pic: ['{n} had', 'gave to {m}', 'now'], thing: 'stickers', text: '{n} had {a} stickers. {n} gave {b} stickers to {m}.', q: 'How many stickers does {n} have now?' },
      { e: '🍪', pic: ['on the plate', '{n} ate', 'left'], thing: 'cookies', text: 'There were {a} cookies on a plate. {n} ate {b} of them.', q: 'How many cookies are left?' },
      { e: '🎈', pic: ['{n} had', 'popped', 'left'], thing: 'balloons', text: '{n} had {a} balloons. {b} balloons popped.', q: 'How many balloons does {n} have left?' },
      { e: '🍋', pic: ['{n} had', 'sold', 'left'], thing: 'lemons', text: '{n} had {a} lemons. {n} sold {b} of them.', q: 'How many lemons does {n} have left?' },
      { e: '🚙', pic: ['in the car park', 'drove away', 'left'], thing: 'cars', text: 'There were {a} cars in a car park. {b} cars drove away.', q: 'How many cars are left in the car park?' },
      { e: '✏️', pic: ['{n} had', 'lost', 'left'], thing: 'pencils', text: '{n} had {a} pencils. {n} lost {b} pencils.', q: 'How many pencils does {n} have now?' },
    ],
    rest: [
      { e: ['🧒', '👧', '👦'], pic: ['on the bus', 'girls', 'boys'], thing: 'children', text: 'There are {a} children on the bus. {b} are girls and the rest are boys.', q: 'How many boys are on the bus?' },
      { e: ['⚪', '🟢', '🟡'], pic: ['in all', 'green', 'yellow'], thing: 'marbles', text: '{n} has {a} marbles. {b} are green and the rest are yellow.', q: 'How many yellow marbles does {n} have?' },
      { e: ['🐟', '🐠', '🐟'], pic: ['in the tank', 'orange', 'blue'], thing: 'fish', text: 'There are {a} fish in a tank. {b} are orange and the rest are blue.', q: 'How many blue fish are there?' },
      { e: ['💐', '🌷', '🌼'], pic: ['in the garden', 'tulips', 'daisies'], thing: 'flowers', text: 'There are {a} flowers in a garden. {b} are tulips and the rest are daisies.', q: 'How many daisies are there?' },
      { e: ['🐾', '🐶', '🐱'], pic: ['pets in all', 'dogs', 'cats'], thing: 'pets', text: 'A pet shop has {a} dogs and cats. {b} of them are dogs.', q: 'How many cats does the pet shop have?' },
      { e: ['🫙', '🍭', '🍬'], pic: ['in the jar', 'lollipops', 'toffees'], thing: 'sweets', text: 'There are {a} sweets in a jar. {b} are lollipops and the rest are toffees.', q: 'How many toffees are in the jar?' },
    ],
    startAway: [
      { e: '🖍️', pic: ['at first', 'gave to {m}', 'now'], thing: 'crayons', text: '{n} had some crayons. {n} gave {b} crayons to {m}. Now {n} has {c} crayons.', q: 'How many crayons did {n} have at first?' },
      { e: '🐸', pic: ['on the log at first', 'jumped in', 'still on the log'], thing: 'frogs', text: 'Some frogs sat on a log. {b} frogs jumped into the water. {c} frogs are still on the log.', q: 'How many frogs were on the log at first?' },
      { e: '🍇', pic: ['at first', '{n} ate', 'left'], thing: 'grapes', text: '{n} had some grapes. {n} ate {b} grapes. {c} grapes are left.', q: 'How many grapes did {n} have at first?' },
      { e: '🎈', pic: ['at first', 'flew away', 'now'], thing: 'balloons', text: '{n} had some balloons. {b} balloons flew away. Now {n} has {c} balloons.', q: 'How many balloons did {n} have at first?' },
      { e: '🐑', pic: ['in the field at first', 'went into the barn', 'still in the field'], thing: 'sheep', text: 'Some sheep were in a field. {b} sheep went into the barn. {c} sheep are still in the field.', q: 'How many sheep were in the field at first?' },
      { e: '🪙', pic: ['at first', 'spent', 'left'], thing: 'coins', text: '{n} had some coins. {n} spent {b} coins at the shop. {c} coins are left.', q: 'How many coins did {n} have at first?' },
    ],
    startAdd: [
      { e: '🐚', pic: ['at first', 'found', 'now'], thing: 'shells', text: '{n} had some shells. {n} found {b} more shells. Now {n} has {c} shells.', q: 'How many shells did {n} have at first?' },
      { e: '🧒', pic: ['at first', 'came', 'now'], thing: 'children', text: 'Some children were at the park. {b} more children came. Now there are {c} children at the park.', q: 'How many children were at the park at first?' },
      { e: '📚', pic: ['at first', 'from {m}', 'now'], thing: 'books', text: '{n} had some books. {m} gave {n} {b} more books. Now {n} has {c} books.', q: 'How many books did {n} have at first?' },
      { e: '🐦', pic: ['on the fence at first', 'flew in', 'now'], thing: 'birds', text: 'Some birds were on a fence. {b} more birds flew in. Now there are {c} birds on the fence.', q: 'How many birds were on the fence at first?' },
      { e: '🔵', pic: ['at first', 'won', 'now'], thing: 'marbles', text: '{n} had some marbles. {n} won {b} more marbles in a game. Now {n} has {c} marbles.', q: 'How many marbles did {n} have at first?' },
      { e: '🍎', pic: ['in the basket at first', 'put in', 'now'], thing: 'apples', text: 'There were some apples in a basket. {n} put in {b} more apples. Now there are {c} apples in the basket.', q: 'How many apples were in the basket at first?' },
    ],
  };

  const TYPES_BY_TIER = {
    1: ['together', 'away', 'rest'],
    2: ['startAway', 'startAdd', 'startAway', 'startAdd', 'together', 'away'],
    3: ['together', 'away', 'rest', 'startAway', 'startAdd'],
  };

  const fill = (s, v) => s.replace(/\{(\w)\}/g, (_, k) => String(v[k]));

  function generate(tier, rng = Math.random) {
    const type = pick(TYPES_BY_TIER[tier], rng);
    const frame = pick(FRAMES[type], rng);
    const frameId = `${type}:${FRAMES[type].indexOf(frame)}`; // for variety.js
    const n = pick(NAMES, rng);
    let m = pick(NAMES, rng);
    while (m === n) m = pick(NAMES, rng);

    // whole and two parts, all different, each part at least 1 (3 at tier 3)
    const [minWhole, maxWhole, minPart] = tier === 3 ? [21, 80, 3] : [6, 20, 1];
    let whole, p1, p2;
    do {
      whole = randInt(minWhole, maxWhole, rng);
      p1 = randInt(minPart, whole - minPart, rng);
      p2 = whole - p1;
    } while (p1 === p2);

    // What the story says, and what is missing
    let v, bond, wrongBond, op, eqAnswer, answer;
    const known = []; // the numbers in the story, in story order
    switch (type) {
      case 'together': // a + b = ?
        v = { n, m, a: p1, b: p2 };
        bond = { whole: '?', parts: [p1, p2] };
        wrongBond = { whole: Math.max(p1, p2), parts: [Math.min(p1, p2), '?'] };
        op = '+'; eqAnswer = [p1, p2]; answer = whole;
        known.push(p1, p2);
        break;
      case 'away': // a − b = ?
      case 'rest':
        v = { n, m, a: whole, b: p1 };
        bond = { whole, parts: [p1, '?'] };
        wrongBond = { whole: '?', parts: [whole, p1] };
        op = MINUS; eqAnswer = [whole, p1]; answer = p2;
        known.push(whole, p1);
        break;
      case 'startAway': // ? − b = c, so b + c = ?
        v = { n, m, b: p1, c: p2 };
        bond = { whole: '?', parts: [p1, p2] };
        wrongBond = { whole: p2, parts: [p1, '?'] };
        op = '+'; eqAnswer = [p1, p2]; answer = whole;
        known.push(p1, p2);
        break;
      case 'startAdd': // ? + b = c, so c − b = ?
        v = { n, m, b: p1, c: whole };
        bond = { whole, parts: [p1, '?'] };
        wrongBond = { whole: '?', parts: [p1, whole] };
        op = MINUS; eqAnswer = [whole, p1]; answer = p2;
        known.push(p1, whole);
        break;
    }

    const text = fill(frame.text, v);
    // The question-screen picture: the story's groups in story order, "?" for the unknown.
    const emo = (i) => (Array.isArray(frame.e) ? frame.e[i] : frame.e);
    const counts = type === 'startAway' || type === 'startAdd' ? [null, v.b, v.c] : [v.a, v.b, null];
    const picture = { kind: 'groups', groups: counts.map((c, i) => ({ n: c, emoji: emo(i), cap: fill(frame.pic[i], v) })) };
    const question = fill(frame.q, v);
    const thing = frame.thing;
    const wholeMissing = bond.whole === '?';

    const modelNudge = {
      together: `We know both groups of ${thing}. Is the total missing, or one of the groups?`,
      away: `${v.a} ${thing} were there at the start. Is that all of them, or just some?`,
      rest: `${v.a} is all of the ${thing}. Is that the whole or a part?`,
      startAway: `How many ${thing} at first is all of them. Is that number missing?`,
      startAdd: `${v.c} is all of the ${thing} at the end. Is that the whole or a part?`,
    }[type];

    const options = shuffle([
      { id: 'right', bond },
      { id: 'wrong', bond: wrongBond },
    ], rng);

    const steps = [
      {
        id: 'model',
        kind: 'choice',
        prompt: 'Which number bond fits the story?',
        options,
        correct: 'right',
        nudge: modelNudge,
        work: { bond },
      },
      signChoice(op, wholeMissing
        ? 'Look at the number bond: the whole is missing. Do we put the parts together, or take a part away?'
        : 'Look at the number bond: we know the whole and one part. Do we put the parts together, or take a part away?', {
        prompt: wholeMissing ? 'The whole is missing. Do you add or subtract to find the whole?' : 'A part is missing. Do you add or subtract to find the missing part?',
      }),
      {
        id: 'equation',
        kind: 'tiles',
        prompt: 'Now write the story as an equation. Tap a number to put it in the glowing box.',
        eq: ['□', op, '□', '=', '?'],
        tiles: shuffle([...known, distractor([...known, answer], Math.max(1, minPart), maxWhole, rng)], rng),
        answer: eqAnswer,
        anyOrder: op === '+',
        nudge: op === '+' ? 'Add the two parts. Put one part in each box.' : 'Taking away starts with the whole. Then take away the part.',
        work: { eq: [eqAnswer[0], op, eqAnswer[1], '=', '?'] },
      },
      {
        id: 'answer',
        kind: 'number',
        prompt: 'Work it out.',
        eq: [eqAnswer[0], op, eqAnswer[1], '=', '□'],
        answer,
        nudge: op === '+'
          ? `Start at ${Math.max(p1, p2)} and count on ${Math.min(p1, p2)}.`
          : `Think: ${eqAnswer[1]} and what make ${eqAnswer[0]}?`,
        work: null,
      },
    ];

    return {
      skill: 'g1.story_to_equation',
      tier,
      version: VERSION,
      prompt: { kind: 'story', text, question },
      speak: `${text} ${question}`,
      data: { type, frame: frameId, whole, parts: [p1, p2], answer },
      steps,
      solve: { id: 'solve', kind: 'number', prompt: 'What is the answer?', eq: ['□'], answer, nudge: 'Draw a number bond in your head: is the whole or a part missing?' },
      final: { eq: [eqAnswer[0], op, eqAnswer[1], '=', answer] },
      picture,
    };
  }

  MG.templates['g1.story_to_equation'] = { version: VERSION, tiers: 3, generate };
})();
