// The music: recorded pieces from the public domain, one for each level, a dreamy one for catnip and a playful one for chases (see CREDITS.md).
// Only the piece that is needed is fetched. Each is a seamless loop, cut by tools/music/cut.py: a second of the loop lies on either side of it, so it runs from PAD to PAD + len.
// A piece that steps aside for a trip or a chase waits where it was and goes on from there.
const PAD = 1, LEVEL = 0.23, RATE = 32000;
// len: seconds of the loop. key: where chimes and fanfares sit so that they agree with it, in semitones from A, in major (the relative one if the piece is minor)
export const TRACKS = {
  golden:   { len: 90.9377, key: 1 },
  market:   { len: 63.935, key: -2 },
  harbour:  { len: 112.9408, key: -5 },
  tower:    { len: 94.9449, key: -1 },
  snow:     { len: 87.7875, key: 3 },
  domes:    { len: 89.0322, key: 1 },
  night:    { len: 106.6667, key: 3 },
  balloons: { len: 112.9411, key: 3 },
  tram:     { len: 109.7143, key: 3 },
  dream:    { len: 74.5812, key: 3 },
  bigred:   { len: 68.5711, key: -2 },
  endless:  { len: 109.7140, key: 5 },
  trip:     { len: 99.767, key: 0 },
  chase:    { len: 56.4715, key: -6 },
};
const OWN = ['bigred', 'endless'];                                             // one long chase as it is: these keep their own piece
const MAJOR = [0, 2, 4, 5, 7, 9, 11], url = n => new URL(`../../assets/music/${n}.mp3`, import.meta.url);

export function createTracks(ctx, out, wet) {
  const gain = (v, to) => { const n = ctx.createGain(); n.gain.value = v; if (to) n.connect(to); return n; }, now = () => ctx.currentTime;
  // everything goes through one door that closes a little when the player's mind is elsewhere; a trip opens an echo behind it
  const level = gain(LEVEL, out), door = ctx.createBiquadFilter(), bus = gain(1, door), send = gain(0, wet), echo = ctx.createDelay(1), back = gain(0.38, echo), es = gain(0, echo); door.type = 'lowpass'; door.frequency.value = 15000; door.Q.value = 0.3;
  door.connect(level); level.connect(send); level.connect(es); echo.delayTime.value = 0.42; echo.connect(back); echo.connect(gain(0.5, out)); echo.connect(gain(0.4, wet));
  const have = new Map(); let mood = 'golden', deck = null, started = false, chase = 0, since = -99, hot = 0, held = '';
  // decoded at a lower rate than the speakers use: two thirds of the memory, and an mp3 of this size has nothing above it anyway
  const decode = b => { try { const O = globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext; return new O(2, 1, RATE).decodeAudioData(b.slice(0)).catch(() => ctx.decodeAudioData(b)); } catch { return ctx.decodeAudioData(b); } };
  function load(n) {
    let t = have.get(n); if (t && !(t.bad && now() > t.bad)) return t; have.set(n, t = { name: n, buf: null, at: 0, d: null, bad: 0 });
    fetch(url(n)).then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status)).then(decode).then(b => { t.buf = b; }, () => { t.bad = now() + 20; });   // no music rather than an error; it asks again later
    for (const [k, o] of have) if (have.size > 3 && k !== n && k !== mood && k !== 'trip' && o !== deck && !o.d) have.delete(k); return t;
  }
  function fade(t, on, sec) {
    const T = now(); if (!t.d) { if (!on) return; const s = ctx.createBufferSource(), g = gain(0, bus), { len } = TRACKS[t.name]; s.buffer = t.buf; s.loop = true; s.loopStart = PAD; s.loopEnd = Math.min(PAD + len, t.buf.duration); s.connect(g); s.start(T + 0.02, PAD + t.at % len); t.d = { s, g, t0: T + 0.02 - t.at, end: 0 }; }
    t.d.end = on ? 0 : T + sec * 4; t.d.g.gain.cancelScheduledValues(T); t.d.g.gain.setTargetAtTime(on ? 1 : 0, T, sec);
  }
  const want = trip => held || (trip > (mood === 'dream' ? 0.5 : 0.25) ? 'trip' : hot && !OWN.includes(mood) ? 'chase' : mood);
  return {
    start() { started = true; },
    setMood(m) { if (TRACKS[m]) mood = m; },
    setChase(v) { chase = Math.min(1, Math.max(0, +v || 0)); },
    // a new run: the danger is gone, the piece plays on
    restart() { hot = 0; chase = 0; },
    // keeps one piece's key for the chimes, whatever the level (the demo film)
    hold(n) { held = TRACKS[n] ? n : ''; },
    get root() { return 0; }, get mood() { return mood; }, get chase() { return hot ? 'on' : 'off'; }, get playing() { return deck?.name || ''; },
    // the scale of what is playing, for anything that wants to be in tune with it: degree 0 is the root, near 220 Hz
    ratio(d) { const s = i => { const o = Math.floor(i / 7); return MAJOR[i - o * 7] + 12 * o; }, k = (s(Math.floor(d)) + s(Math.ceil(d))) / 2; return Math.pow(2, (k + TRACKS[deck?.name || held || mood].key) / 12); },
    update(s) {
      if (!started) return; const T = now(), trip = s.trip || 0, over = s.over ? 1 : 0;
      // a chase has to mean it for half a second, and its music stays a while: no flicker between pieces
      if (chase > 0.2) { if (since < 0) since = T; if (!hot && T - since > 0.5) hot = T; if (hot) hot = Math.max(hot, T); } else { since = -99; if (hot && T - hot > 4) hot = 0; }
      const n = want(trip), t = load(n);
      if (t.buf && t !== deck) { const quick = n === 'trip' || n === 'chase'; if (deck) fade(deck, false, quick ? 0.35 : 0.6); fade(t, true, deck ? (quick ? 0.3 : 0.8) : 0.9); deck = t; }
      if (deck?.name === mood) load('trip');                                                  // the next one likely to be asked for, once the level's own is playing
      for (const o of have.values()) if (o.d?.end && T > o.d.end) { o.at = (T - o.d.t0) % TRACKS[o.name].len; o.d.s.stop(); o.d.g.disconnect(); o.d = null; }
      const P = (p, v, k) => p.setTargetAtTime(v, T, k);
      P(door.frequency, over ? 900 : 15000 - 6000 * trip, 0.5); P(level.gain, LEVEL * (1 - 0.35 * over) * (1 + 0.12 * (hot ? chase : 0)), 0.4); P(send.gain, 0.03 + 0.22 * trip + 0.12 * over, 0.5); P(es.gain, 0.30 * trip, 0.4);
    },
  };
}
