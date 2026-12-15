/* SONAVIA · Sonido, imagen y libertad.
   2026 (C) Xavier Z.P. Todos los derechos reservados.
   Reproductor local de música y vídeo. Todo se queda en el dispositivo:
   - Los archivos se leen desde las carpetas que elijas (no se copian).
   - La biblioteca, carátulas, favoritos, historial y posiciones van en IndexedDB.
*/
'use strict';

/* ============================== Utilidades ============================== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const enc = encodeURIComponent, dec = decodeURIComponent;
const sleep = ms => new Promise(r => setTimeout(r, ms));
function fmt(sec) {
  if (!isFinite(sec) || sec < 0) return '–:––';
  sec = Math.floor(sec);
  const h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60, s = sec % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`;
}
function fmtBytes(b) {
  if (!b) return '0 B';
  const u = ['B', 'KB', 'MB', 'GB', 'TB']; let i = 0;
  while (b >= 1024 && i < u.length - 1) { b /= 1024; i++; }
  return b.toFixed(i ? 1 : 0).replace('.', ',') + ' ' + u[i];
}
function debounce(fn, ms) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }
function shuffleArr(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
async function pool(items, n, fn) {
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => {
    while (i < items.length) { const k = i++; try { await fn(items[k], k); } catch (e) { console.warn(e); } }
  }));
}
function waitEvt(el, ev, ms) {
  return new Promise((res, rej) => {
    const t = setTimeout(() => { clean(); rej(new Error('timeout')); }, ms);
    const ok = () => { clean(); res(); }, ko = () => { clean(); rej(new Error('error')); };
    function clean() { clearTimeout(t); el.removeEventListener(ev, ok); el.removeEventListener('error', ko); }
    el.addEventListener(ev, ok); el.addEventListener('error', ko);
  });
}

/* ================================ Iconos ================================ */
const IP = {
  play: 'M8 5v14l11-7z', pause: 'M6 19h4V5H6v14zm8-14v14h4V5h-4z',
  next: 'M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z', prev: 'M6 6h2v12H6zm3.5 6l8.5 6V6z',
  shuffle: 'M10.59 9.17L5.41 4 4 5.41l5.17 5.17 1.42-1.41zM14.5 4l2.04 2.04L4 18.59 5.41 20 17.96 7.46 20 9.5V4h-5.5zm.33 9.41l-1.41 1.41 3.13 3.13L14.5 20H20v-5.5l-2.04 2.04-3.13-3.13z',
  repeat: 'M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4z',
  repeat1: 'M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4zm-4-2V9h-1l-2 1v1h1.5v4H13z',
  heart: 'M16.5 3c-1.74 0-3.41.81-4.5 2.09C10.91 3.81 9.24 3 7.5 3 4.42 3 2 5.42 2 8.5c0 3.78 3.4 6.86 8.55 11.54L12 21.35l1.45-1.32C18.6 15.36 22 12.28 22 8.5 22 5.42 19.58 3 16.5 3z',
  heartO: 'M16.5 3c-1.74 0-3.41.81-4.5 2.09C10.91 3.81 9.24 3 7.5 3 4.42 3 2 5.42 2 8.5c0 3.78 3.4 6.86 8.55 11.54L12 21.35l1.45-1.32C18.6 15.36 22 12.28 22 8.5 22 5.42 19.58 3 16.5 3zm-4.4 15.55l-.1.1-.1-.1C7.14 14.24 4 11.39 4 8.5 4 6.5 5.5 5 7.5 5c1.54 0 3.04.99 3.57 2.36h1.87C13.46 5.99 14.96 5 16.5 5c2 0 3.5 1.5 3.5 3.5 0 2.89-3.14 5.74-7.9 10.05z',
  home: 'M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z',
  music: 'M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z',
  video: 'M18 4l2 4h-3l-2-4h-2l2 4h-3l-2-4H8l2 4H7L5 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V4h-4z',
  star: 'M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z',
  history: 'M13 3a9 9 0 0 0-9 9H1l3.89 3.89.07.14L9 12H6c0-3.87 3.13-7 7-7s7 3.13 7 7-3.13 7-7 7c-1.93 0-3.68-.79-4.94-2.06l-1.42 1.42A8.954 8.954 0 0 0 13 21a9 9 0 0 0 0-18zm-1 5v5l4.28 2.54.72-1.21-3.5-2.08V8H12z',
  settings: 'M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.488.488 0 0 0-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.484.484 0 0 0-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z',
  search: 'M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z',
  more: 'M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z',
  plus: 'M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z',
  folder: 'M10 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z',
  files: 'M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z',
  queue: 'M15 6H3v2h12V6zm0 4H3v2h12v-2zM3 16h8v-2H3v2zM17 6v8.18c-.31-.11-.65-.18-1-.18-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3V8h3V6h-5z',
  close: 'M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z',
  full: 'M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z',
  pip: 'M19 7h-8v6h8V7zm2-4H3c-1.1 0-2 .9-2 2v14c0 1.1.9 1.98 2 1.98h18c1.1 0 2-.88 2-1.98V5c0-1.1-.9-2-2-2zm0 16.01H3V4.98h18v14.03z',
  vol: 'M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 7.97v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z',
  mute: 'M16.5 12A4.5 4.5 0 0 0 14 7.97v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51A8.796 8.796 0 0 0 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06a8.99 8.99 0 0 0 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z',
  user: 'M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z',
  disc: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 14.5c-2.49 0-4.5-2.01-4.5-4.5S9.51 7.5 12 7.5s4.5 2.01 4.5 4.5-2.01 4.5-4.5 4.5zm0-5.5c-.55 0-1 .45-1 1s.45 1 1 1 1-.45 1-1-.45-1-1-1z',
  list: 'M3 13h2v-2H3v2zm0 4h2v-2H3v2zm0-8h2V7H3v2zm4 4h14v-2H7v2zm0 4h14v-2H7v2zM7 7v2h14V7H7z',
  refresh: 'M17.65 6.35A7.958 7.958 0 0 0 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08A5.99 5.99 0 0 1 12 18c-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z',
  trash: 'M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z',
  lock: 'M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z',
  back: 'M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z',
  pc: 'M20 18c1.1 0 1.99-.9 1.99-2L22 6c0-1.1-.9-2-2-2H4c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2H0v2h24v-2h-4zM4 6h16v10H4V6z',
  phone: 'M17 1.01L7 1c-1.1 0-2 .9-2 2v18c0 1.1.9 2 2 2h10c1.1 0 2-.9 2-2V3c0-1.1-.9-1.99-2-1.99zM17 19H7V5h10v14z',
  tablet: 'M21 4H3c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h18c1.1 0 1.99-.9 1.99-2L23 6c0-1.1-.9-2-2-2zm-2 14H5V6h14v12z',
  edit: 'M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a.996.996 0 0 0 0-1.41l-2.34-2.34a.996.996 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z',
  check: 'M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z',
  playnext: 'M3 10h11v2H3zm0-4h11v2H3zm0 8h7v2H3zm13-1v8l6-4z',
  tag: 'M21.41 11.58l-9-9C12.05 2.22 11.55 2 11 2H4c-1.1 0-2 .9-2 2v7c0 .55.22 1.05.59 1.42l9 9c.36.36.86.58 1.41.58.55 0 1.05-.22 1.41-.59l7-7c.37-.36.59-.86.59-1.41 0-.55-.23-1.06-.59-1.42zM5.5 7C4.67 7 4 6.33 4 5.5S4.67 4 5.5 4 7 4.67 7 5.5 6.33 7 5.5 7z',
  download: 'M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z',
  help: 'M11 18h2v-2h-2v2zm1-16C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm0-14c-2.21 0-4 1.79-4 4h2c0-1.1.9-2 2-2s2 .9 2 2c0 2-3 1.75-3 5h2c0-2.25 3-2.5 3-5 0-2.21-1.79-4-4-4z',
  shield: 'M12 1 3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm-2 16-4-4 1.41-1.41L10 14.17l6.59-6.59L18 9l-8 8z',
  chevron: 'M7.41 8.59 12 13.17l4.59-4.58L18 10l-6 6-6-6z',
  share: 'M16 5l-1.42 1.42-1.59-1.59V16h-1.98V4.83L9.42 6.42 8 5l4-4 4 4zm4 5v11c0 1.1-.9 2-2 2H6a2 2 0 0 1-2-2V10c0-1.11.89-2 2-2h3v2H6v11h12V10h-3V8h3a2 2 0 0 1 2 2z',
};
const ico = (n, cls = '') => `<svg viewBox="0 0 24 24" class="${cls}" aria-hidden="true"><path d="${IP[n]}"/></svg>`;

/* ============================== IndexedDB =============================== */
const DB = {
  db: null,
  open() {
    return new Promise((res, rej) => {
      const r = indexedDB.open('sonavia', 1);
      r.onupgradeneeded = () => {
        const d = r.result;
        d.createObjectStore('folders', { keyPath: 'id' });
        d.createObjectStore('items', { keyPath: 'id' });
        d.createObjectStore('images');
        d.createObjectStore('meta');
      };
      r.onsuccess = () => { this.db = r.result; res(); };
      r.onerror = () => rej(r.error);
    });
  },
  st(s, m = 'readonly') { return this.db.transaction(s, m).objectStore(s); },
  rq(r) { return new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); },
  get(s, k) { return this.rq(this.st(s).get(k)); },
  all(s) { return this.rq(this.st(s).getAll()); },
  count(s) { return this.rq(this.st(s).count()); },
  put(s, v, k) { return this.rq(k === undefined ? this.st(s, 'readwrite').put(v) : this.st(s, 'readwrite').put(v, k)); },
  del(s, k) { return this.rq(this.st(s, 'readwrite').delete(k)); },
  clear(s) { return this.rq(this.st(s, 'readwrite').clear()); },
  bulk(s, puts = [], dels = []) {
    return new Promise((res, rej) => {
      const t = this.db.transaction(s, 'readwrite'), o = t.objectStore(s);
      puts.forEach(v => o.put(v)); dels.forEach(k => o.delete(k));
      t.oncomplete = () => res(); t.onerror = () => rej(t.error);
    });
  },
};

/* ================================ Estado ================================ */
const DEFAULT_SETTINGS = { keepCopy: 'ask', tags: true, thumbs: true, thumbSize: 320, resume: true, autoCategory: true, volume: 1, speed: 1, autoplayVideos: true };
const S = {
  folders: [], items: new Map(), files: new Map(),       // id -> File | FileSystemFileHandle
  profiles: [], pid: null,
  user: null,
  settings: { ...DEFAULT_SETTINGS },
  img: new Map(), lists: {}, ix: null,
  scanning: 0, installEvt: null,
};
const blankUser = () => ({ favorites: [], history: [], positions: {}, playlists: [], plays: {}, watched: {} });
const saveUser = debounce(() => DB.put('meta', S.user, 'user:' + S.pid), 600);
const saveSettings = () => DB.put('meta', S.settings, 'settings');

/* ======================= Dispositivo y capacidades ====================== */
const UA = navigator.userAgent;
const DEV = (() => {
  const iPadOS = /Macintosh/.test(UA) && navigator.maxTouchPoints > 1;
  const ios = /iPhone|iPad|iPod/.test(UA) || iPadOS;
  const android = /Android/.test(UA);
  const tablet = /iPad/.test(UA) || iPadOS || (android && !/Mobile/.test(UA));
  const mobile = (ios || android) && !tablet;
  const os = ios ? 'ios' : android ? 'android' : /Windows/.test(UA) ? 'windows' : /Mac/.test(UA) ? 'mac' : /Linux|CrOS/.test(UA) ? 'linux' : 'otro';
  return {
    os, ios, android, tablet, mobile, desktop: !mobile && !tablet,
    kind: tablet ? 'Tablet' : mobile ? 'Móvil' : 'Ordenador',
    icon: tablet ? 'tablet' : mobile ? 'phone' : 'pc',
    app: !!window.SonaviaAndroid,
    dirPicker: 'showDirectoryPicker' in window && !window.SonaviaAndroid,
    webkitDir: 'webkitdirectory' in document.createElement('input') && !ios,
    persistentHandles: 'showDirectoryPicker' in window && 'FileSystemHandle' in window,
    standalone: !!window.SonaviaAndroid || matchMedia('(display-mode: standalone)').matches || navigator.standalone === true,
  };
})();

/* ===================== Lectura de etiquetas (ID3/FLAC) ================== */
const AUDIO_EXT = new Set(['mp3', 'm4a', 'aac', 'flac', 'ogg', 'oga', 'opus', 'wav', 'weba', 'wma', 'aiff', 'aif', 'alac', 'mka']);
const VIDEO_EXT = new Set(['mp4', 'm4v', 'mkv', 'webm', 'mov', 'ogv', 'avi', '3gp', 'ts', 'm2ts', 'wmv', 'mpg', 'mpeg']);
const COVER_RE = /^(cover|folder|front|album|albumart|portada|caratula|carátula)\.(jpe?g|png|webp)$/i;
const extOf = n => { const i = n.lastIndexOf('.'); return i < 0 ? '' : n.slice(i + 1).toLowerCase(); };

function decodeText(bytes, encByte) {
  try {
    let s;
    if (encByte === 0) s = new TextDecoder('latin1').decode(bytes);
    else if (encByte === 1) s = new TextDecoder(bytes[0] === 0xfe && bytes[1] === 0xff ? 'utf-16be' : 'utf-16le').decode(bytes);
    else if (encByte === 2) s = new TextDecoder('utf-16be').decode(bytes);
    else s = new TextDecoder('utf-8').decode(bytes);
    return s.replace(/\u0000+$/g, '').split('\u0000')[0].trim();
  } catch { return ''; }
}
function findTerm(b, start, encByte) {
  if (encByte === 1 || encByte === 2) { for (let i = start; i + 1 < b.length; i += 2) if (b[i] === 0 && b[i + 1] === 0) return i; return b.length; }
  for (let i = start; i < b.length; i++) if (b[i] === 0) return i;
  return b.length;
}
async function readID3(file) {
  const hd = new Uint8Array(await file.slice(0, 10).arrayBuffer());
  if (hd[0] !== 0x49 || hd[1] !== 0x44 || hd[2] !== 0x33) return null;
  const ver = hd[3], flags = hd[5];
  const ss = (b, o) => (b[o] & 0x7f) << 21 | (b[o + 1] & 0x7f) << 14 | (b[o + 2] & 0x7f) << 7 | (b[o + 3] & 0x7f);
  const size = Math.min(ss(hd, 6), 16 * 1024 * 1024);
  let b = new Uint8Array(await file.slice(10, 10 + size).arrayBuffer());
  if (flags & 0x80 && ver < 4) { // des-sincronización global
    const out = []; for (let i = 0; i < b.length; i++) { out.push(b[i]); if (b[i] === 0xff && b[i + 1] === 0) i++; } b = Uint8Array.from(out);
  }
  let p = 0;
  if (flags & 0x40) p = ver === 4 ? ss(b, 0) : ((b[0] << 24 | b[1] << 16 | b[2] << 8 | b[3]) + 4);
  const tags = {};
  const idLen = ver === 2 ? 3 : 4, hdr = ver === 2 ? 6 : 10;
  while (p + hdr <= b.length) {
    const id = String.fromCharCode(...b.subarray(p, p + idLen));
    if (!/^[A-Z0-9]{3,4}$/.test(id)) break;
    let fs = ver === 2 ? (b[p + 3] << 16 | b[p + 4] << 8 | b[p + 5]) : ver === 4 ? ss(b, p + 4) : (b[p + 4] << 24 | b[p + 5] << 16 | b[p + 6] << 8 | b[p + 7]) >>> 0;
    const d = b.subarray(p + hdr, p + hdr + fs);
    p += hdr + fs;
    if (!fs) continue;
    const map = { TIT2: 'title', TT2: 'title', TPE1: 'artist', TP1: 'artist', TALB: 'album', TAL: 'album', TPE2: 'albumArtist', TP2: 'albumArtist', TRCK: 'track', TRK: 'track', TPOS: 'disc', TPA: 'disc', TYER: 'year', TYE: 'year', TDRC: 'year', TCON: 'genre', TCO: 'genre' };
    if (map[id]) { if (!tags[map[id]]) tags[map[id]] = decodeText(d.subarray(1), d[0]); }
    else if ((id === 'APIC' || id === 'PIC') && !tags.picture) {
      const e = d[0]; let i = 1, mime;
      if (id === 'PIC') { const f = String.fromCharCode(...d.subarray(1, 4)).toLowerCase(); mime = f === 'png' ? 'image/png' : 'image/jpeg'; i = 4; }
      else { const z = findTerm(d, 1, 0); mime = new TextDecoder('latin1').decode(d.subarray(1, z)) || 'image/jpeg'; i = z + 1; if (!mime.includes('/')) mime = 'image/' + mime.toLowerCase(); }
      i++; // tipo de imagen
      const t = findTerm(d, i, e); i = t + (e === 1 || e === 2 ? 2 : 1);
      if (i < d.length) tags.picture = { mime, data: d.slice(i) };
    }
  }
  return tags;
}
async function readFLAC(file) {
  const sig = new Uint8Array(await file.slice(0, 4).arrayBuffer());
  if (String.fromCharCode(...sig) !== 'fLaC') return null;
  const tags = {}; let off = 4;
  for (let n = 0; n < 64; n++) {
    const h = new Uint8Array(await file.slice(off, off + 4).arrayBuffer());
    if (h.length < 4) break;
    const last = h[0] & 0x80, type = h[0] & 0x7f, len = h[1] << 16 | h[2] << 8 | h[3];
    off += 4;
    if (type === 0) {
      const d = new Uint8Array(await file.slice(off, off + len).arrayBuffer());
      const rate = (d[10] << 12) | (d[11] << 4) | (d[12] >> 4);
      const total = (d[13] & 0x0f) * 2 ** 32 + ((d[14] << 24 | d[15] << 16 | d[16] << 8 | d[17]) >>> 0);
      if (rate && total) tags.duration = total / rate;
    } else if (type === 4) {
      const d = new Uint8Array(await file.slice(off, off + len).arrayBuffer()), dv = new DataView(d.buffer);
      let p = 4 + dv.getUint32(0, true); const count = dv.getUint32(p, true); p += 4;
      const td = new TextDecoder();
      for (let i = 0; i < count && p < d.length; i++) {
        const l = dv.getUint32(p, true); p += 4;
        const s = td.decode(d.subarray(p, p + l)); p += l;
        const k = s.indexOf('='); if (k < 0) continue;
        const key = s.slice(0, k).toUpperCase(), val = s.slice(k + 1).trim();
        const m = { TITLE: 'title', ARTIST: 'artist', ALBUM: 'album', ALBUMARTIST: 'albumArtist', 'ALBUM ARTIST': 'albumArtist', TRACKNUMBER: 'track', DISCNUMBER: 'disc', DATE: 'year', YEAR: 'year', GENRE: 'genre' }[key];
        if (m && !tags[m]) tags[m] = val;
      }
    } else if (type === 6 && !tags.picture && len < 16e6) {
      const d = new Uint8Array(await file.slice(off, off + len).arrayBuffer()), dv = new DataView(d.buffer);
      let p = 4; const ml = dv.getUint32(p); p += 4;
      const mime = new TextDecoder().decode(d.subarray(p, p + ml)); p += ml;
      const dl = dv.getUint32(p); p += 4 + dl + 16;
      const len2 = dv.getUint32(p); p += 4;
      tags.picture = { mime: mime || 'image/jpeg', data: d.slice(p, p + len2) };
    }
    off += len;
    if (last) break;
  }
  return tags;
}

