// app.js: starts the game and moves between screens. Must be the last file.

MG.app = (() => {
  // Replaced by tools/build.js with a short hash of the built files.
  const version = '@@VERSION@@';
  const state = { screen: null, params: {}, session: null };
  // Screens where a kid is playing in one band; a sitting spans all of them.
  const KID_SCREENS = ['kid', 'avatar', 'stickers', 'prizes', 'skill', 'play'];
  let leaveHook = null;

  // A screen can ask to be told when it is left (to remove key listeners).
  function onLeave(fn) {
    leaveHook = fn;
  }

  async function go(screen, params = {}) {
    if (leaveHook) {
      const fn = leaveHook;
      leaveHook = null;
      try { fn(); } catch (e) { console.error(e); }
    }
    // A sitting ("session") starts when a kid opens a grade and ends when they
    // leave it (back to players, or Change grade).
    const sameSitting = state.session && KID_SCREENS.includes(screen)
      && state.session.kid_id === params.kidId && state.session.band === params.band;
    if (state.session && !sameSitting) {
      const s = state.session;
      state.session = null;
      MG.storage.endSession(s).catch(() => {});
    }
    if (KID_SCREENS.includes(screen) && !state.session) {
      state.session = await MG.storage.startSession(params.kidId, params.band);
    }
    state.screen = screen;
    state.params = params;
    if (screen !== 'who') MG.back.arm();
    if (screen === 'who') MG.ui.banner(null);
    try {
      await MG.screens[screen](params);
    } catch (e) {
      showError(e);
    }
  }

  function showError(e) {
    console.error(e);
    MG.ui.render(`
      <div class="screen">
        <div class="note err">Something went wrong: ${MG.ui.esc(e && e.message ? e.message : e)}</div>
        <button class="btn" onclick="location.reload()">Try again</button>
      </div>`);
  }

  async function boot() {
    try {
      await MG.storage.open();
    } catch (e) {
      showError(new Error(`${e.message || e} The game can’t save progress in this browser (private browsing turns storage off).`));
      return;
    }
    // Record the sitting's end when the app is hidden (home button, screen off).
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden' && state.session) {
        MG.storage.endSession(state.session).catch(() => {});
      }
    });
    MG.back.init();
    MG.pwa.init();
    MG.storage.purgeRemoved().catch((e) => console.warn('Could not clear old removed players', e));
    go('who');
  }

  window.addEventListener('error', (e) => MG.ui.toast(`Error: ${e.message}`, 5000));
  window.addEventListener('unhandledrejection', (e) => MG.ui.toast(`Error: ${e.reason && e.reason.message ? e.reason.message : e.reason}`, 5000));

  return { version, state, go, boot, onLeave };
})();

if (typeof document !== 'undefined') MG.app.boot();
