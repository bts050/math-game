// play.js: the skill screen (pick a mode) and the play screen that runs any
// skill template in learn (process) mode or quick solve mode.
//
// Layout, tablet first: the problem on top, the work area (number bonds and
// equations built so far) in the middle, the current step with its buttons or
// keypad at the bottom.
//
// Learn mode starts each problem on a question screen: the question large, with
// a picture of it (pictures.js), and a Start button. Then one checked step at a
// time, each labelled "Step 2 of 4". Every check opens a popup (right or not
// quite) that the kid taps to clear. A wrong try shows a nudge, never the
// answer; a second wrong try on the same step shows the step (the right choice
// glows, or the answer appears faintly in the box) and the kid copies it in.
// Quick solve: one answer, two tries; wrong twice replays the worked steps for
// that exact problem, then a new problem.

(() => {
  const { $, $$, esc, render, toast, avatarHtml } = MG.ui;
  const frac = (html) => MG.util.fractions(html); // "5/9" drawn stacked
  const words = (text) => frac(MG.glossary.markup(text)); // escaped, with tappable math words
  const MODE_NAMES = { process: 'Learn the steps', solve: 'Quick solve' };
  const PRAISE = ['Yes!', 'Great!', 'Nice work!', 'That’s it!', 'Super!'];
  const RIGHT_ICONS = ['🎉', '⭐', '👍', '🙌', '✨'];

  // ---------------- drawing helpers ----------------

  // A choice label: '□' (the box) is drawn as a box, not a tiny glyph.
  // A choice button's face: a number bond, a bar model or a label.
  const optionHtml = (o) => (o.bond ? bondSvg(o.bond) : o.bars ? MG.bars.svg(o.bars, { small: true }) : labelHtml(o.label));
  const labelHtml = (label) => (label === '□' ? '<span class="eq-box mini" aria-label="the box"></span>' : frac(esc(label)));

  // A number bond: whole on top, two parts below. '□' draws an empty box.
  function bondSvg(bond, { small = false } = {}) {
    const circle = (cx, cy, v) => `
      <circle cx="${cx}" cy="${cy}" r="30" class="${v === '?' || v === '□' ? 'unknown' : ''}"></circle>
      ${v === '□'
        ? `<rect x="${cx - 13}" y="${cy - 13}" width="26" height="26" rx="4" class="box-mark"></rect>`
        : `<text x="${cx}" y="${cy}" dy="0.36em" text-anchor="middle" class="${v === '?' ? 'q' : ''}">${esc(v)}</text>`}`;
    return `
      <svg class="bond ${small ? 'small' : ''}" viewBox="0 0 200 150" role="img"
        aria-label="Number bond: whole ${esc(bond.whole)}, parts ${esc(bond.parts[0])} and ${esc(bond.parts[1])}">
        <line x1="100" y1="40" x2="50" y2="112"></line>
        <line x1="100" y1="40" x2="150" y2="112"></line>
        ${circle(100, 36, bond.whole)}
        ${circle(50, 114, bond.parts[0])}
        ${circle(150, 114, bond.parts[1])}
      </svg>`;
  }

  // An equation. `fills` replaces the '□' boxes in order; `active` is the
  // index of the box being filled; `ghost` shows a faint answer in a box.
  function eqHtml(eq, { fills = [], active = -1, ghost = null } = {}) {
    let box = 0;
    return `<div class="eq" aria-label="${esc(eq.join(' '))}">${eq.map((t) => {
      if (t === '□') {
        const i = box++;
        const v = fills[i];
        const filled = v !== undefined && v !== null && v !== '';
        const g = !filled && ghost !== null && i === Math.max(active, 0) ? `<span class="ghost">${esc(ghost)}</span>` : '';
        return `<button type="button" class="eq-box ${i === active ? 'active' : ''} ${filled ? 'filled' : ''}" data-slot="${i}" ${filled ? '' : 'tabindex="-1"'}>${filled ? esc(v) : g}</button>`;
      }
      if (t === '?') return '<span class="eq-box q">?</span>';
      if (typeof t === 'number') return `<span class="eq-n">${t}</span>`;
      if (/^(\d+ )?\d+\/\d+$/.test(t)) return `<span class="eq-n">${frac(t)}</span>`; // 5/9, or a mixed number 2 3/4
      if (/[a-z]/i.test(t)) return `<span class="eq-word">${esc(t)}</span>`;
      return `<span class="eq-op">${esc(t)}</span>`;
    }).join('')}</div>`;
  }

  function starsHtml(n, max = 3) {
    return `<span class="stars" aria-label="${n} of ${max} stars">${'★'.repeat(n)}<span class="off">${'★'.repeat(max - n)}</span></span>`;
  }

  // ---------------- skill screen: pick a mode ----------------

  async function skill({ kidId, band, skillId }) {
    const kid = (await MG.storage.listKids()).find((k) => k.id === kidId);
    MG.sound.forKid(kid);
    const s = MG.skills.byId(skillId);
    if (!kid || !s) return MG.app.go('who');
    const sum = MG.progress.skillSummary(await MG.storage.attemptsFor(kidId, skillId), await MG.storage.getOverride(kidId, skillId));
    const dots = Array.from({ length: MG.progress.SOLVE_UNLOCK }, (_, i) => `<span class="dot ${i < sum.perfectLearn ? 'on' : ''}"></span>`).join('');

    render(`
      <div class="screen">
        <div class="topbar">
          <button class="icon-btn" id="back" aria-label="Back to skills">←</button>
          <div class="hello">
            ${avatarHtml(kid.avatar, 'sm')}
            <div>
              <h1>${esc(s.icon)} ${esc(s.name)}</h1>
              <div class="muted">${starsHtml(1, 1)} ${sum.stars} stars · level ${sum.startTier} of 3</div>
            </div>
          </div>
          ${MG.ui.playersBtn()}
        </div>
        <div class="mode-grid">
          <button class="mode-card" data-mode="process">
            <span class="m-icon" aria-hidden="true">🪜</span>
            <span class="m-name">${MODE_NAMES.process}</span>
            <span class="muted">One step at a time, with help.</span>
          </button>
          <button class="mode-card ${sum.solveUnlocked ? '' : 'locked'}" data-mode="solve" ${sum.solveUnlocked ? '' : 'aria-disabled="true"'}>
            <span class="m-icon" aria-hidden="true">${sum.solveUnlocked ? '⚡' : '🔒'}</span>
            <span class="m-name">${MODE_NAMES.solve}</span>
            ${sum.solveUnlocked
              ? '<span class="muted">Just the answer. Two tries.</span>'
              : `<span class="muted">Get ${sum.toUnlock} more perfect ${sum.toUnlock === 1 ? 'game' : 'games'} (3 stars) in Learn the steps to open this.</span><span class="dots">${dots}</span>`}
          </button>
        </div>
      </div>`);

    $('#back').onclick = () => MG.app.go('kid', { kidId, band });
    $$('[data-mode]').forEach((b) => {
      b.onclick = () => {
        if (b.dataset.mode === 'solve' && !sum.solveUnlocked) {
          toast(`Get ${sum.toUnlock} more 3-star ${sum.toUnlock === 1 ? 'game' : 'games'} in Learn the steps first.`);
          return;
        }
        MG.app.go('play', { kidId, band, skillId, mode: b.dataset.mode, tier: sum.startTier });
      };
    });
  }

  // ---------------- play screen ----------------

  let P = null; // the sitting's play state

  // ---------- the unfinished problem (draft) ----------
  // Once a kid has done something in a problem, it is saved after every tap (meta
  // draft:<kid id>, one per kid, this device only). If they leave, or the game is
  // closed, it comes back where it was: "Keep going" on their home, or by opening
  // the same skill and mode. Finishing the problem drops it (storage.saveAttempt).
  const DRAFT_KEYS = ['band', 'skillId', 'mode', 'tier', 'right', 'miss', 'problem', 'phase', 'stepIndex', 'log', 'work', 'level', 'fills', 'typed', 'tries', 'replayIndex', 'bars'];
  const versionOf = (skillId) => `${skillId}@${MG.templates[skillId]?.version}`;

  // Part-way through a problem: past the question screen, or an answer begun.
  const busy = () => !!P && (P.mode === 'process' ? P.phase === 'step' : P.phase === 'replay' || (P.phase === 'step' && (P.tries > 0 || P.typed !== '')));

  function saveDraft() {
    if (!busy() || P.finishing) return;
    const d = { version: versionOf(P.skillId), elapsed: Date.now() - P.startedAt };
    for (const k of DRAFT_KEYS) d[k] = P[k];
    MG.storage.setMeta(`draft:${P.kid.id}`, JSON.parse(JSON.stringify(d))).catch((e) => console.warn('Draft not saved', e));
  }

  // A kid's draft, or null. One from an older version of its skill is ignored.
  async function draftFor(kidId) {
    const d = await MG.storage.getMeta(`draft:${kidId}`);
    return d && d.problem && MG.skills.byId(d.skillId) && d.version === versionOf(d.skillId) ? d : null;
  }

  function resume(d) {
    for (const k of DRAFT_KEYS) P[k] = d[k];
    Object.assign(P, { pop: null, picked: null, result: null, finishing: false, startedAt: Date.now() - (d.elapsed || 0) });
    // Left while the popup after the second wrong Quick solve answer was up.
    if (P.mode === 'solve' && P.phase === 'step' && P.tries >= 2) startReplay();
    MG.scratch.reset();
    draw();
    P.recent.add(d.problem);
  }

  function startReplay() {
    P.phase = 'replay';
    P.replayIndex = 0;
    P.work = P.problem.startWork ? [P.problem.startWork] : [];
  }

  // Back was swiped part-way through a problem.
  async function askToStop() {
    const p = P;
    const stop = await MG.ui.confirm({
      title: 'Stop playing?', body: 'Your problem will be here when you come back.', ok: 'Stop', cancel: 'Keep playing', danger: true,
    });
    if (stop && P === p && P) MG.app.go('kid', { kidId: P.kid.id, band: P.band });
  }

  async function play({ kidId, band, skillId, mode, tier }) {
    const kid = (await MG.storage.listKids()).find((k) => k.id === kidId);
    MG.sound.forKid(kid);
    const tpl = MG.templates[skillId];
    if (!kid || !tpl) return MG.app.go('who');
    P = {
      kid, band, skillId, mode, tpl,
      tier: Math.min(tier || 1, tpl.tiers), maxTier: tpl.tiers, right: 0, miss: 0, autoHint: false,
      skillStars: 0,
      seenTerms: new Set((await MG.storage.getMeta(`seen_terms:${kidId}`)) || []),
      // the kid's recent problems on this skill, so new ones don't repeat them
      recent: MG.variety.memory((await MG.storage.attemptsFor(kidId, skillId))
        .sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)))
        .map((a) => a.problem)),
    };
    P.skillStars = MG.progress.skillSummary(await MG.storage.attemptsFor(kidId, skillId)).stars;
    const draft = await draftFor(kidId);
    document.addEventListener('keydown', onKey);
    MG.app.onLeave(() => {
      document.removeEventListener('keydown', onKey);
      MG.scratch.close();
      MG.scratch.reset();
      if (window.speechSynthesis) speechSynthesis.cancel();
      P = null;
    });
    if (draft && draft.skillId === skillId && draft.mode === mode) {
      try {
        return resume(draft);
      } catch (e) {
        console.warn('Unfinished problem could not be opened; starting a new one', e);
        await MG.storage.deleteMeta(`draft:${kidId}`);
        return play({ kidId, band, skillId, mode, tier });
      }
    }
    newProblem();
  }

  function newProblem() {
    const problem = MG.variety.fresh(P.tpl.generate, P.tier, P.recent);
    P.recent.add(problem);
    Object.assign(P, {
      problem,
      phase: P.mode === 'process' ? 'intro' : 'step', // intro | step | done | replay
      pop: null, // the right / not quite popup: { kind, title, text, then }
      picked: null, // the choice the kid tapped, while its popup shows
      stepIndex: 0,
      log: (P.mode === 'process' ? problem.steps : [problem.solve]).map((s) => ({ id: s.id, wrong: 0, nudges: 0, shown: false })),
      work: problem.startWork ? [problem.startWork] : [], // long division starts with the layout drawn
      level: 0, // help level on the current step: 0 none, 1 nudge, 2 shown
      fills: [],
      typed: '',
      tries: 0,
      startedAt: Date.now(),
      replayIndex: 0,
      bars: null, // the bars a kid is building: [{ units, extras }] per row
      result: null,
      finishing: false,
    });
    MG.scratch.reset(); // a clean page for each problem
    if (P.autoHint && P.mode === 'process') {
      P.level = 1; // switched on after two misses; not counted against the kid
      P.autoHint = false;
    }
    // Read first, so a new-word card opening in draw() is read after the problem.
    if (P.kid.settings?.read_aloud) MG.ui.speak(problem.speak);
    draw();
  }

  // A finished step's work joins the work area. A long division is one
  // drawing that grows, so each stage replaces the one before.
  function addWork(w) {
    const last = P.work[P.work.length - 1];
    if (w.ld && last && last.ld) P.work[P.work.length - 1] = w;
    else P.work.push(w);
  }

  const currentStep = () => (P.mode === 'process' ? P.problem.steps[P.stepIndex] : P.problem.solve);

  // ---------- drawing ----------

  function draw() {
    const pr = P.problem;
    const s = MG.skills.byId(P.skillId);
    const tierDots = Array.from({ length: P.maxTier }, (_, i) => `<span class="dot ${i < P.tier ? 'on' : ''}"></span>`).join('');

    const problemHtml = pr.prompt.kind === 'story'
      ? `<p class="story">${frac(esc(pr.prompt.text))}</p><p class="question">${frac(esc(pr.prompt.question))}</p>`
      : `<div class="eq-big">${eqHtml(pr.prompt.eq)}</div><p class="question">${esc(pr.prompt.question)}</p>`;
    const intro = P.phase === 'intro';

    render(`
      <div class="screen play">
        <div class="topbar">
          <button class="icon-btn" id="back" aria-label="Stop playing">←</button>
          <div class="play-title">
            <div class="t1">${esc(s.name)}</div>
            <div class="muted small">${MODE_NAMES[P.mode]} · level <span class="dots inline" aria-label="level ${P.tier} of ${P.maxTier}">${tierDots}</span></div>
          </div>
          <div class="sitting-stars" aria-label="${P.skillStars} stars in this game">★ ${P.skillStars}</div>
          ${MG.ui.playersBtn()}
        </div>
        <section class="problem-card ${intro ? 'intro' : ''}">
          ${problemHtml}
          <button class="icon-btn speak" id="speak" aria-label="Read aloud">🔊</button>
          <button class="icon-btn scratch-card ${MG.scratch.hasWriting() ? 'used' : ''}" data-scratch aria-label="Scratch pad: write to work it out">✏️</button>
        </section>
        ${intro ? introHtml() : `
        <section class="work" ${P.work.length ? '' : 'hidden'}>
          ${P.work.map((w) => `<div class="work-item ${w.bars || w.ld ? 'wide' : ''}">${w.bond ? bondSvg(w.bond, { small: true }) : w.bars ? MG.bars.svg(w.bars, { small: true }) : w.ld ? MG.longdiv.html(w.ld) : eqHtml(w.eq)}</div>`).join('')}
        </section>
        <section class="step" id="step">${P.phase === 'done' ? doneHtml() : P.phase === 'replay' ? replayHtml() : stepHtml()}</section>`}
        <button class="scratch-fab ${MG.scratch.hasWriting() ? 'used' : ''}" id="scratch" data-scratch aria-label="Scratch pad: write to work it out">
          <span aria-hidden="true">✏️</span><span class="lbl">Scratch pad</span>
        </button>
        ${popHtml()}
      </div>`, { keepScroll: true });

    $('#back').onclick = () => MG.app.go('skill', { kidId: P.kid.id, band: P.band, skillId: P.skillId });
    $('#speak').onclick = () => MG.ui.speak(P.problem.speak);
    $$('[data-scratch]').forEach((b) => { b.onclick = () => MG.scratch.open({ problem: problemHtml, step: padStepHtml() }, () => { if (P) draw(); }); });
    $$('[data-term]').forEach((b) => {
      b.onclick = (e) => {
        e.stopPropagation();
        markSeen([b.dataset.term]);
        MG.glossary.show(b.dataset.term);
      };
    });
    wireStep();
    wirePop();
    introNewWords();
    saveDraft();
  }

  // The step a learn-mode kid is on, for the top of the scratch pad: its label,
  // prompt, the equation as filled so far, and the nudge if it is showing.
  // null where there is no step to show (question screen, Quick solve, the end).
  function padStepHtml() {
    if (P.mode !== 'process' || P.phase !== 'step') return null;
    const st = currentStep();
    let eq = '';
    if (st.kind === 'number') eq = eqHtml(st.eq, { fills: [P.typed] });
    else if (st.kind === 'tiles') eq = eqHtml(st.eq, { fills: P.fills });
    const nudge = P.level >= 1 && st.nudge ? `<p class="scratch-nudge">💡 ${frac(esc(st.nudge))}</p>` : '';
    return `
      <div class="scratch-step-label">Step ${P.stepIndex + 1} of ${P.problem.steps.length}</div>
      <p class="question">${frac(esc(st.prompt))}</p>
      ${eq ? `<div class="scratch-eq">${eq}</div>` : ''}
      ${nudge}`;
  }

  // The question screen: the picture of the problem and a Start button.
  function introHtml() {
    const pic = MG.pictures.html(P.problem.picture);
    return `
      <section class="intro-pic">${pic}</section>
      <div class="actions center intro-go">
        <button class="btn big-go" id="start">Start the steps ▶</button>
      </div>`;
  }

  function popHtml() {
    const p = P.pop;
    if (!p) return '';
    return `
      <div class="pop-wrap" id="pop" role="alertdialog" aria-live="assertive" aria-label="${esc(p.title)}">
        <button class="pop ${p.kind}" id="pop-btn">
          <span class="pop-icon" aria-hidden="true">${p.icon}</span>
          <span class="pop-title">${esc(p.title)}</span>
          ${p.text ? `<span class="pop-text">${frac(esc(p.text))}</span>` : ''}
          <span class="pop-tap">${esc(p.tap)}</span>
        </button>
      </div>`;
  }

  function wirePop() {
    const wrap = $('#pop');
    if (!wrap) return;
    wrap.onclick = closePop;
    $('#pop-btn').focus();
  }

  function closePop() {
    const p = P && P.pop;
    if (!p) return;
    P.pop = null;
    P.picked = null;
    if (p.then) return p.then();
    draw();
    if (p.kind === 'bad') shake();
  }

  // Open a popup over the step; `then` runs when the kid taps it away.
  // kind: good, bad, or a celebration (unlock, sticker, streak) with its own
  // medal; `medal` is the emoji on it.
  function showPop(kind, title, text, then, medal = '⚡') {
    const party = ['unlock', 'sticker', 'streak'].includes(kind);
    P.pop = kind === 'good'
      ? { kind, title, text, then, icon: MG.util.pick(RIGHT_ICONS), tap: 'Tap to go on' }
      : party
        ? { kind: `party ${kind}`, title, text, then, icon: `<span class="medal"><span>${medal}</span></span>`, tap: 'Tap to go on' }
        : { kind, title, text, then, icon: '🤔', tap: 'Tap to try again' };
    if (kind === 'good') MG.sound.right();
    else if (kind === 'streak') MG.sound.perfect();
    else if (party) MG.sound.unlock();
    else MG.sound.wrong();
    draw();
  }

  // The first time a kid meets a math word in a learn step, explain it once.
  async function introNewWords() {
    if (P.mode !== 'process' || P.phase !== 'step' || P.pop || MG.glossary.isOpen()) return;
    const fresh = MG.glossary.termsIn(currentStep().prompt)
      .filter((id) => MG.glossary.terms[id].intro && !P.seenTerms.has(id));
    if (!fresh.length) return;
    markSeen(fresh);
    const p = P;
    for (const id of fresh) {
      await MG.glossary.show(id, { intro: true, speakNow: !!P.kid.settings?.read_aloud });
      if (P !== p) return; // left the screen
    }
  }

  function markSeen(ids) {
    const before = P.seenTerms.size;
    ids.forEach((id) => P.seenTerms.add(id));
    if (P.seenTerms.size !== before) MG.storage.setMeta(`seen_terms:${P.kid.id}`, [...P.seenTerms]);
  }

  function stepHtml() {
    const st = currentStep();
    const nudge = P.level >= 1 && st.nudge ? `<div class="feedback hint">💡 ${words(st.nudge)}</div>` : '';
    let body = '';
    if (st.kind === 'choice') {
      body = `<div class="choices ${st.options.some((o) => o.bond) ? 'bonds' : ''} ${st.options.some((o) => o.bars) ? 'bar-opts' : ''}">${st.options.map((o) => `
        <button class="choice ${o.big ? 'big' : ''} ${o.sub ? 'has-sub' : ''} ${P.level >= 2 && o.id === st.correct ? 'glow' : ''} ${P.picked === o.id ? 'picked' : ''}" data-opt="${esc(o.id)}">
          ${optionHtml(o)}${o.sub ? `<span class="choice-sub">${esc(o.sub)}</span>` : ''}
        </button>`).join('')}</div>`;
    } else if (st.kind === 'tiles') {
      const next = P.fills.length;
      body = `
        <div class="fill-eq">${eqHtml(st.eq, { fills: P.fills, active: next })}</div>
        <div class="tiles">${st.tiles.map((n, i) => `
          <button class="tile ${P.level >= 2 && n === st.answer[next] ? 'glow' : ''}" data-tile="${i}" ${P.fills.includes(n) && countIn(P.fills, n) >= countIn(st.tiles, n) ? 'disabled' : ''}>${n}</button>`).join('')}
        </div>
        <p class="muted small center">The glowing box with the arrow is the one you are filling. Tap a box to empty it.</p>`;
    } else if (st.kind === 'bars') {
      body = barsBuildHtml(st);
    } else if (st.kind === 'number') {
      body = `
        ${eqHtml(st.eq, { fills: [P.typed], active: 0, ghost: P.level >= 2 ? st.answer : null })}
        ${keypadHtml()}`;
    }
    const canHelp = P.mode === 'process' && P.level < 2;
    return `
      ${P.mode === 'process' ? stepLabel(P.stepIndex, P.problem.steps.length) : '<div class="step-label"><span class="step-pill">Your answer</span></div>'}
      <div class="step-head">
        <h2>${words(st.prompt)}</h2>
        ${canHelp ? '<button class="btn ghost" id="help">💡 Help</button>' : ''}
      </div>
      ${nudge}
      ${body}`;
  }

  // "Step 2 of 4" with a dot for each step: done, this one, still to come.
  function stepLabel(i, n) {
    const dots = Array.from({ length: n }, (_, k) => `<span class="sdot ${k < i ? 'done' : k === i ? 'now' : ''}"></span>`).join('');
    return `<div class="step-label"><span class="step-pill">Step ${i + 1} of ${n}</span><span class="step-dots" aria-hidden="true">${dots}</span></div>`;
  }

  const countIn = (list, n) => list.filter((x) => x === n).length;

  // Build the bar model: each row gets + and − buttons for units (and for the
  // extra pieces when the problem has them). Tapping only, no dragging.
  function barsBuildHtml(st) {
    if (!P.bars) P.bars = st.rows.map(() => ({ units: 0, extras: 0 }));
    const ex = st.rows.find((r) => r.extras) || {};
    const model = {
      rows: st.rows.map((r, i) => ({ name: r.name, units: P.bars[i].units, extras: P.bars[i].extras, extraLabel: ex.extraLabel, extraW: ex.extraW })),
    };
    const ctl = (i, part, label) => `
        <div class="bar-ctl-pair">
          <button class="key fn" data-bar="${i}" data-part="${part}" data-d="-1" aria-label="One less ${label}" ${P.bars[i][part] ? '' : 'disabled'}>−</button>
          <span class="bar-count">${P.bars[i][part]} ${label}</span>
          <button class="key" data-bar="${i}" data-part="${part}" data-d="1" aria-label="One more ${label}">+</button>
        </div>`;
    const ghost = P.level >= 2 ? `<p class="muted small center">Copy this:</p>${MG.bars.svg(st.model, { ghost: true })}` : '';
    return `
      <div class="bar-build">${MG.bars.svg(model, { scaleUnits: 6 })}</div>
      ${ghost}
      <div class="bar-ctls">${st.rows.map((r, i) => `
        <div class="bar-ctl">
          <span class="bar-ctl-name">${esc(r.name)}</span>
          ${ctl(i, 'units', P.bars[i].units === 1 ? 'unit' : 'units')}
          ${st.extras ? ctl(i, 'extras', `${P.bars[i].extras === 1 ? 'piece' : 'pieces'} of ${esc(ex.extraLabel)}`) : ''}
        </div>`).join('')}
      </div>
      <div class="actions center"><button class="btn" id="bars-check">Check my bars ✓</button></div>`;
  }

  function keypadHtml() {
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', 'ok'];
    return `<div class="keypad">${keys.map((k) => {
      if (k === 'del') return '<button class="key fn" data-key="del" aria-label="Delete">⌫</button>';
      if (k === 'ok') return `<button class="key ok" data-key="ok" aria-label="Check" ${P.typed ? '' : 'disabled'}>✓</button>`;
      return `<button class="key" data-key="${k}">${k}</button>`;
    }).join('')}</div>`;
  }

  function doneHtml() {
    const r = P.result;
    const msg = r.stars === 3 ? 'Perfect!' : r.stars === 2 ? 'Great job!' : r.stars === 1 ? 'You did it!' : 'Let’s try another one.';
    return `
      <div class="done">
        <div class="big-stars ${r.stars === 3 ? 'celebrate' : ''}">${starsHtml(r.stars)}</div>
        <h2>${msg}</h2>
        ${eqHtml(P.problem.final.eq)}
        ${r.tierMsg ? `<div class="feedback good">${esc(r.tierMsg)}</div>` : ''}
        ${r.unlockMsg ? `<div class="feedback good">${esc(r.unlockMsg)}</div>` : ''}
        <div class="actions center">
          <button class="btn secondary" id="pick">Pick another game</button>
          <button class="btn" id="next">Next problem →</button>
        </div>
      </div>`;
  }

  // Solve mode, wrong twice: walk through the worked steps of this problem.
  function replayHtml() {
    const steps = P.problem.steps;
    const i = P.replayIndex;
    const st = steps[i];
    let shown = '';
    if (st.kind === 'choice') {
      const o = st.options.find((x) => x.id === st.correct);
      shown = `<div class="choices ${o.bond ? 'bonds' : ''} ${o.bars ? 'bar-opts' : ''}"><div class="choice glow static">${optionHtml(o)}</div></div>`;
    } else if (st.kind === 'bars') {
      shown = MG.bars.svg(st.model);
    } else if (st.kind === 'tiles') {
      shown = eqHtml(st.eq, { fills: st.answer });
    } else {
      shown = eqHtml(st.eq, { fills: [st.answer] });
    }
    const last = i === steps.length - 1;
    return `
      ${stepLabel(i, steps.length)}
      <div class="step-head"><h2>${words(st.prompt)}</h2></div>
      ${i === 0 ? '<div class="feedback hint">Let’s look at how to solve it, step by step.</div>' : ''}
      ${shown}
      <div class="actions center">
        <button class="btn" id="replay-next">${last ? 'Got it →' : 'Next step →'}</button>
      </div>`;
  }

  // ---------- events ----------

  function wireStep() {
    const help = $('#help');
    if (help) help.onclick = () => {
      const log = P.log[P.mode === 'process' ? P.stepIndex : 0];
      if (P.level === 0) { P.level = 1; log.nudges += 1; }
      else { P.level = 2; log.shown = true; }
      draw();
    };
    $$('[data-opt]').forEach((b) => { b.onclick = () => answerChoice(b.dataset.opt); });
    $$('[data-tile]').forEach((b) => { b.onclick = () => tapTile(Number(b.dataset.tile)); });
    $$('.eq-box.filled[data-slot]').forEach((b) => {
      b.onclick = () => {
        if (currentStep()?.kind !== 'tiles' || P.phase !== 'step') return;
        P.fills = P.fills.slice(0, Number(b.dataset.slot));
        draw();
      };
    });
    $$('[data-key]').forEach((b) => { b.onclick = () => pressKey(b.dataset.key); });
    $$('[data-bar]').forEach((b) => {
      b.onclick = () => {
        const row = P.bars[Number(b.dataset.bar)];
        const field = b.dataset.part;
        const max = field === 'units' ? currentStep().maxUnits : 4;
        row[field] = Math.max(0, Math.min(max, row[field] + Number(b.dataset.d)));
        draw();
      };
    });
    const barsOk = $('#bars-check');
    if (barsOk) barsOk.onclick = () => {
      const st = currentStep();
      const ok = st.rows.every((r, i) => P.bars[i].units === r.units && P.bars[i].extras === r.extras);
      check(ok ? 'bars-ok' : 'bars-wrong');
    };
    const start = $('#start');
    if (start) {
      start.focus();
      start.onclick = () => { P.phase = 'step'; draw(); };
    }
    const next = $('#next');
    if (next) { next.onclick = newProblem; next.focus(); }
    const pick = $('#pick');
    if (pick) pick.onclick = () => MG.app.go('kid', { kidId: P.kid.id, band: P.band }); // the skill map
    const rn = $('#replay-next');
    if (rn) {
      rn.focus();
      rn.onclick = () => {
        const st = P.problem.steps[P.replayIndex];
        if (st.work) addWork(st.work);
        if (P.replayIndex < P.problem.steps.length - 1) { P.replayIndex += 1; draw(); }
        else finish(false);
      };
    }
  }

  function onKey(e) {
    if (!$('#modal').hidden) return; // a question or word card is open
    if (P && P.pop) {
      // Enter, Space or Escape clears the popup on a laptop; other keys wait.
      if (['Enter', ' ', 'Escape'].includes(e.key)) closePop();
      e.preventDefault();
      return;
    }
    if (!P || P.phase !== 'step' || MG.glossary.isOpen() || MG.scratch.isOpen() || e.target.closest('input, textarea')) return;
    const st = currentStep();
    if (st.kind !== 'number') return;
    if (/^[0-9]$/.test(e.key)) pressKey(e.key);
    else if (e.key === 'Backspace') pressKey('del');
    else if (e.key === 'Enter') { e.preventDefault(); pressKey('ok'); }
    else return;
    e.preventDefault();
  }

  function pressKey(k) {
    if (P.phase !== 'step' || P.pop) return;
    if (k === 'del') P.typed = P.typed.slice(0, -1);
    else if (k === 'ok') { if (P.typed) return check(Number(P.typed)); return; }
    else if (P.typed.length < (currentStep().maxDigits || 3)) P.typed = (P.typed === '0' ? '' : P.typed) + k;
    draw();
  }

  function answerChoice(id) {
    if (P.phase !== 'step' || P.pop) return;
    P.picked = id;
    check(id);
  }

  function tapTile(i) {
    const st = currentStep();
    if (P.phase !== 'step' || P.pop || st.kind !== 'tiles') return;
    P.fills = [...P.fills, st.tiles[i]];
    if (P.fills.length < st.answer.length) return draw();
    const f = P.fills;
    const ok = (f[0] === st.answer[0] && f[1] === st.answer[1]) || (st.anyOrder && f[0] === st.answer[1] && f[1] === st.answer[0]);
    check(ok ? 'tiles-ok' : 'tiles-wrong');
  }

  function isRight(st, value) {
    if (st.kind === 'choice') return value === st.correct;
    if (st.kind === 'tiles') return value === 'tiles-ok';
    if (st.kind === 'bars') return value === 'bars-ok';
    return value === st.answer;
  }

  function check(value) {
    const st = currentStep();
    const right = isRight(st, value);
    if (P.mode === 'solve') return checkSolve(st, right);
    const log = P.log[P.stepIndex];
    if (right) {
      if (P.stepIndex === P.problem.steps.length - 1) {
        if (st.work) addWork(st.work);
        return finish(true); // the stars screen says it, with its own sound
      }
      // The answer stays on screen under the popup; the next step comes after the tap.
      return showPop('good', MG.util.pick(PRAISE), '', () => {
        if (st.work) addWork(st.work);
        P.stepIndex += 1;
        P.bars = null;
        Object.assign(P, { level: 0, fills: [], typed: '' });
        draw();
      });
    }
    log.wrong += 1;
    if (P.level < 1) P.level = 1;
    else if (log.wrong >= 2) { P.level = 2; log.shown = true; }
    P.fills = [];
    P.typed = '';
    showPop('bad', 'Not quite.', P.level >= 2 ? `${st.nudge} Now copy the answer that is showing.` : st.nudge);
  }

  function checkSolve(st, right) {
    P.tries += 1;
    if (right) return finish(true);
    P.log[0].wrong += 1;
    P.typed = '';
    P.picked = null;
    if (P.tries >= 2) {
      return showPop('bad', 'Not quite.', 'Let’s look at how to solve it, step by step.', () => {
        startReplay();
        draw();
      });
    }
    showPop('bad', 'Not quite. Try once more.', st.nudge);
  }

  function shake() {
    const el = $('#step');
    if (!el) return;
    el.classList.remove('shake');
    void el.offsetWidth;
    el.classList.add('shake');
  }

  // Saves the finished problem. If saving fails, the kid can answer again.
  async function finish(correct) {
    if (P.finishing) return; // a second quick tap
    const p = P;
    p.finishing = true;
    try {
      await saveFinished(correct);
    } catch (e) {
      p.finishing = false;
      throw e;
    }
  }

  async function saveFinished(correct) {
    const p = P;
    const stars = P.mode === 'process' ? MG.progress.processStars(P.log) : MG.progress.solveStars(P.tries, correct);
    const before = P.tier;
    const moved = MG.progress.moveTier({ tier: P.tier, maxTier: P.maxTier, right: P.right, miss: P.miss }, stars);
    const summaryBefore = MG.progress.skillSummary(await MG.storage.attemptsFor(P.kid.id, P.skillId));
    const allBefore = await MG.storage.getAllByKid('attempts', P.kid.id);
    const streakBefore = MG.rewards.streak(allBefore, MG.rewards.dayKey(MG.util.nowIso()));
    if (P !== p) return; // left the screen; the draft keeps the problem

    const attempt = {
      id: MG.util.uuid(),
      kid_id: P.kid.id,
      session_id: MG.app.state.session?.id || null,
      skill_id: P.skillId,
      tier: before,
      next_tier: moved.tier,
      mode: P.mode,
      problem: P.problem,
      steps: P.log,
      setup_correct: P.mode === 'process' ? MG.progress.setupCorrect(P.log) : null,
      first_try_correct: stars === 3,
      hints_used: P.log.reduce((n, s) => n + s.nudges + (s.shown ? 1 : 0), 0),
      stars,
      duration_ms: Date.now() - P.startedAt,
      template_version: `${P.skillId}@${P.tpl.version}`,
      created_at: MG.util.nowIso(),
    };
    // The sticker this problem earns is recorded on it, so it never changes.
    const sticker = MG.rewards.newSticker(allBefore, attempt);
    attempt.sticker = sticker ? sticker.name : null;
    await MG.storage.saveAttempt(attempt);
    if (P !== p) return; // left the screen; it is saved

    let unlockMsg = '';
    if (P.mode === 'process' && stars === 3 && !summaryBefore.solveUnlocked && summaryBefore.perfectLearn + 1 >= MG.progress.SOLVE_UNLOCK) {
      unlockMsg = '⚡ Quick solve is open for this skill!';
    }
    Object.assign(P, {
      tier: moved.tier, right: moved.right, miss: moved.miss, autoHint: moved.autoHint,
      skillStars: P.skillStars + stars,
      phase: 'done',
      result: {
        stars,
        unlockMsg,
        tierMsg: moved.tier > before ? `Level up! Now level ${moved.tier}.` : moved.tier < before ? `Let’s practise at level ${moved.tier} for a bit.` : '',
      },
    });
    // Badges pop up over the stars, one after another, each with its fanfare.
    const pops = [];
    if (unlockMsg) pops.push(['unlock', 'Quick solve unlocked!', 'Three perfect games! Now you can play Quick solve on this skill.', '⚡']);
    if (sticker) pops.push(['sticker', 'New sticker!', `You earned the ${sticker.name} sticker. It’s in your sticker book.`, sticker.emoji]);
    if (streakBefore.todayCount + 1 === MG.rewards.DAY_GOAL) {
      const days = streakBefore.days + 1;
      pops.push(['streak', `${days}-day streak!`, `You did ${MG.rewards.DAY_GOAL} problems today. Come back tomorrow to make it grow!`, '🔥']);
    }
    if (pops.length) {
      const next = (list) => {
        const [kind, title, text, medal] = list[0];
        showPop(kind, title, text, list.length > 1 ? () => next(list.slice(1)) : null, medal);
      };
      return next(pops);
    }
    draw();
    if (stars === 3) MG.sound.perfect();
    else if (correct) MG.sound.right();
  }

  MG.screens.skill = skill;
  MG.screens.play = play;
  // current() lets the automated browser checks read the problem on screen.
  MG.play = { bondSvg, eqHtml, starsHtml, current: () => P, draftFor, busy, askToStop };
})();
