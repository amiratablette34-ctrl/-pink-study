/* Pink Study — persistance IndexedDB */
const DB = (() => {
  const NAME = 'pink-study';
  const VERSION = 1;
  const STORES = [
    'settings',   // key-value
    'photos',     // {id, dataUrl}
    'quotes',     // {id, text}
    'courses',    // {id, day, start, end, subject, room, color}
    'revisions',  // {id, subject, date, done}
    'tasks',      // {id, text, date, done}
    'meals',      // {id, name, food, kcal, date}
    'workouts',   // {id, exercise, muscle, weight, reps, sets, date}
    'decks',      // {id, name}
    'cards',      // {id, deckId, front, back}
    'notes'       // {id, title, text, drawing}
  ];

  let dbPromise = null;

  function open() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(NAME, VERSION);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        for (const s of STORES) {
          if (!db.objectStoreNames.contains(s)) {
            db.createObjectStore(s, { keyPath: 'id' });
          }
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return dbPromise;
  }

  function tx(store, mode, fn) {
    return open().then(
      (db) =>
        new Promise((resolve, reject) => {
          const t = db.transaction(store, mode);
          const s = t.objectStore(store);
          const out = fn(s);
          t.oncomplete = () => resolve(out && out.result !== undefined ? out.result : undefined);
          t.onerror = () => reject(t.error);
        })
    );
  }

  return {
    async getAll(store) {
      const db = await open();
      return new Promise((resolve, reject) => {
        const req = db.transaction(store, 'readonly').objectStore(store).getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => reject(req.error);
      });
    },
    async get(store, id) {
      const db = await open();
      return new Promise((resolve, reject) => {
        const req = db.transaction(store, 'readonly').objectStore(store).get(id);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
    },
    async put(store, value) {
      return tx(store, 'readwrite', (s) => s.put(value));
    },
    async del(store, id) {
      return tx(store, 'readwrite', (s) => s.delete(id));
    },
    async clear(store) {
      return tx(store, 'readwrite', (s) => s.clear());
    },
    async getSetting(key, fallback) {
      const row = await this.get('settings', key);
      return row ? row.value : fallback;
    },
    async setSetting(key, value) {
      return this.put('settings', { id: key, value });
    },
    async exportAll() {
      const out = {};
      for (const s of STORES) out[s] = await this.getAll(s);
      return out;
    },
    async importAll(data) {
      for (const s of STORES) {
        if (!Array.isArray(data[s])) continue;
        await this.clear(s);
        for (const row of data[s]) await this.put(s, row);
      }
    },
    STORES
  };
})();