/* =============================== Biblioteca ============================= */
function cleanTitle(base) {
  return base.replace(/[_]+/g, ' ').replace(/^\s*\d{1,3}\s*[-.)_]\s*/, '').replace(/\s{2,}/g, ' ').trim() || base;
}
function guessCategory(path, name) {
  const n = norm(path);
  if (/document|docu\b|docus/.test(n)) return 'documentales';
  if (/pelicul|movie|film|cine\b|cinema/.test(n)) return 'peliculas';
  if (/serie|season|temporada|\bs\d\de\d\d/.test(n)) return 'series';
  if (/dcim|camera|camara|grabacion|personal|familia|whatsapp|telegram|screen|captura|vacacion|viaje|casero|movil|gopro|drone|dji/.test(n)) return 'personales';
  if (/^(vid|img|pxl|mov|dsc|gopr|dji|mvi|video)[_-]?\d{6,}/i.test(name) || /^\d{8}[_-]\d{6}/.test(name)) return 'personales';
  return 'otros';
}
const CATS = { peliculas: 'Películas', personales: 'Grabaciones personales', documentales: 'Documentales', series: 'Series', otros: 'Otros' };
const catOf = it => it.categoryOverride || it.category || 'otros';

function buildItem(folder, path, name, type, file, old) {
  const parts = path.split('/'), base = name.replace(/\.[^.]+$/, '');
  const it = {
    id: folder.id + '::' + path, folderId: folder.id, path, name, type, ext: extOf(name),
    size: file.size, mtime: file.lastModified,
    added: old?.added ?? (folder.scanned ? Date.now() : file.lastModified || Date.now()),
    title: cleanTitle(base),
  };
  if (old?.categoryOverride) it.categoryOverride = old.categoryOverride;
  const dirs = parts.slice(0, -1);
  if (type === 'audio') {
    it.album = dirs.length ? dirs[dirs.length - 1] : '';
    it.artist = dirs.length >= 2 ? dirs[dirs.length - 2] : '';
    const m = base.match(/^(?:\d{1,3}[\s.\-_]+)?(.+?)\s+-\s+(.+)$/);
    if (m) { if (!it.artist || dirs.length < 2) it.artist = m[1].trim(); it.title = m[2].trim(); }
    const tn = base.match(/^(\d{1,3})[\s.\-_]/); if (tn) it.track = +tn[1];
  } else {
    it.dir = dirs.join('/');
    it.category = guessCategory(folder.name + '/' + path, name);
  }
  return it;
}

async function storeImage(id, blob) { await DB.put('images', blob, id); S.img.delete(id); return id; }
async function imgURL(id) {
  if (!id) return null;
  if (S.img.has(id)) return S.img.get(id);
  const p = DB.get('images', id).then(b => b ? URL.createObjectURL(b) : null).catch(() => null);
  S.img.set(id, p);
  return p;
}
function hydrate(root = document) {
  $$('img[data-img]:not([src])', root).forEach(async im => {
    const u = await imgURL(im.dataset.img);
    if (u) im.src = u; else im.remove();
  });
}

const Scan = {
  progress(txt) {
    const el = $('#scanStatus');
    if (txt) { el.hidden = false; el.innerHTML = `<span>${esc(txt)}</span>`; el.title = txt; }
    else el.hidden = true;
  },
  /* entries: iterable asíncrono de {path, name, file?|handle?}; full: borrar los que ya no estén */
  async run(folder, entries, full = true) {
    S.scanning++;
    const seen = new Set(), covers = new Map(), work = [];
    let found = 0;
    try {
      this.progress(`Buscando en ${folder.name}…`);
      for await (const e of entries) {
        const dirPath = e.path.includes('/') ? e.path.slice(0, e.path.lastIndexOf('/')) : '';
        if (COVER_RE.test(e.name)) { covers.set(dirPath, e); continue; }
        const ext = extOf(e.name);
        const type = AUDIO_EXT.has(ext) ? 'audio' : VIDEO_EXT.has(ext) ? 'video' : null;
        if (!type) continue;
        const id = folder.id + '::' + e.path;
        seen.add(id); S.files.set(id, e.file || e.handle);
        work.push({ id, e, type, dirPath });
        if (++found % 50 === 0) this.progress(`${folder.name}: ${found} archivos encontrados…`);
      }
      const puts = [], storedCovers = new Set(), folderCovers = new Map();
      let done = 0;
      await pool(work, 4, async ({ id, e, type, dirPath }) => {
        const file = e.file || await e.handle.getFile();
        const old = S.items.get(id);
        done++;
        if (done % 25 === 0) this.progress(`${folder.name}: analizando ${done}/${work.length}`);
        if (old && old.size === file.size && old.mtime === file.lastModified) return;
        const it = buildItem(folder, e.path, e.name, type, file, old);
        if (old?.thumb && old.size === file.size) it.thumb = old.thumb;
        if (type === 'audio' && S.settings.tags) {
          try {
            const t = (it.ext === 'flac' ? await readFLAC(file) : null) || await readID3(file);
            if (t) {
              for (const k of ['title', 'artist', 'album', 'albumArtist', 'genre']) if (t[k]) it[k] = t[k];
              if (t.track) it.track = parseInt(t.track) || it.track;
              if (t.disc) it.disc = parseInt(t.disc) || undefined;
              if (t.year) it.year = String(t.year).slice(0, 4);
              if (t.duration) it.duration = t.duration;
              if (t.picture?.data?.length) {
                const key = 'c:' + (it.album ? norm(it.albumArtist || it.artist) + '|' + norm(it.album) : it.id);
                if (!storedCovers.has(key)) { storedCovers.add(key); await storeImage(key, new Blob([t.picture.data], { type: t.picture.mime })); }
                it.cover = key;
              }
            }
          } catch (err) { console.warn('Etiquetas', e.path, err); }
        }
        if (!it.cover && covers.has(dirPath)) {
          if (!folderCovers.has(dirPath)) {
            const c = covers.get(dirPath), key = 'f:' + folder.id + '::' + dirPath;
            folderCovers.set(dirPath, (async () => { const src = c.file || await c.handle.getFile(); return storeImage(key, src instanceof RemoteFile ? await src.blob() : src); })());
          }
          it.cover = await folderCovers.get(dirPath);
        }
        S.items.set(id, it); puts.push(it);
      });
      const dels = [];
      if (full) for (const [id, it] of S.items) if (it.folderId === folder.id && !seen.has(id)) { S.items.delete(id); S.files.delete(id); dels.push(id); }
      await DB.bulk('items', puts, dels);
      folder.scanned = Date.now(); folder.count = seen.size;
      await DB.put('folders', folder);
      buildIndex();
      if (puts.length || dels.length) toast(`${folder.name}: ${puts.length} nuevos o cambiados${dels.length ? `, ${dels.length} eliminados` : ''}`);
    } catch (err) {
      console.error(err); toast('Error al leer ' + folder.name + ': ' + err.message);
    } finally {
      S.scanning--; if (!S.scanning) this.progress(null);
      render(); Bg.run();
    }
  },
};

async function* walkHandle(dir, prefix = '') {
  for await (const [name, h] of dir.entries()) {
    if (name.startsWith('.') || name.startsWith('$')) continue;
    const p = prefix ? prefix + '/' + name : name;
    if (h.kind === 'directory') yield* walkHandle(h, p);
    else yield { path: p, name, handle: h };
  }
}

/* --- Añadir carpetas --- */
async function addFolderPicker() {
  if (DEV.app) return addFolderAndroid();
  if (!DEV.dirPicker) return addFolderInput();
  let dir;
  try { dir = await window.showDirectoryPicker({ id: 'sonavia', mode: 'read' }); }
  catch (e) { if (e.name !== 'AbortError') toast('No se pudo abrir la carpeta: ' + e.message); return; }
  for (const f of S.folders) if (f.kind === 'handle' && await f.handle.isSameEntry?.(dir)) { toast('Esa carpeta ya está añadida'); return scanFolder(f); }
  const folder = { id: 'H' + uid(), name: dir.name, kind: 'handle', handle: dir, device: DEV.kind, added: Date.now(), status: 'ok' };
  S.folders.push(folder); await DB.put('folders', folder);
  requestPersist();
  render();
  await Scan.run(folder, walkHandle(dir));
}
function addFolderInput() { $('#dirInput').value = ''; $('#dirInput').click(); }
function addFilesInput() { $('#filesInput').value = ''; $('#filesInput').click(); }

async function onInputFiles(list, fromDir) {
  const files = [...list];
  if (!files.length) return;
  const groups = new Map();
  for (const f of files) {
    const rel = fromDir && f.webkitRelativePath ? f.webkitRelativePath : '';
    const root = rel ? rel.split('/')[0] : 'Archivos sueltos';
    const path = rel ? rel.split('/').slice(1).join('/') : f.name;
    if (!groups.has(root)) groups.set(root, []);
    groups.get(root).push({ path, name: f.name, file: f });
  }
  requestPersist();
  for (const [root, entries] of groups) {
    const id = 'S:' + norm(root);
    let folder = S.folders.find(f => f.id === id);
    if (!folder) { folder = { id, name: root, kind: 'session', device: DEV.kind, added: Date.now() }; S.folders.push(folder); }
    folder.status = 'ok';
    await DB.put('folders', { ...folder });
    await Scan.run(folder, entries, root !== 'Archivos sueltos' && folder.kind !== 'internal');
    await maybeKeepCopy(folder, entries);
  }
}

/* --- Copia dentro de SONAVIA (almacenamiento privado, sin permisos) --- */
const OPFS_OK = !!navigator.storage?.getDirectory && 'Worker' in window;
const opfsName = id => encodeURIComponent(id);
async function opfsDir(folderId, create = false) {
  const root = await navigator.storage.getDirectory();
  const lib = await root.getDirectoryHandle('biblioteca', { create: true });
  return lib.getDirectoryHandle(opfsName(folderId), { create });
}
const Copier = {
  w: null, n: 0, cb: new Map(),
  worker() {
    if (!this.w) {
      this.w = new Worker('opfs-worker.js');
      this.w.onmessage = e => {
        const c = this.cb.get(e.data.id); if (!c) return;
        if (e.data.progress != null) return c.p(e.data.progress);
        this.cb.delete(e.data.id);
        e.data.error ? c.rej(new Error(e.data.error)) : c.res(e.data);
      };
    }
    return this.w;
  },
  copy(dirName, path, file, onp) {
    return new Promise((res, rej) => { const id = ++this.n; this.cb.set(id, { res, rej, p: onp || (() => { }) }); this.worker().postMessage({ id, dirName, path, file }); });
  },
};
const isMediaName = n => AUDIO_EXT.has(extOf(n)) || VIDEO_EXT.has(extOf(n)) || COVER_RE.test(n);
async function freeSpace() {
  const e = await navigator.storage?.estimate?.().catch(() => null);
  return e ? { free: Math.max(0, e.quota - e.usage), quota: e.quota, usage: e.usage } : null;
}
/* Pregunta (según ajuste) y copia los archivos al almacenamiento de SONAVIA */
async function maybeKeepCopy(folder, entries) {
  if (!OPFS_OK || S.settings.keepCopy === 'never') return;
  const list = entries.filter(e => e.file && isMediaName(e.name));
  if (!list.length) return;
  const total = list.reduce((s, e) => s + e.file.size, 0);
  const sp = await freeSpace();
  if (folder.kind !== 'internal' && S.settings.keepCopy === 'ask') {
    const r = await dialog(`<h3>¿Guardar «${esc(folder.name)}» dentro de SONAVIA?</h3>
      <p class="muted">Así no tendrás que volver a seleccionar ni dar permisos nunca más en este ${DEV.kind.toLowerCase()}. Los archivos se copian al espacio privado de la app y <b>no salen del dispositivo</b>.</p>
      <p class="small">Ocupará <b>${fmtBytes(total)}</b>${sp ? ` · disponible para SONAVIA: <b>${fmtBytes(sp.free)}</b>` : ''}.</p>
      <label class="setting" style="border:0"><span class="grow">Hacerlo siempre sin preguntar</span><span class="switch"><input type="checkbox" name="always"><span></span></span></label>
      <div class="acts"><button class="btn pri" value="ok">Guardar en SONAVIA</button><button class="btn" value="">Ahora no</button></div>`);
    const always = $('#dlgForm').always?.checked;
    if (r !== 'ok') return;
    if (always) { S.settings.keepCopy = 'always'; saveSettings(); }
  }
  if (sp && total > sp.free * 0.95) { toast(`No hay espacio suficiente: hacen falta ${fmtBytes(total)} y quedan ${fmtBytes(sp.free)}`); return; }
  await navigator.storage?.persist?.().catch(() => { });
  S.scanning++;
  let done = 0, bytes = 0, fails = 0;
  try {
    for (const e of list) {
      Scan.progress(`Guardando en SONAVIA ${done + 1}/${list.length} · ${fmtBytes(bytes)} de ${fmtBytes(total)}`);
      try { await Copier.copy(opfsName(folder.id), e.path, e.file, p => Scan.progress(`Guardando en SONAVIA ${done + 1}/${list.length} · ${fmtBytes(bytes + p)} de ${fmtBytes(total)}`)); }
      catch (err) { fails++; if (err.message === 'sin espacio') { toast('Se ha llenado el espacio disponible'); break; } }
      done++; bytes += e.file.size;
    }
    if (done - fails > 0) {
      folder.kind = 'internal'; folder.status = 'ok';
      await DB.put('folders', folder);
      toast(fails ? `Guardado con ${fails} errores` : `«${folder.name}» guardada en SONAVIA: ya no pedirá permisos`);
    }
  } finally { S.scanning--; if (!S.scanning) Scan.progress(null); updateBanner(); render(); }
}
async function linkInternal(f) {
  try {
    const d = await opfsDir(f.id);
    for await (const e of walkHandle(d)) { const id = f.id + '::' + e.path; if (S.items.has(id)) S.files.set(id, e.handle); }
    f.status = 'ok';
  } catch (err) { console.warn('OPFS', err); f.status = 'off'; }
}
/* PC: el primer clic o tecla reactiva el permiso de las carpetas recordadas */
function armAutoUnlock() {
  if (!S.folders.some(f => f.kind === 'handle' && f.status !== 'ok')) return;
  const h = ev => {
    if (ev.target.closest?.('[data-act="unlock"]')) return; // ese botón ya lo hace
    removeEventListener('pointerdown', h, true); removeEventListener('keydown', h, true);
    unlockAll();
  };
  addEventListener('pointerdown', h, true); addEventListener('keydown', h, true);
}

