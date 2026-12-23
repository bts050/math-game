// rewards.js: the sticker book, the daily streak and the week's numbers
// (pure, tested in test/rewards.test.js). Nothing here is stored: everything is
// worked out from the saved attempts, so a restored backup brings it all back.
//
// Stickers: every 25 stars (all skills, both grades) earns the next sticker in
//   STICKERS. Never reorder the list or remove a sticker: a kid's book would
//   change. Add new ones at the end.
// Streak: a day counts when the kid finished at least 5 problems that day (on
//   the device's own clock). A missed day pauses the streak; it never resets,
//   so a weekend away is no punishment.

MG.rewards = (() => {
  const STARS_PER_STICKER = 25;
  const DAY_GOAL = 5;

  // The first FIXED stickers are what the kids had earned when the list grew
  // (2026-12-23); they must never move. From here on, add new ones at the end.
  const FIXED = 10;
  const STICKERS = [
    ['🦄', 'Unicorn'], ['🚀', 'Rocket'], ['🌈', 'Rainbow'], ['🦖', 'Dinosaur'], ['🍩', 'Donut'],
    ['🐙', 'Octopus'], ['⚽', 'Football'], ['🎸', 'Guitar'], ['🦋', 'Butterfly'], ['🍕', 'Pizza'],
    ['🐶', 'Puppy'], ['🦏', 'Rhino'], ['🐳', 'Whale'], ['🐩', 'Poodle'], ['🏰', 'Castle'],
    ['🦥', 'Sloth'], ['🌻', 'Sunflower'], ['🐕', 'Dog'], ['🦁', 'Lion'], ['🦦', 'Otter'],
    ['🎨', 'Paint set'], ['🦮', 'Guide dog'], ['🛸', 'Flying saucer'], ['🐘', 'Elephant'], ['🐧', 'Penguin'],
    ['🦴', 'Bone'], ['🍦', 'Ice cream'], ['🦛', 'Hippo'], ['🦜', 'Parrot'], ['🐾', 'Paw prints'],
    ['🎡', 'Ferris wheel'], ['🦔', 'Hedgehog'], ['🐢', 'Turtle'], ['🐰', 'Bunny'], ['🌋', 'Volcano'],
    ['🐱', 'Kitten'], ['🧁', 'Cupcake'], ['🦈', 'Shark'], ['🦊', 'Fox'], ['🦓', 'Zebra'],
    ['🏆', 'Trophy'], ['🐨', 'Koala'], ['🐉', 'Dragon'], ['🦘', 'Kangaroo'], ['🎈', 'Balloon'],
    ['🦙', 'Llama'], ['🦒', 'Giraffe'], ['🐹', 'Hamster'], ['🍉', 'Watermelon'], ['🦀', 'Crab'],
    ['🪐', 'Planet'], ['🐞', 'Ladybug'], ['🐬', 'Dolphin'], ['🧸', 'Teddy bear'], ['🎢', 'Roller coaster'],
    ['🤖', 'Robot'], ['🦉', 'Owl'], ['👽', 'Alien'], ['🌵', 'Cactus'], ['🎮', 'Game controller'],
    ['🐝', 'Bee'], ['🛹', 'Skateboard'], ['🦩', 'Flamingo'], ['🏀', 'Basketball'], ['⛵', 'Sailboat'],
    ['🚂', 'Train'], ['🐼', 'Panda'], ['🚒', 'Fire engine'], ['🌟', 'Star'], ['🍓', 'Strawberry'],
    ['👑', 'Crown'], ['🍪', 'Cookie'], ['🦕', 'Long-neck dinosaur'], ['🌙', 'Moon'], ['🐯', 'Tiger'],
    ['🐸', 'Frog'],
  ].map(([emoji, name]) => ({ emoji, name }));

  const totalStars = (attempts) => attempts.reduce((n, a) => n + (a.stars || 0), 0);

  // The book for a number of stars: stickers earned, the next one, stars to go.
  function stickers(stars) {
    const count = Math.min(STICKERS.length, Math.floor(stars / STARS_PER_STICKER));
    const done = count >= STICKERS.length;
    return {
      earned: STICKERS.slice(0, count),
      count,
      next: done ? null : STICKERS[count],
      toNext: done ? 0 : STARS_PER_STICKER - (stars % STARS_PER_STICKER),
      intoNext: done ? STARS_PER_STICKER : stars % STARS_PER_STICKER,
    };
  }

  // A sticker earned by going from `before` stars to `after`, or null.
  function newSticker(before, after) {
    const a = stickers(before).count;
    const b = stickers(after).count;
    return b > a ? STICKERS[b - 1] : null;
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

  return { STARS_PER_STICKER, DAY_GOAL, STICKERS, FIXED, totalStars, stickers, newSticker, dayKey, streak, week };
})();
