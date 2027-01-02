# Math Game: notes for Claude

A Singapore math practice game for two kids (grade 1 and grade 5, both on Dimensions Math) that teaches the **process** of solving a problem, not just the answer. It is a stand-alone, offline web app: one self-contained HTML file plus a service worker, a manifest and two icons, hosted free on GitHub Pages and installed to the home screen on Android tablets (iPads possibly later), phones and laptops.

The full v1 plan (skills, modes, scoring, build order): https://claude.ai/artifact/SbvisnunE2inVTNmSizceP

## Rules

- **No server, no login, no database service.** No Supabase, no Netlify, no API calls, no analytics, no outside fonts or CDNs. Everything the game needs is inside `dist/index.html` or next to it. Progress lives only on each device (IndexedDB), with backup and restore files.
- **Work locally, on a branch, through a pull request.** Do repo work in the local folder `C:\Users\admin\Documents\math-game` (Windows) and push from there. Never push to `main`: `main` is what goes live on GitHub Pages.
- **No `Co-Authored-By` lines in commits.** Short, plain commit messages. Commit or push only when Benny asks (a request to open a PR counts).
- **Never touch the `apps-hub` repo or folder.** The math game stays out of the app hub.
- **Touch-first design, in this order: tablet, then phone, then laptop.** Tap targets at least 56 px; an on-screen keypad rather than the device keyboard for answers; every drag has a tap equivalent; nothing depends on hover; the page still zooms (never `user-scalable=no`). Laptop gets keyboard support (typing numbers, Enter).
- **Relative paths only.** The game is served from a subpath (`https://bts050.github.io/math-game/`) and also opens from a folder. Use `./file`, never `/file`. `test/build.test.js` fails on an absolute path.
- **No packages.** Build, server and tests are plain Node (built-in modules only). Ask Benny before adding any dependency.
- **Cross-platform.** Benny uses Windows 11 and Linux Mint. Node scripts, not shell scripts; `.gitattributes` keeps LF line endings.
- **Never break saved progress.** Skill ids, avatar ids and stored field names are permanent once shipped. A schema change bumps `DB_VERSION` in `storage.js` with an upgrade step, and the backup format stays readable.

## How the files fit together

