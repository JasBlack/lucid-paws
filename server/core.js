// The leaderboard itself, the same for both servers in this folder. Give it a store and a Request, get a Response.
// Kept per run: the name typed in the game, the cat, the time or metres, the score, the day and the ghost code. No account, no address, no cookie.
import { decode } from '../js/play/ghostcode.js';
import { weekNow, weekOf } from '../js/play/weekly.js';
import { ROUTES } from './routes.js';

const MAX_BODY = 12000, PER_MIN = 6, PER_HOUR = 60, READS_PER_MIN = 120, TOP = 50;
const json = (o, status, cors, more = {}) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...cors, ...more } });

// Is this a run a cat could have done? Returns what is wrong, or ''. It stops nonsense and lazy cheats; somebody who writes a good fake line can still get in (see README)
export function check(r) {
  if (r.level === 'endless') { if (r.m < 1) return 'That run went nowhere'; if (r.m > r.path * 1.2 + 25) return 'The metres and the ghost do not agree'; if (r.m / r.t > 14) return 'No cat is that fast'; }
  else {
    const R = ROUTES[r.level]; if (!R) return 'Unknown level'; if (r.t < R.len * .6) return 'No cat is that fast';
    // the line has to start at the start, end at the goal and pass the route in between, in order
    const P = points(r.track), far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); if (far(P[0], R.p[0]) > 6) return 'That ghost does not start at the start'; if (far(P[P.length - 1], R.p[R.p.length - 1]) > 16) return 'That ghost never got home';
    let k = 0, hit = 0; for (const g of R.p) { let best = -1, bd = 14; for (let i = k; i < P.length; i++) { const d = far(P[i], g); if (d < bd) { bd = d; best = i; if (d < 4) break; } } if (best >= 0) { hit++; k = best; } } if (hit < R.p.length * .7) return 'That ghost took a road that is not there';
  }
  if (r.score > 1600 * r.t) return 'That score is not possible in that time';
  const W = weekNow(); if (r.week) { if (r.week !== W) return 'That week is over'; const w = weekOf(W, []); if (w.level !== r.level || w.endless && w.map !== r.map) return 'That is not the challenge of this week'; }
  return '';
}
const points = d => { const b = atob(d.data), u = new Uint8Array(b.length); for (let i = 0; i < u.length; i++) u[i] = b.charCodeAt(i); const a = new Int16Array(u.buffer), w = [0, 0, 0], P = []; for (let i = 0; i < d.n; i++) { const k = i * 8; if (i) for (let c = 0; c < 3; c++) { const j = a[k + c] - a[k + c - 8]; if (j > 32768) w[c] -= 655.36; else if (j < -32768) w[c] += 655.36; } if (i % 3 === 0 || i === d.n - 1) P.push([0, 1, 2].map(c => d.o[c] + w[c] + a[k + c] / 100)); } return P; };

// store: { hit(key, seconds) -> how often this key came by in that time, put(row) -> row or the row already there, top({level, week, map}, n), get(id), place(row) -> [place, total], del(id) }
// env: { ORIGINS: 'https://a.example,https://b.example' or '*', SALT: any secret text, ADMIN: secret for deleting }
export async function handle(req, store, env = {}, who = '') {
  const url = new URL(req.url), from = req.headers.get('origin') || '', allow = String(env.ORIGINS || '*').split(',').map(s => s.trim()), ok = allow.includes('*') ? '*' : allow.includes(from) ? from : '', cors = ok ? { 'access-control-allow-origin': ok, vary: 'origin' } : {}, no = (m, s = 400, h) => json({ error: m }, s, cors, h);
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...cors, 'access-control-allow-methods': 'GET, POST, OPTIONS', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400' } });
  // the address is never stored: only a salted fingerprint that changes every hour, to count with
  const slow = async (kind, sec, max) => { const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${env.SALT || ''}|${Math.floor(Date.now() / 36e5)}|${who}`)), key = kind + ':' + [...new Uint8Array(h)].slice(0, 12).map(x => x.toString(16).padStart(2, '0')).join(''); return await store.hit(key, sec) > max; };
  try {
    if (url.pathname === '/runs' && req.method === 'POST') {
      if (await slow('m', 60, PER_MIN) || await slow('h', 3600, PER_HOUR)) return no('Slow down a little. Try again in a minute', 429, { 'retry-after': '60' });
      if (+(req.headers.get('content-length') || 0) > MAX_BODY) return no('That is too long', 413); const text = await body(req, MAX_BODY); if (text === null) return no('That is too long', 413);
      let j = null; try { j = JSON.parse(text); } catch { } if (typeof j?.code !== 'string') return no('Send { "code": "PURR-..." }');
      const r = decode(j.code); if (!r) return no('That is not a race code'); const bad = check(r); if (bad) return no(bad, 422);
      const code = j.code.slice(j.code.search(/PURR/i)).replace(/\s+/g, '').slice(0, MAX_BODY), id = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code)))].slice(0, 9).map(x => x.toString(16).padStart(2, '0')).join('');
      const row = { id, level: r.level, map: r.map, week: r.week, name: r.name || 'A cat', cat: r.cat, t: r.t, m: r.m, score: r.score, at: Date.now(), code }; await store.put(row); const [place, total] = await store.place(row); return json({ id, place, total }, 201, cors);
    }
    if (await slow('r', 60, READS_PER_MIN)) return no('Slow down a little. Try again in a minute', 429, { 'retry-after': '60' });
    if (url.pathname === '/runs' && req.method === 'GET') {
      const level = url.searchParams.get('level') || '', int = (k, a, b) => { const v = url.searchParams.get(k); if (v === null) return null; const n = Number(v); return Number.isInteger(n) && n >= a && n <= b ? n : NaN; }, week = int('week', 0, 65535) ?? 0, map = int('map', 0, 6), n = int('n', 1, TOP) ?? 20; if (level !== 'endless' && !ROUTES[level]) return no('Unknown level'); if ([week, map ?? 0, n].some(Number.isNaN)) return no('Those numbers make no sense');
      return json({ runs: (await store.top({ level, week, map }, n)).map(({ code, ...r }) => r) }, 200, cors);
    }
    const m = url.pathname.match(/^\/runs\/([0-9a-f]{18})$/); if (m && req.method === 'GET') { const r = await store.get(m[1]); return r ? json(r, 200, cors) : no('No such run', 404); }
    if (m && req.method === 'DELETE') { if (!env.ADMIN || req.headers.get('authorization') !== 'Bearer ' + env.ADMIN) return no('Not yours', 403); await store.del(m[1]); return json({ ok: true }, 200, cors); }
    return no('Nothing here', 404);
  } catch (e) { console.error(e); return no('The server tripped over its own tail', 500); }
}
async function body(req, max) { const R = req.body?.getReader(); if (!R) return ''; const parts = []; let n = 0; for (; ;) { const { done, value } = await R.read(); if (done) break; n += value.length; if (n > max) { await R.cancel(); return null; } parts.push(value); } const u = new Uint8Array(n); let i = 0; for (const p of parts) { u.set(p, i); i += p.length; } return new TextDecoder().decode(u); }