/* --- App Android: carpetas con permiso permanente (Storage Access Framework) --- */
class RemoteFile {
  constructor(o) { this.url = o.url; this.size = o.size || 0; this.lastModified = o.mtime || 0; this.name = o.name; this.type = ''; }
  slice(a = 0, b = this.size) {
    const u = this.url, end = Math.min(b, this.size);
    return { arrayBuffer: async () => {
      if (end <= a) return new ArrayBuffer(0);
      const r = await fetch(u, { headers: { Range: `bytes=${a}-${end - 1}` } });
      return r.arrayBuffer();
    } };
  }
  async blob() { return (await fetch(this.url)).blob(); }
}
const Native = {
  n: 0, cb: new Map(),
  call(fn, ...args) {
    return new Promise(res => { const id = 'r' + (++this.n); this.cb.set(id, res); window.SonaviaAndroid[fn](...args, id); });
  },
  done(id, json) { const r = this.cb.get(id); this.cb.delete(id); if (r) r(json ? JSON.parse(json) : null); },
};
window.SonaviaNative = { done: (id, j) => Native.done(id, j) };
async function addFolderAndroid() {
  const r = await Native.call('pickFolder');
  if (!r?.uri) return;
  const id = 'A:' + r.uri;
  let folder = S.folders.find(f => f.id === id);
  if (!folder) { folder = { id, name: r.name || 'Carpeta', kind: 'android', uri: r.uri, device: DEV.kind, added: Date.now(), status: 'ok' }; S.folders.push(folder); }
  folder.status = 'ok';
  await DB.put('folders', folder);
  render();
  await scanAndroid(folder);
}
async function scanAndroid(f) {
  if (!DEV.app) { f.status = 'off'; return; }
  if (!window.SonaviaAndroid.hasFolder(f.uri)) { f.status = 'off'; updateBanner(); return; }
  f.status = 'ok';
  Scan.progress(`Leyendo ${f.name}…`);
  const r = await Native.call('scanFolder', f.uri);
  if (!r) { f.status = 'off'; Scan.progress(null); toast(`No se pudo leer «${f.name}»`); return; }
  const tok = window.SonaviaAndroid.token();
  const entries = r.files.map(x => ({ path: x.path, name: x.name, file: new RemoteFile({ url: `/media?t=${tok}&u=${encodeURIComponent(x.uri)}`, size: x.size, mtime: x.mtime, name: x.name }) }));
  return Scan.run(f, entries, true);
}

async function scanFolder(f) {
  if (f.kind === 'android') return scanAndroid(f);
  if (f.kind === 'handle') {
    if (!await ensurePerm(f, true)) return;
    return Scan.run(f, walkHandle(f.handle));
  }
  if (f.kind === 'internal') { await linkInternal(f); toast(`«${f.name}» está guardada en SONAVIA. Para añadir más, vuelve a elegir la carpeta o los archivos.`); return; }
  toast(`Vuelve a seleccionar «${f.name}» para actualizarla`);
  return f.name === 'Archivos sueltos' ? addFilesInput() : addFolderInput();
}
async function ensurePerm(f, ask) {
  try {
    let p = await f.handle.queryPermission({ mode: 'read' });
    if (p !== 'granted' && ask) p = await f.handle.requestPermission({ mode: 'read' });
    f.status = p === 'granted' ? 'ok' : 'lock';
    return p === 'granted';
  } catch { f.status = 'lock'; return false; }
}
async function unlockAll() {
  for (const f of S.folders.filter(f => f.kind === 'handle' && f.status !== 'ok')) {
    if (await ensurePerm(f, true)) await Scan.run(f, walkHandle(f.handle));
  }
  updateBanner(); render();
}
async function removeFolder(f) {
  if (!await confirmDlg(`¿Quitar «${f.name}» de SONAVIA?`, f.kind === 'internal' ? 'Se borra la copia guardada dentro de SONAVIA y se libera su espacio. Tus archivos originales no se tocan.' : 'Los archivos no se borran de tu dispositivo; solo desaparecen de la biblioteca.')) return;
  const dels = [];
  for (const [id, it] of S.items) if (it.folderId === f.id) { S.items.delete(id); S.files.delete(id); dels.push(id); }
  await DB.bulk('items', [], dels); await DB.del('folders', f.id);
  if (f.kind === 'android' && DEV.app) try { window.SonaviaAndroid.releaseFolder(f.uri); } catch { }
  if (f.kind === 'internal') try { const root = await navigator.storage.getDirectory(); const lib = await root.getDirectoryHandle('biblioteca'); await lib.removeEntry(opfsName(f.id), { recursive: true }); } catch (e) { console.warn(e); }
  S.folders = S.folders.filter(x => x !== f);
  buildIndex(); updateBanner(); render();
}
function requestPersist() { navigator.storage?.persist?.().catch(() => { }); }

/* --- Trabajo en segundo plano: duración y miniaturas --- */
const Bg = {
  running: false,
  async run() {
    if (this.running) return; this.running = true;
    try {
      const todo = [...S.items.values()].filter(it => S.files.has(it.id) && !it.probeFail &&
        (!it.duration || (it.type === 'video' && S.settings.thumbs && !it.thumb)));
      let batch = [], last = Date.now();
      for (const it of todo) {
        if (P.el && !P.el.paused && it.type === 'video' && DEV.mobile) await sleep(300); // no molestar a la reproducción en móviles
        await probe(it); batch.push(it);
        if (batch.length >= 15 || Date.now() - last > 4000) { await DB.bulk('items', batch); batch = []; last = Date.now(); softRender(); }
      }
      if (batch.length) { await DB.bulk('items', batch); softRender(); }
    } finally { this.running = false; }
  },
};
async function probe(it) {
  let file; try { file = await getFile(it.id); } catch { return; }
  const url = file instanceof RemoteFile ? file.url : URL.createObjectURL(file);
  const el = document.createElement(it.type === 'video' ? 'video' : 'audio');
  el.preload = 'metadata'; el.muted = true; el.playsInline = true;
  try {
    el.src = url;
    await waitEvt(el, 'loadedmetadata', 12000);
    if (isFinite(el.duration)) it.duration = el.duration;
    if (it.type === 'video') {
      it.w = el.videoWidth; it.h = el.videoHeight;
      if (S.settings.autoCategory && !it.categoryOverride && it.category === 'otros' && it.duration >= 3600) it.category = 'peliculas';
      if (S.settings.thumbs && !it.thumb && el.videoWidth) {
        const t = isFinite(el.duration) ? Math.min(Math.max(1, el.duration * 0.1), 90) : 1;
        el.currentTime = t;
        await waitEvt(el, 'seeked', 12000);
        const W = S.settings.thumbSize, H = Math.round(W * 9 / 16);
        const c = document.createElement('canvas'); c.width = W; c.height = H;
        const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
        const r = Math.min(W / el.videoWidth, H / el.videoHeight), dw = el.videoWidth * r, dh = el.videoHeight * r;
        g.drawImage(el, (W - dw) / 2, (H - dh) / 2, dw, dh);
        const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .78));
        if (blob) it.thumb = await storeImage('t:' + it.id, blob);
      }
    }
  } catch { it.probeFail = 1; }
  finally { el.removeAttribute('src'); el.load(); if (url.startsWith('blob:')) URL.revokeObjectURL(url); }
}
async function getFile(id) {
  const v = S.files.get(id);
  if (!v) throw new Error('no disponible');
  return (v instanceof File || v instanceof RemoteFile) ? v : v.getFile();
}

/* --- Índices derivados --- */
function buildIndex() {
  const songs = [], videos = [], artists = new Map(), albums = new Map(), cols = new Map();
  for (const it of S.items.values()) {
    if (it.type === 'audio') {
      songs.push(it);
      const aa = it.albumArtist || it.artist || 'Artista desconocido', al = it.album || 'Sin álbum';
      const ak = norm(aa) + '|' + norm(al);
      let A = albums.get(ak);
      if (!A) albums.set(ak, A = { key: ak, name: al, artist: aa, items: [], cover: null, year: it.year, added: 0 });
      A.items.push(it); if (!A.cover && it.cover) A.cover = it.cover; if (!A.year && it.year) A.year = it.year;
      A.added = Math.max(A.added, it.added || 0);
      const an = it.artist || aa, rk = norm(an);
      let R = artists.get(rk);
      if (!R) artists.set(rk, R = { key: rk, name: an, items: [], albums: new Set(), cover: null });
      R.items.push(it); R.albums.add(ak); if (!R.cover && it.cover) R.cover = it.cover;
      if (it.albumArtist && norm(it.albumArtist) !== rk) {
        const k2 = norm(it.albumArtist);
        let R2 = artists.get(k2); if (!R2) artists.set(k2, R2 = { key: k2, name: it.albumArtist, items: [], albums: new Set(), cover: null });
        R2.albums.add(ak); if (!R2.cover && it.cover) R2.cover = it.cover;
      }
    } else {
      videos.push(it);
      if (it.dir) {
        const ck = it.folderId + '::' + it.dir;
        let C = cols.get(ck);
        if (!C) cols.set(ck, C = { key: ck, name: it.dir.split('/').pop(), path: it.dir, folderId: it.folderId, items: [], thumb: null });
        C.items.push(it); if (!C.thumb && it.thumb) C.thumb = it.thumb;
      }
    }
  }
  const byTrack = (a, b) => (a.disc || 1) - (b.disc || 1) || (a.track || 999) - (b.track || 999) || a.title.localeCompare(b.title);
  albums.forEach(A => A.items.sort(byTrack));
  songs.sort((a, b) => a.title.localeCompare(b.title, 'es'));
  videos.sort((a, b) => a.title.localeCompare(b.title, 'es', { numeric: true }));
  cols.forEach(C => C.items.sort((a, b) => a.name.localeCompare(b.name, 'es', { numeric: true })));
  S.ix = { songs, videos, artists, albums, cols };
}

/* ============================== Reproductor ============================= */
const A = $('#audioEl'), V = $('#videoEl');
const P = { queue: [], orig: null, i: -1, repeat: 'off', shuffle: false, el: null, cur: null, url: null, lastSave: 0 };

function playList(ids, i = 0) {
  if (!ids?.length) return;
  P.queue = [...ids]; P.orig = null; P.i = i;
  if (P.shuffle) applyShuffle();
  loadCur(true);
}
function applyShuffle() {
  P.orig = [...P.queue];
  const cur = P.queue[P.i], rest = P.queue.filter((_, k) => k !== P.i);
  P.queue = [cur, ...shuffleArr(rest)]; P.i = 0;
}
async function loadCur(autoplay = true) {
  const id = P.queue[P.i], it = S.items.get(id);
  if (!it) return;
  if (!S.files.has(id)) return askReconnect(it);
  let file;
  try { file = await getFile(id); } catch { toast('No se pudo abrir el archivo; vuelve a conectar su carpeta'); return askReconnect(it); }
  savePos(true);
  const el = it.type === 'video' ? V : A, other = el === V ? A : V;
  other.pause(); other.removeAttribute('src'); other.load();
  if (P.url?.startsWith('blob:')) URL.revokeObjectURL(P.url);
  P.url = file instanceof RemoteFile ? file.url : URL.createObjectURL(file);
  if (it.type === 'video') closeNow();
  P.el = el; P.cur = it;
  el.src = P.url;
  el.volume = S.settings.volume; el.muted = !!S.muted;
  el.playbackRate = it.type === 'video' ? S.settings.speed : 1;
  if (it.type === 'video') showVideo(dock() === 'mini' ? 'mini' : 'expanded');
  else showVideo('hidden');
  const pos = S.user.positions[id];
  el.addEventListener('loadedmetadata', () => {
    if (S.settings.resume && pos > 10 && (it.type === 'video' || el.duration > 600) && pos < el.duration * .95) {
      el.currentTime = pos;
      toast(`Continuando en ${fmt(pos)}`, { label: 'Desde el inicio', fn: () => { el.currentTime = 0; } });
    }
    if (!it.duration && isFinite(el.duration)) { it.duration = el.duration; DB.put('items', it); }
  }, { once: true });
  if (autoplay) el.play().catch(err => { if (err.name !== 'AbortError') console.warn(err); });
  addHistory(id);
  updateSession(); renderPlayer(); markPlaying();
}
function toggle() { if (!P.el) { const ids = S.ix?.songs.map(s => s.id); return ids?.length && playList(ids, 0); } P.el.paused ? P.el.play() : P.el.pause(); }
function next(auto = false) {
  if (!P.queue.length) return;
  if (P.i < P.queue.length - 1) P.i++;
  else if (P.repeat === 'all') P.i = 0;
  else { if (auto) { P.el?.pause(); renderPlayer(); } return; }
  loadCur(true);
}
function prev() {
  if (P.el && P.el.currentTime > 3) { P.el.currentTime = 0; return; }
  if (P.i > 0) { P.i--; loadCur(true); } else if (P.el) P.el.currentTime = 0;
}
function savePos(force) {
  const it = P.cur, el = P.el;
  if (!it || !el || !isFinite(el.duration)) return;
  if (!(it.type === 'video' || el.duration > 600)) return;
  const now = Date.now();
  if (!force && now - P.lastSave < 4000) return;
  P.lastSave = now;
  if (el.currentTime > 10 && el.currentTime < el.duration * .95) S.user.positions[it.id] = Math.floor(el.currentTime);
  else if (el.currentTime >= el.duration * .95) { delete S.user.positions[it.id]; S.user.watched[it.id] = Date.now(); }
  saveUser();
}
function addHistory(id) {
  const h = S.user.history.filter(x => x.id !== id);
  h.unshift({ id, t: Date.now() });
  S.user.history = h.slice(0, 500);
  S.user.plays[id] = (S.user.plays[id] || 0) + 1;
  saveUser();
}
function enqueue(ids, nextUp) {
  if (!P.queue.length) return playList(ids, 0);
  if (nextUp) P.queue.splice(P.i + 1, 0, ...ids); else P.queue.push(...ids);
  if (P.orig) P.orig.push(...ids);
  toast(nextUp ? 'Se reproducirá a continuación' : 'Añadido a la cola');
  if (!$('#queuePanel').hidden) renderQueue();
}

for (const el of [A, V]) {
  el.addEventListener('timeupdate', () => { if (el === P.el) { updateProgress(); savePos(false); } });
  el.addEventListener('play', () => el === P.el && renderPlayer());
  el.addEventListener('pause', () => { if (el === P.el) { renderPlayer(); savePos(true); } });
  el.addEventListener('ended', () => {
    if (el !== P.el) return;
    if (P.cur) { delete S.user.positions[P.cur.id]; if (P.cur.type === 'video') S.user.watched[P.cur.id] = Date.now(); saveUser(); }
    if (P.repeat === 'one') { el.currentTime = 0; el.play(); return; }
    if (P.cur?.type === 'video' && !S.settings.autoplayVideos) { renderPlayer(); return; }
    next(true);
  });
  el.addEventListener('error', () => {
    if (el !== P.el || !el.getAttribute('src')) return;
    toast(`Este navegador no puede reproducir «${P.cur?.name}» (formato o códec no compatible)`);
    if (P.queue.length > 1 && P.i < P.queue.length - 1) setTimeout(() => next(true), 1200);
  });
}

/* --- Pantalla «Reproduciendo» (holográfica, a pantalla completa) --- */
function openNow() { if (!P.cur || P.cur.type === 'video') return; $('#nowView').hidden = false; renderNow(); }
function closeNow() { const v = $('#nowView'); if (v && !v.hidden) { v.hidden = true; v.innerHTML = ''; } }
function renderNow() {
  const v = $('#nowView');
  if (!v || v.hidden || !P.cur) return;
  const it = P.cur, playing = P.el && !P.el.paused, img = it.cover || it.thumb, fav = isFav(it.id);
  const nx = S.items.get(P.queue[P.i + 1]);
  v.innerHTML = `<div class="nv-wrap">
    <div class="nv-top"><button class="icon-btn" data-act="now-close" aria-label="Cerrar">${ico('chevron')}</button>
      <div class="nv-head"><small>REPRODUCIENDO</small><b>${esc(it.album || it.artist || 'SONAVIA')}</b></div>
      <button class="icon-btn" data-act="menu" data-id="${esc(it.id)}" aria-label="Más opciones">${ico('more')}</button></div>
    <div class="nv-stage"><div class="nv-cover holo scan">${img ? `<img data-img="${esc(img)}" alt="">` : ''}${ico('music')}</div><div class="nv-beam"></div></div>
    <div class="nv-info"><div class="grow"><h1>${esc(it.title)}</h1><div class="muted">${esc(it.artist || 'Artista desconocido')}</div></div>
      <button class="holo fav ${fav ? 'on' : ''}" data-act="fav-cur" aria-label="Favorito">${ico(fav ? 'heart' : 'heartO')}</button></div>
    <div><input type="range" id="nowSeek" min="0" max="1000" value="0" aria-label="Posición">
      <div class="nv-times"><span id="nowCur">0:00</span><span id="nowDur">0:00</span></div></div>
    <div class="nv-ctrl">
      <button class="holo sm ${P.shuffle ? 'on' : ''}" data-act="shuffle" aria-label="Aleatorio">${ico('shuffle')}</button>
      <button class="holo md" data-act="prev" aria-label="Anterior">${ico('prev')}</button>
      <div class="nv-play"><button class="holo" data-act="toggle" aria-label="${playing ? 'Pausa' : 'Reproducir'}">${ico(playing ? 'pause' : 'play')}</button></div>
      <button class="holo md" data-act="next" aria-label="Siguiente">${ico('next')}</button>
      <button class="holo sm ${P.repeat !== 'off' ? 'on' : ''}" data-act="repeat" aria-label="Repetir">${ico(P.repeat === 'one' ? 'repeat1' : 'repeat')}</button></div>
    ${nx ? `<button class="holo nv-next" data-act="now-queue">${artHTML(nx.cover || nx.thumb, 'xs', nx.type === 'video' ? 'video' : 'music')}
      <span class="grow"><small class="muted">A continuación</small><b>${esc(nx.title)}${nx.artist ? ' · ' + esc(nx.artist) : ''}</b></span>${ico('queue')}</button>` : ''}
  </div>`;
  hydrate(v);
  const ns = $('#nowSeek');
  ns.addEventListener('input', () => { ns.dragging = true; ns.style.setProperty('--p', ns.value / 10 + '%'); });
  ns.addEventListener('change', () => { ns.dragging = false; if (P.el?.duration) P.el.currentTime = ns.value / 1000 * P.el.duration; });
  updateProgress();
}

