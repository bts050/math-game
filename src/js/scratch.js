// scratch.js: the scratch pad, a sheet of squared paper a kid can write on with
// a finger, a stylus or a mouse to work a problem out (long division, big
// sums). The step the kid is on (or the question, when there is no step)
// stays at the top of the pad, so it is always in view.
//
// The pad lives outside #app, so the play screen can redraw under it without
// losing the writing. What is written is kept while the pad is closed and
// reopened, and is wiped for each new problem (reset). Nothing is saved.
//
// Writing is kept as strokes (points in CSS pixels), so the paper can be
// redrawn sharp after the screen turns or changes size. Once a stylus has
// touched the paper, finger touches are ignored, so a resting hand leaves no
// marks.

MG.scratch = (() => {
  const esc = (s) => MG.util.escapeHtml(s);

  const INKS = [
    { id: 'ink', label: 'Pencil', colour: '#1e2a3a' },
    { id: 'blue', label: 'Blue pen', colour: '#3b6ef5' },
    { id: 'red', label: 'Red pen', colour: '#d64545' },
  ];
  const PEN_W = 3;
  const ERASER_W = 28;

  let el = null; // the open pad, or null
  let items = []; // strokes { tool, colour, pts: [[x, y], …] } and { clear: true } marks, oldest first
  let tool = 'pen';
  let ink = INKS[0];
  let canvas = null;
  let ctx = null;
  let active = null; // { id, stroke } while a pointer is writing
  let penSeen = false;
  let resizer = null;
  let onClose = null;
  let top = null; // { problem, step } shown at the top of the pad
  let showing = 'problem';

  // Strokes after the last Clear are the ones on the paper.
  function visible() {
    let start = 0;
    items.forEach((it, i) => { if (it.clear) start = i + 1; });
    return items.slice(start);
  }

  function setStyle(s) {
    ctx.globalCompositeOperation = s.tool === 'eraser' ? 'destination-out' : 'source-over';
    ctx.strokeStyle = s.colour || '#000';
    ctx.lineWidth = s.tool === 'eraser' ? ERASER_W : PEN_W;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  }

  function drawStroke(s) {
    setStyle(s);
    const p = s.pts;
    ctx.beginPath();
    ctx.moveTo(p[0][0], p[0][1]);
    if (p.length === 1) ctx.lineTo(p[0][0] + 0.01, p[0][1]); // a dot
    for (let i = 1; i < p.length; i++) ctx.lineTo(p[i][0], p[i][1]);
    ctx.stroke();
  }

  function redraw() {
    if (!ctx) return;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
    visible().forEach(drawStroke);
    updateButtons();
  }

  function fit() {
    if (!canvas) return;
    const r = canvas.parentElement.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.style.width = `${r.width}px`;
    canvas.style.height = `${r.height}px`;
    canvas.width = Math.max(1, Math.round(r.width * dpr));
    canvas.height = Math.max(1, Math.round(r.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    redraw();
  }

  function point(e) {
    const r = canvas.getBoundingClientRect();
    return [Math.round((e.clientX - r.left) * 10) / 10, Math.round((e.clientY - r.top) * 10) / 10];
  }

  function down(e) {
    if (active || (e.pointerType === 'mouse' && e.button !== 0)) return;
    if (e.pointerType === 'pen') penSeen = true;
    else if (e.pointerType === 'touch' && penSeen) return; // a resting hand
    e.preventDefault();
    canvas.setPointerCapture?.(e.pointerId);
    const stroke = { tool, colour: tool === 'pen' ? ink.colour : null, pts: [point(e)] };
    items.push(stroke);
    active = { id: e.pointerId, stroke };
    drawStroke(stroke);
    updateButtons();
  }

  function move(e) {
    if (!active || e.pointerId !== active.id) return;
    e.preventDefault();
    const pts = active.stroke.pts;
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
    (evs.length ? evs : [e]).forEach((ev) => {
      const p = point(ev);
      const last = pts[pts.length - 1];
      if (p[0] === last[0] && p[1] === last[1]) return;
      setStyle(active.stroke);
      ctx.beginPath();
      ctx.moveTo(last[0], last[1]);
      ctx.lineTo(p[0], p[1]);
      ctx.stroke();
      pts.push(p);
    });
  }

  function up(e) {
    if (!active || e.pointerId !== active.id) return;
    active = null;
  }

  function undo() {
    if (!items.length) return;
    items.pop();
    redraw();
  }

  function clearAll() {
    if (!visible().length) return;
    items.push({ clear: true }); // Undo brings the writing back
    redraw();
  }

  function updateButtons() {
    if (!el) return;
    el.querySelector('[data-act="undo"]').disabled = !items.length;
    el.querySelector('[data-act="clear"]').disabled = !visible().length;
  }

  function toolsHtml() {
    const inkBtns = INKS.map((k) => `
      <button class="scratch-tool ink ${tool === 'pen' && ink.id === k.id ? 'on' : ''}" data-ink="${k.id}" aria-label="${esc(k.label)}" aria-pressed="${tool === 'pen' && ink.id === k.id}">
        <span class="ink-dot" style="background:${k.colour}"></span>
      </button>`).join('');
    return `
      ${inkBtns}
      <button class="scratch-tool ${tool === 'eraser' ? 'on' : ''}" data-act="eraser" aria-label="Eraser" aria-pressed="${tool === 'eraser'}"><span aria-hidden="true">🧽</span><span class="lbl">Eraser</span></button>
      <button class="scratch-tool" data-act="undo" aria-label="Undo"><span aria-hidden="true">↶</span><span class="lbl">Undo</span></button>
      <button class="scratch-tool" data-act="clear" aria-label="Clear the page"><span aria-hidden="true">🗑️</span><span class="lbl">Clear</span></button>`;
  }

  function wireTools() {
    const bar = el.querySelector('.scratch-tools');
    bar.innerHTML = toolsHtml();
    bar.querySelectorAll('[data-ink]').forEach((b) => {
      b.onclick = () => { tool = 'pen'; ink = INKS.find((k) => k.id === b.dataset.ink); wireTools(); };
    });
    bar.querySelector('[data-act="eraser"]').onclick = () => { tool = 'eraser'; wireTools(); };
    bar.querySelector('[data-act="undo"]').onclick = undo;
    bar.querySelector('[data-act="clear"]').onclick = clearAll;
    updateButtons();
  }

  function onKey(e) {
    if (!el) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); return; }
    // Keys typed while the pad is open don't reach the answer under it.
    e.stopPropagation();
  }

  // The top of the pad: the step it was opened on, or the whole problem. When
  // there is a step, one button switches between the two.
  function drawTop() {
    const q = el.querySelector('.scratch-q');
    q.innerHTML = showing === 'step' ? top.step : top.problem;
    q.scrollTop = 0;
    const b = el.querySelector('[data-act="switch"]');
    b.hidden = !top.step;
    b.innerHTML = showing === 'step'
      ? '<span aria-hidden="true">📖</span> Problem'
      : '<span aria-hidden="true">👣</span> My step';
    b.setAttribute('aria-label', showing === 'step' ? 'See the whole problem' : 'Back to my step');
    b.onclick = () => { showing = showing === 'step' ? 'problem' : 'step'; drawTop(); };
  }

  // what: { problem, step }: html already made safe. step is null when the
  // kid is not on a step; then the problem shows. then: runs when the pad closes.
  function open(what, then) {
    if (el) return;
    onClose = then || null;
    top = typeof what === 'string' ? { problem: what, step: null } : what;
    showing = top.step ? 'step' : 'problem';
    el = document.createElement('div');
    el.className = 'scratch';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', 'Scratch pad');
    el.innerHTML = `
      <div class="scratch-box">
        <div class="scratch-head">
          <div class="scratch-q"></div>
          <div class="scratch-side">
            <button class="btn scratch-done" data-act="close">Done ✓</button>
            <button class="scratch-switch" data-act="switch" hidden></button>
          </div>
        </div>
        <div class="scratch-tools" role="toolbar" aria-label="Scratch pad tools"></div>
        <div class="scratch-paper"><canvas aria-label="Squared paper to write on"></canvas></div>
      </div>`;
    document.body.appendChild(el);
    document.body.classList.add('scratch-open');
    canvas = el.querySelector('canvas');
    ctx = canvas.getContext('2d');
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('lostpointercapture', up);
    el.querySelector('[data-act="close"]').onclick = close;
    drawTop();
    wireTools();
    document.addEventListener('keydown', onKey, true);
    if (window.ResizeObserver) {
      resizer = new ResizeObserver(fit);
      resizer.observe(el.querySelector('.scratch-paper'));
    } else {
      window.addEventListener('resize', fit);
    }
    fit();
    el.querySelector('[data-act="close"]').focus();
  }

  function close() {
    if (!el) return;
    document.removeEventListener('keydown', onKey, true);
    if (resizer) resizer.disconnect();
    else window.removeEventListener('resize', fit);
    resizer = null;
    el.remove();
    el = canvas = ctx = active = null;
    document.body.classList.remove('scratch-open');
    const then = onClose;
    onClose = null;
    if (then) then();
  }

  // A new problem gets a clean page.
  function reset() {
    items = [];
    active = null;
    if (el) redraw();
  }

  const isOpen = () => !!el;
  const hasWriting = () => visible().length > 0;

  return { open, close, reset, isOpen, hasWriting };
})();
