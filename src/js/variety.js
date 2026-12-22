// variety.js: keeps problems from repeating (pure, tested in Node).
//
// Each template makes problems at random, and some tiers only have a few
// hundred different problems, so the same one could come back within a few
// minutes. To stop that, play.js remembers the kid's recent problems on this
// skill (the last RECENT attempts, which are already saved with the whole
// problem, plus the ones in this sitting) and asks for a new problem until it
// gets one that is:
//   - not the same problem (same story or equation, word for word),
//   - not the same numbers in the same kind of problem, even with other names
//     or things ("12 birds, 5 flew away" and "12 cookies, 5 eaten"),
//   - not the same story as the last FRAME_GAP problems (problem.data.frame).
// If a tier really runs out, the rules are relaxed one at a time, so a
// problem always comes.

MG.variety = (() => {
  const RECENT = 40;
  const FRAME_GAP = 4;
  const TRIES = 60;

  const exactKey = (p) => (p.prompt.kind === 'story'
    ? `${p.prompt.text}|${p.prompt.question}`
    : p.prompt.eq.join(' '));

  // The kind of problem plus its numbers, ignoring names and things.
  function numbersKey(p) {
    const nums = p.prompt.kind === 'story'
      ? (`${p.prompt.text} ${p.prompt.question}`.match(/\d+/g) || [])
      : p.prompt.eq.map(String);
    return `${p.tier}|${p.data?.type || p.data?.form || ''}|${nums.join(',')}`;
  }

  const frameKey = (p) => (p.data && p.data.frame) || null;

  // A memory of recent problems, oldest first.
  function memory(problems = []) {
    const list = problems.filter((p) => p && p.prompt).slice(-RECENT);
    return {
      list,
      add(p) { list.push(p); if (list.length > RECENT) list.shift(); },
    };
  }

  function clashes(p, mem, rules) {
    if (rules.exact && mem.list.some((q) => exactKey(q) === exactKey(p))) return true;
    if (rules.numbers && mem.list.some((q) => numbersKey(q) === numbersKey(p))) return true;
    if (rules.frame) {
      const f = frameKey(p);
      if (f && mem.list.slice(-FRAME_GAP).some((q) => frameKey(q) === f)) return true;
    }
    return false;
  }

  // A fresh problem from generate(tier, rng), checked against the memory.
  function fresh(generate, tier, mem, rng = Math.random) {
    const levels = [
      { exact: true, numbers: true, frame: true },
      { exact: true, numbers: true },
      { exact: true },
    ];
    let p = null;
    for (const rules of levels) {
      for (let i = 0; i < TRIES; i++) {
        p = generate(tier, rng);
        if (!clashes(p, mem, rules)) return p;
      }
    }
    return p;
  }

  return { RECENT, FRAME_GAP, exactKey, numbersKey, frameKey, memory, fresh };
})();
