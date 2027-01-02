// coins.js: coins and real-life prizes (pure, tested in test/coins.test.js).
//
// Earning: every finished problem pays coins, recorded on its attempt as
// `coins` when it is saved, so the amount never changes later:
//   1 coin per star,
//   + 1 at level 2, + 2 at level 3 (when the problem earned a star),
//   + 1 for fixing a mistake: a wrong try the kid put right without being shown
//     the answer (learn mode), or right on the second try (Quick solve).
// So a perfect level 3 problem pays 5 and a perfect level 1 problem pays 3:
// harder levels pay more than replaying easy ones.
// Attempts saved before coins existed (no `coins` field) pay 1 coin per star:
// those are the starting coins for the stars already earned. They are worked
// out, never stored, so they are given exactly once, also after restores.
//
// Spending: each prize a kid asks for is a record in the `spends` store
//   { id, kid_id, kind: 'prize', item_id, name, emoji, cost,
//     status: 'asked' | 'given' | 'declined' | 'cancelled',
//     created_at, updated_at, decided_at }
// Coins come off only when a grown-up says yes ('given'). A request waiting
// for a grown-up holds its coins, so a kid can't ask for more than they have.
// A later pet (or anything else that costs coins) adds records with its own
// `kind` to the same store, so there is one balance.
// The balance is worked out from the attempts and the spends, never stored:
// a backup restored twice adds each record once (by id), so coins can't double
// and spent coins can't come back (see backup.js for how spends combine).

MG.coins = (() => {
  // Example prizes for a new device. Fixed ids, so two devices' examples are
  // the same records when their backups are combined, and an old updated_at, so
  // any change a grown-up makes wins. Never change these ids.
  const EXAMPLE_TIME = '2027-01-01T00:00:00.000Z';
  const EXAMPLES = [
    ['example-1', '🍪', 'A small treat', 40],
    ['example-2', '📺', '15 minutes of screen time', 50],
    ['example-3', '🌙', 'Stay up 15 minutes later', 80],
    ['example-4', '🍕', 'Pick what’s for dinner', 100],
    ['example-5', '🎬', 'Pick the family movie', 150],
    ['example-6', '📚', 'A new book', 400],
  ].map(([id, emoji, name, cost]) => ({ id, emoji, name, cost, created_at: EXAMPLE_TIME, updated_at: EXAMPLE_TIME, removed_at: null }));

  // Pictures a grown-up can pick for a prize (Unicode 12 or older, no joined emoji).
  const PRIZE_EMOJI = ['🎁', '🍪', '🍦', '🍕', '🍩', '📺', '🎮', '🎬', '📚', '🧸', '🎨', '⚽', '🚲', '🌙', '🎡', '🏊', '🎤', '🛹', '💵', '⭐'];

  const MAX_COST = 9999;

  // Coins for a finished problem. attempt: { mode, tier, stars, steps, first_try_correct }.
  function forAttempt(a) {
    const stars = a.stars || 0;
    if (!stars) return 0;
    const level = Math.max(0, Math.min(2, (a.tier || 1) - 1));
    let fixed = false;
    if (a.mode === 'process') fixed = (a.steps || []).some((s) => s.wrong > 0) && !(a.steps || []).some((s) => s.shown);
    else fixed = !a.first_try_correct;
    return stars + level + (fixed ? 1 : 0);
  }

  // What one saved attempt paid: its `coins`, or 1 per star from before coins.
  const paid = (a) => (a && typeof a.coins === 'number' ? a.coins : (a && a.stars) || 0);

  // A kid's coins. attempts and spends: all of that kid's records.
  function wallet(attempts, spends = []) {
    const earned = attempts.reduce((n, a) => n + paid(a), 0);
    const spent = spends.filter((s) => s.status === 'given').reduce((n, s) => n + (s.cost || 0), 0);
    const held = spends.filter((s) => s.status === 'asked').reduce((n, s) => n + (s.cost || 0), 0);
    const balance = earned - spent;
    return { earned, spent, held, balance, free: balance - held };
  }

  // Can the kid ask for something that costs `cost`? (Coins already asked for are held.)
  const canAsk = (w, cost) => w.free >= cost;
  // Can a grown-up say yes to this request? Its own coins are in `held`.
  const canGive = (w, spend) => w.balance >= spend.cost && spend.status === 'asked';

  // A new request for a prize.
  function ask(kidId, prize, now, id) {
    return { id, kid_id: kidId, kind: 'prize', item_id: prize.id, name: prize.name, emoji: prize.emoji, cost: prize.cost, status: 'asked', created_at: now, updated_at: now, decided_at: null };
  }

  // The same request, decided ('given', 'declined' or 'cancelled').
  const decide = (spend, status, now) => ({ ...spend, status, updated_at: now, decided_at: now });

  // A prize a grown-up typed: { ok, prize } or { ok: false, error }.
  function checkPrize({ name, cost, emoji }) {
    const n = String(name || '').trim();
    const c = Number(cost);
    if (!n) return { ok: false, error: 'Type a name for the prize.' };
    if (!Number.isInteger(c) || c < 1 || c > MAX_COST) return { ok: false, error: `The price is a whole number of coins from 1 to ${MAX_COST}.` };
    return { ok: true, prize: { name: n.slice(0, 40), cost: c, emoji: PRIZE_EMOJI.includes(emoji) ? emoji : PRIZE_EMOJI[0] } };
  }

  return { EXAMPLES, EXAMPLE_TIME, PRIZE_EMOJI, MAX_COST, forAttempt, paid, wallet, canAsk, canGive, ask, decide, checkPrize };
})();
