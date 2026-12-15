// SONAVIA · 2026 (C) Xavier Z.P. Todos los derechos reservados.
// SONAVIA – servidor local mínimo (sin dependencias). Solo sirve la app;
// la música y los vídeos NUNCA pasan por aquí: cada dispositivo lee sus propios archivos.
//
//   node server.js            → http://localhost:8080  (en este PC ya se puede instalar)
//
// Para instalarla en el móvil o la tablet hace falta HTTPS. Pon cert.pem y key.pem
// junto a este archivo (por ejemplo con mkcert: mkcert -install && mkcert 192.168.1.50)
// y se abrirá también https://<IP-del-PC>:8443
const http = require('http'), https = require('https'), fs = require('fs'), path = require('path'), os = require('os');
const ROOT = path.join(__dirname, '..'), PORT = +process.env.PORT || 8080, HTTPS_PORT = +process.env.HTTPS_PORT || 8443;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon' };

function handler(req, res) {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  const file = path.normalize(path.join(ROOT, p));
  if (!file.startsWith(ROOT) || /server\.js$|\.pem$/.test(file)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('No encontrado'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream',
      'Cache-Control': file.endsWith('sw.js') ? 'no-cache' : 'no-cache', 'X-Content-Type-Options': 'nosniff' });
    res.end(data);
  });
}
const ips = Object.values(os.networkInterfaces()).flat().filter(i => i && i.family === 'IPv4' && !i.internal).map(i => i.address);
http.createServer(handler).listen(PORT, () => {
  console.log(`SONAVIA en http://localhost:${PORT}`);
  ips.forEach(ip => console.log(`  red local (sin instalación PWA en móviles): http://${ip}:${PORT}`));
});
const cert = path.join(ROOT, 'cert.pem'), key = path.join(ROOT, 'key.pem');
if (fs.existsSync(cert) && fs.existsSync(key)) {
  https.createServer({ cert: fs.readFileSync(cert), key: fs.readFileSync(key) }, handler).listen(HTTPS_PORT, () => {
    ips.forEach(ip => console.log(`  HTTPS para móvil/tablet: https://${ip}:${HTTPS_PORT}`));
  });
}
