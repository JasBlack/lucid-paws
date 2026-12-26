// Cloudflare Worker with a D1 database called DB. See README.md
import { handle } from './core.js';
const order = r => r.level === 'endless' ? 'm DESC, at ASC' : 't ASC, at ASC';
const d1 = db => ({
  async hit(key, sec) { const now = Math.floor(Date.now() / 1e3), end = now + sec; const r = await db.prepare('INSERT INTO hits (k, n, till) VALUES (?1, 1, ?2) ON CONFLICT (k) DO UPDATE SET n = CASE WHEN till <= ?3 THEN 1 ELSE n + 1 END, till = CASE WHEN till <= ?3 THEN ?2 ELSE till END RETURNING n').bind(key, end, now).first(); if (Math.random() < .02) await db.prepare('DELETE FROM hits WHERE till <= ?').bind(now).run(); return r.n; },
  async put(r) { await db.prepare('INSERT OR IGNORE INTO runs (id, level, map, week, name, cat, t, m, score, at, code) VALUES (?,?,?,?,?,?,?,?,?,?,?)').bind(r.id, r.level, r.map, r.week, r.name, r.cat, r.t, r.m, r.score, r.at, r.code).run(); },
  async top({ level, week, map }, n) { const q = `SELECT * FROM runs WHERE level = ? AND week = ?${map === null ? '' : ' AND map = ?'} ORDER BY ${order({ level })} LIMIT ?`; return (await db.prepare(q).bind(level, week, ...(map === null ? [] : [map]), n).all()).results; },
  get: id => db.prepare('SELECT * FROM runs WHERE id = ?').bind(id).first(),
  async place(r) { const e = r.level === 'endless', a = await db.prepare(`SELECT SUM(${e ? 'm > ?1' : 't < ?1'}) AS a, COUNT(*) AS n FROM runs WHERE level = ?2 AND week = ?3`).bind(e ? r.m : r.t, r.level, r.week).first(); return [(a.a || 0) + 1, a.n]; },
  del: id => db.prepare('DELETE FROM runs WHERE id = ?').bind(id).run(),
});
export default { fetch: (req, env) => handle(req, d1(env.DB), env, req.headers.get('cf-connecting-ip') || '') };
