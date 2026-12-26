// node tools/dev/fx-shot.mjs <outDir> '<json array of shots>' [query] [WxH]
import http from 'http'; import fs from 'fs'; import path from 'path'; import { createRequire } from 'module'; import { spawn } from 'child_process';
const require = createRequire(import.meta.url); let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }
const [out, spec, query = '', dim = '960x540'] = process.argv.slice(2), [w, h] = dim.split('x').map(Number); fs.mkdirSync(out, { recursive: true });
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..'), srv = spawn('node', [root + '/tools/serve.mjs']); const base = await new Promise(r => srv.stdout.once('data', d => r(String(d).trim())));
const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const p = await b.newPage({ viewport: { width: w, height: h }, reducedMotion: process.env.REDUCED ? 'reduce' : 'no-preference' }); p.on('console', m => { if (['error', 'warning'].includes(m.type())) console.log(m.type(), m.text().slice(0, 1800)); }); p.on('pageerror', e => console.log('PAGEERR', e.message, (e.stack || '').slice(0, 600)));
  const t0 = Date.now(); await p.goto(base + 'tools/dev/fx.html?' + query); await p.waitForFunction(() => window.ready, null, { timeout: 400000 }); console.log('ready', Date.now() - t0);
  for (const s of JSON.parse(spec)) { const t = Date.now(); const r = await p.evaluate(s => window.shot(s), s); const n = s.name || `${s.view || 'back'}_${s.level}`; await p.screenshot({ path: `${out}/${n}.png`, timeout: 120000 }); console.log(n, JSON.stringify(r), Date.now() - t); }
} finally { await b.close(); srv.kill(); }