function updateProgress() {
  const el = P.el; if (!el) return;
  const d = el.duration, c = el.currentTime;
  const seek = $('#seek');
  if (!seek.dragging) { const v = d ? (c / d) * 1000 : 0; seek.value = v; seek.style.setProperty('--p', v / 10 + '%'); }
  $('#plTime').textContent = `${fmt(c)} / ${fmt(d)}`;
  const ns = $('#nowSeek');
  if (ns && !ns.dragging) { const v = d ? (c / d) * 1000 : 0; ns.value = v; ns.style.setProperty('--p', v / 10 + '%'); $('#nowCur').textContent = fmt(c); $('#nowDur').textContent = fmt(d); }
  if ('mediaSession' in navigator && isFinite(d) && d > 0) { try { navigator.mediaSession.setPositionState({ duration: d, position: Math.min(c, d), playbackRate: el.playbackRate }); } catch { } }
}
function renderPlayer() {
  const it = P.cur, playing = P.el && !P.el.paused;
  $('#player').classList.toggle('empty', !it);
  $('#player').classList.toggle('playing', !!playing);
  $('#plPlay').innerHTML = ico(playing ? 'pause' : 'play');
  $('#plPlay').title = playing ? 'Pausa' : 'Reproducir';
  $('#plShuffle').classList.toggle('on', P.shuffle);
  $('#plRepeat').classList.toggle('on', P.repeat !== 'off');
  $('#plRepeat').innerHTML = ico(P.repeat === 'one' ? 'repeat1' : 'repeat');
  $('#plRepeat').title = { off: 'Repetir: no', all: 'Repetir: todo', one: 'Repetir: una' }[P.repeat];
  $('#plMute').innerHTML = ico(S.muted || S.settings.volume === 0 ? 'mute' : 'vol');
  if (it) {
    $('#plTitle').textContent = it.title;
    $('#plSub').textContent = it.type === 'audio' ? [it.artist || 'Artista desconocido', it.album].filter(Boolean).join(' · ') : CATS[catOf(it)];
    const img = it.cover || it.thumb;
    $('#plArt').innerHTML = (img ? `<img data-img="${esc(img)}" alt="">` : '') + ico(it.type === 'video' ? 'video' : 'music');
    hydrate($('#plArt'));
    const fav = isFav(it.id);
    $('#plFav').innerHTML = ico(fav ? 'heart' : 'heartO'); $('#plFav').classList.toggle('on', fav);
    $('#plVideoBtn').hidden = it.type !== 'video';
    $('#vdTitle').textContent = it.title;
    document.title = `${playing ? '▶ ' : ''}${it.title} · SONAVIA`;
  }
  renderNow();
  updateProgress();
}
function markPlaying() {
  $$('.row.playing').forEach(r => r.classList.remove('playing'));
  if (P.cur) $$(`.row[data-id="${CSS.escape(P.cur.id)}"]`).forEach(r => r.classList.add('playing'));
}
async function updateSession() {
  if (!('mediaSession' in navigator) || !P.cur) return;
  const it = P.cur, art = [];
  const u = await imgURL(it.cover || it.thumb);
  if (u) art.push({ src: u, sizes: '512x512' });
  navigator.mediaSession.metadata = new MediaMetadata({ title: it.title, artist: it.artist || (it.type === 'video' ? CATS[catOf(it)] : ''), album: it.album || 'SONAVIA', artwork: art });
}
if ('mediaSession' in navigator) {
  const ms = navigator.mediaSession, h = (a, f) => { try { ms.setActionHandler(a, f); } catch { } };
  h('play', () => P.el?.play()); h('pause', () => P.el?.pause());
  h('previoustrack', prev); h('nexttrack', () => next());
  h('seekbackward', d => P.el && (P.el.currentTime -= d.seekOffset || 10));
  h('seekforward', d => P.el && (P.el.currentTime += d.seekOffset || 10));
  h('seekto', d => P.el && (P.el.currentTime = d.seekTime));
}

/* --- Dock de vídeo --- */
const dock = () => ['expanded', 'mini', 'hidden'].find(c => $('#videoDock').classList.contains(c)) || 'hidden';
function showVideo(mode) {
  const d = $('#videoDock');
  d.classList.remove('expanded', 'mini', 'hidden'); d.classList.add(mode);
  const b = $$('.vd-bar .icon-btn', d);
  b[0].innerHTML = ico(mode === 'mini' ? 'full' : 'pip'); b[0].title = mode === 'mini' ? 'Ampliar' : 'Minimizar';
  b[0].dataset.act = mode === 'mini' ? 'vd-expand' : 'vd-mini';
  b[1].innerHTML = ico('full'); b[2].innerHTML = ico('close');
}
V.addEventListener('click', () => { if (dock() === 'mini') showVideo('expanded'); else toggle(); });
V.addEventListener('dblclick', () => fullscreen());
function fullscreen() {
  const d = $('#videoDock');
  if (document.fullscreenElement) document.exitFullscreen();
  else if (d.requestFullscreen) d.requestFullscreen().catch(() => V.webkitEnterFullscreen?.());
  else V.webkitEnterFullscreen?.();
}

/* --- Cola --- */
function renderQueue() {
  const q = $('#queuePanel');
  S.lists.queue = P.queue;
  q.innerHTML = `<header><h3>Cola de reproducción</h3>
      <button class="btn" data-act="queue-clear">Vaciar</button>
      <button class="icon-btn" data-act="queue">${ico('close')}</button></header>
    <div class="list">${P.queue.length ? P.queue.map((id, i) => {
    const it = S.items.get(id); if (!it) return '';
    return `<div class="row ${i === P.i ? 'playing' : ''}" data-act="queue-jump" data-i="${i}" data-id="${esc(id)}">
        <div class="art xs">${(it.cover || it.thumb) ? `<img data-img="${esc(it.cover || it.thumb)}" alt="">` : ''}${ico(it.type === 'video' ? 'video' : 'music')}</div>
        <div class="meta"><div class="t">${esc(it.title)}</div><div class="s">${esc(it.artist || CATS[catOf(it)] || '')}</div></div>
        <button class="icon-btn" data-act="queue-rm" data-i="${i}" title="Quitar">${ico('close')}</button></div>`;
  }).join('') : '<p class="muted" style="padding:16px">La cola está vacía.</p>'}</div>`;
  hydrate(q);
}

/* ======================= Favoritos, listas, perfiles ==================== */
const isFav = id => S.user.favorites.includes(id);
function toggleFav(id) {
  const f = S.user.favorites, i = f.indexOf(id);
  if (i >= 0) f.splice(i, 1); else f.unshift(id);
  saveUser();
  $$(`[data-act="fav"][data-id="${CSS.escape(id)}"]`).forEach(b => { b.classList.toggle('on', i < 0); b.innerHTML = ico(i < 0 ? 'heart' : 'heartO'); });
  if (P.cur?.id === id) renderPlayer();
  toast(i < 0 ? 'Añadido a favoritos' : 'Quitado de favoritos');
  if (route().name === 'favoritos') render();
}
async function newPlaylist(ids = []) {
  const name = await promptDlg('Nueva lista de reproducción', 'Nombre de la lista', `Mi lista ${S.user.playlists.length + 1}`);
  if (!name) return null;
  const pl = { id: uid(), name, items: [...ids], created: Date.now() };
  S.user.playlists.push(pl); saveUser();
  toast(`Lista «${name}» creada`);
  return pl;
}
function addToPlaylist(pl, ids) {
  const add = ids.filter(id => !pl.items.includes(id));
  pl.items.push(...add); saveUser();
  toast(add.length ? `Añadido a «${pl.name}»` : 'Ya estaba en la lista');
}
async function loadProfile(pid) {
  S.pid = pid;
  S.user = Object.assign(blankUser(), await DB.get('meta', 'user:' + pid) || {});
  await DB.put('meta', pid, 'pid');
  renderProfileBtn();
}
function renderProfileBtn() {
  const p = S.profiles.find(p => p.id === S.pid);
  const b = $('#profileBtn');
  b.textContent = (p?.name || '?').trim().charAt(0).toUpperCase();
  b.style.background = p?.color || 'var(--ac)';
  b.title = 'Usuario: ' + (p?.name || '');
}
const COLORS = ['#ff7a45', '#4cd290', '#5aa9ff', '#c77dff', '#ffcc4d', '#ff5c8a', '#2ad4c9'];
async function addProfile() {
  const name = await promptDlg('Nuevo usuario', 'Nombre', '');
  if (!name) return;
  const p = { id: uid(), name, color: COLORS[S.profiles.length % COLORS.length] };
  S.profiles.push(p); await DB.put('meta', S.profiles, 'profiles');
  await loadProfile(p.id); toast(`Hola, ${name}`); render();
}