```
src/
  index.template.html   page shell; build.js puts the CSS and JS inside it
  styles.css            all styles (tablet layout first, phone in @media (max-width: 600px))
  js/                   plain scripts sharing one global namespace, MG, joined in this order:
    util.js             creates MG; uuid, dates, escapeHtml
    skills.js           grade bands and the 19-skill catalogue (curriculum + chapters per skill)
    avatars.js          avatar list (emoji from Unicode 12 or older, no joined emoji, so they show on Android and Windows; new ones at the end)
    safety.js           rules for bringing removed players back (30 days), the parent PIN and the grown-ups' note about unprotected saves or a due backup (pure, tested in Node)
    coins.js            coins and real-life prizes: what a problem pays, the wallet (earned − given prizes, asked ones held), example prizes (pure, tested in Node)
    storage.js          IndexedDB: stores, kids, sessions, prizes and spends, backup export, merge writes
    backup.js           backup file format, validation, combine rules (pure, tested in Node)
    progress.js         stars, tier moves, solve-mode unlock, mastery, most-missed step (pure, tested in Node)
    rewards.js          sticker book (a sticker every 25 stars), daily streak, the last 7 days (pure, tested in Node)
    variety.js          stops problems repeating: checks each new problem against the kid's last 40 on that skill (pure, tested in Node)
    longdiv.js          draws a long division as written on paper (divisor, dividend, quotient on top, the working underneath) from plain data
    bars.js             bar-model engine: draws bar models (units, extra pieces, shading, re-split pieces, brackets) as SVG from plain data
    pictures.js         question-screen pictures from a problem's `picture` data: story groups, ten frames, people cards, two rows lined up to compare, fraction bars for mixed numbers, number bonds (also draws the bonds in learn steps), a place-value chart, a number line with jumps, base-ten blocks (ten sticks and ones cubes) in a Tens | Ones chart (two of them with + or − between for a sum), decimals lined up at the point in a place-value chart, a ratio as rows of equal boxes, a small table of what a rate story gives, a bar model (a percent bar); things whose colour the story names (fish, balloons, marbles, flowers, sweets) are drawn as shapes ("shape:fish:orange"), since emoji look different on each device
    templates/          one problem template per skill (pure, tested in Node)
      shared.js         the problem format (read its header before writing a template); NAMES, the first names every story uses, and names(n) (never two look-alike names in one problem)
      g1_story.js       Story to equation
      g1_missing.js     Missing numbers and + or −
      g1_bonds.js       Number bonds (is the ? a part or the whole? then put the parts together, or count on from the part to the whole; teen numbers as 10 and ones; bonds that cross 10)
      g1_make10.js      Add: count on and make 10 (count on 1, 2 or 3; make 10 with a number bond; two of three numbers that make 10; make the next ten, 47 + 5)
      g1_from10.js      Subtract: count back and from 10 (count back; enough ones? if not, split off a 10 and take away from it; 52 − 7 too)
      g1_compare.js     Comparing with bars (who has more, pick the bar model, how many more/fewer, find the bigger or smaller number)
      g1_tensones.js    Tens and ones (numbers to 40, then 100: tens and ones make a number, split a number, 1 or 10 more or less, the ones told first, which is greater)
      g1_within100.js   Add and subtract within 100 (tens with tens and ones with ones; split the second number into tens and ones, tens first, then ones; go to the ten first when the ones go past it: 36 + 27, 52 − 27)
      g5_tens.js        Multiply and divide by tens (count the zeros, which way the digits move; split 300 into 3 × 100; take the same zeros off both numbers)
      g5_compensation.js Mental math by compensation (a round number close by, how far from it, work with the round number, then add or subtract to make up; 4768 + 999, 5230 − 98, 49 × 8, 25 × 99)
      g5_decimals.js    Decimals (the value of a digit, rounding; add and subtract, multiply and divide by a 1-digit number, all by writing the decimals as tenths or hundredths; × and ÷ by 10, 100, 1000). Numbers are made from whole counts and divided once, so they are exact
      g5_ratio.js       Ratio (write it in the order asked and divide both numbers by the greatest number that goes into both; equivalent ratios; word problems drawn as units in a bar model, with the total, one amount or the difference given, two or three people)
      g5_rate.js        Rate (the amount for 1 first, then multiply or divide; machines at a steady rate and prices per kg or meter; charges with a first part and each extra unit, forward and backward; which shop is cheaper per kg)
      g5_percentage.js  Percentage (a fraction or decimal as hundredths, so a percentage; 10% or 1% first for a percentage of an amount; an amount as a percentage of another; discounts, forward and back to the price before)
      g5_units.js       Units method (bar model, then the book's "5 units → …, 1 unit → …" scaffold)
      g5_fractions.js   Fraction word problems (draw the units, re-split only the rest, find 1 part; forward and backward; scoops)
      g5_mixed.js       Add and subtract mixed numbers (smallest common denominator, rename, wholes and fractions apart, regroup a whole, simplest form)
      g5_multfrac.js    Multiply fractions (a fraction of a whole number, fraction × fraction, fraction × whole as a mixed number, mixed number × whole)
      g5_longdiv.js     Long division by a 2-digit number (where to start, then divide, multiply, subtract, bring down; quotient and remainder)
    ui.js               render, toast, confirm dialog, banner, read-aloud, the Players button
    sound.js            sound effects made with Web Audio (no sound files): right, wrong, perfect-score fanfare, Quick solve unlock, a click on every button
    glossary.js         math words kids can tap for a picture and meaning (part, whole, number bond, related facts, equation, digit, decimal place, ratio, rate, percent, bar model, unit, the rest, divisor, quotient, remainder, numerator, denominator, mixed number, simplest form)
    scratch.js          scratch pad: squared paper to write on with a finger, stylus or mouse, the step or question kept at its top; lives outside #app so redraws keep the writing
    pwa.js              service worker registration, update banner, install prompt
    screens.js          screens: who's playing, which grade?, kid home (sticker book, coins and streak), pick your picture, sticker book, prizes (kid), add/edit prize, parent PIN, parent page, a kid's progress, add/edit kid
    play.js             skill screen (pick a mode) and the play screen that runs any template
    back.js             the device's Back (Android back swipe): goes one screen back inside the game, asks before leaving a problem
    app.js              screen switching, sittings (sessions), boot. Must be last.
public/                 copied to dist/ as they are
  sw.js                 service worker (its @@VERSION@@ is stamped at build time)
  manifest.webmanifest  home-screen name, colours, icons
  icon-192.png, icon-512.png   drawn by tools/make-icons.ps1 (Windows only, rarely needed)
tools/
  build.js              src/ + public/ → dist/ (one self-contained index.html + companions)
  serve.js              local test server at http://localhost:8080/math-game/
test/                   node:test tests: backup rules, build output, skill catalogue, progress math,
                        math words, question pictures, removed players and the parent PIN, no repeats, story names, fraction word problems, mixed numbers and multiplying fractions (exact fractions), stickers and streaks, the bar engine, and thousands of generated problems per skill and tier
.github/workflows/
  ci.yml                build + tests on every pull request
  pages.yml             build + tests + publish dist/ to GitHub Pages on every merge to main
```

