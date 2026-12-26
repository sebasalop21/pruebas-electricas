/* Almacenamiento en el celular con IndexedDB.
   pruebas: cada prueba con sus datos y lecturas.
   archivos: fotos, logos, firmas y certificados (como Blob).
   ajustes: firmantes, logos, instrumentos, marcas aprendidas y datos de la empresa. */
(function (G) {
  'use strict';
  const NOMBRE = 'pruebas-electricas', VERSION = 1;
  let dbp = null, memoria = null;

  function abrir() {
    if (dbp) return dbp;
    dbp = new Promise((ok, mal) => {
      let req;
      try { req = indexedDB.open(NOMBRE, VERSION); } catch (e) { mal(e); return; }
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('pruebas')) db.createObjectStore('pruebas', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('archivos')) db.createObjectStore('archivos', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('ajustes')) db.createObjectStore('ajustes', { keyPath: 'k' });
      };
      req.onsuccess = () => ok(req.result);
      req.onerror = () => mal(req.error);
      req.onblocked = () => mal(new Error('bloqueada'));
    }).catch((e) => { memoria = { pruebas: new Map(), archivos: new Map(), ajustes: new Map() }; return null; });
    return dbp;
  }
  function tx(store, modo, fn) {
    return abrir().then((db) => {
      if (!db) { return fn(null, memoria[store]); }
      return new Promise((ok, mal) => {
        const t = db.transaction(store, modo); const s = t.objectStore(store);
        let res; const r = fn(s, null);
        if (r && 'onsuccess' in r) r.onsuccess = () => { res = r.result; };
        t.oncomplete = () => ok(res); t.onerror = () => mal(t.error); t.onabort = () => mal(t.error);
      });
    });
  }
  const API = {
    listo: () => abrir().then((db) => !!db),
    enMemoria: () => !!memoria,
    put: (store, obj) => tx(store, 'readwrite', (s, m) => { if (m) { m.set(obj.id || obj.k, obj); return null; } return s.put(obj); }),
    get: (store, id) => tx(store, 'readonly', (s, m) => m ? null : s.get(id)).then((r) => memoria ? memoria[store].get(id) : r),
    del: (store, id) => tx(store, 'readwrite', (s, m) => { if (m) { m.delete(id); return null; } return s.delete(id); }),
    all: (store) => tx(store, 'readonly', (s, m) => m ? null : s.getAll()).then((r) => memoria ? Array.from(memoria[store].values()) : (r || [])),
    // Archivos
    guardarArchivo: (blob, nombre, extra) => { const id = 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); return API.put('archivos', Object.assign({ id: id, blob: blob, nombre: nombre || '', tipo: blob.type || '' }, extra || {})).then(() => id); },
    archivo: (id) => id ? API.get('archivos', id) : Promise.resolve(null),
    // Ajustes
    ajustes: () => API.get('ajustes', 'cfg').then((a) => Object.assign({ k: 'cfg', firmantes: [], logos: [], instrumentos: [], marcasExtra: [], empresa: { nombre: '', nit: '', ciudad: '' } }, a || {})),
    guardarAjustes: (a) => API.put('ajustes', Object.assign({}, a, { k: 'cfg' })),
    persistir: () => { try { if (navigator.storage && navigator.storage.persist) return navigator.storage.persist(); } catch (e) {} return Promise.resolve(false); }
  };
  G.DB = API;
})(window);