/* =============================== Rutas ================================= */
function route() {
  const h = location.hash.replace(/^#\/?/, '');
  const [path, qs] = h.split('?');
  const parts = path.split('/').filter(Boolean).map(dec);
  return { name: parts[0] || 'inicio', parts, q: new URLSearchParams(qs || '') };
}
const go = h => { if (location.hash !== h) location.hash = h; else render(); };
const NAV = [
  ['inicio', 'Inicio', 'home', 'orange'], ['musica', 'Música', 'music', 'orange'], ['videos', 'Vídeos', 'video', 'blue'],
  ['favoritos', 'Favoritos', 'heart', 'pink'], ['historial', 'Historial', 'history', 'teal'], ['ajustes', 'Configuración', 'settings', 'violet'],
];
function renderNav() {
  const r = route().name;
  const act = n => (r === n || (n === 'ajustes' && (r === 'asistente' || r === 'ayuda'))) ? 'on' : '';
  $('#sideNav').innerHTML = NAV.map(([k, l, i, c]) => `<a href="#/${k}" class="${act(k)}" style="--c:var(--${c})">${ico(i)}<span>${l}</span></a>`).join('');
  $('#bottomNav').innerHTML = NAV.map(([k, l, i, c]) => `<a href="#/${k}" class="${act(k)}" style="--c:var(--${c})">${ico(i)}<span>${k === 'ajustes' ? 'Ajustes' : l}</span></a>`).join('');
  $('#backBtn').classList.toggle('hide', route().parts.length < 2 && !['buscar', 'ayuda', 'asistente'].includes(r));
  const n = S.items.size;
  $('#sideFoot').innerHTML = `${DEV.kind} · ${n} archivo${n === 1 ? '' : 's'}<br>Todo se queda en este dispositivo.<br><span class="copy">2026 (C) Xavier Z.P.</span>`;
}

let renderToken = 0;
function render() {
  if (!S.ix) buildIndex();
  renderNav();
  const r = route(), main = $('#main');
  document.body.dataset.sec = r.name;
  S.lists = { queue: P.queue };
  const views = { inicio: vHome, musica: vMusic, videos: vVideos, favoritos: vFavs, historial: vHistory, ajustes: vSettings, asistente: vSetup, buscar: vSearch, ayuda: vHelp };
  const html = (views[r.name] || vHome)(r);
  main.innerHTML = html;
  hydrate(main); markPlaying();
  renderToken++;
}
const softRender = (() => {
  let t = 0;
  return () => {
    if (Date.now() - t < 2500) return; t = Date.now();
    const r = route().name;
    if (['ajustes', 'asistente'].includes(r) || document.activeElement?.matches?.('#main input, #main select') || $('#dlg').open || !$('#menuLayer').hidden) return;
    const m = $('#main'), y = m.scrollTop; render(); m.scrollTop = y;
  };
})();

/* ============================ Componentes UI ============================ */
const avail = it => S.files.has(it.id);
function artHTML(img, cls, icon) { return `<div class="art ${cls}">${img ? `<img data-img="${esc(img)}" alt="" loading="lazy">` : ''}${ico(icon)}</div>`; }
function listKey(ids) { const k = 'l' + Object.keys(S.lists).length; S.lists[k] = ids; return k; }

function songRows(items, { numbers = false, showAlbum = true, limit = 0, more = '' } = {}) {
  const ids = items.map(i => i.id), key = listKey(ids);
  const shown = limit ? items.slice(0, limit) : items;
  const rows = shown.map((it, i) => `
    <div class="row ${avail(it) ? '' : 'off'}" data-act="play" data-list="${key}" data-i="${i}" data-id="${esc(it.id)}">
      <div class="num">${numbers ? (it.track || i + 1) : i + 1}</div>
      ${artHTML(it.cover, 'xs', 'music')}
      <div class="meta"><div class="t">${esc(it.title)}</div><div class="s">${esc(it.artist || 'Artista desconocido')}${showAlbum && it.album ? ' · ' + esc(it.album) : ''}</div></div>
      <button class="icon-btn fav ${isFav(it.id) ? 'on' : ''}" data-act="fav" data-id="${esc(it.id)}" aria-label="Favorito">${ico(isFav(it.id) ? 'heart' : 'heartO')}</button>
      <div class="dur">${it.duration ? fmt(it.duration) : ''}</div>
      <button class="icon-btn" data-act="menu" data-id="${esc(it.id)}" data-list="${key}" aria-label="Más opciones">${ico('more')}</button>
    </div>`).join('');
  const lm = limit && items.length > limit ? `<button class="btn loadmore" data-act="more" data-more="${more}">Mostrar ${Math.min(items.length - limit, 300)} más (${items.length - limit} restantes)</button>` : '';
  return `<div class="list">${rows}</div>${lm}`;
}
function videoCards(items, shelf = false) {
  const ids = items.map(i => i.id), key = listKey(ids);
  return `<div class="${shelf ? 'shelf v' : 'grid v'}">${items.map((it, i) => {
    const pos = S.user.positions[it.id], pct = pos && it.duration ? Math.min(100, pos / it.duration * 100) : 0;
    const seen = S.user.watched[it.id];
    return `<div class="vcard ${avail(it) ? '' : 'off'}" data-act="play" data-list="${key}" data-i="${i}" data-id="${esc(it.id)}">
      <div class="thumb">${it.thumb ? `<img data-img="${esc(it.thumb)}" alt="" loading="lazy">` : ''}${ico('video')}
        ${it.duration ? `<span class="badge">${fmt(it.duration)}</span>` : ''}
        ${seen && !pct ? `<span class="badge l">Visto</span>` : ''}
        ${pct ? `<div class="vprog"><i style="width:${pct}%"></i></div>` : ''}</div>
      <div class="t">${esc(it.title)}</div>
      <div class="s">${esc(CATS[catOf(it)])}${it.h ? ' · ' + it.h + 'p' : ''}</div>
      <button class="icon-btn more" data-act="menu" data-id="${esc(it.id)}" data-list="${key}" aria-label="Más opciones">${ico('more')}</button>
    </div>`;
  }).join('')}</div>`;
}
function albumCards(albums, shelf = false) {
  return `<div class="${shelf ? 'shelf' : 'grid'}">${albums.map(A => `
    <div class="card ${A.items.some(avail) ? '' : 'off'}" data-act="nav" data-href="#/musica/album/${enc(A.key)}">
      ${artHTML(A.cover, '', 'disc')}
      <div class="t">${esc(A.name)}</div><div class="s">${esc(A.artist)}${A.year ? ' · ' + esc(A.year) : ''}</div>
      <button class="fab" data-act="play-album" data-key="${esc(A.key)}" aria-label="Reproducir álbum">${ico('play')}</button>
    </div>`).join('')}</div>`;
}
function artistCards(list) {
  return `<div class="grid">${list.map(R => `
    <div class="card" data-act="nav" data-href="#/musica/artista/${enc(R.key)}">
      ${artHTML(R.cover, 'round', 'user')}
      <div class="t">${esc(R.name)}</div><div class="s">${R.albums.size} álbum${R.albums.size === 1 ? '' : 'es'} · ${R.items.length} canciones</div>
    </div>`).join('')}</div>`;
}
function playlistCards() {
  return `<div class="grid">
    <div class="card new-list" data-act="new-playlist">${ico('plus')}<span>Nueva lista</span></div>
    ${S.user.playlists.map(pl => {
    const first = pl.items.map(id => S.items.get(id)).find(it => it?.cover || it?.thumb);
    return `<div class="card" data-act="nav" data-href="#/musica/lista/${enc(pl.id)}">
        ${artHTML(first?.cover || first?.thumb, '', 'list')}
        <div class="t">${esc(pl.name)}</div><div class="s">${pl.items.length} elemento${pl.items.length === 1 ? '' : 's'}</div>
        <button class="fab" data-act="play-pl" data-id="${esc(pl.id)}" aria-label="Reproducir">${ico('play')}</button></div>`;
  }).join('')}</div>`;
}
function emptyLibrary() {
  return `<div class="empty-state">${ico('folder')}
    <h2>Tu biblioteca está vacía</h2>
    <p>Elige las carpetas de música y vídeo de este ${DEV.kind.toLowerCase()}. Los archivos no se copian ni se suben: SONAVIA los reproduce donde están.</p>
    <div class="btn-row" style="justify-content:center"><a class="btn pri" href="#/asistente">${ico('folder')}Configurar carpetas</a></div></div>`;
}
const head = (t, extra = '') => `<h1>${esc(t)}</h1>${extra}`;

/* ================================ Vistas ================================ */
function vHome() {
  if (!S.items.size) return head(saludo()) + emptyLibrary();
  const { songs, videos, albums, artists } = S.ix;
  let h = head(saludo()) + `<div class="tiles">
    <a class="tile" href="#/musica" style="--c:var(--orange)"><span class="ring">${ico('music')}</span><span><b>Música</b><small>${songs.length} canciones</small></span></a>
    <a class="tile" href="#/videos" style="--c:var(--blue)"><span class="ring">${ico('video')}</span><span><b>Vídeos</b><small>${videos.length} vídeos</small></span></a>
    <a class="tile" href="#/favoritos" style="--c:var(--pink)"><span class="ring">${ico('heart')}</span><span><b>Favoritos</b><small>${S.user.favorites.length} guardados</small></span></a>
    <a class="tile" href="#/historial" style="--c:var(--teal)"><span class="ring">${ico('history')}</span><span><b>Historial</b><small>Lo último que viste</small></span></a></div>`;
  // Continuar viendo
  const cont = Object.keys(S.user.positions).map(id => S.items.get(id)).filter(it => it && it.type === 'video')
    .sort((a, b) => histTime(b.id) - histTime(a.id)).slice(0, 12);
  if (cont.length) h += `<h2>Continuar viendo</h2>` + videoCards(cont, true);
  // Escuchado recientemente
  const recentAlbums = [], seenA = new Set();
  for (const x of S.user.history) {
    const it = S.items.get(x.id); if (!it || it.type !== 'audio') continue;
    const k = norm(it.albumArtist || it.artist || 'Artista desconocido') + '|' + norm(it.album || 'Sin álbum');
    if (!seenA.has(k) && albums.has(k)) { seenA.add(k); recentAlbums.push(albums.get(k)); }
    if (recentAlbums.length >= 10) break;
  }
  if (recentAlbums.length) h += `<h2>Escuchado recientemente <a class="more" href="#/historial">Ver historial</a></h2>` + albumCards(recentAlbums, true);
  // Recomendado
  const rec = recommend();
  if (rec.albums.length) h += `<h2>Recomendado para ti <button class="more" data-act="mix">Mezcla aleatoria ${ico('shuffle')}</button></h2>` + albumCards(rec.albums, true);
  // Novedades
  const newAlbums = [...albums.values()].sort((a, b) => b.added - a.added).slice(0, 12);
  if (newAlbums.length) h += `<h2>Novedades en tu música <a class="more" href="#/musica/albumes">Ver todo</a></h2>` + albumCards(newAlbums, true);
  const newVideos = [...videos].sort((a, b) => b.added - a.added).slice(0, 12);
  if (newVideos.length) h += `<h2>Últimos vídeos añadidos <a class="more" href="#/videos">Ver todo</a></h2>` + videoCards(newVideos, true);
  const newSongs = [...songs].sort((a, b) => b.added - a.added).slice(0, 8);
  if (newSongs.length) h += `<h2>Últimas canciones añadidas</h2>` + songRows(newSongs);
  h += `<p class="dim small" style="margin-top:30px">${songs.length} canciones · ${albums.size} álbumes · ${artists.size} artistas · ${videos.length} vídeos</p><p class="dim small" style="text-align:center;margin-top:24px">SONAVIA · Sonido, imagen y libertad. · 2026 (C) Xavier Z.P.</p>`;
  return h;
}
function saludo() {
  const hr = new Date().getHours(), p = S.profiles.find(p => p.id === S.pid);
  return (hr < 6 ? 'Buenas noches' : hr < 13 ? 'Buenos días' : hr < 21 ? 'Buenas tardes' : 'Buenas noches') + (p ? ', ' + p.name : '');
}
const histTime = id => S.user.history.find(x => x.id === id)?.t || 0;
function recommend() {
  const { albums } = S.ix;
  const artistScore = new Map();
  for (const [id, n] of Object.entries(S.user.plays)) {
    const it = S.items.get(id); if (!it || it.type !== 'audio') continue;
    const k = norm(it.albumArtist || it.artist || 'Artista desconocido');
    artistScore.set(k, (artistScore.get(k) || 0) + n);
  }
  for (const id of S.user.favorites) { const it = S.items.get(id); if (it?.type === 'audio') { const k = norm(it.albumArtist || it.artist || ''); artistScore.set(k, (artistScore.get(k) || 0) + 5); } }
  const recentIds = new Set(S.user.history.slice(0, 60).map(x => x.id));
  const cand = [...albums.values()].filter(A => A.items.some(avail));
  const scored = cand.map(A => {
    const fresh = A.items.filter(i => !recentIds.has(i.id)).length / A.items.length;
    const played = A.items.reduce((s, i) => s + (S.user.plays[i.id] || 0), 0);
    return { A, s: (artistScore.get(norm(A.artist)) || 0) * fresh + (played ? 0 : 2) + Math.random() * 3 };
  }).sort((a, b) => b.s - a.s);
  return { albums: scored.slice(0, 12).map(x => x.A) };
}

function vMusic(r) {
  if (!S.items.size) return head('Música') + emptyLibrary();
  const sub = r.parts[1] || 'artistas';
  if (sub === 'album') return vAlbum(r.parts[2]);
  if (sub === 'artista') return vArtist(r.parts[2]);
  if (sub === 'lista') return vPlaylist(r.parts[2]);
  const { songs, albums, artists } = S.ix;
  const tabs = [['artistas', 'Artistas'], ['albumes', 'Álbumes'], ['canciones', 'Canciones'], ['listas', 'Listas']];
  let h = head('Música', `<div class="tabs">${tabs.map(([k, l]) => `<a href="#/musica/${k}" class="${sub === k ? 'on' : ''}">${l}</a>`).join('')}</div>`);
  if (sub === 'artistas') {
    const list = [...artists.values()].filter(R => R.items.length).sort((a, b) => a.name.localeCompare(b.name, 'es'));
    h += list.length ? artistCards(list) : '<p class="muted">Aún no hay artistas.</p>';
  } else if (sub === 'albumes') {
    const sort = r.q.get('o') || 'nombre';
    const list = [...albums.values()].sort(sort === 'recientes' ? (a, b) => b.added - a.added : sort === 'artista' ? (a, b) => a.artist.localeCompare(b.artist, 'es') || a.name.localeCompare(b.name, 'es') : (a, b) => a.name.localeCompare(b.name, 'es'));
    h += `<div class="tabs small">${[['nombre', 'A–Z'], ['artista', 'Por artista'], ['recientes', 'Recientes']].map(([k, l]) => `<a class="chip ${sort === k ? 'on' : ''}" href="#/musica/albumes?o=${k}">${l}</a>`).join('')}</div>`;
    h += albumCards(list);
  } else if (sub === 'canciones') {
    const lim = +(r.q.get('n') || 300);
    h += `<div class="btn-row"><button class="btn pri" data-act="play-ids" data-list="${listKey(songs.map(s => s.id))}">${ico('play')}Reproducir todo</button>
      <button class="btn" data-act="shuffle-ids" data-list="${listKey(songs.map(s => s.id))}">${ico('shuffle')}Aleatorio</button></div>`;
    h += songRows(songs, { limit: lim, more: `#/musica/canciones?n=${lim + 300}` });
  } else if (sub === 'listas') {
    h += playlistCards();
  }
  return h;
}
function heroHTML({ kind, title, sub, img, round, icon, actions }) {
  return `<div class="hero">${artHTML(img, round ? 'round' : '', icon)}
    <div><div class="kind">${esc(kind)}</div><h1>${esc(title)}</h1><div class="muted">${sub}</div>
    <div class="btn-row">${actions}</div></div></div>`;
}
function vAlbum(key) {
  const A = S.ix.albums.get(key);
  if (!A) return '<p class="muted">Álbum no encontrado.</p>';
  const ids = A.items.map(i => i.id), k = listKey(ids), dur = A.items.reduce((s, i) => s + (i.duration || 0), 0);
  return heroHTML({
    kind: 'Álbum', title: A.name, img: A.cover, icon: 'disc',
    sub: `<a href="#/musica/artista/${enc(norm(A.artist))}">${esc(A.artist)}</a>${A.year ? ' · ' + esc(A.year) : ''} · ${A.items.length} canciones${dur ? ' · ' + fmt(dur) : ''}`,
    actions: `<button class="btn pri" data-act="play-ids" data-list="${k}">${ico('play')}Reproducir</button>
      <button class="btn" data-act="shuffle-ids" data-list="${k}">${ico('shuffle')}Aleatorio</button>
      <button class="btn" data-act="menu-ids" data-list="${k}">${ico('more')}Más</button>`,
  }) + songRows(A.items, { numbers: true, showAlbum: false });
}
function vArtist(key) {
  const R = S.ix.artists.get(key);
  if (!R) return '<p class="muted">Artista no encontrado.</p>';
  const albums = [...R.albums].map(k => S.ix.albums.get(k)).filter(Boolean).sort((a, b) => (b.year || '').localeCompare(a.year || ''));
  const all = albums.flatMap(A => A.items).filter(it => norm(it.artist || it.albumArtist) === key || norm(it.albumArtist) === key);
  const songs = all.length ? all : R.items;
  const top = [...songs].sort((a, b) => (S.user.plays[b.id] || 0) - (S.user.plays[a.id] || 0)).slice(0, 5);
  const k = listKey(songs.map(s => s.id));
  return heroHTML({
    kind: 'Artista', title: R.name, img: R.cover, round: true, icon: 'user',
    sub: `${albums.length} álbum${albums.length === 1 ? '' : 'es'} · ${songs.length} canciones`,
    actions: `<button class="btn pri" data-act="play-ids" data-list="${k}">${ico('play')}Reproducir</button>
      <button class="btn" data-act="shuffle-ids" data-list="${k}">${ico('shuffle')}Aleatorio</button>`,
  }) + `<h2>Populares</h2>` + songRows(top) + `<h2>Álbumes</h2>` + albumCards(albums);
}
function vPlaylist(id) {
  const pl = S.user.playlists.find(p => p.id === id);
  if (!pl) return '<p class="muted">Lista no encontrada.</p>';
  const items = pl.items.map(id => S.items.get(id)).filter(Boolean);
  const k = listKey(items.map(i => i.id)), first = items.find(i => i.cover || i.thumb);
  const songs = items.filter(i => i.type === 'audio'), vids = items.filter(i => i.type === 'video');
  return heroHTML({
    kind: 'Lista de reproducción', title: pl.name, img: first?.cover || first?.thumb, icon: 'list',
    sub: `${items.length} elemento${items.length === 1 ? '' : 's'}`,
    actions: `<button class="btn pri" data-act="play-ids" data-list="${k}">${ico('play')}Reproducir</button>
      <button class="btn" data-act="shuffle-ids" data-list="${k}">${ico('shuffle')}Aleatorio</button>
      <button class="btn" data-act="pl-rename" data-id="${esc(pl.id)}">${ico('edit')}Renombrar</button>
      <button class="btn danger" data-act="pl-delete" data-id="${esc(pl.id)}">${ico('trash')}Borrar</button>`,
  }) + (items.length ? '' : '<p class="muted">Añade canciones o vídeos desde el menú ⋮ de cada elemento.</p>')
    + (songs.length ? songRows(songs) : '') + (vids.length ? `<h2>Vídeos</h2>` + videoCards(vids) : '');
}

function vVideos(r) {
  if (!S.items.size) return head('Vídeos') + emptyLibrary();
  const sub = r.parts[1] || 'todos';
  if (sub === 'coleccion') return vCollection(r.parts[2]);
  const { videos, cols } = S.ix;
  const present = new Set(videos.map(catOf));
  const tabs = [['todos', 'Todos'], ['peliculas', 'Películas'], ['personales', 'Grabaciones personales'], ['documentales', 'Documentales'], ['series', 'Series'], ['colecciones', 'Colecciones'], ['otros', 'Otros']]
    .filter(([k]) => ['todos', 'colecciones', 'peliculas', 'personales', 'documentales'].includes(k) || present.has(k));
  let h = head('Vídeos', `<div class="tabs">${tabs.map(([k, l]) => `<a href="#/videos/${k}" class="${sub === k ? 'on' : ''}">${l}</a>`).join('')}</div>`);
  if (sub === 'colecciones') {
    const list = [...cols.values()].sort((a, b) => a.name.localeCompare(b.name, 'es'));
    if (!list.length) return h + '<p class="muted">Las colecciones se crean automáticamente con las subcarpetas que contienen vídeos.</p>';
    return h + `<div class="grid v">${list.map(C => `
      <div class="vcard" data-act="nav" data-href="#/videos/coleccion/${enc(C.key)}">
        <div class="thumb">${C.thumb ? `<img data-img="${esc(C.thumb)}" alt="" loading="lazy">` : ''}${ico('folder')}<span class="badge">${C.items.length} vídeos</span></div>
        <div class="t">${esc(C.name)}</div><div class="s">${esc(C.path)}</div></div>`).join('')}</div>`;
  }
  const sort = r.q.get('o') || 'recientes';
  let list = sub === 'todos' ? [...videos] : videos.filter(v => catOf(v) === sub);
  list.sort(sort === 'nombre' ? (a, b) => a.title.localeCompare(b.title, 'es', { numeric: true }) : sort === 'duracion' ? (a, b) => (b.duration || 0) - (a.duration || 0) : (a, b) => b.added - a.added);
  h += `<div class="tabs small">${[['recientes', 'Recientes'], ['nombre', 'A–Z'], ['duracion', 'Duración']].map(([k, l]) => `<a class="chip ${sort === k ? 'on' : ''}" href="#/videos/${sub}?o=${k}">${l}</a>`).join('')}</div>`;
  if (!list.length) return h + `<p class="muted">No hay vídeos en esta categoría. Puedes cambiar la categoría de cualquier vídeo desde su menú ⋮.</p>`;
  const lim = +(r.q.get('n') || 120);
  h += videoCards(list.slice(0, lim));
  if (list.length > lim) h += `<button class="btn loadmore" data-act="nav" data-href="#/videos/${sub}?o=${sort}&n=${lim + 120}">Mostrar más (${list.length - lim} restantes)</button>`;
  return h;
}
function vCollection(key) {
  const C = S.ix.cols.get(key);
  if (!C) return '<p class="muted">Colección no encontrada.</p>';
  const k = listKey(C.items.map(i => i.id));
  return heroHTML({
    kind: 'Colección', title: C.name, img: C.thumb, icon: 'folder', sub: `${C.items.length} vídeos · ${esc(C.path)}`,
    actions: `<button class="btn pri" data-act="play-ids" data-list="${k}">${ico('play')}Reproducir todo</button>
      <button class="btn" data-act="cat-ids" data-list="${k}">${ico('tag')}Categoría…</button>`,
  }) + videoCards(C.items);
}
function vFavs() {
  const items = S.user.favorites.map(id => S.items.get(id)).filter(Boolean);
  if (!items.length) return head('Favoritos') + `<div class="empty-state">${ico('heartO')}<h2>Aún no tienes favoritos</h2><p>Pulsa el corazón en cualquier canción o vídeo para guardarlo aquí.</p></div>`;
  const songs = items.filter(i => i.type === 'audio'), vids = items.filter(i => i.type === 'video');
  const k = listKey(songs.map(s => s.id));
  return head('Favoritos') + (songs.length ? `<h2>Canciones <span class="dim small">${songs.length}</span></h2>
    <div class="btn-row"><button class="btn pri" data-act="play-ids" data-list="${k}">${ico('play')}Reproducir</button><button class="btn" data-act="shuffle-ids" data-list="${k}">${ico('shuffle')}Aleatorio</button></div>` + songRows(songs) : '')
    + (vids.length ? `<h2>Vídeos <span class="dim small">${vids.length}</span></h2>` + videoCards(vids) : '');
}
function vHistory() {
  const hist = S.user.history.filter(x => S.items.has(x.id)).slice(0, 300);
  if (!hist.length) return head('Historial') + `<div class="empty-state">${ico('history')}<h2>Sin historial todavía</h2><p>Lo que escuches o veas aparecerá aquí.</p></div>`;
  const day = t => { const d = new Date(t), n = new Date(); const diff = Math.floor((new Date(n.toDateString()) - new Date(d.toDateString())) / 864e5); return diff === 0 ? 'Hoy' : diff === 1 ? 'Ayer' : d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }); };
  const groups = new Map();
  hist.forEach(x => { const d = day(x.t); if (!groups.has(d)) groups.set(d, []); groups.get(d).push(x); });
  const allKey = listKey(hist.map(x => x.id));
  let h = head('Historial', `<div class="btn-row"><button class="btn danger" data-act="clear-history">${ico('trash')}Borrar historial</button></div>`);
  let idx = 0;
  for (const [d, xs] of groups) {
    h += `<h2 style="text-transform:capitalize">${esc(d)}</h2><div class="list">` + xs.map(x => {
      const it = S.items.get(x.id), i = idx++;
      const pos = S.user.positions[it.id];
      return `<div class="row ${avail(it) ? '' : 'off'}" data-act="play" data-list="${allKey}" data-i="${i}" data-id="${esc(it.id)}">
        <div class="num">${new Date(x.t).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}</div>
        ${artHTML(it.cover || it.thumb, 'xs', it.type === 'video' ? 'video' : 'music')}
        <div class="meta"><div class="t">${esc(it.title)}</div><div class="s">${it.type === 'audio' ? esc(it.artist || '') : esc(CATS[catOf(it)])}${pos ? ' · visto hasta ' + fmt(pos) : ''}</div></div>
        <button class="icon-btn fav ${isFav(it.id) ? 'on' : ''}" data-act="fav" data-id="${esc(it.id)}">${ico(isFav(it.id) ? 'heart' : 'heartO')}</button>
        <button class="icon-btn" data-act="menu" data-id="${esc(it.id)}" data-list="${allKey}">${ico('more')}</button></div>`;
    }).join('') + '</div>';
  }
  return h;
}
function vSearch(r) {
  const q = norm(r.q.get('q') || '');
  $('#searchInput').value = r.q.get('q') || '';
  if (!q) return head('Buscar') + '<p class="muted">Escribe en la barra superior para buscar en toda tu biblioteca.</p>';
  const words = q.split(/\s+/);
  const match = s => { const n = norm(s); return words.every(w => n.includes(w)); };
  const { songs, videos, albums, artists } = S.ix;
  const rs = songs.filter(s => match(`${s.title} ${s.artist} ${s.album} ${s.name}`)).slice(0, 100);
  const ra = [...albums.values()].filter(A => match(`${A.name} ${A.artist}`)).slice(0, 24);
  const rr = [...artists.values()].filter(R => R.items.length && match(R.name)).slice(0, 12);
  const rv = videos.filter(v => match(`${v.title} ${v.name} ${v.dir || ''}`)).slice(0, 60);
  let h = head(`Resultados para «${r.q.get('q')}»`);
  if (!rs.length && !ra.length && !rr.length && !rv.length) return h + '<p class="muted">No se ha encontrado nada.</p>';
  if (rr.length) h += '<h2>Artistas</h2>' + artistCards(rr);
  if (ra.length) h += '<h2>Álbumes</h2>' + albumCards(ra);
  if (rs.length) h += `<h2>Canciones <span class="dim small">${rs.length}</span></h2>` + songRows(rs);
  if (rv.length) h += `<h2>Vídeos <span class="dim small">${rv.length}</span></h2>` + videoCards(rv);
  return h;
}

