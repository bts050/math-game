// rewards.js: the sticker book, the daily streak and the week's numbers
// (pure, tested in test/rewards.test.js). Nothing here is stored: everything is
// worked out from the saved attempts, so a restored backup brings it all back.
//
// Stickers: every 25 stars (all skills, both grades) earns a sticker; book()
//   works out which, so earned stickers never change (rules at book()).
// Streak: a day counts when the kid finished at least 5 problems that day (on
//   the device's own clock). A missed day pauses the streak; it never resets,
//   so a weekend away is no punishment.

MG.rewards = (() => {
  const STARS_PER_STICKER = 25;
  const DAY_GOAL = 5;

  // Every sticker, in the order new ones are given out. A sticker's name is
  // its id (stored on attempts), so names never change. Add new ones anywhere
  // that isn't already earned: earned stickers never move (see book()).
  const STICKERS = [
    ['🐶', 'Puppy'], ['🦏', 'Rhino'], ['🐩', 'Poodle'], ['🦄', 'Unicorn'], ['🦥', 'Sloth'],
    ['🚀', 'Rocket'], ['🐕', 'Dog'], ['🌈', 'Rainbow'], ['🦦', 'Otter'], ['🦖', 'Dinosaur'],
    ['🦮', 'Guide dog'], ['🍩', 'Donut'], ['🐘', 'Elephant'], ['🐙', 'Octopus'], ['🦴', 'Bone'],
    ['⚽', 'Football'], ['🦛', 'Hippo'], ['🎸', 'Guitar'], ['🐾', 'Paw prints'], ['🦋', 'Butterfly'],
    ['🦔', 'Hedgehog'], ['🍕', 'Pizza'], ['🐰', 'Bunny'], ['🐳', 'Whale'], ['🐱', 'Kitten'],
    ['🏰', 'Castle'], ['🦈', 'Shark'], ['🌻', 'Sunflower'], ['🦓', 'Zebra'], ['🦁', 'Lion'],
    ['🐨', 'Koala'], ['🎨', 'Paint set'], ['🦘', 'Kangaroo'], ['🛸', 'Flying saucer'], ['🦙', 'Llama'],
    ['🐧', 'Penguin'], ['🐹', 'Hamster'], ['🍦', 'Ice cream'], ['🦀', 'Crab'], ['🦜', 'Parrot'],
    ['🐞', 'Ladybug'], ['🎡', 'Ferris wheel'], ['🧸', 'Teddy bear'], ['🐢', 'Turtle'], ['🤖', 'Robot'],
    ['🌋', 'Volcano'], ['👽', 'Alien'], ['🧁', 'Cupcake'], ['🎮', 'Game controller'], ['🦊', 'Fox'],
    ['🛹', 'Skateboard'], ['🏆', 'Trophy'], ['🏀', 'Basketball'], ['🐉', 'Dragon'], ['🚂', 'Train'],
    ['🎈', 'Balloon'], ['🚒', 'Fire engine'], ['🦒', 'Giraffe'], ['🍓', 'Strawberry'], ['🍉', 'Watermelon'],
    ['🍪', 'Cookie'], ['🪐', 'Planet'], ['🦕', 'Long-neck dinosaur'], ['🐬', 'Dolphin'], ['🌙', 'Moon'],
    ['🎢', 'Roller coaster'], ['🐯', 'Tiger'], ['🦉', 'Owl'], ['🐸', 'Frog'], ['🌵', 'Cactus'],
    ['🐝', 'Bee'], ['🦩', 'Flamingo'], ['⛵', 'Sailboat'], ['🐼', 'Panda'], ['🌟', 'Star'],
    ['👑', 'Crown'],
  ].map(([emoji, name]) => ({ emoji, name }));
  const byName = Object.fromEntries(STICKERS.map((s) => [s.name, s]));

  // The first 40 stickers, in the order the game gave them out before
  // 2026-12-23, when stickers were not recorded on attempts. A sticker earned
  // then (on an attempt with no `sticker` field) is the Nth of this list.
  // Never change this list.
  const FIRST_ORDER = [
    'Unicorn', 'Rocket', 'Rainbow', 'Dinosaur', 'Donut', 'Octopus', 'Football', 'Guitar',
    'Butterfly', 'Pizza', 'Whale', 'Castle', 'Sunflower', 'Lion', 'Paint set', 'Flying saucer',
    'Penguin', 'Ice cream', 'Parrot', 'Ferris wheel', 'Turtle', 'Volcano', 'Cupcake', 'Fox',
    'Trophy', 'Dragon', 'Balloon', 'Giraffe', 'Watermelon', 'Planet', 'Dolphin', 'Roller coaster',
    'Owl', 'Cactus', 'Bee', 'Flamingo', 'Sailboat', 'Panda', 'Star', 'Crown',
   
  ].map((n) => byName[n]);

  const totalStars = (attempts) => attempts.reduce((n, a) => n + (a.stars || 0), 0);

  // A kid's sticker book from all their attempts. Walks the attempts in time
  // order; each time the stars pass a multiple of 25, a sticker is earned:
  // - the one recorded on that attempt (`sticker`, written since 2026-12-23),
  // - or, for an attempt from before then (no `sticker` field), the Nth
  //   sticker of FIRST_ORDER, exactly what the game showed at the time,
  // - otherwise, or if that one is already in the book, the first sticker in
  //   STICKERS not yet earned.
  // So a sticker once earned stays, whatever is added later and after any
  // restore. Returns { earned, count, next, toNext, intoNext, stars }.
  function book(attempts) {
    const list = attempts.filter((a) => a && a.stars)
      .sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)) || String(a.id).localeCompare(String(b.id)));
    const earned = [];
    const has = new Set();
    const firstFree = () => STICKERS.find((s) => !has.has(s.name)) || null;
    let stars = 0;
    for (const a of list) {
      stars += a.stars;
      while (earned.length < STICKERS.length && Math.floor(stars / STARS_PER_STICKER) > earned.length) {
        const k = earned.length;
        let s = null;
        if (!('sticker' in a)) s = FIRST_ORDER[k] || null;
        else if (a.sticker) s = byName[a.sticker] || null;
        if (!s || has.has(s.name)) s = firstFree();
        earned.push(s);
        has.add(s.name);
      }
    }
    const count = earned.length;
    const done = count >= STICKERS.length;
    const into = Math.min(STARS_PER_STICKER, stars - count * STARS_PER_STICKER);
    return {
      earned,
      count,
      stars,
      next: done ? null : firstFree(),
      toNext: done ? 0 : STARS_PER_STICKER - into,
      intoNext: done ? STARS_PER_STICKER : into,
    };
  }

  // The sticker a new attempt earns (or null): call before saving it, and
  // store the answer's name on the attempt as `sticker` (null when none).
  function newSticker(before, attempt) {
    const was = book(before).count;
    const now = book([...before, { ...attempt, sticker: null }]);
    return now.count > was ? now.earned[now.count - 1] : null;
  }

  // "2026-12-22" for a time, on the device's clock.
  function dayKey(iso) {
    const d = new Date(iso);
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }

  // attempts: all of one kid's attempts. today: dayKey of now.
  function streak(attempts, today) {
    const perDay = {};
    for (const a of attempts) {
      if (!a.created_at) continue;
      const k = dayKey(a.created_at);
      perDay[k] = (perDay[k] || 0) + 1;
    }
    const days = Object.values(perDay).filter((n) => n >= DAY_GOAL).length;
    const todayCount = perDay[today] || 0;
    return { days, todayCount, todayDone: todayCount >= DAY_GOAL, goal: DAY_GOAL };
  }

  // Problems, stars and minutes in the 7 days up to now.
  function week(attempts, nowIso) {
    const since = new Date(nowIso).getTime() - 7 * 86400000;
    const recent = attempts.filter((a) => a.created_at && new Date(a.created_at).getTime() > since);
    return {
      problems: recent.length,
      stars: totalStars(recent),
      minutes: Math.round(recent.reduce((n, a) => n + (a.duration_ms || 0), 0) / 60000),
    };
  }

  return { STARS_PER_STICKER, DAY_GOAL, STICKERS, FIRST_ORDER, totalStars, book, newSticker, dayKey, streak, week };
})();
