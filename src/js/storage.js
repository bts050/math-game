// storage.js: on-device storage in the browser's IndexedDB. Nothing is sent
// anywhere. Every record id is a random UUID made on the device, so records
// from two devices never clash when a backup is combined.
//
// Stores (schema version 1):
//   kids            keyPath id         one record per kid (removed_at: hidden, can be brought back; see safety.js)
//   sessions        keyPath id         one sitting at the game, in one band (index kid_id)
//   attempts        keyPath id         one problem played (index kid_id)
//   skill_overrides keyPath [kid_id, skill_id]  a parent's per-skill change
//   meta            keyPath key        device settings: device_name, last_backup_at,
//                                      last_band:<kid id> (grade last picked, this device only),
//                                      seen_terms:<kid id> (math words already introduced),
//                                      parent_pin, pin_reset_asked_at (see safety.js),
//                                      draft:<kid id> (the problem they are part-way through, see play.js)
//
// To change the schema: bump DB_VERSION, add an `if (old < N)` block in
// upgrade(), and keep old data readable. Never delete a store that may hold
// a kid's progress without migrating it.

MG.storage = (() => {
  const DB_NAME = 'math-game';
  const DB_VERSION = 1;
  const DATA_STORES = ['kids', 'sessions', 'attempts', 'skill_overrides'];
  let dbPromise = null;

  function upgrade(db, old) {
    if (old < 1) {
      db.createObjectStore('kids', { keyPath: 'id' });
      const sessions = db.createObjectStore('sessions', { keyPath: 'id' });
      sessions.createIndex('kid_id', 'kid_id');
      const attempts = db.createObjectStore('attempts', { keyPath: 'id' });
      attempts.createIndex('kid_id', 'kid_id');
      attempts.createIndex('kid_skill', ['kid_id', 'skill_id']);
      const overrides = db.createObjectStore('skill_overrides', { keyPath: ['kid_id', 'skill_id'] });
      overrides.createIndex('kid_id', 'kid_id');
      db.createObjectStore('meta', { keyPath: 'key' });
    }
  }

  function open() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      if (!globalThis.indexedDB) {
        reject(new Error('This browser has no on-device storage (IndexedDB).'));
        return;
      }
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (e) => upgrade(req.result, e.oldVersion);
      req.onsuccess = () => {
        const db = req.result;
        // Another tab opened a newer version: close so it can upgrade.
        db.onversionchange = () => { db.close(); dbPromise = null; };
        // The browser closed it (it can, when a tablet is short of memory):
        // the next read or save opens it again.
        db.onclose = () => { dbPromise = null; };
        resolve(db);
      };
      req.onerror = () => reject(req.error);
      req.onblocked = () => reject(new Error('Close other tabs of the game and try again.'));
    });
    dbPromise.catch(() => { dbPromise = null; }); // a failed open can be tried again
    return dbPromise;
  }

  function reqP(req) {
    return new Promise((resolve, reject) => {
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  function txDone(tx) {
    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error('Storage transaction aborted'));
    });
  }

  async function getAll(store) {
    const db = await open();
    return reqP(db.transaction(store).objectStore(store).getAll());
  }

  async function get(store, key) {
    const db = await open();
    return reqP(db.transaction(store).objectStore(store).get(key));
  }

  async function put(store, value) {
    const db = await open();
    const tx = db.transaction(store, 'readwrite');
    tx.objectStore(store).put(value);
    await txDone(tx);
    return value;
  }

  async function remove(store, key) {
    const db = await open();
    const tx = db.transaction(store, 'readwrite');
    tx.objectStore(store).delete(key);
    await txDone(tx);
  }

  async function getAllByKid(store, kidId) {
    const db = await open();
    return reqP(db.transaction(store).objectStore(store).index('kid_id').getAll(kidId));
  }

  // ---- meta ----
  async function getMeta(key, fallback = null) {
    const row = await get('meta', key);
    return row ? row.value : fallback;
  }

  function setMeta(key, value) {
    return put('meta', { key, value });
  }

  function deleteMeta(key) {
    return remove('meta', key);
  }

  // ---- kids ----
  // The players on this device, without the removed ones.
  async function listKids() {
    const kids = (await getAll('kids')).filter((k) => !MG.safety.isRemoved(k));
    return kids.sort((a, b) => (a.created_at || '').localeCompare(b.created_at || ''));
  }

  // Removed players who can still be brought back, last removed first.
  async function listRemovedKids() {
    const kids = (await getAll('kids')).filter(MG.safety.isRemoved);
    return kids.sort((a, b) => b.removed_at.localeCompare(a.removed_at));
  }

  // Hides the kid. Everything they did stays saved until purgeRemoved().
  async function removeKid(kidId) {
    const kid = await get('kids', kidId);
    if (kid) await saveKid({ ...kid, removed_at: MG.util.nowIso() });
  }

  async function bringBackKid(kidId) {
    const kid = await get('kids', kidId);
    if (!kid) return null;
    return saveKid({ ...kid, removed_at: null });
  }

  // Deletes players whose time to be brought back is up.
  async function purgeRemoved(now = MG.util.nowIso()) {
    for (const k of await listRemovedKids()) {
      if (MG.safety.expired(k, now)) await deleteKid(k.id);
    }
  }

  function saveKid(kid) {
    return put('kids', { ...kid, updated_at: MG.util.nowIso() });
  }

  // Deletes the kid and everything recorded for them on this device, for good.
  // Only purgeRemoved() calls this; the parent page uses removeKid().
  async function deleteKid(kidId) {
    const db = await open();
    const tx = db.transaction([...DATA_STORES, 'meta'], 'readwrite');
    tx.objectStore('kids').delete(kidId);
    tx.objectStore('meta').delete(`last_band:${kidId}`);
    tx.objectStore('meta').delete(`seen_terms:${kidId}`);
    tx.objectStore('meta').delete(`draft:${kidId}`);
    for (const store of ['sessions', 'attempts', 'skill_overrides']) {
      const idx = tx.objectStore(store).index('kid_id');
      idx.openKeyCursor(IDBKeyRange.only(kidId)).onsuccess = (e) => {
        const cur = e.target.result;
        if (cur) {
          tx.objectStore(store).delete(cur.primaryKey);
          cur.continue();
        }
      };
    }
    await txDone(tx);
  }

  // ---- attempts and overrides ----
  // Saves a finished problem and drops its draft together, so a problem can
  // never be both finished and waiting to be finished.
  async function saveAttempt(attempt) {
    const db = await open();
    const tx = db.transaction(['attempts', 'meta'], 'readwrite');
    tx.objectStore('attempts').put(attempt);
    tx.objectStore('meta').delete(`draft:${attempt.kid_id}`);
    await txDone(tx);
    return attempt;
  }

  async function countAttempts() {
    const db = await open();
    return reqP(db.transaction('attempts').objectStore('attempts').count());
  }

  async function attemptsFor(kidId, skillId) {
    const db = await open();
    return reqP(db.transaction('attempts').objectStore('attempts').index('kid_skill').getAll([kidId, skillId]));
  }

  async function getOverride(kidId, skillId) {
    return (await get('skill_overrides', [kidId, skillId])) || null;
  }

  // ---- sessions ----
  async function startSession(kidId, band) {
    const s = { id: MG.util.uuid(), kid_id: kidId, band, started_at: MG.util.nowIso(), ended_at: null };
    await put('sessions', s);
    return s;
  }

  async function endSession(session) {
    if (!session) return;
    await put('sessions', { ...session, ended_at: MG.util.nowIso() });
  }

  // ---- backup and restore ----
  async function exportAll() {
    const data = {};
    for (const store of DATA_STORES) data[store] = await getAll(store);
    return data;
  }

  // Writes the records chosen by MG.backup.planMerge in one transaction, so a
  // restore either lands completely or not at all.
  async function applyMerge(plan) {
    const db = await open();
    const tx = db.transaction(DATA_STORES, 'readwrite');
    for (const store of DATA_STORES) {
      for (const rec of plan.put[store] || []) tx.objectStore(store).put(rec);
    }
    await txDone(tx);
  }

  // Ask the browser not to clear our data when space runs low. Chrome grants
  // this to installed (home-screen) apps; Safari grants it more readily to them.
  async function requestPersistence() {
    try {
      if (!navigator.storage || !navigator.storage.persist) return null;
      if (await navigator.storage.persisted()) return true;
      return await navigator.storage.persist();
    } catch (e) {
      return null;
    }
  }

  // Asks once each time the game opens. Browsers say yes more readily once the
  // game is installed or played often, so a no is asked again next time.
  let asking = null;
  function protect() {
    if (!asking) asking = requestPersistence();
    return asking;
  }

  async function isPersisted() {
    try {
      if (!navigator.storage || !navigator.storage.persisted) return null;
      return await navigator.storage.persisted();
    } catch (e) {
      return null;
    }
  }

  return {
    DB_VERSION, DATA_STORES, open,
    getMeta, setMeta, deleteMeta,
    listKids, saveKid, listRemovedKids, removeKid, bringBackKid, purgeRemoved, getAllByKid,
    saveAttempt, countAttempts, attemptsFor, getOverride,
    startSession, endSession,
    exportAll, applyMerge,
    requestPersistence, protect, isPersisted,
  };
})();