/* --------------------- Asistente inicial de carpetas -------------------- */
function deviceTips() {
  if (DEV.app) return { where: 'Music, Movies, Download, DCIM o tu tarjeta SD', note: 'Android te pide permiso una sola vez por carpeta y SONAVIA lo recuerda para siempre. Sin copias: los archivos se reproducen desde donde están.' };
  if (DEV.os === 'android') return { where: 'Music, Movies, Download o DCIM/Camera (memoria interna o tarjeta SD)', note: 'Después de elegirlos, pulsa «Guardar en SONAVIA»: se quedan dentro de la app y no volverá a pedir permisos.' };
  if (DEV.ios) return { where: 'la app Archivos: «En mi iPhone/iPad», iCloud Drive o una memoria USB', note: 'iOS/iPadOS no deja elegir carpetas completas desde una web: selecciona los archivos (puedes marcar todos los de una carpeta). Después elige «Guardar en SONAVIA» y no tendrás que volver a seleccionarlos ni dar permisos.' };
  return { where: 'Música, Vídeos y Descargas (por ejemplo Descargas/Música y Descargas/Vídeos)', note: DEV.dirPicker ? 'Si instalas SONAVIA como aplicación, Chrome/Edge pueden recordar el permiso («Permitir en cada visita»).' : 'Este navegador no permite recordar carpetas. Usa Chrome o Edge para que SONAVIA las recuerde entre sesiones.' };
}
function capChips() {
  const c = [
    [DEV.dirPicker || DEV.app, 'Acceso a carpetas recordado'], [DEV.webkitDir || DEV.dirPicker || DEV.app, 'Selección de carpeta'],
    [true, 'Selección de archivos'], ['serviceWorker' in navigator, 'Funciona sin conexión'], [DEV.standalone, 'Instalada como app'],
  ];
  return `<div class="caps">${c.map(([ok, l]) => `<span class="status ${ok ? 'ok' : 'off'}">${ok ? '✓' : '✕'} ${l}</span>`).join('')}</div>`;
}
function folderRows(compact) {
  if (!S.folders.length) return '<p class="muted">Todavía no hay carpetas en este dispositivo.</p>';
  return S.folders.map(f => {
    const n = [...S.items.values()].filter(i => i.folderId === f.id).length;
    const st = f.kind === 'android' ? (f.status === 'ok' ? ['ok', 'Conectada · permiso permanente'] : ['off', 'Sin acceso']) : f.kind === 'internal' ? (f.status === 'ok' ? ['ok', 'Guardada en SONAVIA · sin permisos'] : ['off', 'Copia no disponible'])
      : f.kind === 'handle' ? (f.status === 'ok' ? ['ok', 'Conectada'] : ['lock', 'Necesita permiso']) : (f.status === 'ok' ? ['ok', 'Conectada (esta sesión)'] : ['off', 'Volver a seleccionar']);
    const kindTxt = f.kind === 'android' ? 'carpeta del dispositivo' : f.kind === 'internal' ? 'copia dentro de SONAVIA' : f.kind === 'handle' ? 'carpeta recordada' : 'selección de archivos';
    return `<div class="folder">${ico(f.kind === 'internal' ? 'download' : f.kind === 'handle' ? 'folder' : 'files')}
      <div class="grow"><b>${esc(f.name)}</b><div class="small muted">${n} archivos · ${kindTxt}${f.scanned ? ' · actualizada ' + new Date(f.scanned).toLocaleDateString('es-ES') : ''}</div></div>
      <span class="status ${st[0]}">${st[1]}</span>
      ${f.kind === 'session' && OPFS_OK ? `<button class="btn" data-act="keep-copy" data-id="${esc(f.id)}" title="No volver a pedir permisos">${ico('download')}Guardar en SONAVIA</button>` : ''}
      ${f.status !== 'ok' && f.kind !== 'internal' ? `<button class="btn" data-act="reconnect" data-id="${esc(f.id)}">${ico(f.kind === 'handle' ? 'lock' : 'folder')}${f.kind === 'handle' ? 'Dar permiso' : 'Seleccionar'}</button>` : ''}
      ${!compact ? `<button class="icon-btn" data-act="rescan" data-id="${esc(f.id)}" title="Volver a escanear">${ico('refresh')}</button>
      <button class="icon-btn" data-act="rm-folder" data-id="${esc(f.id)}" title="Quitar">${ico('trash')}</button>` : ''}</div>`;
  }).join('');
}
function addButtons() {
  if (DEV.app) return `<div class="btn-row"><button class="btn pri" data-act="add-folder">${ico('folder')}Añadir carpeta</button></div>`;
  return `<div class="btn-row">
    ${DEV.dirPicker ? `<button class="btn pri" data-act="add-folder">${ico('folder')}Añadir carpeta</button>`
      : DEV.webkitDir ? `<button class="btn pri" data-act="add-dir-input">${ico('folder')}Elegir carpeta</button>` : ''}
    <button class="btn ${!DEV.dirPicker && !DEV.webkitDir ? 'pri' : ''}" data-act="add-files">${ico('files')}Elegir archivos</button></div>`;
}
function vSetup() {
  const t = deviceTips();
  return head('Configura tus carpetas') + `
  <div class="device-card"><div class="ico">${ico(DEV.icon)}</div>
    <div><b>Estás en: ${DEV.kind} · ${({ ios: 'iOS / iPadOS', android: 'Android', windows: 'Windows', mac: 'macOS', linux: 'Linux' })[DEV.os] || DEV.os}</b>
    <div class="muted small">Cada dispositivo tiene su propia biblioteca con sus propios archivos. Nada sale de aquí.</div>${capChips()}</div></div>
  <div class="panel"><h3>${ico('folder')}Pasos</h3><ol class="steps">
    <li>Pulsa <b>${DEV.dirPicker ? 'Añadir carpeta' : DEV.webkitDir ? 'Elegir carpeta' : 'Elegir archivos'}</b> y busca ${esc(t.where)}.</li>
    <li>Repite con cada carpeta que quieras (música y vídeo pueden ir juntas o separadas; SONAVIA las distingue).</li>
    <li>Espera a que termine el análisis: se leen títulos, artistas, carátulas, duraciones y miniaturas.</li></ol>
    <div class="setup-cards">${DEV.app || DEV.dirPicker
      ? `<button class="tile" data-act="add-folder" style="--c:var(--orange)"><span class="ring">${ico('music')}</span><span><b>Carpeta de música</b><small>Toca para elegirla</small></span></button>
         <button class="tile" data-act="add-folder" style="--c:var(--blue)"><span class="ring">${ico('video')}</span><span><b>Carpeta de vídeos</b><small>Toca para elegirla</small></span></button>`
      : `<button class="tile" data-act="${DEV.webkitDir ? 'add-dir-input' : 'add-files'}" style="--c:var(--orange)"><span class="ring">${ico('folder')}</span><span><b>${DEV.webkitDir ? 'Elegir carpeta' : 'Elegir archivos'}</b><small>Música y vídeos</small></span></button>
         <button class="tile" data-act="add-files" style="--c:var(--blue)"><span class="ring">${ico('files')}</span><span><b>Elegir archivos</b><small>Uno o varios</small></span></button>`}</div>
    <div class="shield">${ico('lock')}<div class="small"><b>${DEV.app || DEV.dirPicker ? 'Un solo permiso.' : 'Tus archivos no salen de aquí.'}</b> ${esc(t.note)}</div></div></div>
  <div class="panel"><h3>${ico('files')}Carpetas de este ${DEV.kind.toLowerCase()}</h3>${folderRows(true)}</div>
  ${S.items.size ? `<div class="btn-row"><a class="btn pri" href="#/inicio">${ico('check')}Ir a mi biblioteca</a></div>` : ''}
  <p class="small dim" style="margin-top:24px;text-align:center">SONAVIA · 2026 (C) Xavier Z.P.</p>`;
}

/* -------------------------------- Ayuda --------------------------------- */
function vHelp() {
  const b = (icon, label, c = 'var(--sec)') => `<span class="demo holo" style="--c:${c}">${icon ? ico(icon) : ''}${label ? `<span>${label}</span>` : ''}</span>`;
  const round = (icon, c = 'var(--sec)', big) => `<span class="demo-r holo${big ? ' big' : ''}" style="--c:${c}">${ico(icon)}</span>`;
  const arrow = `<span class="arrow">›</span>`;
  const card = (id, c, icon, title, steps, extra = '') => `<section class="help-card" id="h-${id}" style="--c:${c}">
      <header><span class="ring">${ico(icon)}</span><h3>${title}</h3></header>
      <ol class="hsteps">${steps.map(([visual, text]) => `<li><div class="hv">${visual}</div><p>${text}</p></li>`).join('')}</ol>${extra}</section>`;
  const addLabel = DEV.app || DEV.dirPicker ? 'Añadir carpeta' : DEV.webkitDir ? 'Elegir carpeta' : 'Elegir archivos';
  const topics = [['carpetas', 'Tus carpetas', 'folder', 'var(--violet)'], ['musica', 'Música', 'music', 'var(--orange)'], ['videos', 'Vídeos', 'video', 'var(--blue)'],
    ['controles', 'Controles', 'play', 'var(--orange)'], ['favoritos', 'Favoritos y listas', 'heart', 'var(--pink)'], ['buscar', 'Buscar', 'search', 'var(--amber)'],
    ['historial', 'Historial', 'history', 'var(--teal)'], ['usuarios', 'Usuarios', 'user', 'var(--violet)'], ['instalar', 'Instalar y actualizar', 'download', 'var(--teal)'], ['privacidad', 'Privacidad', 'shield', 'var(--teal)']];
  return head('Ayuda') + `<p class="muted">Toca un tema. Cada paso muestra el botón que tienes que pulsar.</p>
  <div class="help-topics">${topics.map(([id, l, i, c]) => `<a class="chip on" href="#/ayuda" data-act="help-go" data-id="${id}" style="--c:${c}">${ico(i)}${l}</a>`).join('')}</div>
  ${card('carpetas', 'var(--violet)', 'folder', '1 · Añade tus carpetas (solo la primera vez)', [
    [b('settings', 'Configuración', 'var(--violet)'), 'Abre <b>Configuración</b> en el menú.'],
    [b('folder', addLabel, 'var(--violet)'), `Pulsa <b>${addLabel}</b>.`],
    [`${b('music', 'Music')}${arrow}${b('check', 'Usar esta carpeta', 'var(--teal)')}`, 'Elige la carpeta donde tienes la música o los vídeos y confirma.'],
    [b('refresh', 'Analizando…', 'var(--violet)'), 'Espera unos segundos: SONAVIA lee títulos, carátulas y miniaturas.'],
  ], `<div class="shield small">${ico('shield')}<div><b>${DEV.app ? 'Un permiso por carpeta, una sola vez.' : 'Tus archivos no se mueven.'}</b> ${DEV.app ? 'Android lo recuerda para siempre.' : DEV.ios ? 'En iPhone/iPad, si cierras la app, vuelve a elegir los archivos (o usa «Guardar en SONAVIA»).' : 'Si el navegador lo pregunta al volver, elige «Permitir en cada visita».'}</div></div>`)}
  ${card('musica', 'var(--orange)', 'music', '2 · Escuchar música', [
    [b('music', 'Música', 'var(--orange)'), 'Entra en <b>Música</b>.'],
    [`${b('', 'Artistas', 'var(--orange)')}${b('', 'Álbumes', 'var(--orange)')}${b('', 'Canciones', 'var(--orange)')}`, 'Elige cómo quieres verla: por artistas, álbumes, canciones o tus listas.'],
    [round('play', 'var(--orange)'), 'Toca una canción o el botón <b>▶</b> de un álbum. Suena al momento.'],
    [`<span class="demo-bar">${ico('music')}<span>Canción · Artista</span>${round('pause', 'var(--orange)')}</span>`, 'Abajo aparece el <b>mini reproductor</b>. Tócalo para abrir la pantalla completa.'],
  ])}
  ${card('videos', 'var(--blue)', 'video', '3 · Ver vídeos', [
    [b('video', 'Vídeos', 'var(--blue)'), 'Entra en <b>Vídeos</b>.'],
    [`${b('', 'Películas', 'var(--violet)')}${b('', 'Personales', 'var(--teal)')}${b('', 'Documentales', 'var(--amber)')}`, 'Filtra por tipo. Las <b>Colecciones</b> son tus subcarpetas.'],
    [`${round('pip', 'var(--blue)')}${round('full', 'var(--blue)')}${round('close', 'var(--blue)')}`, 'Mientras ves un vídeo: <b>minimizar</b> (sigue en una ventanita), <b>pantalla completa</b> o <b>cerrar</b>.'],
    [`<span class="demo-prog"><i></i></span>`, 'Si lo dejas a medias, en <b>Inicio › Continuar viendo</b> sigue justo donde lo dejaste.'],
  ])}
  ${card('controles', 'var(--orange)', 'play', '4 · Los botones del reproductor', [], `<div class="ctrl-legend">
      <div>${round('shuffle', 'var(--teal)')}<small>Aleatorio</small></div>
      <div>${round('prev', 'var(--neutral)')}<small>Anterior</small></div>
      <div>${round('play', 'var(--orange)', true)}<small>Reproducir / Pausa</small></div>
      <div>${round('next', 'var(--neutral)')}<small>Siguiente</small></div>
      <div>${round('repeat', 'var(--violet)')}<small>Repetir: 1 toque todo, 2 toques una</small></div>
      <div>${round('queue', 'var(--neutral)')}<small>Cola: lo que suena después</small></div>
    </div>${DEV.desktop ? `<p class="small muted">Teclado: <span class="kbd">Espacio</span> pausa · <span class="kbd">← →</span> ±10 s · <span class="kbd">N</span>/<span class="kbd">P</span> siguiente/anterior · <span class="kbd">F</span> pantalla completa · <span class="kbd">/</span> buscar</p>` : ''}`)}
  ${card('favoritos', 'var(--pink)', 'heart', '5 · Favoritos y listas', [
    [round('heart', 'var(--pink)'), 'Toca el <b>corazón</b> para guardar una canción o un vídeo en <b>Favoritos</b>.'],
    [round('more', 'var(--neutral)'), 'Toca <b>⋮</b> en cualquier canción o vídeo para ver más opciones.'],
    [`${b('list', 'Añadir a una lista…', 'var(--pink)')}${arrow}${b('plus', 'Nueva lista', 'var(--pink)')}`, 'Crea tus listas y añade lo que quieras. Están en <b>Música › Listas</b>.'],
  ])}
  ${card('buscar', 'var(--amber)', 'search', '6 · Buscar', [
    [`<span class="demo-search">${ico('search')}<span>queen…</span></span>`, 'Escribe arriba el nombre de un artista, álbum, canción o vídeo. Los resultados salen mientras escribes.'],
  ])}
  ${card('historial', 'var(--teal)', 'history', '7 · Historial', [
    [b('history', 'Historial', 'var(--teal)'), 'Mira lo último que has escuchado o visto, ordenado por días.'],
    [b('trash', 'Borrar historial', '255,92,108'), 'Puedes borrarlo cuando quieras.'],
  ])}
  ${card('usuarios', 'var(--violet)', 'user', '8 · Varios usuarios', [
    [`<span class="avatar demo-av">X</span>`, 'Toca tu inicial, arriba a la derecha.'],
    [b('plus', 'Añadir usuario…', 'var(--violet)'), 'Cada persona tiene sus favoritos, listas e historial en este dispositivo.'],
  ])}
  ${card('instalar', 'var(--teal)', 'download', '9 · Instalar y actualizar', [
    [b('download', 'Android: SONAVIA.apk', 'var(--teal)'), 'En Android, descarga <b>SONAVIA.apk</b> desde GitHub y ábrelo. Si lo pide, permite «instalar apps de esta fuente».'],
    [b('share', 'Compartir › Pantalla de inicio', 'var(--blue)'), 'En iPhone/iPad, abre el enlace en Safari y añádela a la pantalla de inicio.'],
    [b('refresh', 'Actualización automática', 'var(--teal)'), 'La versión web se actualiza sola. En Android, instala el APK nuevo encima: no se pierde nada.'],
  ])}
  ${card('privacidad', 'var(--teal)', 'shield', '10 · Tu privacidad', [
    [round('shield', 'var(--teal)'), 'Tu música y tus vídeos <b>nunca salen del dispositivo</b>. No hay cuentas, ni nube, ni anuncios.'],
  ])}
  <p class="dim small" style="text-align:center;margin-top:28px">SONAVIA · Sonido, imagen y libertad. · 2026 (C) Xavier Z.P.</p>`;
}