`dist/` is build output and is not committed. To add a source file, add it to `SCRIPTS` in `tools/build.js` in the right place.

**Versions and updates.** `build.js` hashes everything that ships and stamps the hash into `index.html` (`MG.app.version`) and `sw.js`. A changed `sw.js` makes the browser fetch the new version in the background next time the game opens online. `pwa.js` applies it at once if the "Who's playing?" screen is showing, otherwise it shows an "Update" banner, so a kid is never cut off mid-problem.

**Offline.** `sw.js` saves `./`, `index.html`, the manifest and icons in a versioned cache and answers every page request from it. Service workers only run on https or `localhost`; a file opened from a folder still plays, without offline install.

## Grade bands and curriculum

**A player is not tied to a grade.** After tapping their avatar, each kid picks the grade (band) they want to play, every time; the last pick is remembered on that device and marked "Last time". Progress is per skill, and skill ids carry the band (`g1.…`, `g5.…`), so playing both grades keeps both histories apart.

Stored as band + skill + tier so later grades slot in without data changes. Each skill in `skills.js` names its curriculum and chapters, so a future band can map to a different book (the school leaves Dimensions Math at grade 6).

**Grade 1 (`g1`, Dimensions Math 1A and 1B), in unlock order:** Story to equation (priority) · Missing numbers and + or − (priority) · Number bonds · Add: count on and make 10 · Subtract: count back and from 10 · Comparing with bars · Tens and ones · Add and subtract within 100.

**Grade 5 (`g5`, Dimensions Math 5A and 5B):** Multiply and divide by tens · Long division (5A ch. 3, added for problems like 854 ÷ 18) · Mental math by compensation · Units method · Add and subtract mixed numbers · Multiply fractions · Fraction word problems (priority) · Decimals · Ratio · Rate · Percentage.

"Priority" skills target mistakes seen again and again in the kids' workbooks: setting up the equation from a story (grade 1) and fraction-of-the-remainder problems (grade 5). Each skill has 3 tiers. Process mode teaches the method one checked step at a time; solve mode unlocks after 3 three-star process runs. Later: grade 1 grouping/sharing and fractions (v1.1); grade 5 measurement, volume, geometry, graphs (v2); grade 3 band (v2); grades 6–8 wait for the new curriculum.

## How play works

