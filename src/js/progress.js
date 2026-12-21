// progress.js: the progress math, in one place so the game and (later) the
// parent page always agree. Pure functions over stored attempts; tested in
// test/progress.test.js.
//
// Stars per problem (speed never counts):
//   learn (process) mode: 3 every step right first time, no help
//                         2 at most one wrong try or one help nudge in all
//                         1 more help than that, or a step shown
//   solve mode:           3 right first try, 1 right on the second, 0 wrong twice
// Tier moves inside a sitting: 3 first-try-correct problems in a row → up a
// tier; 2 misses (1 star or less) in a row → down a tier, and the next problem
// starts with its first hint showing. The tier a kid ends on is where they
// start next time.
// Solve mode unlocks after 3 three-star learn-mode problems on that skill.

MG.progress = (() => {
  const SOLVE_UNLOCK = 3;
  const UP_AFTER = 3;
  const DOWN_AFTER = 2;

  // steps: [{ wrong, nudges, shown }] as recorded by the play screen.
  function processStars(steps) {
    if (steps.some((s) => s.shown)) return 1;
    const help = steps.reduce((n, s) => n + (s.wrong || 0) + (s.nudges || 0), 0);
    if (help === 0) return 3;
    if (help === 1) return 2;
    return 1;
  }

  function solveStars(tries, correct) {
    if (!correct) return 0;
    return tries === 1 ? 3 : 1;
  }

  // The setup (everything before working out the final number) right first time.
  function setupCorrect(steps) {
    return steps.slice(0, -1).every((s) => !s.wrong && !s.nudges && !s.shown);
  }

  // state: { tier, maxTier, right, miss } → new state plus autoHint.
  function moveTier(state, stars) {
    let { tier, right, miss } = state;
    let autoHint = false;
    if (stars === 3) { right += 1; miss = 0; }
    else if (stars <= 1) { miss += 1; right = 0; }
    else { right = 0; miss = 0; }
    if (right >= UP_AFTER && tier < state.maxTier) { tier += 1; right = 0; }
    if (miss >= DOWN_AFTER) {
      if (tier > 1) tier -= 1;
      miss = 0;
      autoHint = true;
    }
    return { ...state, tier, right, miss, autoHint };
  }

  // attempts: every stored attempt for one kid and one skill.
  function skillSummary(attempts, override = null) {
    const sorted = attempts.slice().sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)));
    const perfectLearn = sorted.filter((a) => a.mode === 'process' && a.stars === 3).length;
    const last = sorted[sorted.length - 1];
    const startTier = override?.start_tier || last?.next_tier || last?.tier || 1;
    return {
      played: sorted.length,
      stars: sorted.reduce((n, a) => n + (a.stars || 0), 0),
      perfectLearn,
      solveUnlocked: perfectLearn >= SOLVE_UNLOCK || override?.unlocked === true,
      toUnlock: Math.max(0, SOLVE_UNLOCK - perfectLearn),
      startTier,
    };
  }

  return { SOLVE_UNLOCK, processStars, solveStars, setupCorrect, moveTier, skillSummary };
})();
