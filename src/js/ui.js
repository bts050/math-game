// ui.js: shared screen helpers: render a screen, toast, confirm dialog,
// bottom banner and read-aloud.

MG.ui = (() => {
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const esc = (s) => MG.util.escapeHtml(s);

  // keepScroll: redraw the same screen without jumping to the top (play screen).
  function render(html, { keepScroll = false } = {}) {
    const app = $('#app');
    app.innerHTML = html;
    if (!keepScroll) window.scrollTo(0, 0);
    return app;
  }

  let toastTimer = null;
  function toast(msg, ms = 2600) {
    const el = $('#toast');
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, ms);
  }

  // Resolves true or false. Buttons are big; Escape cancels on a laptop.
  function confirm({ title, body, ok = 'OK', cancel = 'Cancel', danger = false }) {
    return new Promise((resolve) => {
      const el = $('#modal');
      el.innerHTML = `
        <div class="box" role="dialog" aria-modal="true" aria-labelledby="modal-title">
          <h2 id="modal-title">${esc(title)}</h2>
          <p class="muted">${esc(body)}</p>
          <div class="actions">
            <button class="btn secondary" data-v="0">${esc(cancel)}</button>
            <button class="btn ${danger ? 'danger' : ''}" data-v="1">${esc(ok)}</button>
          </div>
        </div>`;
      el.hidden = false;
      const done = (v) => {
        el.hidden = true;
        el.innerHTML = '';
        document.removeEventListener('keydown', onKey);
        resolve(v);
      };
      const onKey = (e) => { if (e.key === 'Escape') done(false); };
      document.addEventListener('keydown', onKey);
      el.onclick = (e) => {
        const b = e.target.closest('button[data-v]');
        if (b) done(b.dataset.v === '1');
        else if (e.target === el) done(false);
      };
      $(`button[data-v="${danger ? 0 : 1}"]`, el).focus(); // a stray Enter never confirms something risky
    });
  }

  // A bar along the bottom with one action, for example "New version ready".
  function banner(text, actionLabel, onAction) {
    const el = $('#banner');
    if (!text) {
      el.hidden = true;
      el.innerHTML = '';
      return;
    }
    el.innerHTML = `<span class="grow">${esc(text)}</span>${actionLabel ? `<button class="btn">${esc(actionLabel)}</button>` : ''}`;
    el.hidden = false;
    const b = $('button', el);
    if (b) b.onclick = onAction;
  }

  // Read-aloud with the browser's built-in speech: no outside service, works
  // offline on Android, iPad and Windows once a voice is installed.
  // queue: wait for anything already being read instead of cutting it off.
  function speak(text, { queue = false } = {}) {
    try {
      if (!('speechSynthesis' in window)) return false;
      if (!queue) speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.rate = 0.9;
      speechSynthesis.speak(u);
      return true;
    } catch (e) {
      return false;
    }
  }

  function avatarHtml(avatarId, size = '') {
    const a = MG.avatars.byId(avatarId);
    return `<span class="avatar ${size}" style="background:${a.color}" aria-hidden="true">${a.emoji}</span>`;
  }

  // The button on every kid screen that goes straight back to "Who's playing?"
  // (wired once for the whole page, so screens only add the html).
  const playersBtn = () => '<button class="btn secondary players-btn" data-players aria-label="Players: back to Who’s playing?"><span aria-hidden="true">👥</span><span class="players-label">Players</span></button>';
  if (typeof document !== 'undefined') {
    document.addEventListener('click', (e) => {
      if (e.target.closest && e.target.closest('[data-players]')) MG.app.go('who');
    });
  }

  return { $, $$, esc, render, toast, confirm, banner, speak, avatarHtml, playersBtn };
})();
