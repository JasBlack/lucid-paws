// node tools/serve.mjs [port]  -> static server for the game folder
import http from 'http'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const T = { js: 'text/javascript', mjs: 'text/javascript', html: 'text/html', css: 'text/css', json: 'application/json', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', mp3: 'audio/mpeg' };
const s = http.createServer((q, r) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; if (!p.startsWith(root)) { r.statusCode = 403; return r.end(); }
  fs.readFile(p, (e, b) => { if (e) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', T[p.split('.').pop()] || 'application/octet-stream'); r.setHeader('cache-control', 'no-store'); r.end(b); }); });
s.listen(+process.argv[2] || 0, () => console.log('http://localhost:' + s.address().port + '/'));