/* ----------------------------- Configuración ---------------------------- */
let storageInfo = null;
async function loadStorageInfo() {
  const est = await navigator.storage?.estimate?.().catch(() => null);
  const persisted = await navigator.storage?.persisted?.().catch(() => false);
  const imgs = await DB.count('images').catch(() => 0);
  storageInfo = { est, persisted, imgs };
  if (route().name === 'ajustes') render();
}
function vSettings() {
  if (!storageInfo) loadStorageInfo();
  const st = S.settings, si = storageInfo;
  const sw = (k, label, desc) => `<label class="setting"><div class="grow"><div>${label}</div>${desc ? `<div class="small muted">${desc}</div>` : ''}</div>
     <span class="switch"><input type="checkbox" data-set="${k}" ${st[k] ? 'checked' : ''}><span></span></span></label>`;
  const totalSize = [...S.items.values()].reduce((s, i) => s + (i.size || 0), 0);
  return head('Configuración') + `
  <a class="tile help-tile" href="#/ayuda" style="--c:var(--violet)"><span class="ring">${ico('help')}</span><span><b>Ayuda</b><small>Aprende a usar SONAVIA en un minuto, paso a paso</small></span></a>
  <div class="panel"><h3>${ico('user')}Usuarios</h3>
    <p class="small muted">Cada usuario tiene sus propios favoritos, listas, historial y puntos de reanudación en este dispositivo.</p>
    ${S.profiles.map(p => `<div class="folder"><span class="avatar" style="background:${p.color};margin:0;display:flex;align-items:center;justify-content:center">${esc(p.name.charAt(0).toUpperCase())}</span>
      <div class="grow"><b>${esc(p.name)}</b>${p.id === S.pid ? ' <span class="status ok">Activo</span>' : ''}</div>
      ${p.id !== S.pid ? `<button class="btn" data-act="switch-profile" data-id="${p.id}">Usar</button>` : ''}
      <button class="icon-btn" data-act="rename-profile" data-id="${p.id}" title="Renombrar">${ico('edit')}</button>
      ${S.profiles.length > 1 ? `<button class="icon-btn" data-act="del-profile" data-id="${p.id}" title="Eliminar">${ico('trash')}</button>` : ''}</div>`).join('')}
    <div class="btn-row"><button class="btn" data-act="add-profile">${ico('plus')}Añadir usuario</button></div></div>

  <div class="panel"><h3>${ico('folder')}Carpetas</h3>${folderRows(false)}${addButtons()}
    <div class="btn-row"><a class="btn" href="#/asistente">Asistente de carpetas</a>
    <button class="btn" data-act="rescan-all">${ico('refresh')}Actualizar todas</button></div></div>

  <div class="panel"><h3>${ico('lock')}Permisos</h3>
    <p class="small muted">Los permisos los pide el navegador, no SONAVIA: trata la app como una web y no puede saber que tus archivos nunca salen del dispositivo. SONAVIA solo pide <b>lectura</b>.</p>
    <div class="setting"><div class="grow">Guardar copia dentro de SONAVIA<div class="small muted">Recomendado en móvil y tablet: la música y los vídeos se guardan en el espacio privado de la app y no vuelve a pedir permisos nunca. Ocupa espacio en el dispositivo.</div></div>
      <select data-set="keepCopy">${[['ask', 'Preguntar'], ['always', 'Siempre'], ['never', 'Nunca']].map(([v, l]) => `<option value="${v}" ${st.keepCopy === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
    ${DEV.dirPicker ? `<div class="setting"><div class="grow">En ordenador (Chrome/Edge)<div class="small muted">Instala SONAVIA y, cuando lo pregunte, elige «Permitir en cada visita». Mejor aún: añade una sola carpeta que contenga Música y Vídeos, así solo hay un permiso.</div></div></div>` : ''}</div>

  <div class="panel"><h3>${ico('download')}Almacenamiento</h3>
    <div class="setting"><div class="grow">Tu biblioteca<div class="small muted">${S.ix?.songs.length || 0} canciones, ${S.ix?.videos.length || 0} vídeos · ${fmtBytes(totalSize)} en tus carpetas (no se copian)</div></div></div>
    <div class="setting"><div class="grow">Datos de SONAVIA en este navegador
      <div class="small muted">${si?.est ? `${fmtBytes(si.est.usage)} usados de ${fmtBytes(si.est.quota)} disponibles · ${si.imgs} carátulas y miniaturas` : 'Calculando…'}</div>
      ${si?.est ? `<div class="meter"><i style="width:${Math.max(1, si.est.usage / si.est.quota * 100)}%"></i></div>` : ''}</div></div>
    <div class="setting"><div class="grow">Almacenamiento persistente<div class="small muted">Evita que el navegador borre la biblioteca si falta espacio.</div></div>
      ${si?.persisted ? '<span class="status ok">Activado</span>' : `<button class="btn" data-act="persist">Activar</button>`}</div>
    <div class="btn-row"><button class="btn" data-act="clear-images">${ico('trash')}Borrar carátulas y miniaturas</button>
      <button class="btn danger" data-act="reset-all">${ico('trash')}Borrar toda la biblioteca</button></div></div>

  <div class="panel"><h3>${ico('settings')}Calidad y reproducción</h3>
    ${sw('tags', 'Leer etiquetas y carátulas', 'Títulos, artistas, álbumes y portadas desde los archivos MP3 y FLAC.')}
    ${sw('thumbs', 'Generar miniaturas de vídeo', 'Usa algo de CPU la primera vez que se analiza cada vídeo.')}
    <div class="setting"><div class="grow">Calidad de miniaturas</div>
      <select data-set="thumbSize">${[[240, 'Baja (240 px)'], [320, 'Media (320 px)'], [480, 'Alta (480 px)']].map(([v, l]) => `<option value="${v}" ${st.thumbSize == v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
    <div class="setting"><div class="grow">Velocidad de vídeo</div>
      <select data-set="speed">${[.75, 1, 1.25, 1.5, 2].map(v => `<option value="${v}" ${st.speed == v ? 'selected' : ''}>${String(v).replace('.', ',')}×</option>`).join('')}</select></div>
    ${sw('resume', 'Recordar dónde lo dejaste', 'Vídeos y audios de más de 10 minutos continúan donde los paraste.')}
    ${sw('autoplayVideos', 'Reproducir el siguiente vídeo automáticamente')}
    ${sw('autoCategory', 'Clasificar vídeos automáticamente', 'Por nombre de carpeta y duración (las películas suelen pasar de 60 min).')}</div>

  <div class="panel"><h3>${ico(DEV.icon)}Este dispositivo</h3>
    <p class="small muted">${DEV.kind} · ${esc(DEV.os)} · ${DEV.standalone ? 'instalada como aplicación' : 'abierta en el navegador'}</p>${capChips()}
    ${S.installEvt ? `<div class="btn-row"><button class="btn pri" data-act="install">${ico('download')}Instalar SONAVIA</button></div>` : (!DEV.standalone ? `<p class="small muted">Para instalarla: ${installHint()}</p>` : '')}
    <p class="small dim">SONAVIA · Sonido, imagen y libertad. · v2.0<br>2026 (C) Xavier Z.P. Todos los derechos reservados.</p></div>`;
}

/* ===================== Diálogos, menús y avisos ======================== */
function toast(msg, action) {
  const t = document.createElement('div');
  t.className = 'toast'; t.innerHTML = `<span>${esc(msg)}</span>`;
  if (action) { const b = document.createElement('button'); b.textContent = action.label; b.onclick = () => { action.fn(); t.remove(); }; t.append(b); }
  $('#toasts').append(t);
  setTimeout(() => t.remove(), action ? 6000 : 3200);
}
function dialog(html, setup) {
  return new Promise(res => {
    const d = $('#dlg'), f = $('#dlgForm');
    f.innerHTML = html;
    setup?.(f);
    d.returnValue = '';
    d.onclose = () => res(d.returnValue);
    d.showModal();
  });
}
async function promptDlg(title, label, value = '') {
  const r = await dialog(`<h3>${esc(title)}</h3><label class="small muted">${esc(label)}</label>
    <input type="text" name="v" value="${esc(value)}" autofocus>
    <div class="acts"><button class="btn pri" value="ok">Aceptar</button><button class="btn" value="" formnovalidate>Cancelar</button></div>`,
    f => setTimeout(() => { const i = f.v; i.focus(); i.select(); }, 30));
  const v = $('#dlgForm').v?.value.trim();
  return r === 'ok' && v ? v : null;
}
async function confirmDlg(title, text) {
  return await dialog(`<h3>${esc(title)}</h3><p class="muted">${esc(text || '')}</p>
    <div class="acts"><button class="btn pri" value="ok">Aceptar</button><button class="btn" value="">Cancelar</button></div>`) === 'ok';
}
async function askReconnect(it) {
  const f = S.folders.find(f => f.id === it.folderId);
  if (!f) return toast('Archivo no disponible');
  if (f.kind === 'handle') {
    if (await ensurePerm(f, true)) { await Scan.run(f, walkHandle(f.handle)); updateBanner(); }
    else toast('Sin permiso no se puede abrir. Elige «Permitir en cada visita» para no volver a verlo.');
  } else if (f.kind === 'android') {
    if (window.SonaviaAndroid?.hasFolder(f.uri)) await scanAndroid(f); else if (await confirmDlg(`Vuelve a elegir «${f.name}»`, 'Android ha retirado el permiso de esta carpeta.')) await addFolderAndroid();
  } else if (f.kind === 'internal') {
    await linkInternal(f); if (f.status !== 'ok') toast('La copia guardada no está disponible; vuelve a añadir la carpeta.');
  } else if (await confirmDlg(`Vuelve a seleccionar «${f.name}»`, DEV.ios ? 'En iPhone/iPad hay que elegir de nuevo los archivos cada vez que se abre la app. Tu biblioteca, favoritos y posiciones se mantienen.' : 'Por seguridad, el navegador no recuerda esta selección entre sesiones.')) {
    f.name === 'Archivos sueltos' || !DEV.webkitDir ? addFilesInput() : addFolderInput();
  }
}
function showMenu(anchor, title, items) {
  const layer = $('#menuLayer');
  layer.hidden = false;
  layer.innerHTML = `<div class="menu" role="menu">${title ? `<div class="mh">${esc(title)}</div>` : ''}${items.map((m, i) => m === '-' ? '<hr>' : `<button data-mi="${i}">${m.icon ? ico(m.icon) : ''}<span>${esc(m.label)}</span></button>`).join('')}</div>`;
  const menu = $('.menu', layer), r = anchor.getBoundingClientRect();
  const mw = 260, mh = Math.min(menu.offsetHeight, innerHeight * .7);
  menu.style.left = Math.max(8, Math.min(r.right - mw, innerWidth - mw - 8)) + 'px';
  menu.style.top = (r.bottom + mh + 8 > innerHeight ? Math.max(8, r.top - mh - 4) : r.bottom + 4) + 'px';
  layer.onclick = e => {
    const b = e.target.closest('[data-mi]');
    closeMenu();
    if (b) items[+b.dataset.mi].fn();
  };
}
function closeMenu() { const l = $('#menuLayer'); l.hidden = true; l.innerHTML = ''; }

function itemMenu(anchor, id, listKeyStr) {
  const it = S.items.get(id); if (!it) return;
  const list = S.lists[listKeyStr] || [id];
  const m = [
    { label: 'Reproducir', icon: 'play', fn: () => playList(list, Math.max(0, list.indexOf(id))) },
    { label: 'Reproducir a continuación', icon: 'playnext', fn: () => enqueue([id], true) },
    { label: 'Añadir a la cola', icon: 'queue', fn: () => enqueue([id], false) },
    { label: isFav(id) ? 'Quitar de favoritos' : 'Añadir a favoritos', icon: isFav(id) ? 'heart' : 'heartO', fn: () => toggleFav(id) },
    { label: 'Añadir a una lista…', icon: 'list', fn: () => playlistPicker(anchor, [id]) },
  ];
  const r = route();
  if (r.parts[1] === 'lista') {
    const pl = S.user.playlists.find(p => p.id === r.parts[2]);
    if (pl) m.push({ label: 'Quitar de esta lista', icon: 'close', fn: () => { pl.items = pl.items.filter(x => x !== id); saveUser(); render(); } });
  }
  m.push('-');
  if (it.type === 'audio') {
    const ak = norm(it.albumArtist || it.artist || 'Artista desconocido') + '|' + norm(it.album || 'Sin álbum');
    m.push({ label: 'Ir al álbum', icon: 'disc', fn: () => go('#/musica/album/' + enc(ak)) });
    m.push({ label: 'Ir al artista', icon: 'user', fn: () => go('#/musica/artista/' + enc(norm(it.artist || it.albumArtist || 'Artista desconocido'))) });
  } else {
    m.push({ label: 'Cambiar categoría…', icon: 'tag', fn: () => catPicker(anchor, [id]) });
    if (S.user.positions[id] || S.user.watched[id]) m.push({ label: 'Marcar como no visto', icon: 'refresh', fn: () => { delete S.user.positions[id]; delete S.user.watched[id]; saveUser(); render(); } });
    else m.push({ label: 'Marcar como visto', icon: 'check', fn: () => { S.user.watched[id] = Date.now(); saveUser(); render(); } });
    if (it.dir) m.push({ label: 'Ir a la colección', icon: 'folder', fn: () => go('#/videos/coleccion/' + enc(it.folderId + '::' + it.dir)) });
  }
  m.push({ label: 'Información', icon: 'more', fn: () => infoDlg(it) });
  showMenu(anchor, it.title, m);
}
function playlistPicker(anchor, ids) {
  showMenu(anchor, 'Añadir a…', [
    { label: 'Nueva lista…', icon: 'plus', fn: async () => { await newPlaylist(ids); if (route().parts[1] === 'listas') render(); } },
    ...S.user.playlists.map(pl => ({ label: pl.name, icon: 'list', fn: () => addToPlaylist(pl, ids) })),
  ]);
}
function catPicker(anchor, ids) {
  showMenu(anchor, 'Categoría', Object.entries(CATS).map(([k, l]) => ({
    label: l, icon: 'tag', fn: async () => {
      const ch = ids.map(id => S.items.get(id)).filter(Boolean); ch.forEach(it => it.categoryOverride = k);
      await DB.bulk('items', ch); toast(`Movido a ${l}`); render();
    },
  })));
}
function infoDlg(it) {
  const f = S.folders.find(f => f.id === it.folderId);
  const rows = [['Archivo', it.name], ['Carpeta', `${f?.name || '?'}/${it.path}`], ['Tamaño', fmtBytes(it.size)], ['Duración', it.duration ? fmt(it.duration) : '—'],
  ...(it.type === 'audio' ? [['Artista', it.artist], ['Álbum', it.album], ['Pista', it.track], ['Año', it.year], ['Género', it.genre]] : [['Resolución', it.w ? `${it.w}×${it.h}` : '—'], ['Categoría', CATS[catOf(it)]]]),
  ['Reproducciones', S.user.plays[it.id] || 0], ['Modificado', new Date(it.mtime).toLocaleString('es-ES')]].filter(r => r[1] !== undefined && r[1] !== '');
  dialog(`<h3>${esc(it.title)}</h3><div class="small">${rows.map(([k, v]) => `<div class="setting"><span class="muted grow">${esc(k)}</span><span style="text-align:right;word-break:break-all">${esc(v)}</span></div>`).join('')}</div>
    <div class="acts" style="margin-top:12px"><button class="btn pri" value="">Cerrar</button></div>`);
}

/* =========================== Eventos globales ========================== */
document.addEventListener('click', async e => {
  const a = e.target.closest('[data-act]');
  if (!a) return;
  const act = a.dataset.act, id = a.dataset.id;
  const list = a.dataset.list ? S.lists[a.dataset.list] : null;
  e.stopPropagation();
  switch (act) {
    case 'play': {
      const it = S.items.get(id);
      if (it && !avail(it)) return askReconnect(it);
      if (P.cur?.id === id && P.el) { if (it.type === 'video' && dock() !== 'expanded') showVideo('expanded'); else toggle(); return; }
      const playable = list || [id];
      // en listas mixtas, reproducimos solo los del mismo tipo, a partir del pulsado
      const same = playable.filter(x => S.items.get(x)?.type === it.type && avail(S.items.get(x)));
      return playList(same, Math.max(0, same.indexOf(id)));
    }
    case 'nav': return go(a.dataset.href);
    case 'more': return go(a.dataset.more);
    case 'fav': return toggleFav(id);
    case 'fav-cur': e.stopPropagation(); return P.cur && toggleFav(P.cur.id);
    case 'menu': return itemMenu(a, id, a.dataset.list);
    case 'menu-ids': return showMenu(a, 'Todo el álbum', [
      { label: 'Añadir a la cola', icon: 'queue', fn: () => enqueue(list, false) },
      { label: 'Reproducir a continuación', icon: 'playnext', fn: () => enqueue(list, true) },
      { label: 'Añadir a una lista…', icon: 'list', fn: () => playlistPicker(a, list) },
      { label: 'Añadir todo a favoritos', icon: 'heart', fn: () => { list.forEach(x => isFav(x) || S.user.favorites.unshift(x)); saveUser(); toast('Añadido a favoritos'); render(); } }]);
    case 'play-ids': return playList(list.filter(x => avail(S.items.get(x))), 0);
    case 'shuffle-ids': { const ids = shuffleArr(list.filter(x => avail(S.items.get(x)))); return playList(ids, 0); }
    case 'cat-ids': return catPicker(a, list);
    case 'play-album': { const A = S.ix.albums.get(a.dataset.key); return A && playList(A.items.filter(avail).map(i => i.id), 0); }
    case 'play-pl': { const pl = S.user.playlists.find(p => p.id === id); return pl && playList(pl.items.filter(x => S.items.has(x) && avail(S.items.get(x))), 0); }
    case 'mix': return playList(shuffleArr(S.ix.songs.filter(avail).map(s => s.id)).slice(0, 200), 0);
    case 'new-playlist': { await newPlaylist(); return render(); }
    case 'pl-rename': { const pl = S.user.playlists.find(p => p.id === id); const n = await promptDlg('Renombrar lista', 'Nombre', pl.name); if (n) { pl.name = n; saveUser(); render(); } return; }
    case 'pl-delete': { const pl = S.user.playlists.find(p => p.id === id); if (await confirmDlg(`¿Borrar la lista «${pl.name}»?`, 'Los archivos no se tocan.')) { S.user.playlists = S.user.playlists.filter(p => p !== pl); saveUser(); go('#/musica/listas'); } return; }
    case 'toggle': return toggle();
    case 'next': return next();
    case 'prev': return prev();
    case 'shuffle':
      P.shuffle = !P.shuffle;
      if (P.queue.length) { if (P.shuffle) applyShuffle(); else if (P.orig) { const cur = P.queue[P.i]; P.queue = P.orig; P.orig = null; P.i = Math.max(0, P.queue.indexOf(cur)); } }
      toast(P.shuffle ? 'Aleatorio activado' : 'Aleatorio desactivado'); renderPlayer(); if (!$('#queuePanel').hidden) renderQueue(); return;
    case 'repeat': P.repeat = { off: 'all', all: 'one', one: 'off' }[P.repeat]; return renderPlayer();
    case 'mute': S.muted = !S.muted; if (P.el) P.el.muted = S.muted; return renderPlayer();
    case 'queue': { const q = $('#queuePanel'); q.hidden = !q.hidden; if (!q.hidden) renderQueue(); return; }
    case 'queue-jump': if (e.target.closest('[data-act="queue-rm"]')) return; P.i = +a.dataset.i; loadCur(true); return renderQueue();
    case 'queue-rm': { const i = +a.dataset.i; P.queue.splice(i, 1); if (i < P.i) P.i--; else if (i === P.i) { if (P.queue.length) loadCur(true); else { P.el?.pause(); } } return renderQueue(); }
    case 'queue-clear': { const cur = P.queue[P.i]; P.queue = cur ? [cur] : []; P.i = cur ? 0 : -1; P.orig = null; return renderQueue(); }
    case 'open-now':
      if (e.target.closest('#plFav')) return;
      if (!P.cur) return;
      if (P.cur.type === 'video') return showVideo('expanded');
      return openNow();
      return go('#/musica/album/' + enc(norm(P.cur.albumArtist || P.cur.artist || 'Artista desconocido') + '|' + norm(P.cur.album || 'Sin álbum')));
    case 'now-close': return closeNow();
    case 'now-queue': { closeNow(); const q = $('#queuePanel'); q.hidden = false; return renderQueue(); }
    case 'help-go': e.preventDefault(); return document.getElementById('h-' + id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    case 'vd-mini': return showVideo('mini');
    case 'vd-expand': return showVideo('expanded');
    case 'vd-full': return fullscreen();
    case 'vd-close': V.pause(); savePos(true); return showVideo('hidden');
    case 'add-folder': return addFolderPicker();
    case 'add-dir-input': return addFolderInput();
    case 'add-files': return addFilesInput();
    case 'unlock': return unlockAll();
    case 'reconnect': { const f = S.folders.find(f => f.id === id); if (!f) return; if (f.kind === 'android') { if (window.SonaviaAndroid?.hasFolder(f.uri)) await scanAndroid(f); else await addFolderAndroid(); updateBanner(); return render(); } if (f.kind === 'handle') { if (await ensurePerm(f, true)) await Scan.run(f, walkHandle(f.handle)); updateBanner(); return render(); } return f.name === 'Archivos sueltos' || !DEV.webkitDir ? addFilesInput() : addFolderInput(); }
    case 'rescan': { const f = S.folders.find(f => f.id === id); return f && scanFolder(f); }
    case 'rescan-all': for (const f of S.folders.filter(f => f.kind === 'handle')) await scanFolder(f); return;
    case 'keep-copy': { S.settings.keepCopy = 'always'; saveSettings(); toast('Vuelve a seleccionar la carpeta: se guardará dentro de SONAVIA'); const f = S.folders.find(f => f.id === id); return f?.name === 'Archivos sueltos' || !DEV.webkitDir ? addFilesInput() : addFolderInput(); }
    case 'rm-folder': { const f = S.folders.find(f => f.id === id); return f && removeFolder(f); }
    case 'persist': await navigator.storage?.persist?.(); return loadStorageInfo();
    case 'clear-images':
      if (!await confirmDlg('¿Borrar carátulas y miniaturas?', 'Se volverán a generar al actualizar las carpetas.')) return;
      await DB.clear('images'); S.img.clear();
      for (const it of S.items.values()) { delete it.cover; delete it.thumb; delete it.probeFail; delete it.size; }
      await DB.bulk('items', [...S.items.values()]); buildIndex(); loadStorageInfo(); toast('Imágenes borradas. Actualiza las carpetas para regenerarlas.'); return render();
    case 'reset-all':
      if (!await confirmDlg('¿Borrar toda la biblioteca?', 'Se borran carpetas, índice, imágenes, usuarios, favoritos e historial de este dispositivo. Tus archivos NO se tocan.')) return;
      P.el?.pause(); DB.db.close(); await new Promise(r => { const q = indexedDB.deleteDatabase('sonavia'); q.onsuccess = q.onerror = q.onblocked = r; }); location.hash = ''; return location.reload();
    case 'clear-history': if (await confirmDlg('¿Borrar el historial?', 'También se olvidan los recuentos de reproducciones.')) { S.user.history = []; S.user.plays = {}; saveUser(); render(); } return;
    case 'add-profile': return addProfile();
    case 'switch-profile': await loadProfile(id); return render();
    case 'rename-profile': { const p = S.profiles.find(p => p.id === id); const n = await promptDlg('Renombrar usuario', 'Nombre', p.name); if (n) { p.name = n; await DB.put('meta', S.profiles, 'profiles'); renderProfileBtn(); render(); } return; }
    case 'del-profile': {
      const p = S.profiles.find(p => p.id === id);
      if (!await confirmDlg(`¿Eliminar a ${p.name}?`, 'Se borran sus favoritos, listas e historial.')) return;
      S.profiles = S.profiles.filter(x => x !== p); await DB.put('meta', S.profiles, 'profiles'); await DB.del('meta', 'user:' + id);
      if (S.pid === id) await loadProfile(S.profiles[0].id);
      return render();
    }
    case 'install': { const ev = S.installEvt; if (!ev) return; ev.prompt(); const r = await ev.userChoice.catch(() => null); S.installEvt = null; if (r?.outcome === 'accepted') toast('SONAVIA instalada'); updateInstallBanner(); return render(); }
    case 'install-x': try { localStorage.setItem('sonavia-install-x', '1'); } catch { } return updateInstallBanner();
  }
});
document.addEventListener('change', e => {
  const k = e.target.dataset?.set; if (!k) return;
  const v = e.target.type === 'checkbox' ? e.target.checked : isNaN(+e.target.value) ? e.target.value : +e.target.value;
  S.settings[k] = v; saveSettings();
  if (k === 'speed' && P.cur?.type === 'video') V.playbackRate = v;
  if (k === 'thumbs' && v) Bg.run();
  toast('Ajuste guardado');
});
$('#dirInput').addEventListener('change', e => onInputFiles(e.target.files, true));
$('#filesInput').addEventListener('change', e => onInputFiles(e.target.files, false));
$('#profileBtn').addEventListener('click', e => showMenu(e.currentTarget, 'Usuario', [
  ...S.profiles.map(p => ({ label: p.name + (p.id === S.pid ? ' ✓' : ''), icon: 'user', fn: async () => { await loadProfile(p.id); render(); } })),
  '-', { label: 'Añadir usuario…', icon: 'plus', fn: addProfile }, { label: 'Configuración', icon: 'settings', fn: () => go('#/ajustes') }]));
$('#backBtn').innerHTML = ico('back');
$('#backBtn').addEventListener('click', () => history.back());
$('.search-ico').innerHTML = ico('search');
$('#searchInput').addEventListener('input', debounce(e => {
  const q = e.target.value.trim();
  if (q) location.hash = '#/buscar?q=' + enc(q);
  else if (route().name === 'buscar') history.back();
}, 250));
const seek = $('#seek');
seek.addEventListener('input', () => { seek.dragging = true; seek.style.setProperty('--p', seek.value / 10 + '%'); if (P.el?.duration) $('#plTime').textContent = `${fmt(seek.value / 1000 * P.el.duration)} / ${fmt(P.el.duration)}`; });
seek.addEventListener('change', () => { seek.dragging = false; if (P.el?.duration) P.el.currentTime = seek.value / 1000 * P.el.duration; });
$('#volume').addEventListener('input', e => { S.settings.volume = e.target.value / 100; if (P.el) P.el.volume = S.settings.volume; S.muted = false; if (P.el) P.el.muted = false; renderPlayer(); });
$('#volume').addEventListener('change', saveSettings);
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { closeMenu(); $('#queuePanel').hidden = true; closeNow(); if (dock() === 'expanded') showVideo('mini'); return; }
  if (e.target.matches('input,select,textarea') || $('#dlg').open) return;
  if (e.key === ' ' || e.key === 'k') { e.preventDefault(); toggle(); }
  else if (e.key === 'ArrowRight' && P.el) P.el.currentTime += e.shiftKey ? 30 : 10;
  else if (e.key === 'ArrowLeft' && P.el) P.el.currentTime -= e.shiftKey ? 30 : 10;
  else if (e.key === 'n') next(); else if (e.key === 'p') prev();
  else if (e.key === 'f' && P.cur?.type === 'video') fullscreen();
  else if (e.key === 'm') { S.muted = !S.muted; if (P.el) P.el.muted = S.muted; renderPlayer(); }
  else if (e.key === '/') { e.preventDefault(); $('#searchInput').focus(); }
});
window.addEventListener('hashchange', () => { closeMenu(); closeNow(); if (dock() === 'expanded' && P.cur?.type === 'video') showVideo('mini'); render(); $('#main').scrollTop = 0; });
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); S.installEvt = e; updateInstallBanner(); if (route().name === 'ajustes') render(); });
window.addEventListener('appinstalled', () => { S.installEvt = null; $('#installBanner').hidden = true; });
window.addEventListener('pagehide', () => savePos(true));
document.addEventListener('visibilitychange', () => { if (document.hidden) savePos(true); });

