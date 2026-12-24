// back.js: the device's Back (Android's back swipe or button, the browser's Back).
// Without this, one swipe leaves the game from any screen. While any screen but
// "Who's playing?" is open, one extra history entry (the guard) takes the Back
// instead, and the game does what its own ← button does:
//   scratch pad, word card or question open: close it
//   part-way through a problem:              ask first (the problem is kept either way)
//   anywhere else:                           one screen back
// Browsers ignore a guard added since the last touch (so a page can't trap
// anyone): two swipes in a row with no tap between can still leave. That loses
// nothing, because the unfinished problem is saved (see play.js).

MG.back = (() => {
  const armed = () => !!(history.state && history.state.mgGuard);

  function arm() {
    if (!armed()) history.pushState({ mgGuard: true }, '');
  }

  function goBack() {
    if (MG.scratch.isOpen()) return MG.scratch.close();
    const modal = MG.ui.$('#modal');
    if (!modal.hidden) {
      const no = MG.ui.$('[data-v="0"], [data-close]', modal);
      if (no) no.click();
      return;
    }
    if (MG.app.state.screen === 'who') return;
    if (MG.app.state.screen === 'play' && MG.play.busy()) return MG.play.askToStop();
    const b = MG.ui.$('#back, #cancel, #done');
    if (b) b.click();
  }

  function init() {
    window.addEventListener('popstate', () => {
      if (armed()) return; // forward again onto the guard
      goBack();
      if (MG.app.state.screen !== 'who') arm();
    });
  }

  return { init, arm };
})();
