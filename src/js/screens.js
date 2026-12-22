// screens.js: the screens of the foundation release.
//   who      "Who's playing?" avatar picker, with the hold-to-open gear
//   grade    "Which grade?" a kid picks the grade (band) they want to play
//   kid      a kid's home for the chosen band: its skill map (skills arrive in later PRs)
//   parent   parent page: players, backup and restore, this device
//   kidForm  add or edit a kid
// Each screen is a function that renders into #app and wires its own events.

MG.screens = (() => {
  const { $, $$, esc, render, toast, confirm, avatarHtml } = MG.ui;
  const HOLD_MS = 3000;
  const BACKUP_REMINDER_DAYS = 14;

  // ---------------- Who's playing ----------------
  async function who() {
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
            <p class="muted">Grown-ups: press and hold the ⚙️ button for 3 seconds to add players.</p>
          </div>`}
      </div>`);

    $$('[data-kid]').forEach((b) => {
      b.onclick = () => MG.app.go('grade', { kidId: b.dataset.kid });
    });
    wireGear();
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

  // Press and hold for 3 seconds: a speed bump to keep a 6-year-old out of the
  // settings, not security. Works with touch, mouse, and Enter or Space.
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
        MG.app.go('parent');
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
    const anyReady = skills.some((s) => s.status === 'ready');
    const greeting = anyReady ? 'Pick a game to play.' : 'Your math games are being built. They will show up here soon!';

    render(`
      <div class="screen">
        <div class="topbar">
          <button class="icon-btn" id="back" aria-label="Back to players">←</button>
          <div class="hello">
            ${avatarHtml(k.avatar, 'sm')}
            <div>
              <h1>Hi, ${esc(k.display_name)}!</h1>
              <div class="muted">${esc(band.name)}<span class="band-curriculum"> · ${esc(band.curriculum)}</span></div>
            </div>
          </div>
          ${readAloud ? '<button class="icon-btn" id="speak" aria-label="Read aloud">🔊</button>' : ''}
          <button class="btn secondary" id="change-grade">Change grade</button>
          ${MG.ui.playersBtn()}
        </div>
        <div class="note">${greeting}</div>
        <div class="skill-grid">${tiles}</div>
      </div>`);

    $('#back').onclick = () => MG.app.go('who');
    $('#change-grade').onclick = () => MG.app.go('grade', { kidId: k.id });
    const sp = $('#speak');
    if (sp) sp.onclick = () => MG.ui.speak(`Hi ${k.display_name}! ${greeting}`);
    $$('[data-skill]').forEach((b) => {
      b.onclick = () => MG.app.go('skill', { kidId: k.id, band: bandId, skillId: b.dataset.skill });
    });
  }

  // ---------------- Parent page ----------------
  async function parent({ notice } = {}) {
    const kids = await MG.storage.listKids();
    const lastBackup = await MG.storage.getMeta('last_backup_at');
    const deviceName = await MG.storage.getMeta('device_name', '');
    const persisted = await MG.storage.isPersisted();
    const now = MG.util.nowIso();
    const backupDue = kids.length > 0 && (!lastBackup || MG.util.daysBetween(lastBackup, now) > BACKUP_REMINDER_DAYS);

    const kidRows = kids.map((k) => `
      <div class="row">
        ${avatarHtml(k.avatar, 'sm')}
        <div class="grow">
          <div class="title">${esc(k.display_name)}</div>
          <div class="muted small">Read-aloud ${k.settings?.read_aloud ? 'on' : 'off'} · timer ${k.settings?.timer ? 'on' : 'off'}</div>
        </div>
        <button class="btn secondary" data-edit="${esc(k.id)}">Edit</button>
      </div>`).join('');

    let persistText;
    if (persisted === true) persistText = 'Protected: the browser won’t clear the game’s data to free up space.';
    else if (persisted === false) persistText = 'Not protected yet. Installing the game to the home screen usually fixes this.';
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
          <div class="actions"><button class="btn" id="add">＋ Add a player</button></div>
        </section>

        <section class="panel">
          <h2>Backup and restore</h2>
          ${backupDue ? `<div class="note warn">${lastBackup ? `The last backup was ${MG.util.daysBetween(lastBackup, now)} days ago.` : 'This device has never been backed up.'} Download a backup so progress isn’t lost if the device is reset or replaced.</div>` : ''}
          <p class="muted">Progress is saved only on this device. A backup file holds every player and all their progress. Restoring adds what this device doesn’t have yet, so you can also use it to combine the tablet’s and the phone’s progress. Nothing is ever counted twice.</p>
          <p><b>Last backup:</b> ${lastBackup ? esc(MG.util.formatDate(lastBackup)) : 'never'}</p>
          <div class="actions">
            <button class="btn" id="backup">Download backup</button>
            <button class="btn secondary" id="restore">Restore from a file</button>
            <input type="file" id="restore-file" accept=".json,application/json" hidden>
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
    $$('[data-edit]').forEach((b) => { b.onclick = () => MG.app.go('kidForm', { kidId: b.dataset.edit }); });
    $('#backup').onclick = downloadBackup;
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

  async function downloadBackup() {
    const now = MG.util.nowIso();
    const deviceName = await MG.storage.getMeta('device_name', '');
    const data = await MG.storage.exportAll();
    const file = MG.backup.build(data, {
      schemaVersion: MG.storage.DB_VERSION, deviceName, appVersion: MG.app.version, now,
    });
    const blob = new Blob([JSON.stringify(file, null, 1)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = MG.backup.fileName(now, deviceName);
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    await MG.storage.setMeta('last_backup_at', now);
    parent({ notice: { kind: 'ok', text: `Backup saved as ${a.download}. Keep it somewhere safe, like Google Drive or email to yourself.` } });
  }

  async function restoreFromFile(file) {
    if (!file) return;
    let obj;
    try {
      obj = JSON.parse(await file.text());
    } catch (e) {
      return parent({ notice: { kind: 'err', text: 'That file could not be read. Choose a math game backup file (.json).' } });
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

  // ---------------- Add or edit a kid ----------------
  async function kidForm({ kidId }) {
    const kids = await MG.storage.listKids();
    const existing = kidId ? kids.find((k) => k.id === kidId) : null;
    const usedAvatars = new Set(kids.filter((k) => k.id !== kidId).map((k) => k.avatar));
    const k = existing || {
      display_name: '',
      avatar: (MG.avatars.LIST.find((a) => !usedAvatars.has(a.id)) || MG.avatars.LIST[0]).id,
      settings: { read_aloud: true, timer: false },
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
          body: `This deletes ${existing.display_name} and all of their progress on this device. It can’t be undone, unless you restore a backup file.`,
          ok: 'Remove',
          danger: true,
        });
        if (!ok) return;
        await MG.storage.deleteKid(existing.id);
        MG.app.go('parent', { notice: { text: `Removed ${existing.display_name}.` } });
      };
    }
  }

  return { who, grade, kid, parent, kidForm };
})();