- **Kid flow:** Who's playing → Which grade? → skill map → a skill → **Learn the steps** (process mode) or **Quick solve** (solve mode) → problems one after another. Every kid screen has a **Players** button that goes straight back to Who's playing.
- **Learn the steps:** each problem opens on a question screen: the question large, a picture of it (`problem.picture`, drawn by `pictures.js`, the unknown always a "?") and a **Start the steps** button. Then the template's steps, one at a time, each labelled "Step 2 of 4" with a dot per step; the kid can't move on until the step is right. First wrong try (or the Help button) shows the step's nudge; a second wrong try on the same step shows the step (the right choice glows, or the answer appears faintly) and the kid copies it. Never shows the answer on the first miss. Every check opens a popup ("Yes!" or "Not quite." with the nudge) that the kid taps to clear (Enter, Space or Escape on a laptop); after a right answer the next step comes once the popup is cleared. Sounds: a ding for right, a soft tone for wrong, a fanfare and star burst for 3 stars.
- **End of a problem:** the stars screen has **Next problem** and **Pick another game** (straight back to the skill map).
- **Quick solve:** no question screen; one answer, two tries, with the same popups. Wrong twice replays the learn-mode steps for that exact problem, then a new problem. Unlocks after 3 three-star learn problems on that skill; a gold badge pops up with its own fanfare when it does.
- **Story names:** every template takes its names from `MG.tpl.names(n)` in `shared.js`. Stories never use he/she/his/her, so any name fits any story (`test/names.test.js` checks).
- **No repeats:** `variety.js` rejects a new problem that is the same as, or has the same numbers as, one of the kid's last 40 on that skill (read back from saved attempts, so it holds across sittings), and the same story frame as the last 4. Word-problem templates name their story frame in `data.frame`. A new story frame goes at the end of its list (frame ids are list positions).
- **Stickers and streak** (`rewards.js`): worked out from saved attempts, never stored. Every 25 stars (all skills, both grades) earns a sticker (76 in `STICKERS`, dogs and rhino first). The sticker earned is recorded on that attempt (`sticker`, its name); attempts from before 2026-12-23 have no `sticker` field and count through the old order (`FIRST_ORDER`), so a sticker once earned never changes, after restores too. New stickers can go anywhere in `STICKERS`; never rename one or change `FIRST_ORDER`. A day with at least 5 finished problems counts toward the streak; missed days pause it and never reset it. The kid home shows both; finishing a problem can pop up "Quick solve unlocked!", "New sticker!" and "N-day streak!" badges, one after another.
- **Coins and prizes** (`coins.js`): every finished problem pays coins, stored on its attempt as `coins`: 1 per star, +1 at level 2, +2 at level 3, +1 for a mistake put right (learn mode: a wrong try with nothing shown; Quick solve: right on the second try). Attempts from before coins (no `coins` field) count 1 coin per star: the starting coins, worked out, so never given twice. The grown-up sets prizes and prices on the parent page (6 examples with fixed ids to start). A kid asks for a prize on their coins screen (a `spends` record, status 'asked', which holds the coins); the grown-up says yes or not now on the parent page (behind the PIN), and only a yes ('given') takes the coins off. The balance is worked out, never stored. A later pet spends from the same store with its own `kind`. Backups carry prizes and spends; a 'given' request never goes back (rules in `backup.js`).
- **Scratch pad:** a ✏️ Scratch pad button sits in the bottom corner of every play screen (both modes, question screen too); on a phone it sits in the question card under 🔊 instead, so it never covers the keypad. It opens squared paper. At the top is the learn step the kid is on (its label, prompt, equation as filled so far, and the nudge if showing), with a button to switch to the whole problem; where there is no step (question screen, Quick solve, the end) it shows the problem. Tools: pencil and two pens, eraser, undo, clear (undo brings it back). The writing stays while the pad is closed and reopened and is wiped for each new problem; it is never saved. Once a stylus touches the paper, finger touches are ignored (a resting hand). Keys typed while it is open do not reach the answer; Escape closes it.
- **Back swipe** (`back.js`): goes one screen back, like the ← button, instead of leaving the game; part-way through a problem it asks "Stop playing?" first. On iPhone and iPad the game reads the swipe itself, because iOS would cover the screen with a picture of the previous one for up to 3 seconds. A new screen needs a `#back`, `#cancel` or `#done` button for this to work.
- **Unfinished problem** (draft, in `play.js`): once a kid has started a problem it is saved after every tap. It comes back through **Keep going** on the kid home, or by opening the same skill and mode, also after the game was closed. One per kid; finishing the problem drops it in the same transaction that saves the attempt. A draft from another template `VERSION` is ignored.
- **Protecting saves:** the game asks the browser for persistent storage every time it opens. "Who's playing?" shows grown-ups a note when that is refused (always the case in a private tab) or a backup is over 14 days old. The parent page can send the backup through the device's share sheet (`navigator.share`), as well as download it.
- **Star count while playing** is the kid's total for that skill, not just this sitting, so it never seems to drop to 0.
- **Pick your picture:** a kid taps their own avatar on the kid home to change it (every picture is offered, also ones other players use), so nobody needs the parent page for that.
- **Parent PIN** (`safety.js`): holding the gear for 3 seconds opens the PIN screen, then the parent page. The first time, it asks for a new 4-digit PIN. 5 wrong tries mean a 30-second wait. **Forgot the PIN?** lets a new one be chosen 24 hours later; typing the right PIN cancels that and tells the parent. The PIN is kept in meta as plain digits, per device: it keeps kids out, it is not strong security.
- **Removing a player** only hides them (`removed_at` on the kid). The parent page lists removed players with **Bring back** for 30 days; after that `purgeRemoved()` deletes them for good when the game opens. Always use `listKids()` (never raw `kids`) for the players on screen.
- **Sound switch:** each kid has `settings.sound` (on unless false), set on the add/edit player form; screens call `MG.sound.forKid(kid)` (or `null` on shared screens, which keep sound on).
- **Parent page → Progress** (per kid): the last 7 days (problems, stars, minutes, streak, stickers) and, per ready skill, status (not started, learning, Quick solve open, mastered: 8 of the last 10 Quick solves right first try at the top level), stars, level and the learn step missed most (`STEP_NAMES` in `screens.js` names the step ids).
- **Stars, tiers, unlocks:** all in `progress.js` (rules at its top). Tier moves happen inside a sitting; `next_tier` on the last attempt is where the kid starts next time.
- **Fractions** are written "5/9" in template data, mixed numbers "2 3/4" (one equation token); a part word after a box ("□ twelfths") means that many twelfths. The shared helpers in `shared.js` (gcd, lcm, denWord, mixed, sayFractions) build and read them; `MG.util.fractions` draws them stacked in stories, prompts, popups, equations and pictures, and templates read them aloud as words ("5 ninths").
- **Long division:** the work area is one drawing (`work.ld`, drawn by `longdiv.js`) that each step replaces, starting from `problem.startWork` (the bare layout). Its words (divisor, quotient, remainder) are glossary words. Quick solve picks the answer from four ("47 R 8" and three slips).
- Templates only produce data; `play.js` draws any template. Step kinds: `choice` (buttons, number bonds or bar models), `tiles` (tap numbers into equation boxes), `number` (on-screen keypad; typing digits and Enter also work on a laptop; `maxDigits` allows longer answers; `decimal: true` adds a decimal point key), `bars` (build a bar model by tapping + and − for units, and for extra pieces when the problem has them; Help twice shows the model faintly to copy).
- **Math words:** words from `glossary.js` in step prompts and hints get a dotted underline; tapping one opens a card with a picture, a one-line meaning and 🔊. The first time a kid meets a word in a learn step the card opens by itself as "New word!" (once per kid per device, kept in meta `seen_terms:<kid id>`). Quick solve never opens it by itself.

