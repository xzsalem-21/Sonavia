/* SONAVIA · 2026 (C) Xavier Z.P. Todos los derechos reservados.
   Copia archivos al almacenamiento privado de SONAVIA (OPFS) para no depender
   de permisos de carpetas. Todo se queda en el dispositivo. */
'use strict';
const CHUNK = 8 * 1024 * 1024;
const safe = n => (n === '.' || n === '..' || !n) ? '_' + n : n.replace(/[\\/\u0000]/g, '_');

self.onmessage = async e => {
  const { id, dirName, path, file } = e.data;
  try {
    let dir = await navigator.storage.getDirectory();
    const parts = path.split('/');
    for (const p of ['biblioteca', dirName, ...parts.slice(0, -1)]) dir = await dir.getDirectoryHandle(safe(p), { create: true });
    const fh = await dir.getFileHandle(safe(parts[parts.length - 1]), { create: true });
    const existing = await fh.getFile();
    if (existing.size === file.size && file.size > 0) { self.postMessage({ id, done: true, skipped: true }); return; }
    const h = await fh.createSyncAccessHandle();
    try {
      h.truncate(0);
      let off = 0, last = 0;
      while (off < file.size) {
        const buf = new Uint8Array(await file.slice(off, off + CHUNK).arrayBuffer());
        h.write(buf, { at: off });
        off += buf.length;
        if (off - last > 32 * 1024 * 1024) { last = off; self.postMessage({ id, progress: off }); }
      }
      h.flush();
    } finally { h.close(); }
    self.postMessage({ id, done: true });
  } catch (err) {
    self.postMessage({ id, error: (err && err.name === 'QuotaExceededError') ? 'sin espacio' : String(err && err.message || err) });
  }
};
