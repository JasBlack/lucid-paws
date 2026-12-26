// The same server without Cloudflare: node server/node.mjs [port] [file.json]. Needs Node 20 or newer and nothing else
import http from 'node:http'; import fs from 'node:fs'; import { handle } from './core.js';
export function memory(file) {
  const runs = new Map(), hits = new Map(); if (file && fs.existsSync(file)) for (const r of JSON.parse(fs.readFileSync(file, 'utf8'))) runs.set(r.id, r); let late = null;
  const save = () => { if (file && !late) late = setTimeout(() => { late = null; fs.writeFileSync(file + '.new', JSON.stringify([...runs.values()])); fs.renameSync(file + '.new', file); }, 500); }, by = l => l === 'endless' ? (a, b) => b.m - a.m || a.at - b.at : (a, b) => a.t - b.t || a.at - b.at, on = q => [...runs.values()].filter(r => r.level === q.level && r.week === q.week && (q.map === null || q.map === undefined || r.map === q.map));
  return { hit(k, sec) { const now = Date.now() / 1e3; if (hits.size > 20000) for (const [x, h] of hits) if (h.till <= now) hits.delete(x); const h = hits.get(k); if (!h || h.till <= now) { hits.set(k, { n: 1, till: now + sec }); return 1; } return ++h.n; }, put(r) { if (!runs.has(r.id)) { runs.set(r.id, r); save(); } }, top: (q, n) => on(q).sort(by(q.level)).slice(0, n), get: id => runs.get(id) || null, place(r) { const L = on({ level: r.level, week: r.week }); return [L.filter(q => r.level === 'endless' ? q.m > r.m : q.t < r.t).length + 1, L.length]; }, del(id) { runs.delete(id); save(); } };
}
export function serve(port = 8788, file = '', env = process.env) {
  const store = memory(file); const s = http.createServer(async (q, a) => { try { const body = q.method === 'POST' ? q : undefined, res = await handle(new Request(`http://${q.headers.host || 'localhost'}${q.url}`, { method: q.method, headers: Object.entries(q.headers).filter(([, v]) => typeof v === 'string'), body, duplex: body && 'half' }), store, env, q.socket.remoteAddress || ''); a.writeHead(res.status, Object.fromEntries(res.headers)); a.end(Buffer.from(await res.arrayBuffer())); } catch { a.writeHead(400); a.end(); } });
  return new Promise(r => s.listen(port, () => r(s)));
}
if (process.argv[1]?.endsWith('node.mjs')) { const port = +process.argv[2] || 8788, file = process.argv[3] || 'runs.json'; await serve(port, file); console.log(`Listening on http://localhost:${port}, runs are kept in ${file}`); }