/* --- Aviso de instalación (según dispositivo) --- */
function installHint() {
  const safari = DEV.ios && /Safari/.test(UA) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(UA);
  if (DEV.ios && !safari) return `Abre este enlace en <b>Safari</b> para poder instalar SONAVIA en tu ${/iPad/.test(UA) || DEV.tablet ? 'iPad' : 'iPhone'}.`;
  if (DEV.ios) return `Pulsa <span class="kbd">${ico('share')}Compartir</span> y luego <span class="kbd">Añadir a pantalla de inicio</span>.`;
  if (S.installEvt) return 'Instálala como una app: tendrá su icono y funcionará sin conexión.';
  if (DEV.android) return 'Abre el menú <span class="kbd">⋮</span> de Chrome y pulsa <span class="kbd">Instalar aplicación</span> o <span class="kbd">Añadir a pantalla de inicio</span>.';
  if (/Safari/.test(UA) && !/Chrome|Edg/.test(UA)) return 'En Safari para Mac: menú <span class="kbd">Archivo</span> → <span class="kbd">Añadir al Dock</span>. Para recordar carpetas es mejor Chrome o Edge.';
  return 'Pulsa el icono de instalar en la barra de direcciones de Chrome o Edge, o el botón de aquí.';
}
function updateInstallBanner() {
  const b = $('#installBanner');
  let dismissed = false; try { dismissed = localStorage.getItem('sonavia-install-x') === '1'; } catch { }
  if (DEV.standalone || dismissed) { b.hidden = true; return; }
  b.hidden = false;
  b.innerHTML = `<img src="icons/icon.svg" alt=""><div class="grow"><b>Instala SONAVIA en este ${DEV.kind.toLowerCase()}</b><div class="small muted">${installHint()}</div></div>
    ${S.installEvt ? `<button class="btn pri" data-act="install">${ico('download')}Instalar</button>` : ''}
    <button class="icon-btn" data-act="install-x" title="Ocultar" aria-label="Ocultar">${ico('close')}</button>`;
}

function updateBanner() {
  const b = $('#permBanner');
  const locked = S.folders.filter(f => f.kind === 'handle' && f.status !== 'ok');
  const offline = S.folders.filter(f => f.kind === 'session' && f.status !== 'ok');
  if (locked.length) {
    b.hidden = false;
    b.innerHTML = `${ico('lock')}<div class="grow"><b>${locked.length === 1 ? `«${esc(locked[0].name)}» necesita` : `${locked.length} carpetas necesitan`} permiso de nuevo.</b>
      <div class="small muted">Es una norma del navegador, no de SONAVIA. Toca en cualquier sitio y elige <b>«Permitir en cada visita»</b>: no volverá a preguntarlo.</div></div>
      <button class="btn pri" data-act="unlock">Reactivar acceso</button>`;
  } else if (offline.length) {
    b.hidden = false;
    b.innerHTML = `${ico('folder')}<div class="grow"><b>${offline.map(f => '«' + esc(f.name) + '»').join(', ')}: vuelve a seleccionar para reproducir.</b>
      <div class="small muted">Tu biblioteca y favoritos están guardados. ${OPFS_OK ? 'Al seleccionarla, elige «Guardar en SONAVIA» y no tendrás que volver a hacerlo.' : 'Solo falta volver a dar acceso a los archivos.'}</div></div>
      <button class="btn pri" data-act="reconnect" data-id="${esc(offline[0].id)}">Seleccionar</button>`;
  } else b.hidden = true;
}

/* =============================== Arranque ============================== */
(async function init() {
  $('#plShuffle').innerHTML = ico('shuffle'); $('#plPrev').innerHTML = ico('prev'); $('#plNext').innerHTML = ico('next');
  $('#plQueue').innerHTML = ico('queue'); $('#plVideoBtn').innerHTML = ico('full'); $('#plArt').innerHTML = ico('music');
  showVideo('hidden');
  try { await DB.open(); }
  catch (e) { $('#main').innerHTML = `<div class="empty-state"><h2>No se puede guardar la biblioteca</h2><p>Este navegador bloquea el almacenamiento local (¿modo privado?).</p></div>`; return; }
  S.settings = { ...DEFAULT_SETTINGS, ...(await DB.get('meta', 'settings') || {}) };
  $('#volume').value = Math.round(S.settings.volume * 100);
  S.profiles = await DB.get('meta', 'profiles') || [];
  if (!S.profiles.length) { S.profiles = [{ id: uid(), name: 'Yo', color: COLORS[0] }]; await DB.put('meta', S.profiles, 'profiles'); }
  const pid = await DB.get('meta', 'pid');
  await loadProfile(S.profiles.some(p => p.id === pid) ? pid : S.profiles[0].id);
  S.folders = await DB.all('folders');
  for (const it of await DB.all('items')) S.items.set(it.id, it);
  buildIndex();
  for (const f of S.folders) if (f.kind === 'session') f.status = 'off';
  await Promise.all(S.folders.filter(f => f.kind === 'internal').map(linkInternal));
  for (const f of S.folders.filter(f => f.kind === 'android')) f.status = DEV.app && window.SonaviaAndroid.hasFolder(f.uri) ? 'ok' : 'off';
  await Promise.all(S.folders.filter(f => f.kind === 'handle').map(f => ensurePerm(f, false)));
  updateBanner(); updateInstallBanner(); armAutoUnlock();
  if (!S.folders.length && !location.hash) location.hash = '#/asistente';
  render(); renderPlayer();
  // reescaneo silencioso de carpetas con permiso (solo procesa lo nuevo o cambiado)
  for (const f of S.folders.filter(f => f.kind === 'handle' && f.status === 'ok')) await Scan.run(f, walkHandle(f.handle));
  for (const f of S.folders.filter(f => f.kind === 'android' && f.status === 'ok')) await scanAndroid(f);
  Bg.run();
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(e => console.warn('SW', e));
})();
