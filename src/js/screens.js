// screens.js: the screens of the foundation release.
//   who      "Who's playing?" avatar picker, with the hold-to-open gear
//   grade    "Which grade?" a kid picks the grade (band) they want to play
//   kid      a kid's home for the chosen band: sticker book and streak, and the skill map
//   stickers a kid's sticker book (rewards.js)
//   avatar   a kid picks their own avatar (nothing else can be changed there)
//   pin      the parent PIN: choose one the first time, type it after that
//   parent   parent page: players, removed players, backup and restore, this device
//   progress parent page for one kid: this week, and each skill's status and most-missed step
//   kidForm  add or edit a kid
// Each screen is a function that renders into #app and wires its own events.

MG.screens = (() => {
  const { $, $$, esc, render, toast, confirm, avatarHtml } = MG.ui;
  const coinWord = (n) => (n === 1 ? 'coin' : 'coins');
  const HOLD_MS = 3000;

  // ---------------- Who's playing ----------------
  async function who() {
    MG.sound.forKid(null);
    const kids = await MG.storage.listKids();
    const cards = kids.map((k) => `
      <button class="kid-card" data-kid="${esc(k.id)}">
        ${avatarHtml(k.avatar)}
        <span class="name">${esc(k.display_name)}</span>
      </button>`).join('');

    render(`
      <div class="screen">
        <div class="topbar">
          <span style="flex:1"></span>
          ${gearHtml()}
        </div>
        <h1 class="who-title">Who’s playing?</h1>
        ${kids.length ? `<div class="kid-grid">${cards}</div>` : `
          <div class="empty">
            <div class="big" aria-hidden="true">👋</div>
            <h2>No players yet</h2>
            <p class="muted">Grown-ups: press and hold the ⚙️ button for 3 seconds to add players, or to restore a backup.</p>
          </div>`}
        <div class="note prize-note" id="prize-note" hidden></div>
        <div class="note warn save-note" id="save-note" hidden></div>
      </div>`);

    $$('[data-kid]').forEach((b) => {
      b.onclick = () => MG.app.go('grade', { kidId: b.dataset.kid });
    });
    wireGear();
    showSaveNote(kids.length);
    showPrizeNote(kids);
  }

  // Tells grown-ups when a kid has asked for a prize.
  async function showPrizeNote(kids) {
    const ids = new Set(kids.map((k) => k.id));
    const n = (await MG.storage.askedSpends()).filter((s) => ids.has(s.kid_id)).length;
    const el = $('#prize-note');
    if (!n || !el) return;
    el.textContent = `🎁 Grown-ups: ${n === 1 ? 'a prize is' : `${n} prizes are`} waiting for your yes. Hold the ⚙️ for 3 seconds.`;
    el.hidden = false;
  }

  // A note for grown-ups when the saves aren't protected or a backup is due.
  async function showSaveNote(players) {
    if (!players) return;
    await MG.storage.protect();
    const installed = MG.pwa.isStandalone();
    const kind = MG.safety.saveNotice({
      players,
      problems: await MG.storage.countAttempts(),
      persisted: await MG.storage.isPersisted(),
      installed,
      lastBackup: await MG.storage.getMeta('last_backup_at'),
      now: MG.util.nowIso(),
    });
    const el = $('#save-note');
    if (!kind || !el) return;
    const how = 'Hold the ⚙️ for 3 seconds to save a backup.';
    el.textContent = kind === 'backup' ? `Grown-ups: it’s time to back up the kids’ progress. ${how}`
      : installed ? `Grown-ups: the browser could clear the kids’ progress if this device runs out of space. ${how}`
        : `Grown-ups: progress isn’t protected here. Play from the game’s home-screen icon, and never in a private (incognito) tab, which forgets everything when it closes. ${how}`;
    el.hidden = false;
  }

  function gearHtml() {
    return `
      <div class="gear-wrap">
        <button class="gear" id="gear" aria-label="Parent page: press and hold for 3 seconds">
          <span aria-hidden="true">⚙️</span>
          <svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30"></circle></svg>
        </button>
        <span class="gear-hint" id="gear-hint" hidden>Keep holding…</span>
      </div>`;
  }

  // Press and hold for 3 seconds, then the parent PIN. Works with touch, mouse, and Enter or Space.
  function wireGear() {
    const gear = $('#gear');
    const hint = $('#gear-hint');
    let timer = null;
    let opened = false;

    const start = () => {
      if (timer) return;
      opened = false;
      gear.classList.add('holding');
      hint.textContent = 'Keep holding…';
      hint.hidden = false;
      timer = setTimeout(() => {
        timer = null;
        opened = true;
        MG.app.go('pin');
      }, HOLD_MS);
    };
    const stop = () => {
      if (!timer) return;
      clearTimeout(timer);
      timer = null;
      gear.classList.remove('holding');
      hint.textContent = 'Hold for 3 seconds';
      setTimeout(() => { if (!timer) hint.hidden = true; }, 1500);
    };

    gear.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (gear.setPointerCapture) gear.setPointerCapture(e.pointerId);
      start();
    });
    gear.addEventListener('pointerup', stop);
    gear.addEventListener('pointercancel', stop);
    gear.addEventListener('lostpointercapture', stop);
    gear.addEventListener('contextmenu', (e) => e.preventDefault());
    gear.addEventListener('keydown', (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
        e.preventDefault();
        start();
      }
    });
    gear.addEventListener('keyup', (e) => {
      if (e.key === 'Enter' || e.key === ' ') stop();
    });
    gear.addEventListener('blur', stop);
  }

  // ---------------- Which grade? ----------------
  // Each player picks the grade they want to play every time they start, so
  // either kid can try the other band. The last choice is remembered on this
  // device only (meta last_band:<kid id>) and marked "Last time".
  async function grade({ kidId }) {
    const kids = await MG.storage.listKids();
    MG.sound.forKid(kids.find((x) => x.id === kidId));
    const k = kids.find((x) => x.id === kidId);
    if (!k) return MG.app.go('who');
    const last = await MG.storage.getMeta(`last_band:${k.id}`);

    const cards = Object.values(MG.skills.BANDS).map((b) => `
      <button class="grade-card ${b.id === last ? 'last' : ''}" data-band="${b.id}">
        <span class="g-num" aria-hidden="true">${b.grade}</span>
        <span class="g-name">${esc(b.name)}</span>
        <span class="muted small">${esc(b.curriculum)}</span>
        ${b.id === last ? '<span class="badge priority">Last time</span>' : ''}
      </button>`).join('');

    render(`
      <div class="screen">
        <div class="topbar">
          <button class="icon-btn" id="back" aria-label="Back to players">←</button>
          <div class="hello">
            ${avatarHtml(k.avatar, 'sm')}
            <h1>Hi, ${esc(k.display_name)}!</h1>
          </div>
          ${k.settings?.read_aloud ? '<button class="icon-btn" id="speak" aria-label="Read aloud">🔊</button>' : ''}
          ${MG.ui.playersBtn()}
        </div>
        <h2 class="who-title">Which grade do you want to play?</h2>
        <div class="grade-grid">${cards}</div>
      </div>`);

    $('#back').onclick = () => MG.app.go('who');
    const sp = $('#speak');
    if (sp) sp.onclick = () => MG.ui.speak(`Hi ${k.display_name}! Which grade do you want to play?`);
    $$('[data-band]').forEach((b) => {
      b.onclick = async () => {
        await MG.storage.setMeta(`last_band:${k.id}`, b.dataset.band);
        MG.app.go('kid', { kidId: k.id, band: b.dataset.band });
      };
    });
  }

  // ---------------- Kid home ----------------
  async function kid({ kidId, band: bandId }) {
    const kids = await MG.storage.listKids();
    const k = kids.find((x) => x.id === kidId);
    if (!k) return MG.app.go('who');
    MG.sound.forKid(k);
    if (!MG.skills.BANDS[bandId]) return MG.app.go('grade', { kidId });
    const band = MG.skills.BANDS[bandId];
    const skills = MG.skills.forBand(bandId);
    const readAloud = k.settings?.read_aloud;

    const stars = {};
    for (const s of skills.filter((x) => x.status === 'ready')) {
      stars[s.id] = MG.progress.skillSummary(await MG.storage.attemptsFor(k.id, s.id)).stars;
    }
    const tiles = skills.map((s) => (s.status === 'ready' ? `
      <button class="skill ready" data-skill="${esc(s.id)}">
        <span class="s-icon" aria-hidden="true">${s.icon}</span>
        <span class="s-name">${esc(s.name)}</span>
        <span class="s-ch">${esc(s.chapters)}</span>
        <span class="badge ${stars[s.id] ? 'stars-badge' : 'priority'}">${stars[s.id] ? `★ ${stars[s.id]}` : 'Play!'}</span>
      </button>` : `
      <div class="skill planned">
        <span class="s-icon" aria-hidden="true">${s.icon}</span>
        <span class="s-name">${esc(s.name)}</span>
        <span class="s-ch">${esc(s.chapters)}</span>
        <span class="badge">Coming soon</span>
      </div>`)).join('');
    const all = await MG.storage.getAllByKid('attempts', k.id);
    const book = MG.rewards.book(all);
    const st = MG.rewards.streak(all, MG.rewards.dayKey(MG.util.nowIso()));
    const wallet = await MG.storage.walletFor(k.id);
    const draft = await MG.play.draftFor(k.id);
    const unfinished = draft && draft.band === bandId ? draft : null;
    const rewards = `
      <div class="reward-bar">
        <button class="reward" id="stickers">
          <span class="r-icon" aria-hidden="true">${book.count ? book.earned[book.count - 1].emoji : '📒'}</span>
          <span class="r-text"><b>Sticker book</b><span class="muted small">${book.count} ${book.count === 1 ? 'sticker' : 'stickers'}${book.next ? ` · ${book.toNext} ★ to the next` : ' · all collected!'}</span></span>
        </button>
        <button class="reward" id="prizes">
          <span class="r-icon" aria-hidden="true">🪙</span>
          <span class="r-text"><b>${wallet.balance} ${coinWord(wallet.balance)}</b><span class="muted small">Prizes to save up for</span></span>
        </button>
        <div class="reward ${st.todayDone ? 'done' : ''}">
          <span class="r-icon" aria-hidden="true">🔥</span>
          <span class="r-text"><b>${st.days}-day streak</b><span class="muted small">${st.todayDone ? 'Today’s 5 problems done!' : `Today: ${st.todayCount} of ${st.goal} problems`}</span></span>
        </div>
      </div>`;
    const anyReady = skills.some((s) => s.status === 'ready');
    const greeting = anyReady ? 'Pick a game to play.' : 'Your math games are being built. They will show up here soon!';

    render(`
      <div class="screen">
        <div class="topbar">
          <button class="icon-btn" id="back" aria-label="Back to players">←</button>
          <div class="hello">
            <button class="avatar-btn" id="my-avatar" aria-label="Change my picture">${avatarHtml(k.avatar, 'sm')}<span class="pen" aria-hidden="true">🎨</span></button>
            <div>
              <h1>Hi, ${esc(k.display_name)}!</h1>
              <div class="muted">${esc(band.name)}<span class="band-curriculum"> · ${esc(band.curriculum)}</span></div>
            </div>
          </div>
          ${readAloud ? '<button class="icon-btn" id="speak" aria-label="Read aloud">🔊</button>' : ''}
          <button class="btn secondary" id="change-grade">Change grade</button>
          ${MG.ui.playersBtn()}
        </div>
        ${rewards}
        ${unfinished ? `
        <div class="note keep-going">
          <span class="grow">You have a problem to finish: <b>${esc(MG.skills.byId(unfinished.skillId).name)}</b></span>
          <button class="btn" id="keep-going">Keep going ▶</button>
        </div>` : `<div class="note">${greeting}</div>`}
        <div class="skill-grid">${tiles}</div>
      </div>`);

    $('#back').onclick = () => MG.app.go('who');
    $('#change-grade').onclick = () => MG.app.go('grade', { kidId: k.id });
    if (unfinished) $('#keep-going').onclick = () => MG.app.go('play', { kidId: k.id, band: bandId, skillId: unfinished.skillId, mode: unfinished.mode, tier: unfinished.tier });
    $('#my-avatar').onclick = () => MG.app.go('avatar', { kidId: k.id, band: bandId });
    $('#stickers').onclick = () => MG.app.go('stickers', { kidId: k.id, band: bandId });
    $('#prizes').onclick = () => MG.app.go('prizes', { kidId: k.id, band: bandId });
    const sp = $('#speak');
    if (sp) sp.onclick = () => MG.ui.speak(`Hi ${k.display_name}! ${greeting}`);
    $$('[data-skill]').forEach((b) => {
      b.onclick = () => MG.app.go('skill', { kidId: k.id, band: bandId, skillId: b.dataset.skill });
    });
  }

  // ---------------- Pick my picture ----------------
  // Kids change their own avatar here, so nobody needs the parent page for it.
  // Every picture is always here, also ones other players use, so none seems lost.
  async function avatar({ kidId, band }) {
    const kids = await MG.storage.listKids();
    const k = kids.find((x) => x.id === kidId);
    if (!k) return MG.app.go('who');
    MG.sound.forKid(k);
    const cells = MG.avatars.LIST.map((a) => `
      <button class="avatar-opt ${a.id === k.avatar ? 'on' : ''}" data-avatar="${a.id}" style="background:${a.color}" aria-label="${a.id}" aria-pressed="${a.id === k.avatar}">${a.emoji}</button>`).join('');
    render(`
      <div class="screen">
        <div class="topbar">
          <button class="icon-btn" id="back" aria-label="Back to the skill map">←</button>
          <h1>Pick your picture</h1>
          ${MG.ui.playersBtn()}
        </div>
        <div class="note">Your stars and stickers stay the same.</div>
        <div class="panel avatar-pick">${cells}</div>
      </div>`);
    const back = () => MG.app.go('kid', { kidId, band });
    $('#back').onclick = back;
    $$('[data-avatar]').forEach((b) => {
      b.onclick = async () => {
        if (b.dataset.avatar !== k.avatar) await MG.storage.saveKid({ ...k, avatar: b.dataset.avatar });
        back();
      };
    });
  }

  // ---------------- Parent PIN ----------------
  // mode 'enter' types the PIN; 'new' chooses one (typed twice). The first time,
  // and once a forgotten PIN's wait is over, it goes straight to 'new'.
  const PIN_TRIES = 5;
  const PIN_WAIT_MS = 30000;
  let pinMisses = 0;
  let pinWaitUntil = 0;

  async function pin({ change = false } = {}) {
    MG.sound.forKid(null);
    const { PIN_LENGTH, RESET_HOURS } = MG.safety;
    const saved = await MG.storage.getMeta('parent_pin');
    const asked = await MG.storage.getMeta('pin_reset_asked_at');
    let hoursLeft = MG.safety.resetHoursLeft(asked, MG.util.nowIso());
    const mode = change || !MG.safety.validPin(saved) || hoursLeft === 0 ? 'new' : 'enter';
    let typed = '';
    let first = null; // the new PIN, while it is typed a second time
    let msg = '';

    const leave = () => MG.app.go(change ? 'parent' : 'who');

    function draw() {
      const title = mode === 'enter' ? 'Parent PIN' : first ? 'Type it once more' : 'Choose a parent PIN';
      const text = mode === 'enter'
        ? 'Grown-ups only. Type your PIN to open the parent page.'
        : first ? `Type the same ${PIN_LENGTH} numbers again.`
          : `Grown-ups: pick ${PIN_LENGTH} numbers the kids won’t guess. The parent page asks for them from now on, on this device.`;
      const dots = Array.from({ length: PIN_LENGTH }, (_, i) => `<span class="pin-dot ${i < typed.length ? 'on' : ''}"></span>`).join('');
      const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'].map((x) => {
        if (!x) return '<span></span>';
        if (x === 'del') return '<button class="key fn" data-pin="del" aria-label="Delete">⌫</button>';
        return `<button class="key" data-pin="${x}">${x}</button>`;
      }).join('');
      const forgot = mode !== 'enter' ? '' : hoursLeft
        ? `<p class="muted center">You can choose a new PIN in about ${hoursLeft} ${hoursLeft === 1 ? 'hour' : 'hours'}. Typing the old PIN cancels this.</p>`
        : '<div class="actions center"><button class="btn ghost" id="forgot">Forgot the PIN?</button></div>';
      render(`
        <div class="screen">
          <div class="topbar">
            <button class="icon-btn" id="back" aria-label="Back">←</button>
            <h1>${title}</h1>
          </div>
          <section class="panel pin-panel">
            <p class="center">${text}</p>
            <div class="pin-dots" role="img" aria-label="${typed.length} of ${PIN_LENGTH} numbers typed">${dots}</div>
            <p class="pin-msg" role="status">${esc(msg)}</p>
            <div class="keypad">${keys}</div>
            ${forgot}
          </section>
        </div>`);
      $('#back').onclick = leave;
      $$('[data-pin]').forEach((b) => { b.onclick = () => press(b.dataset.pin); });
      const f = $('#forgot');
      if (f) f.onclick = askReset;
    }

    function press(x) {
      if (typed.length >= PIN_LENGTH) return; // the last number is being checked
      msg = '';
      typed = x === 'del' ? typed.slice(0, -1) : typed + x;
      draw();
      if (typed.length === PIN_LENGTH) setTimeout(submit, 120); // let the last dot show
    }

    async function submit() {
      if (MG.app.state.screen !== 'pin') return;
      const value = typed;
      typed = '';
      if (mode === 'enter') {
        const wait = Math.ceil((pinWaitUntil - Date.now()) / 1000);
        if (wait > 0) {
          msg = `Too many tries. Wait ${wait} seconds.`;
          return draw();
        }
        if (value !== saved) {
          pinMisses += 1;
          msg = 'That’s not the PIN.';
          if (pinMisses >= PIN_TRIES) {
            pinMisses = 0;
            pinWaitUntil = Date.now() + PIN_WAIT_MS;
            msg = `Too many tries. Wait ${PIN_WAIT_MS / 1000} seconds.`;
          }
          return draw();
        }
        pinMisses = 0;
        if (asked) await MG.storage.deleteMeta('pin_reset_asked_at');
        return MG.app.go('parent', asked ? { notice: { kind: 'warn', text: `Someone tapped “Forgot the PIN?” on ${MG.util.formatDate(asked)}. Your PIN stays the same.` } } : {});
      }
      if (!first) {
        first = value;
        return draw();
      }
      if (value !== first) {
        first = null;
        msg = 'Those didn’t match. Choose a PIN again.';
        return draw();
      }
      await MG.storage.setMeta('parent_pin', value);
      await MG.storage.deleteMeta('pin_reset_asked_at');
      pinMisses = 0;
      pinWaitUntil = 0;
      MG.app.go('parent', { notice: { kind: 'ok', text: 'Your parent PIN is saved on this device.' } });
    }

    async function askReset() {
      const ok = await confirm({
        title: 'Forgot the PIN?',
        body: `You can choose a new PIN ${RESET_HOURS} hours from now. The wait keeps kids from changing it. The players and their progress stay as they are.`,
        ok: 'Start the wait',
      });
      if (!ok || MG.app.state.screen !== 'pin') return;
      await MG.storage.setMeta('pin_reset_asked_at', MG.util.nowIso());
      MG.app.go('pin');
    }

    const onKey = (e) => {
      if (!$('#modal').hidden) return;
      if (/^[0-9]$/.test(e.key)) press(e.key);
      else if (e.key === 'Backspace') press('del');
      else return;
      e.preventDefault();
    };
    document.addEventListener('keydown', onKey);
    MG.app.onLeave(() => document.removeEventListener('keydown', onKey));
    draw();
  }

  // ---------------- Parent page ----------------
  async function parent({ notice } = {}) {
    MG.sound.forKid(null);
    const kids = await MG.storage.listKids();
    const removed = await MG.storage.listRemovedKids();
    const lastBackup = await MG.storage.getMeta('last_backup_at');
    const deviceName = await MG.storage.getMeta('device_name', '');
    const persisted = await MG.storage.isPersisted();
    const now = MG.util.nowIso();
    const backupDue = kids.length > 0 && MG.safety.backupDue(lastBackup, now);

    const wallets = {};
    for (const k of kids) wallets[k.id] = await MG.storage.walletFor(k.id);
    const prizeList = await MG.storage.listPrizes();
    const asked = (await MG.storage.askedSpends()).filter((s) => wallets[s.kid_id]);
    const kidById = Object.fromEntries(kids.map((k) => [k.id, k]));
    const askedRows = asked.map((s) => {
      const k = kidById[s.kid_id];
      const w = wallets[s.kid_id];
      return `
      <div class="row">
        ${avatarHtml(k.avatar, 'sm')}
        <div class="grow">
          <div class="title">${esc(k.display_name)} asks for ${s.emoji} ${esc(s.name)}</div>
          <div class="muted small">🪙 ${s.cost} ${coinWord(s.cost)} · ${esc(k.display_name)} has ${w.balance} · asked ${esc(MG.util.formatDate(s.created_at))}</div>
        </div>
        <button class="btn" data-give="${esc(s.id)}">Say yes</button>
        <button class="btn secondary" data-decline="${esc(s.id)}">Not now</button>
      </div>`;
    }).join('');
    const prizeRows = prizeList.map((p) => `
      <div class="row">
        <span class="prize-e" aria-hidden="true">${p.emoji}</span>
        <div class="grow"><div class="title">${esc(p.name)}</div><div class="muted small">🪙 ${p.cost} ${coinWord(p.cost)}</div></div>
        <button class="btn secondary" data-prize="${esc(p.id)}">Edit</button>
      </div>`).join('');

    const kidRows = kids.map((k) => `
      <div class="row">
        ${avatarHtml(k.avatar, 'sm')}
        <div class="grow">
          <div class="title">${esc(k.display_name)}</div>
          <div class="muted small">🪙 ${wallets[k.id].balance} ${coinWord(wallets[k.id].balance)} · read-aloud ${k.settings?.read_aloud ? 'on' : 'off'} · sounds ${k.settings?.sound === false ? 'off' : 'on'} · timer ${k.settings?.timer ? 'on' : 'off'}</div>
        </div>
        <button class="btn" data-progress="${esc(k.id)}">Progress</button>
        <button class="btn secondary" data-edit="${esc(k.id)}">Edit</button>
      </div>`).join('');

    const removedRows = removed.map((k) => {
      const days = Math.max(1, MG.safety.daysLeft(k.removed_at, now));
      return `
      <div class="row">
        ${avatarHtml(k.avatar, 'sm')}
        <div class="grow">
          <div class="title">${esc(k.display_name)}</div>
          <div class="muted small">Removed ${esc(MG.util.formatDate(k.removed_at))} · deleted for good in ${days} ${days === 1 ? 'day' : 'days'}</div>
        </div>
        <button class="btn" data-bring-back="${esc(k.id)}">Bring back</button>
      </div>`;
    }).join('');

    let persistText;
    if (persisted === true) persistText = 'Protected: the browser won’t clear the game’s data to free up space.';
    else if (persisted === false) persistText = 'Not protected yet. Installing the game to the home screen usually fixes this. In a private (incognito) tab, everything is lost when it closes.';
    else persistText = 'This browser doesn’t say whether the data is protected.';

    let installHtml = '';
    if (MG.pwa.isStandalone()) {
      installHtml = '<p class="muted">Installed on this device. Always play from the home-screen icon.</p>';
    } else if (MG.pwa.canInstall()) {
      installHtml = '<button class="btn" id="install">Install on this device</button>';
    } else if (MG.pwa.isIos()) {
      installHtml = '<p class="muted">To install: tap Share, then <b>Add to Home Screen</b>. Always play from the home-screen icon, so Safari keeps the saved progress.</p>';
    } else {
      installHtml = '<p class="muted">To install: open the browser menu and choose <b>Install app</b> or <b>Add to Home screen</b>.</p>';
    }

    render(`
      <div class="screen">
        <div class="topbar">
          <h1>Parent page</h1>
          <button class="btn" id="done">Done</button>
        </div>

        ${notice ? `<div class="note ${notice.kind || ''}">${esc(notice.text)}</div>` : ''}

        <section class="panel">
          <h2>Players</h2>
          ${kids.length ? kidRows : '<p class="muted">No players on this device yet.</p>'}
          <div class="actions">
            <button class="btn" id="add">＋ Add a player</button>
            <button class="btn secondary" id="change-pin">Change parent PIN</button>
          </div>
        </section>
        <section class="panel">
          <h2>Coins and prizes</h2>
          ${askedRows ? `<h3>Waiting for your yes</h3>${askedRows}` : ''}
          <p class="muted">Kids earn coins for every problem: 1 coin per star, 1 more at level 2 and 2 more at level 3, and 1 more for putting a mistake right. They ask for a prize on their coins screen; the coins come off when you say yes here.</p>
          <h3>Prizes</h3>
          ${prizeRows || '<p class="muted">No prizes yet.</p>'}
          <div class="actions"><button class="btn" id="add-prize">＋ Add a prize</button></div>
        </section>
        ${removed.length ? `
        <section class="panel">
          <h2>Removed players</h2>
          <p class="muted">Bringing a player back brings back all their progress.</p>
          ${removedRows}
        </section>` : ''}

        <section class="panel">
          <h2>Backup and restore</h2>
          ${backupDue ? `<div class="note warn">${lastBackup ? `The last backup was ${MG.util.daysBetween(lastBackup, now)} days ago.` : 'This device has never been backed up.'} Download a backup so progress isn’t lost if the device is reset or replaced.</div>` : ''}
          <p class="muted">Progress is saved only on this device. A backup file holds every player and all their progress. Restoring adds what this device doesn’t have yet, so you can also use it to combine the tablet’s and the phone’s progress. Nothing is ever counted twice.</p>
          <p><b>Last backup:</b> ${lastBackup ? esc(MG.util.formatDate(lastBackup)) : 'never'}</p>
          <div class="actions">
            ${shareFile('{}', 'test.json') ? '<button class="btn" id="share">Send backup to Drive, email…</button>' : ''}
            <button class="btn ${shareFile('{}', 'test.json') ? 'secondary' : ''}" id="backup">Download backup</button>
            <button class="btn secondary" id="restore">Restore from a file</button>
            <input type="file" id="restore-file" accept=".json,.txt,application/json,text/plain" hidden>
          </div>
        </section>

        <section class="panel">
          <h2>This device</h2>
          <div class="field">
            <label class="label" for="device-name">Device name (goes into backup file names)</label>
            <input class="text-input" id="device-name" maxlength="30" placeholder="For example: tablet" value="${esc(deviceName)}">
          </div>
          <p><b>Saved data:</b> ${persistText}</p>
          ${installHtml}
          <p class="muted small">Works offline: ${MG.pwa.offlineReady() ? 'yes' : (MG.pwa.supported() ? 'not yet (open the game once more while online)' : 'no (needs the web address, not a file)')} · Version ${esc(MG.app.version)}</p>
          <div class="actions">
            <button class="btn secondary" id="update">Check for update</button>
          </div>
        </section>
      </div>`);

    $('#done').onclick = () => MG.app.go('who');
    $('#add').onclick = () => MG.app.go('kidForm', {});
    $('#change-pin').onclick = () => MG.app.go('pin', { change: true });
    $('#add-prize').onclick = () => MG.app.go('prizeForm', {});
    $$('[data-prize]').forEach((b) => { b.onclick = () => MG.app.go('prizeForm', { prizeId: b.dataset.prize }); });
    $$('[data-give]').forEach((b) => {
      b.onclick = async () => {
        const s = await MG.storage.getSpend(b.dataset.give);
        const k = s && kidById[s.kid_id];
        if (!k || s.status !== 'asked') return parent();
        const w = await MG.storage.walletFor(k.id);
        if (!MG.coins.canGive(w, s)) return parent({ notice: { kind: 'warn', text: `${k.display_name} has ${w.balance} coins, not enough for ${s.name} any more.` } });
        await MG.storage.saveSpend(MG.coins.decide(s, 'given', MG.util.nowIso()));
        const left = w.balance - s.cost;
        parent({ notice: { kind: 'ok', text: `${k.display_name} gets ${s.name}. ${left} ${coinWord(left)} left.` } });
      };
    });
    $$('[data-decline]').forEach((b) => {
      b.onclick = async () => {
        const s = await MG.storage.getSpend(b.dataset.decline);
        if (s && s.status === 'asked') await MG.storage.saveSpend(MG.coins.decide(s, 'declined', MG.util.nowIso()));
        parent({ notice: { text: s ? `Said not now to ${s.name}. The coins are free to use again.` : 'That request is gone.' } });
      };
    });
    $$('[data-bring-back]').forEach((b) => {
      b.onclick = async () => {
        const k = await MG.storage.bringBackKid(b.dataset.bringBack);
        MG.app.go('parent', { notice: { kind: 'ok', text: k ? `${k.display_name} is back, with all their progress.` : 'That player is no longer on this device.' } });
      };
    });
    $$('[data-edit]').forEach((b) => { b.onclick = () => MG.app.go('kidForm', { kidId: b.dataset.edit }); });
    $$('[data-progress]').forEach((b) => { b.onclick = () => MG.app.go('progress', { kidId: b.dataset.progress }); });
    $('#backup').onclick = downloadBackup;
    if ($('#share')) $('#share').onclick = shareBackup;
    $('#restore').onclick = () => $('#restore-file').click();
    $('#restore-file').onchange = (e) => restoreFromFile(e.target.files[0]);
    $('#device-name').onchange = async (e) => {
      await MG.storage.setMeta('device_name', e.target.value.trim());
      toast('Device name saved');
    };
    $('#update').onclick = async () => {
      const r = await MG.pwa.checkForUpdate();
      const msg = {
        found: 'A new version is downloading. The game will update when you go back to “Who’s playing?”.',
        current: 'You have the latest version.',
        offline: 'No connection right now. The game still works offline.',
        unavailable: 'Updates need the web address (not a file opened from a folder).',
      }[r];
      toast(msg, 4000);
    };
    const inst = $('#install');
    if (inst) {
      inst.onclick = async () => {
        if (await MG.pwa.promptInstall()) {
          await MG.storage.requestPersistence();
          toast('Installed! Open it from the home screen.');
        }
        parent();
      };
    }
  }

  async function makeBackup() {
    const now = MG.util.nowIso();
    const deviceName = await MG.storage.getMeta('device_name', '');
    const data = await MG.storage.exportAll();
    const file = MG.backup.build(data, {
      schemaVersion: MG.storage.DB_VERSION, deviceName, appVersion: MG.app.version, now,
    });
    return { now, name: MG.backup.fileName(now, deviceName), text: JSON.stringify(file, null, 1) };
  }

  // A File this browser can hand to another app, or null. Some browsers share
  // text files but not .json, so the same backup can go out as .json.txt.
  function shareFile(text, name) {
    if (!navigator.canShare || !navigator.share) return null;
    const tries = [new File([text], name, { type: 'application/json' }), new File([text], `${name}.txt`, { type: 'text/plain' })];
    return tries.find((f) => navigator.canShare({ files: [f] })) || null;
  }

  // Opens the device's share sheet, so the backup leaves the device in one go.
  async function shareBackup() {
    const { now, name, text } = await makeBackup();
    try {
      await navigator.share({ files: [shareFile(text, name)], title: 'Math Game backup' });
    } catch (e) {
      if (e.name !== 'AbortError') toast('Sending didn’t work. Use Download backup instead.', 4000);
      return; // closed without sending: still not backed up
    }
    await MG.storage.setMeta('last_backup_at', now);
    parent({ notice: { kind: 'ok', text: 'Backup sent. Check that it arrived where you sent it.' } });
  }

  async function downloadBackup() {
    const { now, name, text } = await makeBackup();
    const blob = new Blob([text], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    await MG.storage.setMeta('last_backup_at', now);
    parent({ notice: { kind: 'ok', text: `Backup saved as ${a.download}. It is still on this device: copy it to Google Drive or email it to yourself.` } });
  }

  async function restoreFromFile(file) {
    if (!file) return;
    let obj;
    try {
      obj = JSON.parse(await file.text());
    } catch (e) {
      return parent({ notice: { kind: 'err', text: 'That file could not be read. Choose a math game backup file (.json or .json.txt).' } });
    }
    const v = MG.backup.validate(obj, { maxSchemaVersion: MG.storage.DB_VERSION });
    if (!v.ok) return parent({ notice: { kind: 'err', text: v.error } });

    const existing = await MG.storage.exportAll();
    const plan = MG.backup.planMerge(existing, obj.data);
    const c = plan.counts;
    const newKids = c.kids.added;
    const newAttempts = c.attempts.added;
    const changes = Object.values(c).reduce((n, x) => n + x.added + x.updated, 0);
    if (!changes) {
      return parent({ notice: { kind: 'ok', text: 'This device already has everything in that backup. Nothing to add.' } });
    }
    const from = obj.device_name ? ` from “${obj.device_name}”` : '';
    const ok = await confirm({
      title: 'Restore this backup?',
      body: `Backup${from}, made ${MG.util.formatDate(obj.exported_at)}. It adds ${newKids} new player${newKids === 1 ? '' : 's'} and ${newAttempts} played problem${newAttempts === 1 ? '' : 's'}. Nothing on this device is deleted.`,
      ok: 'Restore',
    });
    if (!ok) return parent();
    await MG.storage.applyMerge(plan);
    await MG.storage.requestPersistence();
    parent({ notice: { kind: 'ok', text: `Restored: ${newKids} new player${newKids === 1 ? '' : 's'}, ${newAttempts} played problem${newAttempts === 1 ? '' : 's'}, ${c.kids.updated} player${c.kids.updated === 1 ? '' : 's'} updated.` } });
  }

  // ---------------- Sticker book ----------------
  async function stickers({ kidId, band }) {
    const k = (await MG.storage.listKids()).find((x) => x.id === kidId);
    if (!k) return MG.app.go('who');
    MG.sound.forKid(k);
    const book = MG.rewards.book(await MG.storage.getAllByKid('attempts', k.id));
    const stars = book.stars;
    const pct = Math.round((100 * book.intoNext) / MG.rewards.STARS_PER_STICKER);
    // earned stickers in the order they were earned, then one "?" per sticker to come
    const cells = MG.rewards.STICKERS.map((_, i) => {
      const s = book.earned[i];
      return s
        ? `<div class="sticker got"><span class="st-e" aria-hidden="true">${s.emoji}</span><span class="st-name">${esc(s.name)}</span></div>`
        : `<div class="sticker ${i === book.count ? 'next' : ''}" aria-label="Not collected yet"><span class="st-e" aria-hidden="true">?</span><span class="st-name">${i === book.count ? `${book.toNext} ★ to go` : ''}</span></div>`;
    }).join('');
    render(`
      <div class="screen">
        <div class="topbar">
          <button class="icon-btn" id="back" aria-label="Back to the skill map">←</button>
          <div class="hello">
            ${avatarHtml(k.avatar, 'sm')}
            <div><h1>${esc(k.display_name)}’s stickers</h1><div class="muted">★ ${stars} stars · ${book.count} of ${MG.rewards.STICKERS.length} stickers</div></div>
          </div>
          ${MG.ui.playersBtn()}
        </div>
        <div class="panel sticker-progress">
          ${book.next
            ? `<p><b>${book.toNext} more ${book.toNext === 1 ? 'star' : 'stars'}</b> for the next sticker. Every ${MG.rewards.STARS_PER_STICKER} stars earns one.</p>
               <div class="meter" role="progressbar" aria-valuemin="0" aria-valuemax="${MG.rewards.STARS_PER_STICKER}" aria-valuenow="${book.intoNext}"><span style="width:${pct}%"></span></div>`
            : '<p><b>You collected every sticker!</b></p>'}
        </div>
        <div class="sticker-grid">${cells}</div>
      </div>`);
    $('#back').onclick = () => MG.app.go(band ? 'kid' : 'grade', { kidId: k.id, band });
  }

  // ---------------- Parent page: one kid's progress ----------------
  // Short names for template step ids, for "most missed".
  const STEP_NAMES = {
    model: 'Picking the number bond that fits the story', sign: 'Choosing add or subtract', equation: 'Putting the numbers in the equation boxes',
    answer: 'Working out the answer', whole: 'Finding the whole', related: 'Using the related fact', compare: 'Telling more from less',
    left: 'Working out the side with no box', bars: 'Drawing the bar model', units: 'Counting the units', units_value: 'Finding what the units are worth',
    extras: 'Adding up the extra pieces', one_unit: 'Finding 1 unit', ask: 'Finding what the question asks', rest_units: 'Counting the units left',
    resplit: 'Taking a fraction of the rest (not of the whole)', parts: 'Cutting the rest into equal parts', left_parts: 'Counting the parts left',
    second_parts: 'Counting the second part', used_parts: 'Counting the parts used', one_part: 'Finding 1 part', left_units: 'Counting the units left',
    start: 'Starting from the bigger number', count: 'Counting on or back by 1', which: 'Choosing which number makes 10', need: 'Finding how many more make 10', split: 'Splitting a number into two parts', ten_plus: 'Adding to the 10', enough: 'Checking for enough ones', from_ten: 'Taking away from the 10', put_back: 'Putting the parts back together', ones: 'Taking away from the ones',
    part_or_whole: 'Telling a part from the whole', find_part: 'Finding the missing part', past_ten: 'Counting on past 10',
    zeros: 'Counting the zeros', shift: 'Knowing which way the digits move', tens_result: 'Putting the zeros back', split_tens: 'Splitting a multiple of ten', times_small: 'Multiplying by the small number', div_ten_first: 'Dividing by the ten or hundred first', div_small: 'Dividing by the small number', basic_fact: 'Using the times-table fact', count_zeros: 'Counting all the zeros', cross_zeros: 'Taking zeros off both numbers',
    near: 'Finding a round number close by', how_far: 'Finding how far from the round number', round_op: 'Working with the round number', extra: 'Finding how much too much or too little', fix: 'Making up for the difference',
    common: 'Finding a common denominator', rename: 'Renaming fractions', regroup: 'Regrouping a whole', wholes: 'Working out the whole numbers', fractions: 'Working out the fractions', simplify: 'Writing in simplest form', whole_answer: 'Writing the answer', n_parts: 'Finding the parts', tops: 'Multiplying the tops', bottoms: 'Multiplying the bottoms', how_many_wholes: 'Finding the wholes in a fraction', left_over: 'Finding what is left over', whole_part: 'Multiplying the whole number', frac_part: 'Multiplying the fraction', add_parts: 'Adding the two parts',
    more: 'Telling who has more', bar_pick: 'Picking the bar model that fits the story', ld_start: 'Choosing where to start dividing', ld_divide: 'Finding each digit of the quotient', ld_multiply: 'Multiplying by the divisor', ld_subtract: 'Subtracting', ld_bring_down: 'Bringing down the next digit', ld_answer: 'Writing the quotient and remainder', per_one: 'Pieces in 1 whole', pieces: 'Counting all the pieces', groups: 'Grouping the pieces',
    tens_value: 'Finding what the tens are worth', tens_ones_add: 'Putting tens and ones together', tens_first: 'Writing the tens digit first', tens_digit: 'Finding the tens digit', ones_left: 'Finding the ones',
    which_digit: 'Knowing which digit changes', new_digit: 'Changing the digit', new_number: 'Writing the new number', compare_tens: 'Comparing the tens first', compare_ones: 'Comparing the ones', pick_number: 'Picking the greater or smaller number',
    dec_place: 'Finding the place of a digit', dec_value: 'Writing the value of a digit', round_between: 'Finding the two numbers it is between', next_digit: 'Looking at the next digit', round_way: 'Rounding up or down', rounded: 'Writing the rounded number',
    parts_a: 'Writing the first number in tenths or hundredths', parts_b: 'Writing the second number in tenths or hundredths', whole_calc: 'Working with whole numbers', back_to_decimal: 'Writing the answer as a decimal', dec_result: 'Moving the digits',
    add_ones: 'Working with the ones', put_together: 'Putting tens and ones together', tens_digits: 'Working with the tens', tens_and_ones: 'Splitting into tens and ones', tens_part: 'Adding or taking away the tens first', ones_next: 'Then the ones',
    to_next_ten: 'Going on to the next ten', back_to_ten: 'Going back to the ten', ten_minus: 'Taking away from the ten',
    ratio_order: 'Writing the ratio in the order asked', common_factor: 'Finding the greatest number that goes into both', divide_both: 'Dividing both numbers', times_what: 'Finding what it was multiplied by', same_times: 'Multiplying the other number too',
    rate_op: 'Choosing to multiply or divide', one_rate: 'Finding the amount for 1', one_rate_b: 'Finding the amount for 1 at the second shop', rate_calc: 'Using the rate', times_m: 'Multiplying for more units', how_many: 'Dividing to find how many',
    extra_units: 'Finding the extra units', extra_cost: 'Finding the cost of the extra units', total_cost: 'Adding the first part', total_units: 'Adding the first units', cheaper: 'Comparing the cost for 1',
    scale_100: 'Making the bottom 100', pct_top: 'Changing the top the same way', to_hundredths: 'Counting the hundredths', pct_result: 'Writing the percentage', base_pct: 'Finding 10% or 1% first', pct_times: 'Taking that many lots',
    part_of: 'Writing it as a fraction', sale_price: 'Taking the discount off', pct_left: 'Finding the percentage left', whole_pct: 'Finding 100%',
  };
  const STATUS = { new: ['Not started', ''], learning: ['Learning', 'learning'], solve: ['Quick solve open', 'solve'], mastered: ['Mastered', 'mastered'] };

  async function progress({ kidId }) {
    MG.sound.forKid(null);
    const k = (await MG.storage.listKids()).find((x) => x.id === kidId);
    if (!k) return MG.app.go('parent');
    const all = await MG.storage.getAllByKid('attempts', k.id);
    const now = MG.util.nowIso();
    const wk = MG.rewards.week(all, now);
    const book = MG.rewards.book(all);
    const st = MG.rewards.streak(all, MG.rewards.dayKey(now));
    const wallet = await MG.storage.walletFor(k.id);
    const bands = [];
    for (const band of Object.values(MG.skills.BANDS)) {
      const rows = [];
      for (const s of MG.skills.forBand(band.id).filter((x) => x.status === 'ready')) {
        const at = all.filter((a) => a.skill_id === s.id);
        const sum = MG.progress.skillSummary(at, await MG.storage.getOverride(k.id, s.id), MG.templates[s.id]?.tiers || 3);
        const mm = MG.progress.mostMissed(at);
        const [label, cls] = STATUS[sum.status];
        rows.push(`
          <tr>
            <td><span aria-hidden="true">${s.icon}</span> ${esc(s.name)}</td>
            <td><span class="chip ${cls}">${label}</span></td>
            <td class="num">${sum.played}</td>
            <td class="num">★ ${sum.stars}</td>
            <td class="num">${sum.played ? sum.startTier : '–'}</td>
            <td>${mm ? `${esc(STEP_NAMES[mm.id] || mm.id)} <span class="muted small">(${mm.misses} ${mm.misses === 1 ? 'miss' : 'misses'} in ${mm.attempts} learn ${mm.attempts === 1 ? 'problem' : 'problems'})</span>` : '<span class="muted">–</span>'}</td>
          </tr>`);
      }
      if (rows.length) bands.push(`<section class="panel"><h2>${esc(band.name)}</h2>
        <div class="table-wrap"><table class="progress-table">
          <thead><tr><th>Skill</th><th>Status</th><th class="num">Played</th><th class="num">Stars</th><th class="num">Level</th><th>Most missed step</th></tr></thead>
          <tbody>${rows.join('')}</tbody></table></div></section>`);
    }
    render(`
      <div class="screen">
        <div class="topbar">
          <button class="icon-btn" id="back" aria-label="Back to the parent page">←</button>
          <div class="hello">${avatarHtml(k.avatar, 'sm')}<h1>${esc(k.display_name)}’s progress</h1></div>
        </div>
        <section class="panel">
          <h2>Last 7 days</h2>
          <div class="stat-row">
            <div class="stat"><b>${wk.problems}</b><span>problems</span></div>
            <div class="stat"><b>★ ${wk.stars}</b><span>stars</span></div>
            <div class="stat"><b>${wk.minutes}</b><span>minutes</span></div>
            <div class="stat"><b>🔥 ${st.days}</b><span>streak days</span></div>
            <div class="stat"><b>${book.count}</b><span>stickers</span></div>
            <div class="stat"><b>🪙 ${wallet.balance}</b><span>coins now</span></div>
          </div>
          <p class="muted small">Coins: ${wallet.earned} earned in all, ${wallet.spent} spent on prizes${wallet.held ? `, ${wallet.held} waiting for your yes` : ''}.</p>
          <p class="muted small">Progress on this device only. To see both devices together, restore the other device’s backup here.</p>
        </section>
        ${bands.join('') || '<p class="muted">No problems played yet.</p>'}
      </div>`);
    $('#back').onclick = () => MG.app.go('parent');
  }

  // ---------------- Coins and prizes (kid) ----------------
  // The kid's coins and the prizes a grown-up set. Asking for one holds its
  // coins; they come off when a grown-up says yes on the parent page.
  async function prizes({ kidId, band }) {
    const k = (await MG.storage.listKids()).find((x) => x.id === kidId);
    if (!k) return MG.app.go('who');
    MG.sound.forKid(k);
    const w = await MG.storage.walletFor(k.id);
    const list = await MG.storage.listPrizes();
    const mine = await MG.storage.spendsFor(k.id);
    const waiting = mine.filter((s) => s.status === 'asked');
    const got = mine.filter((s) => s.status === 'given').slice(0, 6);
    const askedFor = new Set(waiting.map((s) => s.item_id));
    const cards = list.map((p) => {
      let foot;
      if (askedFor.has(p.id)) foot = '<span class="chip solve">Asked ✓</span>';
      else if (MG.coins.canAsk(w, p.cost)) foot = `<button class="btn" data-ask="${esc(p.id)}">Ask for it</button>`;
      else {
        const have = Math.max(0, Math.min(p.cost, w.free));
        foot = `<div class="meter" role="progressbar" aria-valuemin="0" aria-valuemax="${p.cost}" aria-valuenow="${have}"><span style="width:${Math.round((100 * have) / p.cost)}%"></span></div>
          <span class="muted small">${p.cost - have} more ${coinWord(p.cost - have)}</span>`;
      }
      return `
        <div class="prize-card ${askedFor.has(p.id) ? 'asked' : ''}">
          <span class="prize-e" aria-hidden="true">${p.emoji}</span>
          <span class="prize-name">${esc(p.name)}</span>
          <span class="prize-cost">🪙 ${p.cost}</span>
          ${foot}
        </div>`;
    }).join('');
    const waitRows = waiting.map((s) => `
      <div class="row">
        <span class="prize-e" aria-hidden="true">${s.emoji}</span>
        <div class="grow"><div class="title">${esc(s.name)}</div><div class="muted small">🪙 ${s.cost} · waiting for a grown-up to say yes</div></div>
        <button class="btn secondary" data-cancel="${esc(s.id)}">Take back</button>
      </div>`).join('');
    render(`
      <div class="screen">
        <div class="topbar">
          <button class="icon-btn" id="back" aria-label="Back to the skill map">←</button>
          <div class="hello">
            ${avatarHtml(k.avatar, 'sm')}
            <div><h1>🪙 ${w.balance} ${coinWord(w.balance)}</h1><div class="muted">${w.held ? `${w.held} saved for prizes you asked for` : 'Harder levels earn more coins.'}</div></div>
          </div>
          ${MG.ui.playersBtn()}
        </div>
        ${waiting.length ? `<section class="panel"><h2>You asked for</h2>${waitRows}</section>` : ''}
        ${list.length ? `<div class="prize-grid">${cards}</div>` : '<div class="note">No prizes yet. Ask a grown-up to add some on the parent page.</div>'}
        ${got.length ? `<section class="panel"><h2>Prizes you got</h2><div class="got-list">${got.map((s) => `<span class="chip">${s.emoji} ${esc(s.name)}</span>`).join(' ')}</div></section>` : ''}
      </div>`);
    const again = () => MG.app.go('prizes', { kidId, band });
    $('#back').onclick = () => MG.app.go(band ? 'kid' : 'grade', { kidId: k.id, band });
    $$('[data-ask]').forEach((b) => {
      b.onclick = async () => {
        const p = list.find((x) => x.id === b.dataset.ask);
        const ok = await confirm({
          title: `Ask for ${p.name}?`,
          body: `It costs ${p.cost} coins. A grown-up says yes on the parent page, and then the coins come off.`,
          ok: 'Ask',
        });
        if (!ok || MG.app.state.screen !== 'prizes') return;
        const now = await MG.storage.walletFor(k.id);
        if (MG.coins.canAsk(now, p.cost)) {
          await MG.storage.saveSpend(MG.coins.ask(k.id, p, MG.util.nowIso(), MG.util.uuid()));
          toast('Asked! A grown-up will say yes soon.', 3000);
        }
        again();
      };
    });
    $$('[data-cancel]').forEach((b) => {
      b.onclick = async () => {
        const s = await MG.storage.getSpend(b.dataset.cancel);
        if (s && s.status === 'asked') await MG.storage.saveSpend(MG.coins.decide(s, 'cancelled', MG.util.nowIso()));
        again();
      };
    });
  }

  // ---------------- Parent page: add or edit a prize ----------------
  async function prizeForm({ prizeId }) {
    MG.sound.forKid(null);
    const existing = prizeId ? (await MG.storage.listPrizes()).find((p) => p.id === prizeId) : null;
    const p = existing || { name: '', cost: 50, emoji: MG.coins.PRIZE_EMOJI[0] };
    const opts = MG.coins.PRIZE_EMOJI.map((e, i) => `
      <input type="radio" name="prize-emoji" id="pe-${i}" value="${e}" ${e === p.emoji ? 'checked' : ''}>
      <label for="pe-${i}" aria-label="Picture ${i + 1}">${e}</label>`).join('');
    render(`
      <div class="screen">
        <div class="topbar">
          <button class="icon-btn" id="cancel" aria-label="Back">←</button>
          <h1>${existing ? 'Edit a prize' : 'Add a prize'}</h1>
        </div>
        <form class="panel" id="prize-form" autocomplete="off">
          <div class="field">
            <label class="label" for="prize-name">Prize</label>
            <input class="text-input" id="prize-name" maxlength="40" required value="${esc(p.name)}" placeholder="For example: a trip to the park">
          </div>
          <div class="field">
            <label class="label" for="prize-cost">Price in coins</label>
            <input class="text-input" id="prize-cost" type="number" inputmode="numeric" min="1" max="${MG.coins.MAX_COST}" step="1" required value="${p.cost}">
            <p class="muted small">A problem earns 1 to 6 coins, so about 10 problems a day make 30 to 40 coins.</p>
          </div>
          <div class="field">
            <span class="label">Picture</span>
            <div class="avatar-pick prize-pick">${opts}</div>
          </div>
          <div class="actions">
            <button type="submit" class="btn">${existing ? 'Save' : 'Add prize'}</button>
            <button type="button" class="btn secondary" id="cancel2">Cancel</button>
            ${existing ? '<button type="button" class="btn danger" id="remove" style="margin-left:auto">Remove prize</button>' : ''}
          </div>
        </form>
      </div>`);
    const back = () => MG.app.go('parent');
    $('#cancel').onclick = back;
    $('#cancel2').onclick = back;
    if (!existing) $('#prize-name').focus();
    $('#prize-form').onsubmit = async (e) => {
      e.preventDefault();
      const c = MG.coins.checkPrize({ name: $('#prize-name').value, cost: $('#prize-cost').value, emoji: ($('input[name="prize-emoji"]:checked') || {}).value });
      if (!c.ok) return toast(c.error, 3000);
      await MG.storage.savePrize({ ...(existing || {}), ...c.prize });
      MG.app.go('parent', { notice: { kind: 'ok', text: `${existing ? 'Saved' : 'Added'} ${c.prize.name}.` } });
    };
    const rm = $('#remove');
    if (rm) {
      rm.onclick = async () => {
        const ok = await confirm({ title: `Remove ${existing.name}?`, body: 'Kids can no longer ask for it. Requests already waiting for your yes stay on the parent page.', ok: 'Remove', danger: true });
        if (!ok) return;
        await MG.storage.removePrize(existing.id);
        MG.app.go('parent', { notice: { text: `Removed ${existing.name}.` } });
      };
    }
  }

  // ---------------- Add or edit a kid ----------------
  async function kidForm({ kidId }) {
    const kids = await MG.storage.listKids();
    const existing = kidId ? kids.find((k) => k.id === kidId) : null;
    const usedAvatars = new Set(kids.filter((k) => k.id !== kidId).map((k) => k.avatar));
    const k = existing || {
      display_name: '',
      avatar: (MG.avatars.LIST.find((a) => !usedAvatars.has(a.id)) || MG.avatars.LIST[0]).id,
      settings: { read_aloud: true, sound: true, timer: false },
    };

    const avatarOpts = MG.avatars.LIST.map((a) => `
      <input type="radio" name="avatar" id="av-${a.id}" value="${a.id}" ${a.id === k.avatar ? 'checked' : ''}>
      <label for="av-${a.id}" style="background:${a.color}" aria-label="${a.id}">${a.emoji}</label>`).join('');

    render(`
      <div class="screen">
        <div class="topbar">
          <button class="icon-btn" id="cancel" aria-label="Back">←</button>
          <h1>${existing ? `Edit ${esc(existing.display_name)}` : 'Add a player'}</h1>
        </div>
        <form class="panel" id="kid-form" autocomplete="off">
          <div class="field">
            <label class="label" for="kid-name">First name or nickname</label>
            <input class="text-input" id="kid-name" maxlength="20" required value="${esc(k.display_name)}" placeholder="Name">
          </div>
          <div class="field">
            <span class="label">Avatar</span>
            <div class="avatar-pick">${avatarOpts}</div>
          </div>
          <div class="field">
            <span class="label">Settings</span>
            <label class="toggle"><input type="checkbox" id="read-aloud" ${k.settings?.read_aloud ? 'checked' : ''}> Read questions aloud</label>
            <label class="toggle"><input type="checkbox" id="sound" ${k.settings?.sound === false ? '' : 'checked'}> Sound effects (button clicks, dings, fanfares)</label>
            <label class="toggle"><input type="checkbox" id="timer" ${k.settings?.timer ? 'checked' : ''}> Show a gentle timer in solve mode</label>
          </div>
          <div class="actions">
            <button type="submit" class="btn">${existing ? 'Save' : 'Add player'}</button>
            <button type="button" class="btn secondary" id="cancel2">Cancel</button>
            ${existing ? '<button type="button" class="btn danger" id="remove" style="margin-left:auto">Remove player</button>' : ''}
          </div>
        </form>
      </div>`);

    const back = () => MG.app.go('parent');
    $('#cancel').onclick = back;
    $('#cancel2').onclick = back;
    if (!existing) $('#kid-name').focus();

    $('#kid-form').onsubmit = async (e) => {
      e.preventDefault();
      const name = $('#kid-name').value.trim();
      if (!name) {
        $('#kid-name').focus();
        return toast('Please type a name');
      }
      const now = MG.util.nowIso();
      // No grade on the player: they choose it each time they play.
      // (band and grade from early test builds are dropped on save.)
      const { band: _band, grade: _grade, ...base } = existing || { id: MG.util.uuid(), created_at: now };
      const rec = {
        ...base,
        display_name: name,
        avatar: $('input[name="avatar"]:checked').value,
        settings: {
          ...(existing?.settings || {}),
          read_aloud: $('#read-aloud').checked,
          sound: $('#sound').checked,
          timer: $('#timer').checked,
        },
      };
      await MG.storage.saveKid(rec);
      if (!existing) await MG.storage.requestPersistence();
      MG.app.go('parent', { notice: { kind: 'ok', text: existing ? `Saved ${name}.` : `Added ${name}.` } });
    };

    const rm = $('#remove');
    if (rm) {
      rm.onclick = async () => {
        const ok = await confirm({
          title: `Remove ${existing.display_name}?`,
          body: `${existing.display_name} disappears from “Who’s playing?”. You can bring them back from the parent page for ${MG.safety.KEEP_DAYS} days. After that, all of their progress on this device is deleted.`,
          ok: 'Remove',
          danger: true,
        });
        if (!ok) return;
        await MG.storage.removeKid(existing.id);
        MG.app.go('parent', { notice: { text: `Removed ${existing.display_name}. You can bring them back for ${MG.safety.KEEP_DAYS} days.` } });
      };
    }
  }

  return { who, grade, kid, avatar, stickers, prizes, prizeForm, pin, parent, progress, kidForm };
})();
