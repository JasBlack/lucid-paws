// All sound is synthesised at start-up (js/fx/dsp.js) and mixed here. See CONTRACT.md for the API.
// update(dt, st): speed01, trip, airborne, height, idle; grind, slide, vac, boost, lift, sled (0..1), vacPan (-1..1), sledSurf ('snow' | 'metal'), over (end card is up): all of
// these fall back to 0 when left out. mood is the level id and is kept until it changes. setChase(0..1) drives the chase music. play(name, { vol, rate, pan, surf, n }).
import * as D from './fx/dsp.js';
import { createMusic } from './fx/music.js';
import * as BOSS from './fx/boss-dsp.js';

const SURFS = [0, 1, 2, 3, 4, 5, 6, 7, 8], STRINGS = [110, 146.83, 196, 246.94, 329.63, 440], SAZ = [329.63, 440, 587.33, 880];
// the air of each place, as multiples of golden hour: how seldom gulls call, how loud, how low; boats; wind low, mid, whistle and its pitch; city hum and hiss; rain; sea
const AIR = Object.fromEntries(Object.entries({ golden: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0], night: [3.5, .5, 1, 1, .75, .55, .6, 1, .7, .6, 0, 0], dream: [1, 1, .55, 1, 1, 1, 1.8, .65, .5, .5, 0, 0],
  tower: [1.3, .8, .9, 1, 1.1, 1, 1.4, .9, .8, .8, 0, 0], domes: [.35, 1.2, 1, 1, 1, 1, 1, 1, .8, .8, 0, 0], market: [4, .4, 1, 2, .6, .5, .3, 1, 1.3, 2, 0, 0], harbour: [.45, 1.2, 1, .8, .7, .6, .5, 1, .7, .8, 0, 1], snow: [99, 0, 1, 3, .8, .7, 1.8, .85, .5, .3, 0, 0],
  tram: [99, 0, 1, 1.5, .5, .35, .2, .8, .9, .6, 1, 0], balloons: [5, .4, .9, 3, .9, .8, 1.2, .8, .3, .3, 0, 0], bigred: [99, 0, 1, 9, .3, .2, 0, 1, 1.4, 1.5, 0, 0], film: [99, 0, 1, 9, 0, 0, 0, 1, 0, 0, 0, 0] }).map(([k, v]) => [k, Object.fromEntries('gullT gullV gullR ferry lo mid whis whisF hum hiss rain sea'.split(' ').map((n, i) => [n, v[i]]))]));

// how loud each sound is against its neighbours, in dB on top of the recipe below: what the player must hear lies on top, feet stay under everything (measured with tools/dev/mix.mjs)
const TRIM = { jump: 4, claw: 1, slide: 0.5, pounce: 1, roll: -1, grind_start: -0.5, swing: -3, twist: 2, bounce: -2, bail: 1.5, fall: -2.5, splash: -1, shake: 1.5, clean: 0.5, fish: 7, combo: 8, perfect: 9, near_miss: 5.5, combo_end: 2.5, full: 4, checkpoint: 3.5, split_good: 8, split_bad: 4, unlock: 2.5, medal: 2.5, lamp: 2, restart: 2, eat: 2, hiss: 3, trip_in: 1, trip_out: 2.5, dot: 8.5, dot_catch: 4, thief_yowl: 2, gull_dive: 1, gull_hit: 0.5, vac_roar: 1, vac_gulp: -1, burp: -1, spit: -2, meow_in: 0.5, boost: 1, strip: 2, wind_in: 1.5, bop: 1, cuke: -0.5, box_in: 1, box_fire: 1.5, win: -0.5, fanfare: 1, step0: 2.5, step1: 5, step2: 4.5, step3: 4, step4: -1.5, step5: -2.5, step6: 6.5, step7: 4, step8: 3, land0: 0.5, land1: 0.5, land2: -2, land3: 1, land4: 1, prop0: 7, prop1: 6.5, prop2: 1, prop3: 4.5, prop4: 7.5, prop7: 6, meow: -2, trick: 2, rank: 1.5, gold: -0.5, star: 1 };
const dB = v => Math.pow(10, v / 20), TRIMS = Object.fromEntries(Object.entries(TRIM).map(([k, v]) => [k, dB(v)]));
// who gives way when too much happens at once: 0 decoration, 1 the body, 2 everything else. And how many of one kind may sound together
const RANK = { step: 0, prop: 0, roll: 1, land: 1, jump: 1, slide: 1, twist: 1, swing: 1, claw: 1 }, ROOM = { step: 3, prop: 5, land: 3, claw: 3, jump: 3, fish: 8, dot: 3 }, VOICES = 30;
// the big moments: the music and the air step back, by how much and for how long
const DUCK = { trip_in: [.45, 2.2], trip_out: [.35, 1.8], win: [.60, 2.6], fanfare: [.65, 1.9], cuke: [.55, 1.0], thief_caught: [.40, 1.1], medal: [.40, 1.2], star: [.35, .6], unlock: [.40, 1.0], checkpoint: [.30, .9], vac_roar: [.35, 1.2], vac_gulp: [.50, .8], fall: [.45, .9], splash: [.40, .7], meow_in: [.4, 1], burp: [.4, .5], box_fire: [.35, .6], gull_dive: [.2, .6], thief_yowl: [.25, .7] };