### Adding a skill

1. Write `src/js/templates/<band>_<name>.js` following the format in `templates/shared.js`, with 3 tiers and a nudge on every step. Use the glossary words (whole, part, number bond, related fact, equation, bar model, unit, the rest) in step prompts so kids can tap them; add a new word with `MG.glossary.add` when a skill needs one. Give every problem a `picture` for the question screen (kinds at the top of `pictures.js`). Register it as `MG.templates['<skill id>']`.
2. Add the file to `SCRIPTS` in `tools/build.js` (after `templates/shared.js`).
3. Set the skill's `status: 'ready'` in `skills.js`.
4. Add it to `test/templates.test.js`: generate thousands per tier and check ranges, that every equation holds, and that the steps agree with the answer.
5. Bump the template's `VERSION` whenever its problems change meaning (it is stored with each attempt).

## Stored data (IndexedDB `math-game`, schema 2)

| Store | Key | Fields |
| --- | --- | --- |
| kids | id | display_name, avatar, settings {read_aloud, sound, timer}, created_at, updated_at, removed_at (set while a removed player can still be brought back; missing or null otherwise) (no grade: chosen each time they play) |
| sessions | id | kid_id, band, started_at, ended_at |
| attempts | id | kid_id, session_id, skill_id, tier, next_tier (tier after this problem's move; where the kid starts next time), mode (process/solve), problem (the whole generated problem, so it can be replayed), steps [{id, wrong, nudges, shown}], setup_correct, first_try_correct, hints_used, stars, duration_ms, template_version (skill@version), sticker (name of the sticker this problem earned, or null; missing on attempts saved before 2026-12-23), coins (what it paid; missing on attempts saved before 2027-01-02, which count 1 per star), created_at |
| skill_overrides | [kid_id, skill_id] | unlocked, start_tier, updated_at |
| prizes (schema 2) | id | name, emoji, cost, created_at, updated_at, removed_at (examples have ids example-1 … example-6) |
| spends (schema 2) | id | kid_id, kind ('prize'), item_id, name, emoji, cost, status (asked, given, declined, cancelled), created_at, updated_at, decided_at |
| meta | key | device_name, last_backup_at, last_band:<kid id>, seen_terms:<kid id>, parent_pin, pin_reset_asked_at, draft:<kid id> (not in backups) |

Ids are random UUIDs made on the device. Restore combines by id and never deletes or removes a player; it brings back a removed one if the backup has them (rules at the top of `backup.js`).

## Build, test and preview

Needs Node.js 22 or later (installed on Benny's Windows PC; on Mint use the NodeSource or distro package).

```
node tools/build.js          # make dist/
node --test test/*.test.js   # unit tests (or: npm test)
node tools/serve.js          # build, then serve at http://localhost:8080/math-game/
```

The local server serves the game under `/math-game/`, like GitHub Pages, and redirects `/` there.

### Testing offline mode (on the PC)

1. `node tools/serve.js`, then open http://localhost:8080/math-game/ in Chrome or Edge.
2. DevTools (F12) → Application → Service workers: `sw.js` is "activated and running". Cache storage shows `math-game-<version>` with 5 files.
3. Network tab → set throttling to **Offline** (or stop the server), then reload. The game must still open, with its players.
4. Device sizes: DevTools device toolbar (Ctrl+Shift+M), check a tablet (820×1180 portrait and 1180×820 landscape), a phone (390×844), then a laptop width.
5. Updates: change a source file, stop and restart the server (it rebuilds), go back online and reload. On "Who's playing?" it switches to the new version by itself; on a kid's screen an "Update" banner appears.
6. To start fresh: Application → Storage → "Clear site data".

Note: the Claude desktop app's built-in browser pane does not run service workers, so offline checks need real Chrome or Edge (headless Edge over the DevTools protocol works for automated checks).

### Testing on the real tablet over home Wi-Fi

`serve.js` prints a "Over Wi-Fi" address like `http://192.168.1.20:8080/math-game/`. Windows may ask to allow Node through the firewall the first time: allow it on private networks. The tablet must be on the same Wi-Fi.

The game plays there straight away, but browsers only allow offline mode and Install on https or localhost. To test those on the Android tablet before GitHub Pages is live: in Chrome on the tablet open `chrome://flags`, search for **Insecure origins treated as secure**, enter the Wi-Fi address (for example `http://192.168.1.20:8080`), enable it and relaunch Chrome. Turn it off again afterwards. Once GitHub Pages is on, test installs on the real https address instead.

## Publishing (GitHub Pages)

One-time setup after the first merge: repo **Settings → Pages → Build and deployment → Source: GitHub Actions**. Then every merge to `main` runs `pages.yml`, and the game is at https://bts050.github.io/math-game/. Until Pages is set up, `pages.yml` fails at its Pages steps; that is expected and harmless. A bad release is fixed by reverting the merge; saved progress on the devices is not touched.

## Installing on the kids' devices

- Android (Chrome): open the address → **Install app** (or menu → Add to Home screen). The parent page also has an Install button when Chrome offers it.
- iPad / iPhone (Safari): Share → **Add to Home Screen**. Always play from the icon: plain Safari can clear saved data after 7 days without use.
- Laptop (Chrome or Edge): install icon in the address bar, or bookmark.
- New device: install, then Download backup on the old one and Restore on the new one.
