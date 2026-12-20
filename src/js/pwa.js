// pwa.js: offline mode and home-screen install.
//
// Registers ./sw.js (relative, so it works under /math-game/ on GitHub Pages).
// When a new version has been downloaded in the background, it is applied
// straight away if nobody is mid-game (on the "Who's playing?" screen);
// otherwise a banner offers "Update" so a problem is never interrupted.

MG.pwa = (() => {
  let registration = null;
  let installPrompt = null;
  let reloading = false;

  // Service workers need a secure page: https, or localhost while testing.
  // A file opened from a folder still plays, just without offline install.
  const canUseSW = () => 'serviceWorker' in navigator && window.isSecureContext;

  function isStandalone() {
    return window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  }

  function isIos() {
    return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }

  function applyUpdate() {
    if (registration && registration.waiting) registration.waiting.postMessage('SKIP_WAITING');
  }

  function onUpdateReady() {
    if (MG.app.state.screen === 'who') {
      applyUpdate();
    } else {
      MG.ui.banner('A new version of the game is ready.', 'Update', applyUpdate);
    }
  }

  function watch(reg) {
    if (reg.waiting && navigator.serviceWorker.controller) onUpdateReady();
    reg.addEventListener('updatefound', () => {
      const sw = reg.installing;
      if (!sw) return;
      sw.addEventListener('statechange', () => {
        // "installed" with an existing controller means an update, not the first install.
        if (sw.state === 'installed' && navigator.serviceWorker.controller) onUpdateReady();
      });
    });
  }

  async function init() {
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      installPrompt = e;
    });
    window.addEventListener('appinstalled', () => {
      installPrompt = null;
      MG.storage.requestPersistence();
    });

    if (!canUseSW()) return;
    // The very first install also fires controllerchange (the new worker
    // claims the page); only reload when replacing an older version.
    const hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (reloading || !hadController) return;
      reloading = true;
      location.reload();
    });
    try {
      registration = await navigator.serviceWorker.register('./sw.js', { scope: './' });
      watch(registration);
      // Check for a new version whenever the app comes back to the front.
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') registration.update().catch(() => {});
      });
    } catch (e) {
      console.warn('Service worker registration failed', e);
    }
  }

  async function checkForUpdate() {
    if (!registration) return 'unavailable';
    try {
      await registration.update();
    } catch (e) {
      return 'offline';
    }
    if (registration.installing || registration.waiting) return 'found';
    return 'current';
  }

  async function promptInstall() {
    if (!installPrompt) return false;
    installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    installPrompt = null;
    return outcome === 'accepted';
  }

  return {
    init, checkForUpdate, promptInstall, applyUpdate,
    isStandalone, isIos,
    canInstall: () => !!installPrompt,
    offlineReady: () => !!(navigator.serviceWorker && navigator.serviceWorker.controller),
    supported: canUseSW,
  };
})();