export function createAudio({ context, seed = context ? 0 : 1 + Math.floor(Math.random() * 2147483000) } = {}) {
  let ctx = context || null, sr = 44100, master, sfx, amb, mus, verb, sfxWet, musWet, sfxOut, musOut, musDuck, ambDuck, volM = 1, volE = 1, trimNow = 1, kind = '', music = null, muted = false, started = false, T = 0;
  const bufs = new Map(), jobs = [], bank = { get: n => bufs.get(n), strings: { oud: [], saz: [], rev: [], bass: [], ney: [], kalim: [], clar: [], reed: [], mbox: [], vib: [], brass: [] } }, last = {}, st = { speed01: 0, trip: 0, height: 0, airborne: false, upright: false, grind: 0, slide: 0, vac: 0, vacPan: 0, boost: 0, lift: 0, sled: 0, sledSurf: 'snow', over: false, mood: 'golden' };
  const variants = {};                                            // name -> [buffer keys]
  let chase = 0, filed = 0, ceiling = null; const link = { mult: 0, left: 1, total: 0 }; const num = (x, d = 0) => Number.isFinite(x) ? x : d, unit = x => Math.min(1, Math.max(0, num(x)));
  const put = (k, a, r = sr) => { const b = ctx.createBuffer(1, a.length, r); b.copyToChannel(a, 0); bufs.set(k, b); return a; };
  // a job makes one sound: `make` returns samples, or a generator that is stepped a slice at a time; `done` files it. Dark sounds are rendered at half rate.
  const task = (make, done, tag) => jobs.push({ make, done, tag, it: null });
  // no sample may stop in mid air: two samples in, six milliseconds out (loops keep their seams)
  const soft = (a, r) => { const n = Math.min(a.length >> 2, Math.round(r * 0.006)); for (let i = 0; i < n; i++) a[a.length - 1 - i] *= i / n; a[0] *= 0.2; a[1] *= 0.6; return a; };
  const job = (name, k, f, r = sr, tag) => task(f, a => { put(k, name === 'purr' ? a : soft(a, r), r); (variants[name] ||= []).push(k); }, tag), voice = (set, n, f0, f, r = sr, tag) => task(f, a => { put(n, set === 'reed' ? a : soft(a, r), r); bank.strings[set].push([n, f0]); }, tag), raw = (k, f, r = sr, tag) => task(f, a => put(k, a, r), tag);
  function plan() { // most urgent first; the bank fills in over the first seconds without blocking the frame
    const h = sr / 2, S6 = [0, 1, 2, 3, 4, 5]; let L;
    for (const s of S6) { job('step' + s, `step${s}.0`, () => D.step(sr, 1, s)); job('land' + s, `land${s}.0`, () => D.land(sr, 1, s)); } job('jump', 'jump.0', () => D.jump(sr, 1));
    task(() => D.impulse(sr, 1.5, 5200, 1), a => { L = a; }); task(() => D.impulse(sr, 1.5, 5200, 2), R => { const ir = ctx.createBuffer(2, L.length, sr); ir.copyToChannel(L, 0); ir.copyToChannel(R, 1); verb.buffer = ir; }); task(() => D.noiseLoop_(sr, 5.3, 'pink', 3), a => { put('pink', a); air(); }); task(() => D.noiseLoop_(sr, 6.1, 'brown', 4), a => { put('brown', a); hum(); });
    for (const s of S6) job('step' + s, `step${s}.1`, () => D.step(sr, 2, s)); D.MEOWS.forEach((m, i) => job('meow', 'meow.' + i, () => D.catVoice_(sr, i + 1, m)));
    STRINGS.forEach((f, i) => voice('oud', 'oud' + i, f, () => D.oud_(sr, f, 11 + f))); for (const k of ['dum', 'tek', 'ka']) raw(k, () => D.drum(sr, k, 1));
    for (let i = 0; i < 5; i++) job('fish', 'fish.' + i, () => D.fishChime(sr, i));
    for (let v = 0; v < 3; v++) { job('claw', 'claw.' + v, () => D.claw(sr, v + 1)); job('jump', 'jump.' + (v + 1), () => D.jump(sr, v + 2)); }
    job('claw2', 'claw2', () => D.claw(sr, 5, 2)); job('claw3', 'claw3', () => D.claw(sr, 6, 3));
    // the new moves
    for (const s of [1, 0, 2, 3, 4, 5]) job('slide' + s, 'slide' + s, () => D.slide(sr, 1, s)); for (const v of [1, 2]) job('pounce', 'pounce.' + v, () => D.pounce_(sr, v)); for (const v of [1, 2]) { job('roll', 'roll.' + v, () => D.roll(sr, v)); job('twist', 'twist.' + v, () => D.twist(sr, v)); job('swing', 'swing.' + v, () => D.swing_(sr, v)); }
    const h1 = (n, f) => job(n, n, f, h), s1 = (n, f) => job(n, n, f);
    s1('rewind', () => D.rewind(sr)); s1('clean', () => D.clean(sr)); s1('sard', () => D.sard(sr)); s1('chime', () => D.chime(sr)); s1('flop', () => D.flop(sr)); h1('wheeze', () => D.catVoice_(h, 41, D.WHEEZE)); s1('skid', () => D.skid(sr)); s1('mad', () => D.catVoice_(sr, 42, D.MAD));
    raw('scrape', () => D.scrapeLoop_(sr)); job('grind_start', 'grind_start', () => D.grindStart(sr, 1)); raw('rope', () => D.ropeLoop_(sr)); job('perfect', 'perfect', () => D.perfect(sr)); job('combo', 'combo', () => D.pluck_(sr)); job('near_miss', 'near_miss', () => D.nearMiss(sr, 1));
    job('eat', 'eat.0', () => D.eat(sr, 1)); job('eat', 'eat.1', () => D.eat(sr, 2)); job('purr', 'purr', () => D.purr_(sr, 1));
    job('checkpoint', 'bell', () => D.bell(sr)); job('bounce', 'bounce.0', () => D.bounce(sr, 1)); job('bounce', 'bounce.1', () => D.bounce(sr, 2)); job('fall', 'yowl', () => D.catVoice_(sr, 9, D.YOWL)); job('whoosh', 'fallw', () => D.whoosh(sr, 1.3, false));
    D.CHIRPS.forEach((m, i) => job('chirp', 'chirp.' + i, () => D.catVoice_(sr, i + 1, m)));
    for (const s of [0, 2, 3, 4, 6, 7]) job('prop' + s, `prop${s}.0`, () => D.prop(sr, 1, s)); job('prop5', 'prop5.0', () => D.prop(sr, 3, 5));
    // gadgets
    s1('stab', () => D.stab_(sr)); h1('boing', () => D.boing(h)); s1('box_in', () => D.boxIn(sr)); s1('box_pop', () => D.boxPop(sr)); h1('kazoo', () => D.kazoo_(h)); s1('rubber', () => D.rubber(sr)); for (const v of [1, 2]) job('coo', 'coo.' + v, () => D.coo(h, v), h); s1('strip', () => D.fizz(sr)); h1('wind_in', () => D.updraft(h)); s1('shake', () => D.shake(sr));
    // chase band, then the creatures
    raw('davul', () => D.drum2(h, 'davul', 1), h, 'bigred'); for (const k of ['ddum', 'dtek', 'dka']) raw(k, () => D.drum2(sr, k, 1), sr, 'domes market bigred'); voice('bass', 'bass', 55, () => D.bass_(h), h, 'domes market harbour snow tram balloons bigred'); raw('strings', () => D.stringsLoop_(h), h);
    SAZ.forEach((f, i) => voice('saz', 'saz' + i, f, () => D.oud_(sr, f, 5 + f, { saz: true, bright: 0.8 }), sr, 'domes')); raw('zil', () => D.zil(sr, 1)); job('trip_in', 'swell', () => D.whoosh(sr, 2.4, true));
    voice('brass', 'brass', 220, () => D.brass_(h), h, 'bigred'); s1('stamp', () => D.stamp(sr)); s1('lock', () => D.lock(sr)); s1('splash', () => D.splash_(sr));
    raw('vacm', () => D.vacLoop_(h), h, 'bigred'); raw('growl', () => D.growlLoop_(h), h, 'bigred'); job('vac_roar', 'vac_roar', () => D.vacRoar_(h), h);
    for (const v of [1, 2, 3]) job('dot', 'dot.' + v, () => D.dot(sr, v)); job('dot_catch', 'dot_catch', () => D.dotCatch(sr)); D.TOM.forEach((m, i) => job('thief_yowl', 'tom.' + i, () => D.catVoice_(sr, 31 + i, m))); job('thief_caught', 'tomc', () => D.catVoice_(sr, 33, D.TOM_CAUGHT));
    for (const v of [1, 2]) job('gull_dive', 'gull_dive.' + v, () => D.gullDive_(sr, v)); job('gull_hit', 'gull_hit', () => D.gullHit(sr)); job('vac_gulp', 'vac_gulp', () => D.vacGulp_(h), h); job('burp', 'burp', () => D.burp(h), h); job('spit', 'spit', () => D.spit(sr)); for (const v of [1, 2]) job('hiss', 'hiss.' + v, () => D.hiss(sr, v));
    // far away, or only for variety
    for (let v = 0; v < 3; v++) job('gull', 'gull.' + v, () => D.gull_(sr, v + 1)); job('ferry', 'ferry', () => D.ferry_(h), h, 'harbour'); for (const s of [0, 2, 3, 4, 6, 7]) job('prop' + s, `prop${s}.1`, () => D.prop(sr, 2, s));
    for (let v = 2; v < 4; v++) for (const s of SURFS) job('step' + s, `step${s}.${v}`, () => D.step(sr, v + 1, s)); for (const s of SURFS) job('land' + s, `land${s}.1`, () => D.land(sr, 2, s));
  }
  // voices only some levels need: made on entering such a level, or the first time somebody asks for one
  const MAKE = {
    rev: t => STRINGS.slice(2).forEach((f, i) => voice('rev', 'rev' + i, f, function* () { return D.reverse(yield* D.oud_(sr, f, 40 + i, { dur: 1.6 })); }, sr, t)),
    ney: t => [440, 587.33, 784].forEach((f, i) => voice('ney', 'ney' + i, f, () => D.ney_(sr / 2, f, 60 + i), sr / 2, t)), owl: t => job('owl', 'owl', () => D.owl(sr / 2), sr / 2, t), lamp: t => job('lamp', 'lamp', () => D.lamp_(sr), sr, t),
    clar: t => [246.94, 392, 622.25].forEach((f, i) => voice('clar', 'clar' + i, f, () => D.clar_(sr / 2, f, 80 + i, i ? 2.4 : 3.2), sr / 2, t)), kalim: t => [440, 880].forEach((f, i) => voice('kalim', 'kalim' + i, f, () => D.kalim(sr, f), sr, t)), reed: t => [196, 392].forEach((f, i) => voice('reed', 'reed' + i, f, () => D.reedLoop_(sr / 2, f), sr / 2, t)),
    mbox: t => [660, 1320].forEach((f, i) => voice('mbox', 'mbox' + i, f, () => D.mbox(sr, f), sr, t)), vib: t => [220, 440].forEach((f, i) => voice('vib', 'vib' + i, f, () => D.vib(sr / 2, f), sr / 2, t)), sleigh: t => [0, 1].forEach(v => raw('sleigh.' + v, () => D.sleigh(sr, v), sr, t)), brush: t => [0, 1].forEach(v => raw('brush.' + v, () => D.brush(sr, v), sr, t)),
    puff: t => raw('puff', () => D.puff(sr / 2), sr / 2, t), burner: t => raw('burner', () => D.burner(sr / 2), sr / 2, t), tray: t => raw('tray', () => D.trayLoop_(sr / 2), sr / 2, t),
  };
  const KIT = { golden: ['rev'], tower: ['ney', 'kalim', 'rev'], night: ['ney', 'owl', 'lamp'], dream: ['rev'], domes: ['kalim'], market: ['clar'], harbour: ['reed'], snow: ['mbox', 'sleigh', 'tray'], tram: ['vib', 'clar', 'brush'], balloons: ['ney', 'kalim', 'burner'], bigred: ['puff', 'tray'], film: ['rev', 'vib', 'kalim', 'clar', 'ney'] }, made = new Set();
  MAKE.king = t => BOSS.boss(BOSS.king, job, sr, t); KIT.harbour.push('king'); MAKE.kartopu = t => BOSS.boss(BOSS.kartopu, job, sr, t); KIT.snow.push('kartopu');   // the bosses bring their own voices
  const need = (k, tag = k) => { if (!started || made.has(k) || !MAKE[k]) return; made.add(k); MAKE[k](tag); if (tag === k) urgent(k); kick(); }, pack = m => { for (const k of KIT[m]) need(k, m); urgent(m); };
  let idling = false; const kick = () => { if (context) return pump(1e9); if (idling) return; idling = true; const idle = () => { pump(7); if (jobs.length) setTimeout(idle, 12); else idling = false; }; setTimeout(idle, 12); };
  function pump(ms) { const t = performance.now(); while (jobs.length && performance.now() - t < ms) { const j = jobs[0]; let r = j.it ? null : j.make(); if (r && r.next) { j.it = r; r = null; } if (!r) { const s = j.it.next(); if (!s.done) continue; r = s.value; } jobs.shift(); filed++; j.done(r); } }
  const urgent = tag => { const is = j => j.tag && j.tag.split(' ').includes(tag), due = jobs.filter(is), rest = jobs.filter(j => !is(j)), k = Math.max(0, 36 - filed); jobs.splice(0, jobs.length, ...rest.slice(0, k), ...due, ...rest.slice(k)); };   // sounds a mood cannot do without jump the queue

  const gain = (v, to) => { const n = ctx.createGain(); n.gain.value = v; if (to) n.connect(to); return n; };
  const filt = (type, f, q, to) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; if (to) n.connect(to); return n; };
  let wind = null, air, hum;
  const loop = (k, rate, to) => { const s = ctx.createBufferSource(); s.buffer = bufs.get(k); s.loop = true; s.playbackRate.value = rate; s.connect(to); s.start(); return s; };
  // continuous layers: nodes exist only while the layer sounds. `make` returns { out, src: [...], ... }, `set` moves it
  const layer = (keys, make, set) => { let n = null, quiet = 0; return (v, dt) => { if (v > 0.002) quiet = 0; if (!n) { if (v <= 0.002) return; if (!keys.every(k => bufs.has(k))) { keys.forEach(k => need(k)); return; } n = make(); } set(n, v); if (v <= 0.002 && (quiet += dt) > 1.6) { n.src.forEach(s => s.stop()); n.out.disconnect(); n = null; } }; };
  const G = (p, v, k = 0.18) => p.setTargetAtTime(v, ctx.currentTime, k); let slideSurf = 1;
  const TINT = { 0: [1.1, 2600], 1: [1, 2100], 2: [1.25, 3000], 3: [0.72, 1500], 4: [0.6, 1000], 5: [0.95, 2000], 6: [1.3, 3000], 7: [1.1, 2400], 8: [0.7, 1400] };
  const layers = {
    slide: layer(['scrape'], () => { const out = gain(0, sfx), f = filt('lowpass', 2000, 0.4, out); return { out, f, src: [loop('scrape', 1, f)] }; },
      (n, v) => { const [r, f] = TINT[slideSurf] || TINT[1], sp = Math.min(1.4, st.speed01); G(n.out.gain, 0.17 * v, v ? 0.03 : 0.07); G(n.f.frequency, f * (0.55 + 0.75 * Math.min(1, sp)), 0.08); G(n.src[0].playbackRate, r * (0.7 + 0.4 * sp), 0.08); }),
    grind: layer(['rope'], () => { const out = gain(0, sfx), f = filt('lowpass', 2500, 0.5, out); out.connect(gain(0.10, verb)); return { out, f, src: [loop('rope', 0.8, f)] }; },
      (n, v) => { const sp = Math.min(1.4, st.speed01); G(n.out.gain, 0.30 * v * (0.55 + 0.45 * Math.min(1, sp)), v ? 0.05 : 0.10); G(n.f.frequency, 1100 + 2900 * sp, 0.12); G(n.src[0].playbackRate, (0.62 + 0.78 * sp) * (1 + 0.035 * Math.sin(T * 4.1) + 0.025 * Math.sin(T * 9.7 + 1)), 0.08); }),
    vac: layer(['vacm', 'growl', 'pink'], () => { // everything goes through one throat (low-pass), which opens as the thing comes nearer
      const pan = ctx.createStereoPanner(), out = gain(0, pan), f = filt('lowpass', 200, 0.9, out), gr = gain(0, f), air = gain(0, f); pan.connect(sfx); pan.connect(gain(0.16, verb)); const b = filt('bandpass', 1250, 0.7, air); return { out, pan, f, gr, air, src: [loop('vacm', 0.7, f), loop('growl', 0.8, gr), loop('pink', 0.9, b)] }; },
      (n, v) => { const w = 0.012 * Math.sin(T * 5.3) + 0.010 * Math.sin(T * 8.9 + 1), k = v ? 0.16 : 0.35; G(n.out.gain, 0.36 * Math.pow(v, 0.95), k); G(n.f.frequency, 190 * Math.pow(15, v), k); G(n.gr.gain, 0.95 * v * v, k); G(n.air.gain, 0.55 * v * v * v, k); G(n.src[0].playbackRate, 0.70 + 0.40 * v + w, k); G(n.src[1].playbackRate, 0.74 + 0.34 * v - w, k); G(n.pan.pan, 0.85 * Math.min(1, Math.max(-1, num(st.vacPan))), 0.12); }),
  };
  Object.assign(layers, {
    sled: layer(['scrape', 'tray', 'pink'], () => { const out = gain(0, sfx), f = filt('lowpass', 1500, 0.4, out), tr = gain(0, out), sc = gain(0, f), pk = gain(0, f), b = filt('bandpass', 700, 0.5, pk); out.connect(gain(0.08, verb)); return { out, f, tr, sc, pk, src: [loop('scrape', 0.6, sc), loop('tray', 0.8, tr), loop('pink', 0.8, b)] }; },
      (n, v) => { const metal = st.sledSurf === 'metal'; G(n.out.gain, 0.34 * Math.pow(v, 0.8), v ? 0.05 : 0.09); G(n.f.frequency, (metal ? 1500 : 650) + (metal ? 1900 : 1500) * v, 0.12); G(n.tr.gain, metal ? 0.95 : 0.30, 0.1); G(n.sc.gain, metal ? 0.35 : 0.55, 0.1); G(n.pk.gain, metal ? 0.3 : 0.95, 0.1); const w = 1 + 0.04 * Math.sin(T * 3.3) + 0.03 * Math.sin(T * 7.9); G(n.src[0].playbackRate, (0.42 + 0.45 * v) * w, 0.1); G(n.src[1].playbackRate, (0.62 + 0.62 * v) * w, 0.1); }),
    lift: layer(['pink'], () => { // air with a chord in it: three narrow bands that follow the harmony
      const out = gain(0, sfx), mk = (f, q, g) => filt('bandpass', f, q, gain(g, out)), b = [mk(520, 0.7, 0.8), mk(220, 22, 2.2), mk(330, 24, 2.0), mk(440, 26, 1.7)]; out.connect(gain(0.35, verb)); const s = loop('pink', 0.75, b[0]); b.slice(1).forEach(x => s.connect(x)); return { out, b, src: [s] }; },
      (n, v) => { const sw = Math.sin(T * 1.7); G(n.out.gain, 0.20 * v * (1 + 0.15 * sw), v ? 0.25 : 0.35); G(n.b[0].frequency, 520 + 260 * v + 120 * sw, 0.3); [0, 4, 7].forEach((d, i) => G(n.b[i + 1].frequency, 220 * music.ratio((music.root || 0) + d), 0.4)); }),
    rain: layer(['pink'], () => { const out = gain(0, amb), l = filt('lowpass', 4600, 0.4, out), h = filt('highpass', 1000, 0.5, l), lo = filt('bandpass', 330, 0.6, gain(0.5, out)), s = loop('pink', 1.3, h); s.connect(lo); return { out, src: [s] }; }, (n, v) => G(n.out.gain, 0.055 * v * (1 + 0.22 * Math.sin(T * 0.37) + 0.12 * Math.sin(T * 1.3)), 0.6)),
    sea: layer(['pink'], () => { const out = gain(0, amb), l = filt('bandpass', 380, 0.5, out); return { out, l, src: [loop('pink', 0.55, l)] }; }, (n, v) => { const w = Math.pow(0.5 + 0.5 * Math.sin(T * 0.72 + 0.8 * Math.sin(T * 0.23)), 2); G(n.out.gain, 0.10 * v * (0.25 + w), 0.4); G(n.l.frequency, 300 + 420 * w, 0.5); }),
  });
  function build() {
    sr = ctx.sampleRate;
    // master: glue limiter, then a soft ceiling that can never exceed full scale
    const shaper = ctx.createWaveShaper(), n = 2049, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = (i / (n - 1) * 2 - 1) * 1.0, a = Math.abs(x); c[i] = Math.sign(x) * (a < 0.7 ? a : 0.7 + 0.18 * Math.tanh((a - 0.7) / 0.18)); } shaper.curve = c; shaper.connect(ctx.destination); ceiling = shaper;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -9; comp.knee.value = 6; comp.ratio.value = 12; comp.attack.value = 0.002; comp.release.value = 0.16; const trim = gain(0.80, shaper); comp.connect(trim); master = gain(muted ? 0 : 1, comp);
    verb = ctx.createConvolver(); verb.normalize = false;
    const vOut = gain(0.55, master), vHp = filt('highpass', 180, 0.7, vOut); verb.connect(vHp);
    // two groups, each with its own slider: effects (and the air) and music. The reverb they feed follows them
    sfxOut = gain(volE, master); musOut = gain(volM, master); sfxWet = gain(volE, verb); musWet = gain(volM, verb); musDuck = gain(1, musOut); ambDuck = gain(1, sfxOut);
    sfx = gain(0.9, sfxOut); sfx.connect(gain(0.10, sfxWet)); amb = gain(1, ambDuck); mus = gain(1, musDuck);
    // wind: two bands of pink noise, gusting; hum: brown noise far below; both loops are seamless, and join in as soon as they are rendered
    const pan = (p, to) => { const n = ctx.createStereoPanner(); n.pan.value = p; n.connect(to); return n; }, pinks = [];
    const mk = (rate, p, f, q) => { const g = gain(0, pan(p, amb)), b = filt('bandpass', f, q, g); pinks.push([rate, b]); return { g: g.gain, f: b.frequency }; };
    wind = { lo: mk(0.8, -0.35, 260, 0.6), mid: mk(1.0, 0.35, 620, 0.9), whistle: mk(1.13, 0.1, 1500, 5), ear: mk(0.6, 0, 180, 0.5), hum: gain(0, amb), hiss: gain(0, amb) };
    const hl = filt('lowpass', 340, 0.5, wind.hum), hh = filt('highpass', 95, 0.7, hl), h2 = filt('bandpass', 720, 0.45, wind.hiss); pinks.push([0.5, h2]);
    air = () => pinks.forEach(([r, to]) => loop('pink', r, to)); hum = () => loop('brown', 1, hh);
    music = createMusic(ctx, mus, musWet, bank, seed);
  }

  const alive = [];                                               // [source, gain, kind, rank, when it ends]
  function room(k, rank) { // is there a free voice? The least important one that has sounded longest leaves, softly
    const now = ctx.currentTime; for (let i = alive.length; i--;) if (alive[i].end < now) alive.splice(i, 1);
    let same = 0; for (const v of alive) if (v.kind === k) same++; if (ROOM[k] && same >= ROOM[k] * 2) return false; if (alive.length < VOICES) return true; if (rank === 0) return false;
    let w = -1; for (let i = 0; i < alive.length; i++) if (alive[i].rank <= rank && (w < 0 || alive[i].rank < alive[w].rank)) w = i; if (w < 0) return false; const v = alive.splice(w, 1)[0]; v.g.gain.cancelScheduledValues(now); v.g.gain.setTargetAtTime(0, now, 0.012); try { v.s.stop(now + 0.08); } catch { /* it had ended */ } return true;
  }
  const duck = (k, len) => { const now = ctx.currentTime; for (const [n, a] of [[musDuck, k], [ambDuck, k * 0.7]]) { const p = n.gain; p.cancelScheduledValues(now); p.setTargetAtTime(1 - a, now, 0.05); p.setTargetAtTime(1, now + len, 0.45); } };
  function shot(key, { vol = 1, rate = 1, pan = 0, when = 0, lp = 0, wet = 0, loop = false, out = sfx, to = null, glide = 0.3 } = {}) {
    const b = bufs.get(key); if (!b) return null; vol *= trimNow; const rank = kind ? RANK[kind] ?? 2 : 0; if (kind && !loop && !room(kind, rank)) return null; const s = ctx.createBufferSource(); s.buffer = b; s.playbackRate.value = rate; s.loop = loop; const g = gain(vol), p = ctx.createStereoPanner(); p.pan.value = Math.min(1, Math.max(-1, pan)); if (to !== null) { p.pan.setValueAtTime(p.pan.value, ctx.currentTime + when); p.pan.linearRampToValueAtTime(Math.min(1, Math.max(-1, to)), ctx.currentTime + when + glide); } let head = s; if (lp) { const f = filt('lowpass', lp, 0.5); head.connect(f); head = f; } head.connect(g); g.connect(p); p.connect(out); let w = null; if (wet) { w = gain(wet, sfxWet); p.connect(w); }
    s.start(ctx.currentTime + when); s.onended = () => { s.disconnect(); g.disconnect(); p.disconnect(); w?.disconnect(); }; if (kind && !loop) alive.push({ s, g, kind, rank, end: ctx.currentTime + when + b.duration / rate }); return { s, g };
  }
  const pick = name => { const v = variants[name]; if (!v?.length) return null; let i = Math.floor(Math.random() * v.length); if (v.length > 1 && v[i] === last[name]) i = (i + 1) % v.length; return last[name] = v[i]; };
  const surfOf = (name, s) => variants[name + s] ? name + s : variants[name + { 6: 2, 7: 4, 8: 3 }[s]] ? name + { 6: 2, 7: 4, 8: 3 }[s] : name + 1;
  const rnd = (a, b) => a + Math.random() * (b - a); let purring = null, fishRun = 0, fishT = -9, dropT = 0, propN = 0, propT = 0, gullT = 5, ferryT = 22, owlT = 6, owlN = 0, owlP = 0.5, stepT = -1, stepS = 1, purrHold = -1;
  // a caller's rate (1 is A, 2 the octave) snapped to the scale the music is in; a rising rate always rises by at least one degree
  const steps = {}; const tuned = (key, rate) => { const c = 1200 * Math.log2(Math.max(0.25, rate)), m = steps[key] ||= { r: 9, d: 0 }, near = [...Array(22).keys()].map(i => i - 7).reduce((a, b) => Math.abs(1200 * Math.log2(music.ratio(b)) - c) < Math.abs(1200 * Math.log2(music.ratio(a)) - c) - 1 ? b : a); let d = near; if (rate > m.r + 1e-4) d = Math.min(near + 3, Math.max(near, m.d + 1)); else if (Math.abs(rate - m.r) < 1e-4) d = m.d; m.r = rate; m.d = d; return music.ratio(d); };
  const string = (d, o = {}) => { const set = bank.strings[o.set || 'oud'], f = 220 * music.ratio(d) * (o.oct || 1); if (!set.length) return; let b = set[0]; for (const s of set) if (Math.abs(Math.log(f / s[1])) < Math.abs(Math.log(f / b[1]))) b = s; shot(b[0], { ...o, rate: f / b[1] }); };
  // the reward voices: degree d of the scale in play, on celesta (chime, A5), brass, or any single tuned sound
  const bell = (d, o = {}) => shot(o.key || 'chime', { ...o, rate: 0.5 * music.ratio(d) * (o.rate || 1) }), penta = i => (music.ratio(1) > 1.1 && music.ratio(2) > 1.24 ? [0, 1, 2, 4, 5] : [0, 2, 3, 4, 6])[i % 5] + 7 * Math.floor(i / 5), nOf = (o, a, b, d = a) => Math.min(b, Math.max(a, Math.round(num(o.n, d))));

  const api = {
    get buses() { return { sfx, amb, mus, master, sfxOut, musOut, links: music?.links }; },        // for tools/dev/mix.mjs
    get context() { return ctx; }, get ready() { return started && jobs.length === 0; },
    start() {
      if (started) { if (ctx.state !== 'running' && ctx.resume) ctx.resume(); return; }
      try { ctx ||= new (globalThis.AudioContext || globalThis.webkitAudioContext)({ latencyHint: 'interactive' }); } catch { return; }
      started = true; build(); plan(); music.setMood(st.mood); music.setChase(chase); pack(st.mood); if (ctx.state === 'suspended' && ctx.resume && !context) ctx.resume(); pump(context ? 1e9 : 30); kick(); music.start();
      globalThis.document?.addEventListener('visibilitychange', () => { if (context) return; document.hidden ? ctx.suspend() : ctx.resume(); });
    },
    // what the player hears, as a stream for a recorder; stop() when done
    tap() { if (!ceiling || !ctx.createMediaStreamDestination) return null; const d = ctx.createMediaStreamDestination(); ceiling.connect(d); return { stream: d.stream, stop() { try { ceiling.disconnect(d); } catch { } d.stream.getTracks().forEach(t => t.stop()); } }; }, get muted() { return muted; },
    setMuted(b) { muted = b; if (master) master.gain.setTargetAtTime(b ? 0 : 1, ctx.currentTime, 0.04); },
    // 0..1.25 from the sliders (1 is the mix as made); squared, so that the middle of the slider sounds like the middle
    setMusic(v) { volM = Math.min(1.25, Math.max(0, num(v))) ** 2; if (musOut) for (const n of [musOut, musWet]) n.gain.setTargetAtTime(volM, ctx.currentTime, 0.05); },
    setEffects(v) { volE = Math.min(1.25, Math.max(0, num(v))) ** 2; if (sfxOut) for (const n of [sfxOut, sfxWet]) n.gain.setTargetAtTime(volE, ctx.currentTime, 0.05); },
    setChase(v) { chase = unit(v); music?.setChase(chase); },                                     // 0..1; back at 0 the music finds its own ending
    setChain(f) { if (!f) return; link.mult = f.mult | 0; link.left = f.left ?? (f.max ? f.t / f.max : 1); link.total = f.total || 0; music?.setChain(link); },     // the chain of moves: the band grows with it (play.flow, or { mult, left, total })
    setMood(m) { if (m !== st.mood && Object.hasOwn(AIR, m)) { st.mood = m; if (started) { music.setMood(m); pack(m); } } },
    update(dt, s = {}) {
      s ||= {}; const mood = st.mood; st.grind = st.slide = st.vac = st.vacPan = st.boost = st.lift = st.sled = 0; st.over = false; st.sledSurf = 'snow'; Object.assign(st, s); st.mood = mood; st.speed01 = Math.max(0, num(st.speed01)); st.height = num(st.height); st.trip = unit(st.trip); st.boost = unit(st.boost); st.lift = unit(st.lift); st.sled = unit(st.sled); if (s.mood) api.setMood(s.mood); if (!started) return; dt = num(dt); T += dt; const now = ctx.currentTime, night = st.mood === 'night' ? 1 : 0, A = AIR[st.mood], boost = st.boost, tr = st.trip || 0, sp = Math.min(1.4, st.speed01 || 0), h = Math.min(1, Math.max(0, (st.height || 0) / 22));
      const gust = 0.5 + 0.28 * Math.sin(T * 0.31) + 0.22 * Math.sin(T * 0.83 + 1.7) * Math.sin(T * 0.19), w = (0.30 + 0.70 * h) * (0.45 + 0.55 * gust);
      G(wind.lo.g, 0.16 * w * A.lo, 0.4); G(wind.mid.g, 0.075 * w * w * A.mid, 0.4); G(wind.mid.f, 480 + 420 * gust, 0.5); G(wind.whistle.g, 0.030 * h * gust * gust * A.whis, 0.5); G(wind.whistle.f, (1150 + 700 * gust) * A.whisF, 0.6);
      const rush = sp * sp * (st.airborne ? 1.25 : 0.8); G(wind.ear.g, 0.26 * rush + 0.20 * boost + 0.12 * st.sled + 0.08 * st.lift, 0.12); G(wind.ear.f, 190 + 520 * sp + 380 * boost + 180 * st.sled, 0.15); G(wind.hum.gain, 0.16 * (1 - 0.35 * h) * (1 - 0.5 * tr) * A.hum, 0.8); G(wind.hiss.gain, 0.022 * (1 - 0.4 * h) * A.hiss, 0.8);
      for (const k in layers) layers[k](k in A ? A[k] : unit(st[k]), dt);
      if (A.rain && (dropT -= dt) < 0) { dropT = rnd(0.05, 0.34); shot(pick('dot'), { vol: rnd(0.008, 0.035), rate: rnd(0.42, 0.95), pan: rnd(-0.9, 0.9), lp: 2600, wet: 0.35, out: amb }); }   // drops on the roof of the car
      if ((gullT -= dt) < 0) { gullT = rnd(9, 24) * A.gullT; shot(pick('gull'), { vol: rnd(0.03, 0.08) * A.gullV, rate: rnd(0.92, 1.08) * (1 - 0.35 * tr) * A.gullR, pan: rnd(-0.8, 0.8), lp: rnd(1800, 3600), wet: 0.8, out: amb }); }
      if ((ferryT -= dt) < 0) { ferryT = rnd(48, 95) * A.ferry; shot('ferry', { vol: 0.055, rate: rnd(0.94, 1.03) * (1 - 0.2 * tr), pan: rnd(-0.6, 0.6), lp: 480, wet: 0.9, out: amb }); }
      if (night && (owlT -= dt) < 0) { if (owlN <= 0) { owlN = 4 + Math.floor(rnd(0, 6)); owlP = rnd(-0.8, 0.8); owlT = rnd(9, 26); } else { owlN--; owlT = owlN ? 2.7 : rnd(12, 30); shot('owl', { vol: 0.035, rate: 1 - 0.3 * tr, pan: owlP, lp: 2400, wet: 0.7, out: amb }); } }   // a scops owl keeps its own time
      const idle = Math.max(0, ((st.idle || 0) - 0.72) / 0.28); if (idle > 0 && purrHold < T) api.play('purr', { vol: 0.5 * idle }); else if (!idle && purring && purrHold < T) api.play('purr', { vol: 0 });   // a contented cat
      if (propT > 0) propT -= dt; else propN = 0; music.update(st);
    },
    play(name, o) { if (!started) return; kind = name; trimNow = TRIMS[name + (o?.surf ?? 1)] ?? TRIMS[name] ?? 1; const d = DUCK[name]; if (d && num(o?.vol, 1) > 0.3) duck(d[0], d[1]); try { sound(name, o); } finally { kind = ''; trimNow = 1; } },
  };
  const sound = (name, o) => { {
      o ||= {}; const vol = Math.min(2, Math.max(0, num(o.vol, 1))), rate = Math.min(4, Math.max(0.25, num(o.rate, 1))), surf = o.surf ?? 1, pan = Math.min(1, Math.max(-1, num(o.pan))), j = rnd(0.95, 1.06) * rate, now = ctx.currentTime, tr = st.trip || 0, wet = 0.05 + 0.3 * tr;
      switch (name) {
        case 'step': if (now - stepT < 0.028) return; stepT = now; shot(pick(surfOf('step', surf)), { vol: 0.30 * vol * rnd(0.75, 1.1), rate: j * rnd(0.97, 1.03), pan: pan + (stepS = -stepS) * 0.07, wet }); break;
        case 'land': shot(pick(surfOf('land', surf)), { vol: 0.62 * Math.min(1.3, vol), rate: j * (1.06 - 0.12 * Math.min(1, vol)), pan, wet: wet * 1.4 }); break;
        case 'jump': shot(pick('jump'), { vol: 0.30 * vol, rate: j, pan, wet }); if (Math.random() < 0.10) shot(pick('chirp'), { vol: 0.13 * vol, rate: j, wet }); break;
        case 'claw': shot(surf === 2 ? 'claw2' : surf === 3 ? 'claw3' : pick('claw'), { vol: 0.30 * vol, rate: j, pan, wet }); break;
        case 'meow': shot(pick(rate >= 1.25 || Math.random() < 0.10 ? 'chirp' : 'meow'), { vol: 0.42 * vol, rate: rnd(0.96, 1.05) * rate * (1 - 0.10 * tr), pan, wet: 0.16 + 0.5 * tr }); break;
        case 'chirp': shot(pick('chirp'), { vol: 0.34 * vol, rate: j, pan, wet: 0.12 + 0.4 * tr }); break;
        case 'purr': { if (vol > 0.5) purrHold = T + 2.5; // sustains while it keeps being asked for (vol 0 ends it)
          if (!vol) { if (purring) { purring.g.gain.setTargetAtTime(0, now, 0.25); purring.s.stop(now + 1.5); purring = null; } return; }
          if (!purring) { const v = shot('purr', { vol: 0.0001, rate, loop: true, wet: 0.04 }); if (!v) return; purring = v; v.s.onended = () => { if (purring === v) purring = null; v.g.disconnect(); }; }
          const g = purring.g.gain; g.cancelScheduledValues(now); g.setTargetAtTime(0.27 * vol, now, 0.2); g.setTargetAtTime(0, now + 2.6, 0.4); break; }
        case 'eat': shot(pick('eat'), { vol: 0.42 * vol, rate: j, pan }); break;
        case 'fish': { // a run of sardines climbs a pentatonic for ever: each note is two octaves crossfaded, so the top never arrives and nothing gets shrill
          const gap = now - fishT; fishRun = gap < 1.6 ? fishRun + 1 : 0; fishT = now; const d = penta(fishRun % 5), r = music.ratio(d), u = Math.log2(r), soft = (gap < 0.2 ? 0.72 : 1) * (fishRun > 12 ? 0.85 : 1), v = 0.27 * vol * soft, p = pan + 0.22 * Math.sin(fishRun * 0.9); if (gap < 0.03) return;
          const lo = Math.sin(Math.PI * u / 2), hi = Math.cos(Math.PI * u / 2); shot('sard', { vol: v * lo * 1.1, rate: r * 0.5, pan: p, wet: 0.16 + 0.3 * tr }); shot('sard', { vol: v * hi * 0.9, rate: r, pan: p, wet: 0.16 + 0.3 * tr }); if (!fishRun || fishRun % 10 === 0) shot('fish.0', { vol: 0.09 * vol, rate: fishRun ? 0.7492 : 0.5, pan: p, wet: 0.3 }); break; }
        case 'checkpoint': shot('bell', { vol: 0.34 * vol, rate, pan, wet: 0.35 }); break;
        case 'prop': { if (propN > 5) return; propN++; propT = 0.12; const v = Math.min(1.2, vol); shot(pick(variants['prop' + surf] ? 'prop' + surf : surf === 1 ? 'prop5' : 'prop4'), { vol: 0.46 * v * v, rate: j * rnd(0.94, 1.08), pan, lp: 1200 + 12000 * Math.min(1, v), wet }); break; }
        case 'bounce': shot(pick('bounce'), { vol: 0.60 * vol, rate: j, pan, wet }); break;
        case 'fall': shot('fallw', { vol: 0.42 * vol }); shot('yowl', { vol: 0.30 * vol, rate: j, lp: 3600, wet: 0.5 }); break;
        case 'trip_in': shot('swell', { vol: 0.34 * vol, wet: 0.3 }); [0, 3, 4, 7, 9].forEach((k, i) => shot('fish.' + i, { vol: 0.09, rate: 0.5, when: 0.3 + i * 0.32, pan: Math.sin(i * 2) * 0.7, wet: 0.6 })); { const v = shot('ferry', { vol: 0, rate: 0.62, lp: 260 }); if (v) { v.g.gain.setTargetAtTime(0.22 * vol, now + 0.8, 0.6); v.g.gain.setTargetAtTime(0, now + 2.6, 0.7); } } break;
        case 'trip_out': { shot('fallw', { vol: 0.24 * vol, rate: 0.6, wet: 0.4 }); const v = shot('bell', { vol: 0.16 * vol, rate: 1, wet: 0.6 }); if (v) { v.s.playbackRate.setTargetAtTime(0.42, now + 0.15, 0.9); } break; }
        case 'win': { const e = 0.17; if (!bank.strings.oud.length) break; [[0, 220], [1, 275.6], [2, 330], [3, 440], [4, 551], [5, 660], [6, 880]].forEach(([i, f]) => { let b = bank.strings.oud[0]; for (const s of bank.strings.oud) if (Math.abs(Math.log(f / s[1])) < Math.abs(Math.log(f / b[1]))) b = s; shot(b[0], { vol: 0.42 * vol, rate: f / b[1], when: i * e, pan: -0.4 + i * 0.13, wet: 0.35 }); }); for (const i of [0, 2, 4, 6, 7, 8]) shot(i % 4 ? 'tek' : 'dum', { vol: 0.42 * vol, when: i * e, wet: 0.15 }); shot('dum', { vol: 0.6 * vol, when: 9 * e }); shot('bell', { vol: 0.30 * vol, when: 9 * e, wet: 0.4 }); shot(pick('meow'), { vol: 0.34 * vol, when: 11 * e, wet: 0.2 }); break; }
        // --- v3 ---
        case 'slide': slideSurf = surf; shot(pick(surfOf('slide', surf)), { vol: 0.30 * vol, rate: j, pan, wet }); break;
        case 'pounce': shot(pick('pounce'), { vol: 0.50 * vol, rate: j, pan, wet }); break;
        case 'roll': shot(pick('roll'), { vol: 0.44 * vol, rate: j, pan, wet }); shot(pick(surfOf('step', surf)), { vol: 0.15 * vol, rate: j, pan, when: 0.29, wet }); break;
        case 'grind_start': shot('grind_start', { vol: 0.36 * vol, rate: j, pan, wet }); break;
        case 'swing': shot(pick('swing'), { vol: 0.36 * vol, rate: j, pan, wet: wet + 0.05 }); break;
        case 'twist': shot(pick('twist'), { vol: 0.24 * vol, rate: j, pan: pan - 0.25, to: pan + 0.25, wet: wet + 0.05 }); break;
        case 'perfect': shot('perfect', { vol: 0.17 * vol, pan, wet: 0.25 + 0.3 * tr }); break;
        case 'combo': shot('combo', { vol: 0.27 * vol, rate: tuned('combo', rate), pan, wet: 0.22 + 0.3 * tr }); break;
        case 'combo_end': string(0, { vol: 0.24 * vol, pan: pan - 0.15, wet: 0.25 }); string(4, { vol: 0.17 * vol, when: 0.02, pan: pan + 0.15, wet: 0.25 }); string(-7, { vol: 0.30 * vol, pan, wet: 0.2 }); shot('dum', { vol: 0.20 * vol, wet: 0.1 }); break;       // the band plays the flourish (music.js, links)
        case 'near_miss': { const s = pan || (Math.random() < 0.5 ? -1 : 1); shot('near_miss', { vol: 0.38 * vol, rate: j, pan: 0.7 * Math.sign(s), to: -0.6 * Math.sign(s), glide: 0.24, wet }); break; }
        case 'dot': shot(pick('dot'), { vol: 0.18 * vol, rate: j, pan, wet: 0.12 }); break;
        case 'dot_catch': shot('dot_catch', { vol: 0.40 * vol, rate: rnd(0.985, 1.015), pan, wet: 0.28 }); break;
        case 'thief_yowl': shot(pick('thief_yowl'), { vol: 0.38 * vol, rate: j, pan, wet: 0.24 + 0.3 * tr }); break;
        case 'thief_caught': shot('tomc', { vol: 0.36 * vol, rate: j, pan, wet: 0.2 }); [[0, 0.20, 0.7], [2, 0.29, 0.7], [4, 0.38, 0.8], [7, 0.47, 1]].forEach(([d, t, g], i) => string(d, { vol: 0.28 * vol * g, when: t, pan: -0.3 + i * 0.2, wet: 0.3 })); shot('fish.3', { vol: 0.13 * vol, when: 0.47, pan: 0.2, wet: 0.4 }); shot('dum', { vol: 0.34 * vol, when: 0.47, wet: 0.1 }); break;
        case 'lamp': need('lamp'); shot('lamp', { vol: 0.22 * vol, rate: tuned('lamp', rate), pan, wet: 0.45 }); break;
        case 'gull_dive': { const s = pan || rnd(-0.6, 0.6); shot(pick('gull_dive'), { vol: 0.32 * vol, rate: j, pan: s, to: -s, glide: 0.95, wet: 0.2 + 0.3 * tr }); break; }
        case 'gull_hit': shot('gull_hit', { vol: 0.44 * vol, rate: j, pan, wet: 0.12 }); break;
        case 'vac_gulp': shot('vac_gulp', { vol: 0.58 * vol, rate: rnd(0.97, 1.03) * rate, pan, wet: 0.14 }); break;
        case 'burp': shot('burp', { vol: 0.60 * vol, rate: rnd(0.96, 1.04) * rate, pan, wet: 0.16 }); break;
        case 'spit': shot('spit', { vol: 0.60 * vol, rate: j, pan, wet: 0.10 }); break;
        case 'meow_in': shot(pick('meow'), { vol: 0.75 * vol, rate: rnd(0.80, 0.88), pan, lp: 620, wet: 0.05 }); shot(pick('claw'), { vol: 0.35 * vol, rate: 0.6, pan, when: 0.12, lp: 500 }); break;   // heard through the bag
        case 'vac_roar': shot('vac_roar', { vol: 0.56 * vol, rate: rnd(0.98, 1.02) * rate, pan, wet: 0.24 }); break;
        case 'hiss': shot(pick('hiss'), { vol: 0.30 * vol, rate: j, pan, wet: 0.1 + 0.2 * tr }); break;
        case 'medal': { const tier = rate < 0.9 ? 0 : rate < 1.1 ? 1 : 2, run = [[0, 4, 7], [0, 2, 4, 7], [0, 2, 4, 7, 9, 11]][tier], e = 0.12; run.forEach((d, i) => { const end = i === run.length - 1; string(d, { vol: 0.31 * vol * (end ? 1 : 0.72), when: i * e, pan: pan - 0.3 + 0.6 * i / run.length, wet: 0.35 }); if (tier && i) string(d, { set: 'saz', oct: 2, vol: 0.13 * vol, when: i * e + 0.012, pan: pan + 0.3, wet: 0.4 }); });
          const end = (run.length - 1) * e; string(-7, { vol: 0.34 * vol, when: end, pan, wet: 0.25 }); shot('dum', { vol: (0.28 + 0.08 * tier) * vol, when: end, wet: 0.1 }); shot('fish.0', { vol: (0.07 + 0.03 * tier) * vol, when: end + 0.02, pan: 0.2, wet: 0.5 }); if (tier === 2) { shot('zil', { vol: 0.12 * vol, when: end, pan: -0.3, wet: 0.4 }); shot('bell', { vol: 0.13 * vol, rate: 1.4983, when: end, wet: 0.5 }); } break; }
        // --- v4 ---
        case 'trick': { const n = nOf(o, 1, 5), top = [0, 1, 2, 4, 7][n - 1]; shot(pick('twist'), { vol: 0.17 * vol, rate: 0.95 + 0.09 * n, pan: pan - 0.3, to: pan + 0.3, wet }); for (let i = 0; i <= n; i++) bell(top + penta(i), { vol: (0.115 + 0.012 * n) * vol * (i === n ? 1.25 : 0.8), when: i * 0.042, pan: pan - 0.25 + 0.5 * i / n, wet: 0.22 });
          if (n > 2) string(top - 7, { vol: 0.20 * vol, when: n * 0.042, pan, wet: 0.2 }); if (n > 3) { shot('dum', { vol: 0.24 * vol, when: n * 0.042 }); shot('zil', { vol: 0.07 * vol, when: n * 0.042, pan: 0.3, wet: 0.3 }); } if (n > 4) { [0, 4, 7].forEach((d, i) => string(d, { set: 'brass', vol: 0.11 * vol, when: 0.21 + i * 0.012, pan: (i - 1) * 0.3, wet: 0.2 })); shot(pick('chirp'), { vol: 0.24 * vol, rate: 1.15, when: 0.34, wet: 0.15 }); } break; }
        case 'clean': shot('clean', { vol: 0.42 * vol, rate: rnd(0.98, 1.02), pan, wet: 0.12 }); break;
        case 'bail': shot('flop', { vol: 0.62 * vol, rate: j, pan, wet: 0.08 }); shot('wheeze', { vol: 0.17 * vol, rate: rnd(0.96, 1.08), pan, when: 0.62, wet: 0.08 }); break;                       // the pause is the joke
        case 'shake': shot('shake', { vol: 0.34 * vol, rate: j, pan, wet }); break;
        case 'boost': shot('skid', { vol: 0.42 * vol, rate: j, pan, wet: 0.08 }); shot('mad', { vol: 0.27 * vol, rate: rnd(0.97, 1.06), pan, when: 0.24, wet: 0.14 }); break;
        case 'full': bell(4, { vol: 0.20 * vol, pan: pan - 0.1, wet: 0.2 }); bell(8, { vol: 0.27 * vol, when: 0.115, pan: pan + 0.1, wet: 0.3 }); bell(8, { key: 'sard', rate: 2, vol: 0.05 * vol, when: 0.115, pan: pan + 0.1, wet: 0.3 }); break;                       // stops on the second degree: it wants an answer
        case 'cuke': shot('stab', { vol: 0.36 * vol, pan, wet: 0.16 }); shot('boing', { vol: 0.42 * vol, rate: rnd(0.95, 1.08), pan, when: 0.13, wet: 0.08 }); shot('yowl', { vol: 0.33 * vol, rate: rnd(1.3, 1.42), pan, when: 0.19, lp: 5200, wet: 0.2 }); break;
        case 'box_in': { shot('box_in', { vol: 0.40 * vol, rate: j, pan, wet: 0.05 }); const v = shot('purr', { vol: 0, pan, when: 0.55, lp: 900 }); if (v) { v.g.gain.setTargetAtTime(0.42 * vol, now + 0.55, 0.12); v.g.gain.setTargetAtTime(0, now + 1.45, 0.14); v.s.stop(now + 2.2); } break; }
        case 'box_fire': shot('box_pop', { vol: 0.62 * vol, rate: j, pan, wet: 0.12 }); shot('kazoo', { vol: 0.19 * vol, rate: rnd(0.97, 1.05), pan, when: 0.075, wet: 0.14 }); break;
        case 'bop': { const r = music.ratio(penta(nOf(o, 1, 11) - 1)); shot('rubber', { vol: 0.27 * vol / Math.sqrt(r), rate: r, pan, wet: 0.08 }); shot(pick('coo'), { vol: 0.32 * vol, rate: Math.sqrt(r) * rnd(0.98, 1.03), pan, when: 0.12, wet: 0.14 }); break; }
        case 'strip': shot('strip', { vol: 0.36 * vol, rate: j, pan, wet: 0.14 }); break;
        case 'wind_in': shot('wind_in', { vol: 0.27 * vol, rate: j, pan, wet: 0.25 }); break;
        case 'gold': { const n = nOf(o, 1, 3), run = [[0, 2], [2, 4], [0, 2, 4, 7, 9, 11, 14]][n - 1], e = n === 3 ? 0.075 : 0.10; run.forEach((d, i) => bell(d, { vol: (i === run.length - 1 ? 0.25 : 0.19) * vol, when: i * e, pan: pan - 0.3 + 0.6 * i / run.length, wet: 0.35 })); string([0, 2, -7][n - 1], { vol: 0.19 * vol, when: n === 3 ? 3 * e : 0, pan, wet: 0.25 });
          if (n === 3) { [0, 4, 9].forEach((d, i) => string(d, { set: 'brass', vol: 0.10 * vol, when: 3 * e, pan: (i - 1) * 0.35, wet: 0.3 })); shot('bell', { vol: 0.10 * vol, rate: 1.4983, when: 6 * e, wet: 0.5 }); } break; }
        case 'splash': shot('splash', { vol: 0.50 * vol, rate: j, pan, wet: 0.14 }); break;
        case 'rank': { const n = nOf(o, 0, 5), d = [0, 1, 2, 4, 7, 9][n]; bell(d, { vol: 0.17 * vol, pan, wet: 0.2 }); bell(d + 2, { vol: (0.20 + 0.012 * n) * vol, when: 0.07, pan, wet: 0.25 }); shot(n > 2 ? 'dum' : 'tek', { vol: (0.14 + 0.03 * n) * vol, when: 0.07 }); if (n > 3) string(d - 7, { set: 'brass', vol: 0.16 * vol, when: 0.07, pan: pan - 0.2, wet: 0.2 }); if (n > 4) { string(d - 5, { set: 'brass', vol: 0.13 * vol, when: 0.08, pan: pan + 0.2, wet: 0.2 }); shot('zil', { vol: 0.08 * vol, when: 0.07, wet: 0.3 }); } break; }
        case 'star': { const n = nOf(o, 1, 3), d = [0, 2, 4][n - 1]; shot('stamp', { vol: 0.62 * vol, rate: 0.94 + 0.05 * n, pan }); [0, 4, 7].slice(0, n).forEach((k, i) => bell(d + k, { vol: 0.22 * vol, when: 0.035 + i * 0.03, pan: pan + (i - 1) * 0.25, wet: 0.3 })); if (n === 3) { [0, 4, 7].forEach((k, i) => string(k, { set: 'brass', vol: 0.16 * vol, when: 0.04, pan: (i - 1) * 0.35, wet: 0.25 })); shot('dum', { vol: 0.4 * vol }); shot('zil', { vol: 0.09 * vol, when: 0.03, pan: -0.3, wet: 0.4 }); } break; }
        case 'unlock': shot('lock', { vol: 0.42 * vol, pan, wet: 0.08 }); [0, 1, 2, 4, 5, 7, 9, 11].forEach((d, i) => bell(d, { vol: (0.09 + 0.012 * i) * vol, when: 0.27 + i * 0.05, pan: -0.4 + i * 0.11, wet: 0.35 })); string(0, { vol: 0.28 * vol, when: 0.27, pan, wet: 0.3 }); break;
        case 'split_good': [4, 7].forEach((d, i) => bell(d, { key: 'sard', vol: 0.26 * vol, when: i * 0.06, pan, wet: 0.12 })); break;
        case 'split_bad': [2, 0].forEach((d, i) => bell(d, { key: 'sard', lp: 800, vol: 0.24 * vol, when: i * 0.075, pan, wet: 0.05 })); shot('ka', { vol: 0.16 * vol, rate: 0.8, pan }); break;
        case 'restart': fishRun = 0; shot('rewind', { vol: 0.32 * vol, rate: rnd(0.97, 1.04), pan }); music.restart(); break;
        case 'fanfare': { const e = 0.115, B = (d, t, len, v) => { const x = music.ratio(d); [[1, 1, -0.2], [0.5, 0.6, 0.2]].forEach(([k, g, pn]) => { const w = shot('brass', { vol: 0.24 * vol * v * g, rate: x * k, when: t, pan: pn, wet: 0.25 }); if (w) w.g.gain.setTargetAtTime(0, now + t + len, 0.03); }); }; B(0, 0, e * 0.7, .8); B(0, e, e * 0.7, .7); B(0, 2 * e, e * 0.7, .8); B(4, 3 * e, e * 2.4, 1); B(2, 6 * e, e * 0.8, .8); B(3, 7 * e, e * 0.8, .8); B(4, 8 * e, e * 6, 1); B(7, 8 * e + 0.01, e * 6, .8);
          [0, 1, 2, 3, 6, 7].forEach(k => shot('ddum', { vol: (k === 3 ? 0.40 : 0.22) * vol, when: k * e })); shot('davul', { vol: 0.52 * vol, when: 8 * e }); shot('zil', { vol: 0.12 * vol, when: 8 * e, pan: -0.3, wet: 0.4 }); [7, 9, 11, 14].forEach((d, i) => bell(d, { vol: 0.17 * vol, when: 8 * e + i * 0.055, pan: 0.3 - i * 0.2, wet: 0.4 })); shot(pick('meow'), { vol: 0.30 * vol, rate: 1.05, when: 14 * e, wet: 0.2 }); break; }
        default: if (variants[name]) shot(pick(name), { vol: 0.4 * vol, rate: j, pan, wet });
      }
  } };
  return api;
}
