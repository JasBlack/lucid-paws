// Generative score. Sober: a sparse oud in 9/8 (2+2+2+3) over a soft drone, bendir entering with speed.
// Trip: the same melody floats up into a Lydian major, a bright saz doubles it, notes are answered by their own reversals, a sub breathes on the beat,
// and everything runs through tape wow and a slow phaser. All voices are pre-rendered buffers.
// Moods: golden (the above), night (slow, a ney and a low oud answering each other, bowed strings), dream (notes that arrive backwards, wide, on a warped tape).
// v4: one band per level (see BAND below). Each is a tick function over the same engine: its own metre, scale, tempo, instruments and harmony, played from a
// deck of phrases in eight-bar sections that keep changing who leads and how full it is. Nothing ever restarts: a new run only changes what comes next.
// Boost lays a driving layer over whatever is playing; the end card (over) sends the band to the next room.
// Chase: on the same clock, a karsilama groove (davul, darbuka), a bass that struts, long strings and a saz riff in eighths, stacked by intensity; it ends on a cadence.
// v5, warm and unhurried: slower, a swing in most bands, fewer notes at once and room between the phrases. Excitement comes from more low end and a wider sound, not from more notes.
// Film: a band of its own for the demo film, which plays a score written against the film's seconds (see FILM below and tools/video/sound.cjs).
const A3 = 220, cents = c => Math.pow(2, c / 1200);
// Hüseyni on A as players tune it, its second only just under a whole tone. DREAMY is for trips: major, with the fourth lifted. PURSUIT is for chases: a minor that dances.
const HUSEYNI = [0, 182, 300, 500, 700, 886, 1000], DREAMY = [0, 200, 400, 600, 700, 900, 1100], PURSUIT = [0, 200, 300, 500, 700, 900, 1000];
const deg = (scale, d) => { if (d % 1) return Math.sqrt(deg(scale, Math.floor(d)) * deg(scale, Math.ceil(d))); const o = Math.floor(d / 7); return cents(scale[d - o * 7] + o * 1200); };
// phrases as [eighth, degree, length, accent]; two bars of 9/8 each, moving down towards the tonic as makam melodies do
const PHRASES = [
  [[0, 4, 2, 1], [2, 5, 1, .6], [3, 4, 1, .6], [4, 3, 2, .8], [6, 2, 3, .8], [9, 3, 2, .9], [11, 2, 1, .6], [12, 1, 1, .6], [13, 0, 5, 1]],
  [[0, 7, 3, 1], [4, 6, 1, .6], [5, 5, 1, .6], [6, 4, 3, .9], [10, 5, 1, .6], [11, 4, 1, .6], [12, 3, 1, .7], [13, 4, 5, .9]],
  [[2, 0, 2, .8], [4, 1, 1, .6], [5, 2, 1, .7], [6, 3, 1, .7], [7, 4, 4, 1], [13, 3, 1, .6], [14, 2, 1, .6], [15, 1, 3, .9]],
  [[0, 4, 1, .9], [1, 4, 1, .5], [2, 5, 1, .7], [3, 6, 1, .7], [4, 7, 4, 1], [9, 8, 1, .8], [10, 7, 1, .6], [11, 6, 1, .6], [12, 5, 1, .6], [13, 4, 4, .9]],
  [[3, 2, 1, .6], [4, 3, 2, .8], [6, 1, 3, .8], [11, 0, 1, .6], [12, -1, 1, .7], [13, 0, 5, 1]],
];
const DUM = [0], TEK = [2, 4, 6], KA = [1, 3, 5, 7, 8], BEAT = [0, 2, 4, 6];

// a lullaby minor for the night, and for the dream a major with a lifted fourth and a soft seventh
const LULLABY = [0, 200, 300, 500, 700, 800, 1000], CLOUD = [0, 200, 400, 600, 700, 900, 1000];
const NEY = [
  [[0, 4, 5, .8], [5, 5, 1, .5], [6, 4, 2, .6], [8, 3, 1, .5], [9, 2, 7, .9]],
  [[2, 2, 2, .6], [4, 3, 2, .7], [6, 4, 6, 1], [12, 3, 1, .5], [13, 2, 5, .8]],
  [[0, 7, 6, 1], [6, 6, 2, .6], [8, 5, 1, .5], [9, 4, 7, .9]],
  [[3, 1, 1, .5], [4, 2, 3, .7], [7, 1, 2, .6], [9, 0, 8, .9]],
  [[1, 2, 1, .5], [2, 3, 4, .8], [6, 2, 3, .7], [10, 1, 1, .5], [11, 0, 6, .9]],
];
const LOW = [ // the oud's answers, an octave down
  [[0, 0, 4, .9], [6, 1, 1, .5], [7, 2, 2, .7], [9, 0, 7, .9]], [[0, 4, 2, .8], [2, 3, 1, .5], [3, 2, 4, .8], [9, 1, 2, .6], [11, 0, 6, .9]], [[2, 0, 2, .7], [4, 2, 2, .7], [6, 3, 5, 1], [13, 2, 1, .5], [14, 0, 4, .8]],
];
// rate: eighths a minute; sp, tr: how much speed and a trip add to that (next to nothing: a run should feel light, not rushed)
const MOODS = {
  golden: { rate: 154, sp: 5, tr: 0, vol: 1.25, drone: 0.085, tone: 4600, rev: 0.24, wow: 0.0009, fl: 0.00003, wet: 0, dry: 1, str: 0 },
  night: { rate: 106, sp: 3, tr: 0, vol: 1.31, drone: 0.060, tone: 3800, rev: 0.52, wow: 0.0011, fl: 0.00003, wet: 0, dry: 1, str: 0.07 },
  tower: { rate: 166, sp: 5, tr: 0, vol: 1.34, drone: 0.055, tone: 4300, rev: 0.40, wow: 0.0010, fl: 0.00003, wet: 0, dry: 1, str: 0.040 },
  dream: { rate: 120, sp: 3, tr: -4, vol: 1.00, drone: 0.080, tone: 4200, rev: 0.50, wow: 0.0050, fl: 0.00024, wet: 0.35, dry: 0.80, str: 0.05 },
  domes: { rate: 188, sp: 6, tr: -4, vol: 0.87, drone: 0.018, tone: 4800, rev: 0.26, wow: 0.0006, fl: 0.00002, wet: 0, dry: 1, str: 0 },
  market: { rate: 170, sp: 5, tr: -2, vol: 1.10, drone: 0.050, tone: 4500, rev: 0.20, wow: 0.0006, fl: 0.00002, wet: 0, dry: 1, str: 0 },
  harbour: { rate: 136, sp: 4, tr: -2, vol: 1.22, drone: 0.020, tone: 4000, rev: 0.34, wow: 0.0016, fl: 0.00004, wet: 0, dry: 1, str: 0 },
  snow: { rate: 164, sp: 5, tr: 0, vol: 1.28, drone: 0.014, tone: 4700, rev: 0.40, wow: 0.0010, fl: 0.00003, wet: 0, dry: 1, str: 0.045 },
  tram: { rate: 138, sp: 4, tr: 0, vol: 0.95, drone: 0.012, tone: 3800, rev: 0.36, wow: 0.0012, fl: 0.00004, wet: 0, dry: 1, str: 0.030 },
  balloons: { rate: 98, sp: 3, tr: 0, vol: 1.08, drone: 0.090, tone: 4300, rev: 0.58, wow: 0.0010, fl: 0.00003, wet: 0, dry: 1, str: 0.060 },
  bigred: { rate: 220, sp: 4, tr: -6, vol: 1.49, drone: 0.000, tone: 4300, rev: 0.14, wow: 0.0003, fl: 0.00002, wet: 0, dry: 1, str: 0 },
  film: { rate: 240, sp: 0, tr: 0, vol: 1.26, drone: 0.034, tone: 4600, rev: 0.34, wow: 0.0010, fl: 0.00003, wet: 0, dry: 1, str: 0.050 },        // 240 steps a minute, felt as a slow four: the backbeat falls every two seconds
};
// metre: steps in a bar, and where the groups begin
const METRE = { tower: [10, [0, 3, 5, 7]], golden: [9, [0, 2, 4, 6]], night: [9, [0, 2, 4, 6]], dream: [9, [0, 2, 4, 6]], domes: [7, [0, 2, 4]], market: [8, [0, 3, 4, 6]], harbour: [6, [0, 3]], snow: [8, [0, 2, 4, 6]], tram: [8, [0, 2, 4, 6]], balloons: [8, [0, 4]], bigred: [8, [0, 2, 4, 6]], film: [8, [0, 4]] };
// how late the off-beat eighths arrive, as a share of an eighth
const SWING = { tram: 0.30, film: 0.22, market: 0.14, snow: 0.12, bigred: 0.06 };
const SCALE = { tower: [0, 200, 300, 500, 700, 800, 1000], golden: HUSEYNI, night: LULLABY, dream: CLOUD,
  domes: [0, 200, 400, 500, 700, 900, 1100], market: [0, 200, 386, 500, 700, 900, 1088], harbour: [0, 200, 300, 500, 700, 900, 1000], snow: [0, 200, 400, 600, 700, 900, 1100],       // Mahur, Rast, a sailor's Dorian, Lydian frost
  tram: [0, 200, 300, 500, 700, 800, 1000], balloons: [0, 200, 400, 500, 700, 900, 1000], bigred: [0, 200, 300, 500, 700, 900, 1000], film: [0, 200, 400, 500, 700, 900, 1100] };       // blue minor, open Mixolydian, a funky Dorian for the machine, plain major for the film
// phrases: two bars each, [step, degree, length, accent]; x.5 is the blue note between two degrees
const TUNES = {
  tower: [ // 20 steps, 3+2+2+3: every phrase goes up a stair and looks down
    [[0, 0, 2, .8], [2, 1, 1, .6], [3, 2, 2, .8], [5, 4, 2, .9], [7, 7, 3, 1], [11, 6, 1, .6], [12, 5, 1, .6], [13, 4, 2, .8], [15, 2, 2, .7], [17, 4, 3, .9]], [[0, 9, 3, 1], [3, 8, 2, .8], [5, 7, 2, .8], [7, 6, 1, .7], [8, 7, 2, .8], [10, 5, 3, .9], [13, 4, 2, .8], [15, 3, 2, .7], [17, 2, 3, .9]],
    [[0, 4, 1, .8], [1, 5, 1, .6], [2, 4, 1, .6], [3, 7, 2, .9], [5, 8, 1, .7], [6, 7, 1, .6], [7, 9, 3, 1], [12, 8, 1, .6], [13, 7, 2, .8], [15, 5, 1, .7], [16, 4, 1, .6], [17, 7, 3, .9]], [[3, 2, 2, .7], [5, 3, 2, .8], [7, 4, 3, .9], [10, 5, 1, .7], [11, 4, 1, .6], [12, 3, 1, .6], [13, 2, 2, .8], [15, 1, 2, .7], [17, 0, 3, 1]],
    [[0, 7, 1, .9], [2, 7, 1, .7], [3, 9, 1, .9], [4, 8, 1, .6], [5, 7, 2, .8], [8, 11, 2, 1], [10, 10, 1, .7], [11, 9, 2, .8], [13, 7, 2, .8], [16, 4, 4, .9]]],
  domes: [ // 14 steps, 2+2+3
    [[0, 4, 1, 1], [1, 5, 1, .6], [2, 7, 2, .9], [4, 5, 1, .8], [5, 4, 1, .6], [6, 2, 1, .7], [7, 4, 2, .9], [9, 2, 1, .7], [10, 1, 1, .6], [11, 0, 3, 1]],
    [[0, 7, 1, 1], [2, 7, 1, .9], [4, 8, 1, .9], [5, 7, 1, .6], [6, 5, 1, .7], [7, 6, 1, .9], [9, 6, 1, .8], [11, 7, 1, .9], [12, 5, 1, .6], [13, 4, 1, .7]],
    [[0, 2, 1, .9], [1, 3, 1, .6], [2, 4, 1, .8], [3, 2, 1, .6], [4, 4, 1, .9], [5, 5, 1, .6], [6, 4, 1, .7], [7, 1, 1, .9], [8, 2, 1, .6], [9, 3, 1, .8], [11, 2, 3, 1]],
    [[0, 9, 1, 1], [1, 8, 1, .6], [2, 7, 2, .9], [4, 9, 1, .9], [5, 8, 1, .6], [6, 7, 1, .7], [7, 5, 2, .9], [9, 4, 2, .8], [11, 5, 1, .7], [12, 4, 2, .8]],
    [[0, 0, 1, .9], [2, 4, 1, .9], [4, 2, 1, .8], [6, 4, 1, .7], [7, 0, 1, .9], [9, 5, 1, .9], [11, 4, 1, .8], [12, 2, 1, .6], [13, 1, 1, .6]],
    [[1, 4, 1, .6], [2, 4, 1, .8], [5, 5, 1, .6], [6, 5, 1, .8], [8, 7, 1, .7], [9, 7, 1, .8], [11, 9, 1, 1], [12, 7, 2, .8]]],
  market: [ // 16 steps
    [[0, 0, 1, .9], [1, 2, 1, .7], [2, 1, 1, .6], [3, 2, 1, .8], [4, 4, 2, 1], [6, 3, 1, .7], [7, 2, 1, .6], [8, 3, 1, .9], [9, 2, 1, .6], [10, 1, 1, .7], [11, 2, 1, .7], [12, 0, 3, 1]],
    [[0, 7, 1.5, 1], [2, 6, 1, .7], [3, 7, 1, .8], [4, 5, 1, .9], [5, 6, 1, .6], [6, 4, 2, .8], [8, 5, 1, .9], [9, 4, 1, .6], [10, 3, 1, .7], [11, 4, 1, .7], [12, 2, 3, 1]],
    [[0, 4, 1, .9], [1, 4, 1, .5], [2, 5, 1, .7], [3, 4, 1, .8], [4, 3, 1, .9], [5, 3, 1, .5], [6, 4, 1, .7], [7, 3, 1, .6], [8, 2, 1, .9], [9, 2, 1, .5], [10, 3, 1, .7], [11, 2, 1, .8], [12, 1, 1, .8], [13, 2, 1, .6], [14, 0, 2, 1]],
    [[1, 4, 1, .6], [2, 5, 1, .7], [3, 6, 1, .8], [4, 7, 3, 1], [8, 8, 1, .9], [9, 7, 1, .6], [10, 6, 1, .7], [11, 5, 1, .7], [12, 4, 3, .9]],
    [[0, 2, 1, .9], [2, 2, 1, .7], [3, 3, 1, .8], [4, 4, 1, .9], [6, 2, 1, .7], [8, 1, 1, .9], [10, 1, 1, .7], [11, 2, 1, .8], [12, 0, 1, .9], [14, -1, 1, .6], [15, 0, 1, .8]]],
  harbour: [ // 12 steps, two dotted beats to the bar
    [[0, 4, 3, .9], [3, 5, 2, .7], [5, 4, 1, .5], [6, 2, 5, 1]], [[0, 2, 2, .7], [2, 3, 1, .5], [3, 4, 3, .9], [6, 3, 2, .7], [8, 2, 1, .5], [9, 1, 3, .8]], [[0, 7, 4, 1], [4, 6, 1, .5], [5, 5, 1, .5], [6, 4, 5, .9]],
    [[1, 1, 1, .5], [2, 2, 1, .5], [3, 3, 3, .8], [6, 1, 3, .7], [9, 0, 3, .9]], [[0, 4, 1, .7], [1, 5, 1, .5], [2, 6, 1, .5], [3, 7, 3, .9], [6, 5, 2, .7], [8, 4, 1, .5], [9, 2, 3, .8]]],
  snow: [ // 16 steps, high and sparse over the running comb
    [[0, 4, 2, 1], [3, 7, 1, .7], [4, 9, 2, .9], [8, 8, 2, .9], [11, 6, 1, .6], [12, 7, 3, .9]], [[0, 9, 1, .9], [2, 8, 1, .7], [4, 7, 2, .9], [8, 5, 1, .8], [10, 6, 1, .7], [12, 4, 3, 1]], [[0, 2, 1, .8], [2, 4, 1, .8], [4, 7, 1, .9], [6, 9, 2, 1], [10, 8, 1, .7], [12, 7, 1, .8], [14, 4, 2, .7]],
    [[2, 11, 1, .7], [4, 9, 1, .8], [6, 7, 1, .7], [8, 8, 2, .9], [12, 4, 3, .8]], [[0, 7, 1, .9], [1, 7, 1, .5], [2, 8, 1, .8], [4, 7, 1, .8], [8, 6, 1, .9], [9, 6, 1, .5], [10, 7, 1, .8], [12, 5, 1, .7], [14, 4, 1, .8]]],
  tram: [ // 16 swung steps; lazy, behind the beat
    [[1, 4, 1, .6], [2, 7, 3, 1], [6, 6, 1, .6], [7, 4, 1, .7], [9, 3.5, .5, .5], [10, 3, 1, .8], [11, 2, 1, .6], [12, 0, 4, .9]], [[0, 2, 1, .8], [1, 3, 1, .5], [2, 3.5, 1, .8], [3, 4, 3, .9], [8, 2, 1, .7], [9, 3, 1, .5], [10, 2, 1, .7], [11, 0, 4, .9]],
    [[3, 7, 1, .7], [4, 9, 2, 1], [7, 7, 1, .6], [8, 8, 1, .8], [9, 7, 1, .5], [11, 5, 1, .6], [12, 4, 4, .9]], [[2, 0, 1, .7], [3, 2, 1, .6], [4, 3, 1, .8], [5, 3.5, 1, .6], [6, 4, 5, 1], [13, 6, 1, .6], [14, 4, 2, .7]]],
  balloons: [ // 16 steps, one breath each
    [[0, 0, 3, .6], [3, 1, 1, .5], [4, 4, 7, 1], [12, 5, 1, .5], [13, 4, 3, .7]], [[2, 4, 2, .7], [4, 7, 6, 1], [10, 6, 1, .5], [11, 5, 1, .5], [12, 4, 4, .8]], [[0, 5, 5, .9], [5, 4, 1, .5], [6, 3, 1, .5], [7, 4, 7, .9]], [[1, 2, 1, .5], [2, 4, 2, .6], [4, 8, 4, 1], [8, 7, 7, .9]], [[0, 9, 4, .9], [4, 8, 1, .5], [5, 7, 3, .7], [8, 5, 2, .7], [10, 4, 6, .9]]],
  bigred: [ // brass: [step, degree, length, accent] over two bars
    [[0, 0, 1, 1], [3, 0, 1, .8], [6, 2, 1, .9], [11, 1, 1, .8], [14, 0, 1, .9]], [[2, 4, 1, .9], [3, 4, 1, .7], [6, 5, 1.6, 1], [10, 4, 1, .8], [11, 3, 1, .7], [14, 2, 1.6, .9]], [[0, 0, .6, 1], [1, 0, .6, .6], [3, 1, 1, .9], [8, 0, .6, 1], [9, 0, .6, .6], [11, -1, 1, .9], [14, 0, 1, .8]], [[6, 7, 1, 1], [7, 5, 1, .8], [14, 4, 1, 1], [15, 1, 1, .8]]],
};
// chase: four-bar cycle of roots; the riff is written in sixteenths, eighteen to the bar, and played in eighths with a few of the notes between
const ROOT = [0, 0, 3, 4], RIFF = [
  [0, 0, 1, 0, 2, 1, 0, 0, 4, 4, 3, 4, 3, 2, 1, 2, 1, 0], [4, 4, 5, 4, 3, 3, 4, 3, 2, 2, 3, 2, 1, 2, 3, 2, 1, 0],
  [7, 7, 6, 7, 5, 5, 6, 5, 4, 4, 5, 4, 3, 3, 4, 3, 2, 3], [5, 5, 4, 5, 3, 3, 4, 3, 2, 2, 3, 2, 1, 1, 2, 1, 2, 1]];
const lerp = (a, b, t) => a + (b - a) * t, ramp = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

// The film's score. Every part starts on its own first beat, at a second given by tools/video/shots.js. A step is a quarter of a second; chords: [step, root]; tune: [step, degree, length, accent].
// full: how many of the soft layers play (1 bass and drum, 2 chords, 3 a thumb piano between the beats)
const FILM = {
  hello: { full: 2, lead: 'oud', chords: [[0, 0], [16, 3], [24, 4]], tune: [[2, 4, 1.5, .8], [4, 7, 3, 1], [10, 6, 1, .6], [11, 5, 1, .6], [12, 4, 4, 1], [18, 5, 1, .7], [20, 7, 3, 1], [26, 6, 1, .7], [28, 4, 3, .8]] },
  play: { full: 2, lead: 'oud', chords: [[0, 0], [16, 5], [32, 3], [48, 4]], tune: [[0, 4, 2, .9], [2, 5, 1, .6], [3, 7, 4, 1], [8, 6, 1, .7], [10, 4, 4, .9], [18, 7, 2, .7], [20, 9, 4, 1], [26, 7, 1, .7], [27, 5, 4, .9], [32, 5, 2, .9], [35, 7, 1, .7], [36, 9, 4, 1], [42, 8, 1, .7], [43, 7, 3, .8], [48, 8, 4, 1], [54, 6, 1, .7], [55, 4, 4, .9]] },
  dream: { full: 0, lead: 'ney', chords: [[0, 3], [16, 4]], tune: [[0, 9, 6, .9], [6, 8, 2, .6], [8, 7, 7, .8], [16, 8, 4, .8], [20, 6, 4, .7]] },
  tour: { full: 3, lead: 'clar', chords: [[0, 0], [8, 4], [16, 5], [24, 3], [32, 0], [40, 4], [48, 5], [56, 3], [64, 1], [72, 4]], tune: [[0, 7, 3, 1], [3, 8, 1, .6], [4, 9, 3, .9], [8, 8, 4, 1], [14, 6, 2, .7], [16, 7, 3, .9], [19, 5, 4, .8], [24, 5, 5, .9], [34, 4, 1, .7], [35, 5, 1, .7], [36, 7, 4, 1], [42, 6, 1, .7], [43, 8, 4, .9], [48, 9, 3, 1], [51, 7, 4, .8], [56, 10, 4, 1], [60, 9, 1, .6], [61, 7, 3, .8], [66, 5, 2, .7], [68, 8, 4, 1], [72, 6, 4, .8]] },
  cats: { full: 1, lead: 'kalim', chords: [[0, 3], [8, 4]], tune: [[0, 7, 1, .9], [2, 5, 1, .7], [3, 7, 1, .7], [4, 9, 2, 1], [8, 8, 1, .9], [10, 6, 1, .7], [11, 8, 1, .7], [12, 6, 2, .8]] },
  end: { full: 0, lead: 'ney', chords: [[0, 0], [12, 0]], tune: [[0, 7, 4, .9], [4, 5, 2, .6], [6, 4, 9, .9]] },
};

// The chain. Four more players wait in the wings of every band and come in one by one at x3, x5, x7 and x9, quietly, always on a beat, always in the key and metre of the moment:
// hands (a drum and its loudness), a walking bass, a running figure (voice, octave, steps) and a last one on top. A level sounds like itself at every size of chain.
const AT = [3, 5, 7, 9], CHAIN = {
  golden: { hand: ['ka', .15, 'tek', .20], run: ['oud', 2, [0, 2, 4, 7, 4, 2]], runV: .20, top: ['saz', 4] }, domes: { hand: ['dka', .13, 'dtek', .14], run: ['kalim', 4, [0, 4, 2, 7, 4, 9]], runV: .13, top: ['saz', 4] },
  market: { hand: ['dka', .13, 'ka', .12], run: ['saz', 2, [0, 1, 2, 4, 2, 1, 0, 4]], runV: .19, top: ['oud', 4] }, tower: { hand: ['ka', .15, 'tek', .18], run: ['saz', 2, [0, 2, 4, 6, 7, 9, 11]], runV: .16, top: ['kalim', 4] },
  harbour: { hand: ['ka', .15, 'dum', .16], run: ['oud', 2, [0, 4, 7, 4, 2, 4]], runV: .20, top: ['saz', 4] }, night: { hand: ['ka', .12, 'tek', .13], run: ['oud', 1, [0, 4, 7, 9, 7, 4]], runV: .22, top: ['lamp', 2] },
  snow: { hand: ['ka', .10, 'sleigh.0', .05], run: ['mbox', 4, [0, 2, 4, 6, 4, 2]], runV: .11, top: ['mbox', 4] }, tram: { hand: ['brush.0', .15, 'brush.1', .10], run: ['vib', 2, [0, 2, 4, 6, 8, 6, 4, 2]], runV: .19, top: ['vib', 4] },
  balloons: { hand: ['ka', .09, 'dum', .14], run: ['kalim', 4, [0, 4, 7, 9, 11, 9, 7, 4]], runV: .12, top: ['saz', 4] }, dream: { hand: ['tek', .10, 'dum', .14], run: ['oud', 2, [0, 3, 4, 7, 6, 4]], runV: .17, top: ['saz', 4] }, bigred: { hand: ['dtek', .12, 'puff', .16], run: ['saz', 2, [0, 0, 7, 0, 4, 0, 5, 1]], runV: .22, top: ['brass', 2] },
  film: { hand: ['ka', .10, 'tek', .10], run: ['kalim', 2, [0, 2, 4, 7]], runV: .12, top: ['vib', 2] },
};

export function createMusic(ctx, out, reverb, bank, dice = 0) { // dice: a random seed, so that no two visits play the same evening
  const g = (v, to) => { const n = ctx.createGain(); n.gain.value = v; if (to) n.connect(to); return n; };
  const osc = (f, type = 'sine') => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.start(); return o; };
  // chain: mix -> tape (wow) -> phaser (wet) -> tone -> out
  const mixIn = g(1), tape = ctx.createDelay(0.1); tape.delayTime.value = 0.03; const wow = g(0, tape.delayTime), fl = g(0, tape.delayTime); osc(0.55).connect(wow); osc(5.7).connect(fl); mixIn.connect(tape);
  const wet = g(0), dry = g(1); tape.connect(dry); let ap = tape; const lfo = osc(0.13), ps = [];
  for (let i = 0; i < 6; i++) { const f = ctx.createBiquadFilter(); f.type = 'allpass'; f.frequency.value = 380 * Math.pow(1.75, i); f.Q.value = 0.6; const d = g(1100, f.detune); lfo.connect(d); ap.connect(f); ap = f; ps.push(f); } ap.connect(wet);
  const fb = g(0.45); ap.connect(fb); fb.connect(ps[0]);
  const tone = ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 7000; tone.Q.value = 0.5; dry.connect(tone); wet.connect(tone); const level = g(0, out); tone.connect(level); const rev = g(0.24, reverb); level.connect(rev);
  const echo = ctx.createDelay(2), eFb = g(0.42), eLp = ctx.createBiquadFilter(), eSend = g(0); eLp.type = 'lowpass'; eLp.frequency.value = 2400; eSend.connect(echo); echo.connect(eLp); eLp.connect(eFb); eFb.connect(echo); eLp.connect(mixIn);
  // drone: A + E, reed-like, slowly beating
  const dLp = ctx.createBiquadFilter(); dLp.type = 'lowpass'; dLp.frequency.value = 420; dLp.Q.value = 0.8; const drone = g(0, mixIn); dLp.connect(drone);
  const dO = []; for (const [f, a] of [[110, .30], [110.35, .30], [164.6, .20], [165.1, .16], [55, .32]]) { const o = osc(f, f === 55 ? 'sine' : 'sawtooth'); o.connect(g(a, dLp)); dO.push(o); } const swell = g(130, dLp.frequency); osc(0.07).connect(swell);
  // sub pulse and shimmer pad for the trip
  const subG = g(0, out), sub = osc(55); sub.connect(subG);
  const pad = g(0, mixIn), padF = ctx.createBiquadFilter(); padF.type = 'bandpass'; padF.frequency.value = 900; padF.Q.value = 1.4; padF.connect(pad); const pfl = g(600, padF.frequency); osc(0.19).connect(pfl);
  const padO = [[440, .10], [441.7, .10], [554.4, .07], [556, .07], [659.3, .08]].map(([f, a]) => { const o = osc(f, 'sawtooth'); o.connect(g(a, padF)); return o; });

  const live = new Set(), SOFT = { bass: 0.004, kalim: 0.003, vib: 0.004, mbox: 0.004, brass: 0.02 };
  function play(name, t, { rate = 1, vol = 1, pan = 0, echo: e = 0, stop, soft = 0 } = {}) { // soft: seconds over which the attack is rounded off
    const b = bank.get(name); t = Math.max(t, ctx.currentTime); if (!b || (stop && stop <= t + soft)) return; const s = ctx.createBufferSource(); s.buffer = b; s.playbackRate.value = rate; const v = g(vol), p = ctx.createStereoPanner(); p.pan.value = pan; s.connect(v); v.connect(p); p.connect(mixIn); if (e) { const x = g(e); p.connect(x); x.connect(eSend); }
    s.start(t); if (soft) { v.gain.setValueAtTime(vol * 0.25, t); v.gain.linearRampToValueAtTime(vol, t + soft); } if (stop) { v.gain.setValueAtTime(vol, stop); v.gain.linearRampToValueAtTime(0, stop + 0.12); s.stop(stop + 0.14); } live.add(s); s.onended = () => { live.delete(s); s.disconnect(); v.disconnect(); p.disconnect(); };
  }
  function oud(name, f, t, o) { // nearest rendered string, repitched
    let best = null; for (const [k, base] of bank.strings[name]) { const r = f / base; if (!best || Math.abs(Math.log(r)) < Math.abs(Math.log(best[1]))) best = [k, r]; } if (best) play(best[0], t, { soft: SOFT[name] ?? 0.007, ...o, rate: best[1] * (o.rate || 1) }); return best; }
  function backwards(f, end, vol, pan) { // the nearest reversed string, timed so that its attack lands exactly on `end`
    let b = null, r = 0; for (const [k, base] of bank.strings.rev) { const q = f / base; if (!b || Math.abs(Math.log(q)) < Math.abs(Math.log(r))) { b = k; r = q; } } const B = bank.get(b); if (!B) return;
    const st = end - B.duration / r; if (st > ctx.currentTime) return play(b, st, { rate: r, vol, pan, echo: 0.3 });
    const s = Math.max(ctx.currentTime, end - 1.1), src = ctx.createBufferSource(), vg = g(0), p = ctx.createStereoPanner(); src.buffer = B; src.playbackRate.value = r; p.pan.value = pan; vg.gain.setValueAtTime(0, s); vg.gain.linearRampToValueAtTime(vol, end); src.connect(vg); vg.connect(p); p.connect(mixIn); src.start(s, Math.max(0, B.duration - (end - s) * r)); src.onended = () => { src.disconnect(); vg.disconnect(); p.disconnect(); };
  }
  let breath = 0;
  function ney(f, t, len, vol, set = 'ney', pan = 0.12) { // one breath per phrase: tied notes slide into each other and skip the attack
    let best = null; for (const [k, base] of bank.strings[set] || []) { const r = f / base; if (!best || Math.abs(Math.log(r)) < Math.abs(Math.log(best[1]))) best = [k, r]; } const B = best && bank.get(best[0]); if (!B) { breath = 0; return; }
    const tied = breath > 0, r = best[1], s = ctx.createBufferSource(), v = g(0), p = ctx.createStereoPanner(), x = g(0.22), a = v.gain, end = t + len; t = Math.max(t, ctx.currentTime); s.buffer = B; p.pan.value = pan; s.connect(v); v.connect(p); p.connect(mixIn); p.connect(x); x.connect(eSend);
    if (tied) { s.playbackRate.setValueAtTime(r * Math.min(1.12, Math.max(0.89, breath / f)), t); s.playbackRate.setTargetAtTime(r, t + 0.01, 0.045); } else s.playbackRate.value = r;
    a.setValueAtTime(0, t); a.linearRampToValueAtTime(vol * 0.75, t + (tied ? 0.07 : 0.02)); if (len > 0.6) a.linearRampToValueAtTime(vol, t + len * 0.45); a.setTargetAtTime(0, Math.max(t + 0.1, end - 0.10), len > 1.2 ? 0.22 : 0.07); s.start(t, tied ? 0.2 : 0); s.stop(end + 1.4); s.onended = () => { s.disconnect(); v.disconnect(); p.disconnect(); x.disconnect(); }; breath = f;
  }
  function hold(set, f, t, len, vol, { pan = 0, att = 0.04, rel = 0.09, e = 0 } = {}) { // a looping voice held for a while (reeds)
    let best = null; for (const [k, base] of bank.strings[set]) { const r = f / base; if (!best || Math.abs(Math.log(r)) < Math.abs(Math.log(best[1]))) best = [k, r]; } const B = best && bank.get(best[0]); if (!B) return; const s = ctx.createBufferSource(), v = g(0), p = ctx.createStereoPanner(), a = v.gain; t = Math.max(t, ctx.currentTime); s.buffer = B; s.loop = true; s.playbackRate.value = best[1]; p.pan.value = pan; s.connect(v); v.connect(p); p.connect(mixIn); let x = null; if (e) { x = g(e); p.connect(x); x.connect(eSend); }
    a.setValueAtTime(0, t); a.linearRampToValueAtTime(vol, t + att); a.setTargetAtTime(vol * 0.8, t + att, 0.3); a.setTargetAtTime(0, t + Math.max(att, len - rel * 0.5), rel); s.start(t, Q() * B.duration); s.stop(t + len + rel * 6); s.onended = () => { s.disconnect(); v.disconnect(); p.disconnect(); x?.disconnect(); };
  }
  // the vacuum as a bass guitar: the motor and the thing inside it, both running, let through in short gulps
  let mot = null, motQuiet = 0;
  function motor(on, now, dt) {
    if (on && !mot) { const A = bank.get('vacm'), B = bank.get('growl'); if (!A || !B) return; const lp = ctx.createBiquadFilter(), v = g(0, mixIn), gr = g(0.4, lp); lp.type = 'lowpass'; lp.frequency.value = 500; lp.Q.value = 2.2; lp.connect(v); const mk = (b, to) => { const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; s.connect(to); s.start(now); return s; }; mot = { v, lp, gr, a: mk(A, lp), b: mk(B, gr) }; }
    if (!mot) return; if (on) motQuiet = 0; else { mot.v.gain.setTargetAtTime(0, now, 0.1); if ((motQuiet += dt) > 1) { mot.a.stop(); mot.b.stop(); mot.v.disconnect(); mot = null; } }
  }
  function gulp(t, len, f, vol, open) { if (!mot) return; const a = mot.v.gain, c = mot.lp.frequency; a.setTargetAtTime(vol, t, 0.006); a.setTargetAtTime(0, t + len * 0.72, 0.016); c.setTargetAtTime(260 + 2400 * open, t, 0.012); c.setTargetAtTime(240, t + len * 0.25, len * 0.35); mot.a.playbackRate.setTargetAtTime(f / 96, t, 0.008); mot.b.playbackRate.setTargetAtTime(f / 54 * 0.5, t, 0.008); }
  // bowed strings: two looping sections, only alive while something needs them
  let str = null, strQuiet = 0;
  function strings(level, bright, now, dt) {
    if (level > 0.0005 && !str) { const B = bank.get('strings'); if (!B) return; const lp = ctx.createBiquadFilter(), v = g(0, mixIn), tr = g(1, v); lp.type = 'lowpass'; lp.frequency.value = 800; lp.Q.value = 0.4; lp.connect(tr); str = { v, tr, lp, s: [-0.45, 0.45].map((pn, i) => { const s = ctx.createBufferSource(), p = ctx.createStereoPanner(); s.buffer = B; s.loop = true; s.playbackRate.value = i ? 1.4983 : 1; p.pan.value = pn; s.connect(p); p.connect(lp); s.start(now, i * 0.9); return s; }) }; }
    if (!str) return; str.v.gain.setTargetAtTime(level, now, level > 0.0005 ? 0.3 : 0.10); str.lp.frequency.setTargetAtTime(bright, now, 0.3);
    if (level > 0.0005) strQuiet = 0; else if ((strQuiet += dt) > 1.2) { str.s.forEach(s => s.stop()); str.v.disconnect(); str = null; strQuiet = 0; }
  }
  function bow(t, e8, root, top, depth, strokes) { if (!str) return; const d = e8 / strokes, a = str.tr.gain; for (let i = 0; i < strokes; i++) { a.setTargetAtTime(1, t + i * d, d * 0.14); a.setTargetAtTime(1 - depth, t + (i + 0.45) * d, d * 0.2); } str.s[0].playbackRate.setTargetAtTime(root, t, 0.03); str.s[1].playbackRate.setTargetAtTime(top, t, 0.03); }
  // the dream's second tape head: two more playbacks, hard left and right, each drifting on its own
  let wide = null; function widen(v, now) { if (!wide) { if (v <= 0) return; wide = g(0, level); for (const [pn, d, f] of [[-1, 0.017, 0.23], [1, 0.026, 0.171]]) { const dl = ctx.createDelay(0.1), p = ctx.createStereoPanner(); dl.delayTime.value = d; p.pan.value = pn; osc(f).connect(g(0.0045, dl.delayTime)); tone.connect(dl); dl.connect(p); p.connect(wide); } } wide.gain.setTargetAtTime(v, now, 0.8); }

  // --- chase ---
  let q = dice || 7654321; const Q = () => (q = (q * 16807) % 2147483647) / 2147483647;     // its own dice, so that the melody never depends on it
  const ch = { want: 0, c: 0, mode: 'off', peak: 0, zero: 0, k: 0, bar: 0, hit: -1, hush: false };
  function groove(bar, t, e8, det) {
    const c = ch.c, h = () => (Q() - 0.5) * 0.008, on = (a, b) => ramp(a, b, c), v = 0.55 + 0.45 * c, s16 = e8 / 2, r4 = ch.bar % 4, root = H = rootNow(ROOT[r4]), N = d => deg(scaleNow(), d) * det, nine = n === 9, end = n - 1, g1 = beats.indexOf(bar), last = g1 === beats.length - 1;
    // davul: the ground. darbuka: the hands, one stroke at a time
    const D = nine ? { 0: 1, 4: 0.4 * on(.2, .5), 6: 0.72 }[bar] : g1 === 0 ? 1 : last ? 0.65 : 0; if (D) play('davul', t, { vol: 0.62 * v * D });
    const dr = on(.12, .42), A = { 1: ['dka', .3], 2: ['dtek', .7], 3: ['ddum', .45], 4: ['dtek', .65], 5: ['dka', .3], 7: ['dka', .35], 8: ['dtek', .7] }[nine ? bar : g1 > 0 && !last ? 2 : bar === end ? 5 : 0]; if (dr > 0.03 && A) play(A[0], t + h(), { vol: 0.34 * dr * v * A[1], pan: 0.22, rate: 0.92 });
    if (dr > 0.03 && g1 > 0 && Q() < 0.35 * on(.5, .9)) play('dka', t + s16 + h(), { vol: 0.09 * dr * v, pan: 0.3, rate: 0.92 }); if (c > 0.35 && bar === 0 && ch.bar % 4 === 0) play('zil', t + h(), { vol: 0.06, pan: -0.45, echo: 0.2 });
    // bass
    const strong = g1 >= 0, walk = bar === end ? 4 : 7; if (strong || (bar === end && c > 0.45)) { oud('bass', 55 * N(root + (strong ? 0 : walk)), t + 0.004, { vol: (strong ? 0.60 : 0.34) * v, pan: -0.05, stop: t + e8 * (strong ? 1.7 : 0.8) }); if (g1 === 0 || last) oud('oud', 110 * N(root), t + 0.004, { vol: 0.18 * v, stop: t + e8 * 1.6 }); }
    if (strong) bow(t, e8, N(root), N(root + 4), 0.22, 1);
    // riff: hinted at on the beats, then the eighths between them
    const rf = on(.5, .8), k = bar * 2 % 18; if (rf > 0.03 && (strong || c > 0.7)) { oud('saz', 440 * N(RIFF[r4][k]), t + h(), { vol: 0.25 * rf * (strong ? 1 : 0.7), pan: 0.32, echo: 0.08, stop: t + e8 * 1.3 }); if (strong && c > 0.6) oud('oud', 220 * N(RIFF[r4][k]), t + h(), { vol: 0.22 * rf, pan: -0.25, stop: t + e8 * 1.5 }); }
    if (bar === end) ch.bar++;
  }
  function cadence(k, t, e8, det) { // three eighths walking down the scale, a held breath on the second degree, and home
    const p = Math.max(0.45, ch.peak) * 0.85, N = d => deg(scaleNow(), d) * det;
    if (k < 4) { const d = [6, 4, 2, 1][k]; oud('saz', 440 * N(d), t, { vol: 0.24 * p, pan: 0.3, stop: t + e8 * 1.2 }); oud('oud', 220 * N(d), t + 0.006, { vol: 0.42 * p, pan: -0.25, stop: t + e8 * 1.3 }); if (k % 2 === 0) play('dtek', t, { vol: 0.16 * p, pan: 0.22, rate: 0.92 }); oud('bass', 55 * N([4, 3, 2, 1][k]), t, { vol: 0.55 * p, stop: t + e8 * 0.95 }); play('davul', t, { vol: (0.16 + 0.07 * k) * p }); if (k === 0 || k === 3) bow(t, e8, N(0), N(4), 0.2, 1); return; }
    play('davul', t, { vol: 0.75 * p }); play('ddum', t, { vol: 0.5 * p, pan: 0.2 }); play('dum', t + 0.004, { vol: 0.4 * p }); play('zil', t + 0.004, { vol: 0.08 * p, pan: -0.4, echo: 0.3 }); oud('bass', 55 * det, t, { vol: 0.72 * p }); [[110, .5], [220, .6], [329.63, .42], [440, .5]].forEach(([f, v], i) => oud('oud', f * det, t + 0.004 + i * 0.017, { vol: v * p, pan: -0.3 + i * 0.2, echo: 0.2 })); oud('saz', 880 * det, t + 0.07, { vol: 0.26 * p, pan: 0.35, echo: 0.3 });
    if (str) str.v.gain.setTargetAtTime(0, t + 0.03, 0.12); ch.hit = t; ch.mode = 'off'; ch.peak = 0; ch.hush = true; H = 0; phrase = -1; rest = 0; breath = 0; line = null;
  }

  // --- moods ---
  let mood = 'golden', cur = 'golden', moodAt = -99, clock = null, turn = 0, line = null, low = false, lastT = 0; const M = { ...MOODS.golden };
  function night(pos, bar, t, e8, det, mel) {
    if (pos === 0) { turn++; low = turn % 2 === 0; const L = low ? LOW : NEY; line = turn > 1 && Q() < 0.22 ? null : L[Math.floor(Q() * L.length)]; breath = 0; if (low || !line) oud('oud', 110 * det, t + 0.01, { vol: 0.5, pan: 0.1, echo: 0.2 }); }
    if (line) for (const [at, d, len, acc] of line) if (at === pos) {
      const sc = scaleNow(), r = deg(sc, d) * det, tt = t + (Q() - 0.5) * 0.02 + 0.012;
      if (!low) { ney(440 * r, tt, len * e8, acc * 0.40 * mel); if (trip > 0.15) backwards(440 * r, tt + len * e8, 0.35 * acc * trip * mel, 0.5 * Math.sin(step * 1.7)); }
      else { const v = 0.62 * acc * mel; oud('oud', 110 * r, tt, { vol: v, pan: -0.2, echo: 0.22 }); if (len >= 4) oud('oud', 220 * r, tt + 2 * e8, { vol: v * 0.22, pan: 0.2, echo: 0.3 }); else if (len >= 2 && Q() < 0.3) oud('oud', 110 * deg(sc, d + 1) * det, tt - 0.08, { vol: v * 0.4, stop: tt - 0.005 }); if (trip > 0.15) oud('saz', 220 * r, tt + 0.012, { vol: v * 0.4 * trip, pan: 0.35, echo: 0.5 }); }
    }
    const e = 0.35 + 0.65 * speed; if (bar === 0) play('dum', t, { vol: 0.34 * e * mel }); if (bar === 5 && speed > 0.3) play('dum', t, { vol: 0.16 * e * mel }); if ((bar === 3 || bar === 7) && Q() < 0.3 + 0.6 * speed) play('ka', t, { vol: 0.13 * e * mel, pan: 0.25, echo: 0.2 }); if (bar === 6 && speed > 0.2) play('tek', t, { vol: 0.15 * speed * mel, pan: 0.15 });
    if (ch.mode === 'off') bow(t, e8, det, 1.4983 * det, 0.18, 1);
  }
  function dream(pos, bar, t, e8, det, mel) {
    if (pos === 0) { turn++; line = turn > 1 && Q() < 0.18 ? null : PHRASES[Math.floor(Q() * PHRASES.length)]; oud('oud', 110 * det, t, { vol: 0.34, pan: 0.1, echo: 0.3 }); backwards(220 * deg(scaleNow(), 4) * det, t + 9 * e8, 0.30 * mel, 0.1); }
    if (line) for (const [at, d, len, acc] of line) if (at === pos) { // each note swells out of the end of itself, now left, now right
      const f = A3 * deg(scaleNow(), d) * det * cents((Q() - 0.5) * 12), side = turn % 2 ^ at % 2 ? 0.8 : -0.8, v = acc * 0.60 * mel; if (len > 1) backwards(f, t + len * e8, v * 0.85, side); oud('oud', f, t + 0.01, { vol: v * 0.55, pan: -side * 0.7, echo: 0.55 }); if (len >= 3) oud('oud', f * cents(-9), t + 0.03, { rate: 0.5, vol: v * 0.42, pan: side * 0.4, echo: 0.2 });
      if (len >= 3 && Q() < 0.45) play('fish.' + Math.floor(Q() * 5), t + e8 * 2, { rate: 0.5 * det, vol: 0.05 * mel, pan: -side, echo: 0.6 });
    }
    const e = 0.4 + 0.6 * speed; if (bar === 0 || bar === 5) play('dum', t, { vol: (bar ? 0.20 : 0.36) * e * mel, rate: 0.84, echo: 0.25 }); if (bar === 7 && speed > 0.15) play('tek', t, { vol: 0.16 * e * mel, rate: 0.7, pan: 0.4, echo: 0.5 });
    if (ch.mode === 'off') bow(t, e8, det, 1.4983 * det, 0.18, 1);
  }
  // --- the seven bands of v4 ---
  // A deck deals phrases without repeating the last two. Eight-bar sections rotate through [who leads, how full]: the ear gets a new room about every twenty seconds.
  let H = 0, bars = 0, over = 0, climb = 0, lift = 0, boost = 0; const dealt = {}, deal = (k, n) => { const d = dealt[k] ||= []; let i; do i = Math.floor(Q() * n); while (d.includes(i)); d.push(i); if (d.length > Math.min(2, n - 1)) d.shift(); return i; };
  const FORM = { tower: [[0, .8], [1, .9], [0, 1], [2, .6]], domes: [[0, 1], [1, .8], [0, 1], [2, .5]], market: [[0, .8], [1, 1], [0, 1], [2, .7]], harbour: [[0, .8], [0, 1], [2, .7], [1, .9]], snow: [[0, .8], [1, 1], [2, .6], [0, 1]], tram: [[0, .8], [1, 1], [0, .9], [2, .6]], balloons: [[0, .8], [0, 1], [2, .8], [1, 1]], bigred: [[0, .8], [1, 1], [0, 1], [2, .5]] };   // 2: nobody leads
  let formAt = 0, who = 0, full = 1;
  const ROOTS = { tower: [0, 0, 3, 4, 0, 5, 6, 4], domes: [0, 0, 3, 4, 0, 5, 3, 4], market: [0, 0, 0, 3, 0, 0, 4, 0], harbour: [0, -1, 3, 0, 0, 2, 4, 0], snow: [0, 1, 0, 5, 0, 1, 4, 0], tram: [0, 3, 5, 4, 0, 3, 1, 4], balloons: [0, 0, 3, 3, 0, 5, 6, 0], bigred: [0, 0, 0, 1, 0, 0, 5, 1] };
  const fold = f => f > 1800 ? f / 2 : f, seven = {
    tower(L, bar, pos, t, e8, N, v, p) { // up the stairs at dusk: a plucked spiral that climbs a little further every bar, a ney at the window
      const stair = [0, 2, 4, 2, 4, 7, 4, 7, 9, 7][bar] + (bars % 4 === 3 ? 2 : 0); if (beats.includes(bar) || (bar === 8 && full > 0.85)) oud('saz', 220 * N(H + stair), t, { vol: 0.14 * v, pan: 0.45 * Math.sin((bars * n + bar) * 0.63), echo: 0.14, stop: t + e8 * 2.4 });
      if (bar === 0) { oud('bass', 55 * N(H), t, { vol: 0.46 * v, stop: t + e8 * 2.8 }); oud('oud', 110 * N(H), t + 0.012, { vol: 0.26 * v, pan: 0.12 }); } if (bar === 5) oud('bass', 55 * N(H + 4), t, { vol: 0.30 * v, stop: t + e8 * 2.4 });
      if (L) L.forEach(([, d, len, a]) => { if (who) { oud('oud', 220 * N(d), t, { vol: 0.52 * a * v, pan: -0.2, echo: 0.18 }); if (len >= 3) oud('oud', 220 * N(d + 2), t + e8 * 0.5, { vol: 0.16 * a * v, pan: 0.2, echo: 0.3 }); } else ney(440 * N(d), t + 0.015, len * e8, 0.34 * a * v, 'ney', -0.12); });
      if (bar === 0) play('dum', t, { vol: 0.30 * p }); if (bar === 3 || bar === 7) play('tek', t, { vol: 0.15 * p, pan: 0.15 }); if (bar === 5) play('dum', t, { vol: 0.15 * p }); if ([4, 8].includes(bar) && Q() < 0.25 + 0.5 * speed) play('ka', t, { vol: 0.09 * p, pan: 0.28 }); if (ch.mode === 'off') bow(t, e8, N(H), N(H + 4), 0.12, 1);
    },
    domes(L, bar, pos, t, e8, N, v, p) { // pigeons' hopscotch: thumb piano, a plucked oom-pah in 2+2+3, everything on tiptoe
      if (beats.includes(bar)) oud('bass', 55 * N(H + (bar === 2 ? 4 : bar === 4 ? 2 : 0)), t, { vol: (bar ? 0.44 : 0.58) * v, stop: t + e8 * 1.3 }); if (bar === 1 || bar === 5 || (bar === 3 && full > 0.75)) [2, 4].forEach((d, i) => oud('oud', 220 * N(H + d), t + i * 0.016, { vol: 0.17 * v * (bar === 5 ? 1 : 0.8), pan: 0.35 - i * 0.5, stop: t + e8 * 0.7 }));
      if (L) L.forEach(([, d, len, a]) => { if (who) { oud('saz', 440 * N(d), t, { vol: 0.30 * a * v, pan: -0.25, stop: t + e8 * len * 0.85, echo: 0.10 }); oud('kalim', 880 * N(d), t + 0.01, { vol: 0.09 * a * v, pan: 0.3 }); } else oud('kalim', 440 * N(d), t, { vol: 0.46 * a * v, pan: -0.15, echo: 0.16 }); });
      play('ddum', t, { vol: { 0: 0.26, 4: 0.13 }[bar] * p || 0 }); if (bar === 2 || bar === 4 || bar === 6) play(bar === 4 ? 'dtek' : 'dka', t, { vol: 0.11 * p, pan: 0.2, rate: 0.92 }); if (bar === 0 && bars % 8 === 7) play('zil', t, { vol: 0.04 * p, pan: -0.4, echo: 0.2 });
    },
    market(L, bar, pos, t, e8, N, v, p) { // a warm afternoon under the arches: a maqsum with a lazy swing, oud and clarinet taking turns
      const A = { 0: ['ddum', 0.42], 1: ['dka', 0.15], 3: ['dtek', 0.17], 4: ['ddum', 0.32], 6: ['dtek', 0.17] }[bar]; if (A) play(A[0], t, { vol: A[1] * p, pan: 0.2, rate: 0.94 }); else if (full > 0.75 && Q() < 0.5) play('dka', t, { vol: 0.08 * p, pan: 0.28, rate: 0.94 }); if (bar === 7 && bars % 4 === 3) for (let i = 0; i < 2; i++) play(i ? 'dtek' : 'dka', t + i * e8 / 2, { vol: (0.09 + 0.05 * i) * p, pan: 0.25, rate: 0.94 });
      if (bar === 0 || bar === 3 || bar === 6) oud('bass', 55 * N(H + (bar === 3 ? 4 : bar === 6 ? 2 : 0)), t, { vol: (bar ? 0.34 : 0.54) * v, stop: t + e8 * (bar ? 1.4 : 2.4) }); if (bar === 2 || (bar === 6 && full > 0.75)) [2, 4].forEach((d, i) => oud('oud', 220 * N(H + d), t + i * 0.018, { vol: 0.12 * v, pan: 0.4 - i * 0.2, stop: t + e8 * 1.1 }));
      if (L) L.forEach(([, d, len, a]) => { if (who) ney(440 * N(d), t + 0.01, len * e8, 0.30 * a * v, 'clar', 0.25); else { oud('oud', 220 * N(d), t, { vol: 0.62 * a * v, pan: -0.22, echo: 0.14 }); if (len >= 2 && Q() < 0.5) oud('oud', 220 * N(d), t + 1.5 * e8, { vol: 0.22 * a * v, pan: -0.22, echo: 0.2 }); } });
    },
    harbour(L, bar, pos, t, e8, N, v, p) { // the boats rock, somebody leans on an accordion
      if (bar === 0) { oud('bass', 55 * N(H), t, { vol: 0.55 * v, stop: t + e8 * 3 }); oud('oud', 110 * N(H), t + 0.02, { vol: 0.22 * v, pan: 0.2 }); } if (bar === 3) oud('bass', 55 * N(H + 4), t, { vol: 0.30 * v, stop: t + e8 * 2 }); if (bar === 2 || bar === 5) [2, 4].forEach((d, i) => hold('reed', 220 * N(H + d), t, e8 * 0.6, 0.075 * v, { pan: 0.3 - 0.15 * i, att: 0.02, rel: 0.05 })); if (bar === 3 && full > 0.75) [2, 4].forEach((d, i) => hold('reed', 220 * N(H + d), t, e8 * 0.5, 0.045 * v, { pan: 0.3 - 0.15 * i, att: 0.02, rel: 0.05 }));
      if (L) L.forEach(([, d, len, a]) => { if (who) oud('oud', 220 * N(d), t, { vol: 0.55 * a * v, pan: -0.2, echo: 0.2 }); else { hold('reed', 440 * N(d), t + 0.015, len * e8, 0.17 * a * v, { pan: -0.15, att: 0.05, rel: 0.11, e: 0.10 }); if (len >= 2) hold('reed', 220 * N(d - 2), t + 0.03, len * e8 * 0.9, 0.06 * a * v, { pan: -0.3, att: 0.09, rel: 0.12 }); } });
      if (bar === 0 && bars % 16 === 7) play('ferry', t, { rate: 0.5297 * 2, vol: 0.10 * v, pan: 0.55, stop: t + 2.6, echo: 0.25 }); if (bar === 0) play('dum', t, { vol: 0.24 * p }); if (bar === 2 || bar === 5) play('ka', t, { vol: 0.11 * p, pan: 0.25 }); if (bar === 4 && speed > 0.35) play('ka', t, { vol: 0.08 * p, pan: 0.3 });
    },
    snow(L, bar, pos, t, e8, N, v, p) { // a wound-up box on a windowsill, a sleigh going past
      const comb = [0, 4, 7, 9, 11, 9, 7, 4][bar]; if (bar % 2 === 0 || (full > 0.9 && bar === 3)) oud('mbox', fold(440 * N(H + comb)), t, { vol: 0.15 * v * (bar % 4 ? 0.75 : 1), pan: 0.35 * Math.sin(bars + bar * 0.8), echo: 0.14 });
      if (L) L.forEach(([, d, len, a]) => { oud(who ? 'saz' : 'mbox', who ? 440 * N(d) : fold(880 * N(d)), t, { vol: (who ? 0.24 : 0.32) * a * v, pan: -0.1, echo: 0.2 }); if (len >= 2) oud('mbox', 440 * N(d), t + 0.02, { vol: 0.14 * a * v, pan: 0.1 }); });
      if (bar % 4 === 0) oud('oud', 110 * N(H + (bar ? 4 : 0)), t, { vol: (bar ? 0.20 : 0.30) * v, stop: t + e8 * 1.4 }); if (bar === 0) oud('bass', 55 * N(H), t, { vol: 0.34 * v, stop: t + e8 * 1.6 }); if (bar % 2 === 0) play('sleigh.0', t, { vol: [0.10, 0.05, 0.08, 0.05][bar / 2] * p, pan: -0.3 }); if (bar === 7 && speed > 0.45) play('sleigh.1', t, { vol: 0.045 * p, pan: -0.35 }); if (bar === 2 || bar === 6) play('ka', t, { vol: 0.14 * p, pan: 0.2 }); if (bar === 0 || (bar === 4 && speed > 0.3)) play('dum', t, { vol: (bar ? 0.12 : 0.20) * p, rate: 1.1 });
      if (ch.mode === 'off') bow(t, e8, N(H), N(H + 4), 0.12, 1);
    },
    tram(L, bar, pos, t, e8, N, v, p) { // last car of the night, wet rails, a clarinet two seats down
      const walk = [[0, 2, 4, 1], [0, 4, 2, -1], [0, 1, 2, 4], [0, 4, 7, 4]][bars % 4]; if (bar % 2 === 0) oud('bass', 55 * N(H + walk[bar / 2]), t + 0.012, { vol: (bar ? 0.44 : 0.58) * v, stop: t + e8 * 1.8 }); else if (bar === 7 && Q() < 0.35) oud('bass', 55 * N(H + 1), t, { vol: 0.24 * v, stop: t + e8 * 0.8 });
      const comp = bars % 2 ? [3, 6] : [1, 7]; if (comp.includes(bar) && Q() < 0.45 + 0.5 * full) [[2, -0.3], [4, 0], [6, 0.3]].forEach(([d, pn], i) => oud('vib', 220 * N(H + d), t + i * 0.014, { vol: 0.115 * v, pan: pn, echo: 0.14 }));
      if (L) L.forEach(([, d, len, a]) => { if (who) oud('vib', 440 * N(d), t + 0.02, { vol: 0.34 * a * v, pan: 0.12, echo: 0.25 }); else ney(220 * N(d), t + 0.035, len * e8, 0.42 * a * v, 'clar', -0.18); });
      if (bar % 4 === 0) play('brush.1', t, { vol: 0.13 * p, pan: 0.2 }); if (bar === 2 || bar === 6) play('brush.0', t, { vol: 0.24 * p, pan: 0.25 }); if (bar % 2 && Q() < 0.2 + 0.3 * speed) play('brush.0', t, { vol: 0.06 * p, pan: 0.3 }); if (bar === 0 && Q() < 0.6) play('dum', t, { vol: 0.17 * p, rate: 0.95 }); if (pos === 15 && bars % 8 === 7) play('zil', t, { vol: 0.045 * p, pan: -0.4, echo: 0.3 });
      if (ch.mode === 'off') bow(t, e8, N(H), N(H + 4), 0.10, 1);
    },
    balloons(L, bar, pos, t, e8, N, v, p) { // hardly any ground: the higher the cat, the more sky in the chord
      const up = climb; if (L) L.forEach(([, d, len, a]) => { ney(440 * N(d), t + 0.02, len * e8, 0.40 * a * v, 'ney', 0.05); if (up > 0.55 && len >= 3) oud('saz', 440 * N(d + 2), t + e8 * 0.5, { vol: 0.07 * a * v * (up - 0.4), pan: 0.5, echo: 0.6 }); });
      if (bar === 0) { oud('oud', 110 * N(H), t, { vol: 0.34 * v, pan: 0.1, echo: 0.3 }); oud('bass', 55 * N(H), t + 0.01, { vol: 0.26 * v }); } if (bar === 3 || bar === 6) oud('oud', 220 * N(H + (bar === 3 ? 4 : 7)), t, { vol: 0.15 * v * full, pan: -0.35, echo: 0.4 });
      const sp = Math.max(0.10 + 0.55 * up, lift); [0, 1].forEach(i => { if (Q() < sp * 0.55) oud('kalim', 440 * N(H + [0, 4, 7, 8, 9, 11][Math.floor(Q() * (3 + 3 * up))] + (lift > 0.3 ? 2 : 0)), t + i * e8 / 2, { vol: (0.07 + 0.07 * lift) * v, pan: 1.2 * Q() - 0.6, echo: 0.45 }); }); if (bar === 0 && bars % 6 === 2) play('burner', t, { vol: 0.10 * v, pan: Q() - 0.5 });
      if (bar === 0) play('dum', t, { vol: 0.16 * p, rate: 0.9, echo: 0.15 }); if (bar === 5 && speed > 0.3) play('ka', t, { vol: 0.07 * p, pan: 0.3, echo: 0.2 }); if (ch.mode === 'off') bow(t, e8, N(H), N(H + (up > 0.7 ? 7 : up > 0.35 ? 5 : 4)), 0.12, 1);
    },
    bigred(L, bar, pos, t, e8, N, v, p) { // the factory floor: hose, belt, valve, and a brass section with orders
      const S = bars % 2 ? '1001001010010010' : '1001001010001011', deep = who === 2 ? 0.75 : 1, hot = 0.35 + 0.65 * Math.max(speed, ch.c); for (let i = 0; i < 2; i++) { const k = bar * 2 + i; if (S[k] === '1') gulp(t + i * e8 / 2, e8 * 0.8, 110 * N(H + (k === 15 ? 1 : k === 11 ? 4 : 0)), (k % 4 === 0 ? 0.40 : 0.27) * v * deep, (k % 8 === 6 ? 0.55 : k % 4 === 0 ? 0.42 : 0.25) * hot); } if (bar % 2) play('dka', t, { vol: 0.075 * p * full, pan: 0.35 });
      if (bar % 2 === 0) { if (bar % 4 === 0) play('davul', t, { vol: 0.42 * p }); play('ddum', t, { vol: 0.26 * p }); } if (bar === 2 || bar === 6) play('puff', t, { vol: 0.34 * p, pan: -0.1 }); if (bar === 7 && bars % 4 === 3) for (let i = 0; i < 2; i++) play('puff', t + i * e8 / 2, { vol: (0.14 + 0.08 * i) * p, rate: 1.05 + 0.1 * i, pan: 0.1 });
      if (L) L.forEach(([, d, len, a]) => { if (who) { oud('saz', 440 * N(d), t, { vol: 0.34 * a * v, pan: 0.2, stop: t + len * e8 }); oud('oud', 220 * N(d), t, { vol: 0.34 * a * v, pan: -0.2, stop: t + len * e8 }); } else [[0, 0.30, -0.3], [4, 0.22, 0.3], [7, 0.13, 0]].forEach(([o, k, pn]) => oud('brass', 220 * N(d + o), t, { vol: k * a * v, pan: pn, stop: t + len * e8 * 0.8 })); });
    },
    film(L, bar, pos, t, e8, N, v, p) { // the demo film: a slow four with a soft backbeat, a warm bass, chords like lamps, one voice singing over it. Silent until the film begins
      if (!score) return; const at = Math.round(((next - score.at) / 60) * MOODS.film.rate), s = score.parts.findLast(q => at >= q.t * 4 && at < q.to * 4), F = s && FILM[s.part]; if (!F) return; const k = at - s.t * 4, b = k % 8, f = F.full, [c0, root] = F.chords.findLast(q => q[0] <= k), dreamy = s.part === 'dream', end = s.part === 'end'; H = root;
      if (k === c0) { oud('bass', 55 * N(root), t, { vol: f ? 0.50 : 0.40 }); if (!f || dreamy) [0, 2, 4, 6].forEach((d, i) => oud('vib', 220 * N(root + d - (end && d === 6 ? 1 : 0)), t + 0.02 + i * (end ? 0.09 : 0.06), { vol: 0.15, pan: -0.36 + i * 0.24, echo: 0.3 })); }
      if (f) { // the pulse: low drum on one, the hand on three, a feather on the swung step before each
        if (b === 0) { play('dum', t, { vol: 0.26 }); if (k !== c0) oud('bass', 55 * N(root), t, { vol: 0.44, stop: t + e8 * 2.6 }); } if (b === 3) { oud('bass', 55 * N(root + (k % 16 > 8 ? 4 : 7)), t, { vol: 0.26, stop: t + e8 * 1.5 }); play('dum', t, { vol: 0.13 }); } if (b === 6) oud('bass', 55 * N(root + 4), t, { vol: 0.30, stop: t + e8 * 1.6 });
        if (b === 4) { play('tek', t, { vol: 0.21, pan: 0.15, echo: 0.10 }); play('dka', t + 0.006, { vol: 0.05, pan: 0.3, rate: 0.9 }); } if (b === 7 || (b === 2 && f > 1) || (b === 5 && f > 2)) play('ka', t, { vol: b === 5 ? 0.07 : 0.11, pan: 0.28 });
        if (f > 1 && b === 2) [2, 4, 6].forEach((d, i) => oud('vib', 220 * N(root + d), t + i * 0.022, { vol: 0.145, pan: -0.3 + i * 0.3, echo: 0.16 })); if (f > 2 && (b === 1 || b === 5)) oud('kalim', 440 * N(root + (b === 1 ? 7 : k % 16 > 8 ? 4 : 9)), t, { vol: 0.09, pan: b === 1 ? -0.45 : 0.45, echo: 0.3 });
      } else if (dreamy) { if (b % 2 === 0) oud('kalim', 440 * N(root + [0, 4, 7, 9][b / 2]), t, { vol: 0.10, pan: 0.6 * Math.sin(k * 0.8), echo: 0.5 }); if (b === 0 || b === 4) play('dum', t, { vol: b ? 0.12 : 0.22, rate: 0.88, echo: 0.15 }); }
      F.tune.forEach(([x, d, len, a]) => { if (x !== k) return; if (F.lead === 'ney') { if (k === 0) breath = 0; ney(440 * N(d), t + 0.02, len * e8, (end ? 0.27 : 0.28) * a, 'ney', 0.05); if (dreamy) backwards(220 * N(d), t + len * e8, 0.20 * a, 0.5 * Math.sin(k)); } else if (F.lead === 'clar') { if (!F.tune.some(q => q[0] < k && q[0] + q[2] >= k)) breath = 0; ney(220 * N(d), t + 0.02, len * e8, 0.34 * a, 'clar', -0.12); if (a > 0.85) oud('oud', 220 * N(d), t, { vol: 0.16 * a, pan: 0.25, echo: 0.2 }); } else if (F.lead === 'kalim') oud('kalim', 440 * N(d), t, { vol: 0.34 * a, pan: -0.1, echo: 0.25 }); else oud('oud', 220 * N(d), t, { vol: 0.52 * a, pan: -0.15, echo: 0.2 }); });
      if (ch.mode === 'off') { const o = root > 4 ? 0.5 : 1; bow(t, e8, N(root) * o, N(root + 4) * o, 0, 1); }
    },
  };
  let score = null;           // { at: context time of the film's first frame, parts: [{ t, to, part }] }
  function driven(bar, t, e8, det) { // zoomies: the floor opens up. A rolling bass, a bright figure in eighths, always in the key and metre of the moment
    const b = boost, N = d => deg(scaleNow(), d) * det, on = beats.includes(bar); if (cur !== 'film' && (on || cur !== 'bigred')) oud('saz', 440 * N(H + [0, 2, 4, 7, 9, 7, 4, 2][step % 8]), t, { vol: 0.13 * b * (on ? 1 : 0.7), pan: 0.45 * (step % 2 ? 1 : -1), echo: 0.18, stop: t + e8 * 1.4 });
    if (on) oud('bass', 55 * N(H), t + 0.003, { vol: 0.32 * b, stop: t + e8 * 1.3 }); else if (bar === n - 1) oud('bass', 55 * N(H + 4), t + 0.003, { vol: 0.24 * b, stop: t + e8 * 0.9 }); if (on) play(bar ? 'dtek' : 'davul', t, { vol: (bar ? 0.12 : 0.34) * b, pan: 0.1, rate: bar ? 0.92 : 1 }); else play('dka', t, { vol: 0.07 * b, pan: 0.4, rate: 0.92 });
  }
  // --- the chain ---
  const lk = { mult: 0, left: 1, total: 0, g: [0, 0, 0, 0], fear: 0, sag: 0, pend: 0, rise: 0 };
  const voiceOf = (set, f, t, o) => set === 'lamp' ? (bank.get('lamp') ? play('lamp', t, { ...o, rate: f / 440, vol: o.vol * 0.4 }) : oud('saz', f, t, o)) : oud(bank.strings[set]?.length ? set : 'oud', f, t, o);
  let lq = dice || 2468013; const LQ = () => (lq = (lq * 16807) % 2147483647) / 2147483647;       // the layers never disturb the band's own choices
  function links(bar, t, e8, det) {
    const C = CHAIN[cur], up = (ch.mode === 'on' ? 0.6 : 1) * (cur === 'balloons' ? 1.2 : cur === 'snow' ? 0.72 : 0.88) / MOODS[cur].vol, a = 2.4 * lk.g[0], b = 1.3 * lk.g[1], c = 1.25 * lk.g[2], d = 1.1 * lk.g[3], N = x => deg(scaleNow(), x) * det, on = beats.includes(bar), room = up, k = step, hum = () => (LQ() - 0.5) * 0.007;
    if (a > 0.03) { if (!on) play(C.hand[0], t + hum(), { vol: C.hand[1] * a * room * (0.8 + 0.4 * LQ()), pan: 0.42 }); else if (bar === beats[beats.length >> 1]) play(C.hand[2], t + hum(), { vol: C.hand[3] * a * room, pan: 0.30 }); }
    if (b > 0.03) { if (on) oud('bass', 55 * N(H + (bar ? [4, 2, 7][beats.indexOf(bar) - 1] ?? 0 : 0)), t + 0.004, { vol: 0.30 * b * room, stop: t + e8 * 1.5 }); }
    if (c > 0.03 && (k % 2 === 0 || k % 8 === 3)) { const [set, oct, fig] = C.run; voiceOf(set, fold(110 * oct * N(H + fig[(k >> 1) % fig.length])), t + hum(), { vol: C.runV * c * room * (on ? 1 : 0.72), pan: -0.45, echo: 0.16, stop: t + e8 * 2 }); }
    if (d > 0.03) { const [set, oct] = C.top; if (bar === 0 || bar === beats[2]) [0, 2, 4].forEach((x, i) => voiceOf(set, fold(110 * oct * N(H + x)), t + i * 0.02, { vol: 0.10 * d * room, pan: (i - 1) * 0.5, echo: 0.2, stop: t + e8 * 2.4 })); }
    // about to break: a few steps up the scale, on the beats, like a raised eyebrow
    if (lk.fear > 0.04 && on) { const f = 1.2 * lk.fear; voiceOf(C.run[0], fold(110 * C.run[1] * N(H + lk.rise)), t, { vol: C.runV * 0.95 * f, pan: 0.15, echo: 0.15, stop: t + e8 * 1.6 }); lk.rise = Math.min(11, lk.rise + 1); } else if (lk.fear <= 0.04) lk.rise = 4;
    if (lk.pend) { // banked: run up to the next beat and land on it together
      const m = lk.pend; lk.pend = 0; let j = 1; while (j < 8 && (j * 2 < Math.min(8, m) || !beats.includes((bar + j) % n))) j++; const len = Math.min(j, m < 4 ? 2 : 4), from = t + (j - len) * e8, end = t + j * e8, big = Math.min(1, m / 9);
      for (let i = 0; i < len; i++) voiceOf(i % 2 ? 'saz' : C.run[0], fold(220 * N(H + 7 - len + i)), from + i * e8, { vol: (0.14 + 0.08 * big) * (0.6 + 0.4 * i / len), pan: -0.4 + 0.8 * i / len, echo: 0.12 });
      [0, 4, 7, 9].slice(0, m < 4 ? 2 : 4).forEach((x, i) => oud('oud', (i ? 220 : 110) * N(H + x), end + i * 0.013, { vol: (0.26 + 0.14 * big) * (i ? 0.7 : 1), pan: -0.3 + i * 0.2, echo: 0.2 })); if (m > 3) { oud('bass', 55 * N(H), end, { vol: 0.42 * big + 0.1 }); play('dum', end, { vol: 0.30 + 0.16 * big }); }
      if (m > 5) [0, 2, 4].forEach((x, i) => oud(bank.strings.brass.length ? 'brass' : 'saz', 220 * N(H + 7 + x) / 2, end + i * 0.012, { vol: 0.10 * big, pan: (i - 1) * 0.4, echo: 0.2, stop: end + e8 * 2.4 })); if (m > 8) { play('zil', end, { vol: 0.07, pan: -0.35, echo: 0.35 }); voiceOf(C.top[0], fold(440 * N(H + 9)), end + e8 / 2, { vol: 0.16, echo: 0.4 }); }
    }
  }
  function sigh(t, k) { const N = x => deg(scaleNow(), x); [7, 5, 4, 2].forEach((x, i) => oud('oud', 110 * N(H + x), t + 0.03 + i * 0.11, { vol: 0.24 * k * (1 - i * 0.16), pan: 0.3 - i * 0.2, echo: 0.3 })); const d = tape.delayTime; d.cancelScheduledValues(t); d.setTargetAtTime(0.030 + 0.030 * k, t, 0.16); d.setTargetAtTime(0.03, t + 0.45, 0.35); }        // the tape leans back, and catches itself
  // everybody reads the scale and the root from here, so that no two players ever disagree. In a trip the chords move to neighbours that sit well in the brighter scale
  const high = () => trip > 0.35 && cur !== 'dream' && !score, scaleNow = () => score ? SCALE.film : high() ? DREAMY : ch.mode === 'on' || ch.mode === 'end' ? PURSUIT : SCALE[cur], rootNow = h => high() ? { 3: 1, 6: 5, [-1]: 0 }[h] ?? h : h;
  const THIN = { domes: 0.45, market: 0.5, tower: 0.55, snow: 0.6 };
  let n = 9, beats = BEAT;
  let seed = dice || 1234567; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let next = 0, step = 0, phrase = -1, rest = 0, speed = 0, trip = 0, started = false, amount = 1;
  function tick(t, e8) {
    const pos = step % (2 * n), bar = step % n, gold = cur === 'golden', band = seven[cur];
    if (cur !== mood && bar === 0) { cur = mood; [n, beats] = METRE[cur]; H = bars = 0; step = 0; phrase = -1; turn = 0; line = null; breath = 0; return tick(t, e8); }
    const wob = !gold ? cents(Math.sin(step * 0.37) * 11 * trip + (cur === 'dream' ? 9 * Math.sin(t * 0.7) + 4 * Math.sin(t * 1.9) : 0)) : trip > 0.02 ? cents(Math.sin(step * 0.37) * 11 * trip) : 1;
    if (beats.includes(bar)) { if (ch.mode === 'arm') { ch.mode = 'on'; ch.bar = 0; if (ch.want > 0.2) play('davul', t, { vol: 0.5 }); } else if (ch.mode === 'on' && !ch.want && t - ch.zero > 0.35) { ch.mode = ch.peak > 0.18 ? 'end' : 'off'; ch.k = 0; } }
    if (ch.mode === 'on') groove(bar, t, e8, wob); else if (ch.mode === 'end') { cadence(ch.k, t, e8, wob); ch.k++; }
    const mel = ch.mode === 'end' || (ch.hush &&= bar !== 0 || t === ch.hit) ? 0 : ch.mode === 'on' ? 1 - 0.85 * ramp(0.05, 0.6, ch.c) : 1;           // the melody steps back while the chase is on
    const ts = bar % 2 && n % 2 === 0 && ch.mode === 'off' ? t + (SWING[cur] || 0) * e8 : t;
    if (gold && pos === 0) { if (rest > 0) { rest--; phrase = -1; } else { let p; do p = Math.floor(R() * PHRASES.length); while (p === phrase); phrase = p; rest = R() < 0.5 - 0.2 * Math.max(speed, trip) ? 1 : 0; } }
    const hum = () => (R() - 0.5) * 0.014, scale = scaleNow(), detune = trip > 0.02 ? cents(Math.sin(step * 0.37) * 11 * trip) : 1;
    if (band) { // the harmony moves by the bar, the lead by the phrase, the arrangement by the section
      if (bar === 0) { if (ch.mode !== 'on') H = rootNow(ROOTS[cur]?.[bars % 8] || 0); if (bars % 8 === 0 && FORM[cur]) { const F = FORM[cur]; [who, full] = F[formAt++ % F.length]; } }
      if (pos === 0) { const L = TUNES[cur]; breath = 0; line = !L || who === 2 && cur !== 'balloons' || Q() < 0.22 ? null : L[deal(cur, L.length)]; if (line && THIN[cur]) line = line.filter(x => x[3] > 0.6 || x[2] > 1 || Q() < THIN[cur]); }        // the small notes between the big ones come and go
      const r = scaleNow(), N = d => deg(r, d) * wob, busy = mel * (0.45 + 0.55 * Math.max(speed, boost)) * (1 - 0.8 * over), L = line && line.filter(x => x[0] === pos);
      if (cur === 'bigred' && ch.mode === 'on') { band(mel > 0.5 && L && L.length ? L : null, bar, pos, t, e8, N, Math.max(mel, 0.5), Math.max(busy, 0.3)); }      // the machine does not stop for a chase, it is the chase
      else if (mel > 0) band(L && L.length ? L : null, bar, pos, ts + (Q() - 0.5) * (cur === 'bigred' ? 0.002 : 0.008) + 0.004, e8, N, mel, busy); if (bar === n - 1) bars++;
    } else if (ch.mode !== 'on') H = 0;
    if (ch.mode !== 'end' && cur !== 'film') links(bar, ts, e8, wob);
    if (boost > 0.04 && ch.mode !== 'end') driven(bar, ts, e8, wob);
    if (cur === 'night') night(pos, bar, t, e8, wob, mel); else if (cur === 'dream') dream(pos, bar, t, e8, wob, mel);
    if (gold && phrase >= 0 && mel > 0) for (const [at, d, len, acc] of PHRASES[phrase]) if (at === pos) {
      const f = A3 * deg(scale, d) * detune, v = acc * (0.55 + R() * 0.12) * mel, tt = t + hum() + 0.008;
      if (len >= 3 && R() < 0.3) oud('oud', A3 * deg(scale, d + 1) * detune, tt - 0.07, { vol: v * 0.45, stop: tt - 0.005 });                         // grace note
      oud('oud', f, tt, { vol: v * (1 - 0.25 * trip), pan: -0.18, echo: 0.10 + 0.35 * trip });
      if (len >= 4 && R() < 0.6) oud('oud', f / 2, tt + 2 * e8 + hum(), { vol: v * 0.30, pan: 0.15, echo: 0.2 });          // a long tone is answered an octave below
      if (trip > 0.15) { oud('saz', f * 2 , tt + 0.012, { vol: v * 0.42 * trip, pan: 0.35 * Math.sin(step), echo: 0.5 * trip });
        if (len >= 2) backwards(f, tt + len * e8, v * 0.6 * trip, 0.5 * Math.sin(step * 1.7)); }
    }
    // low string pedal on the first beat of a phrase pair
    if (gold && pos === 0 && (phrase >= 0 || trip > 0.2)) oud('oud', 110 * detune, t + 0.01, { vol: 0.36, pan: 0.1 });
    // a quiet walk in the bass, as soon as the cat runs
    if ((gold || cur === 'night' || cur === 'dream') && ch.mode === 'off' && speed > 0.15 && (bar === 0 || bar === 6 || (bar === 4 && gold))) oud('bass', 55 * deg(scale, bar === 0 ? 0 : bar === 4 ? 2 : 4) * wob, t + 0.004, { vol: (bar ? 0.24 : 0.38) * Math.min(1, speed * 1.6) * mel, stop: t + e8 * (bar ? 1.8 : 3) });
    // bendir: whispers when walking, full pattern at a gallop
    const e = Math.min(1, Math.max(gold ? speed * 1.15 - 0.12 : 0, trip * 0.8)) * mel; if (e > 0.02) { const v = 0.70 * e, w = trip > 0.4 ? 0.985 + 0.03 * R() : 1;
      if (DUM.includes(bar)) play('dum', t, { vol: v }); if (bar === 5 && e > 0.55 && R() < 0.7) play('dum', t, { vol: v * 0.55 });
      if (TEK.includes(bar)) play('tek', t + hum(), { vol: v * 0.42, pan: 0.15, rate: w }); if (KA.includes(bar) && R() < e * 0.45) play('ka', t + hum(), { vol: v * 0.22 * (0.6 + 0.4 * R()), pan: 0.25 });
      if (trip > 0.35 && bar === 6) play('zil', t, { vol: 0.05 * trip, pan: -0.4, echo: 0.4 }); }
    if (trip > 0.05) { const a = subG.gain, on = cur === 'film' ? beats.includes(bar) : [0, 2, 4, 6].includes(bar); if (on) { a.cancelScheduledValues(t); a.setTargetAtTime(0.10 * trip, t, 0.03); a.setTargetAtTime(0.02 * trip, t + 0.09, 0.13); } }
    step++;
  }
  return {
    start() { started = true; next = ctx.currentTime + 1.2; },
    setAmount(a) { amount = a; },
    setChase(v) { v = Math.min(1, Math.max(0, +v || 0)); if (v < 0.02) v = 0; if (!v && ch.want) ch.zero = ctx.currentTime; ch.want = v; if (v && ch.mode === 'off') { ch.mode = 'arm'; ch.peak = 0; } },
    setMood(m) { if (!MOODS[m] || m === mood) return; mood = m; moodAt = ctx.currentTime; if (!step) { cur = m; [n, beats] = METRE[m]; formAt = dice ? dice % 4 : 0; Object.assign(M, MOODS[m]); } },
    // a new run: the tape jumps, the danger is gone without ceremony, and the band goes on from where it was
    restart() { lk.mult = lk.pend = lk.fear = 0; lk.g.fill(0); const d = tape.delayTime, now = ctx.currentTime; if (ch.mode !== 'off') { ch.mode = 'off'; ch.want = ch.peak = 0; ch.c *= 0.3; if (str) str.v.gain.setTargetAtTime(0, now, 0.05); } if (!started) return; d.cancelScheduledValues(now); d.setValueAtTime(0.03, now); d.linearRampToValueAtTime(0.004, now + 0.05); d.linearRampToValueAtTime(0.055, now + 0.20); d.linearRampToValueAtTime(0.03, now + 0.42); },
    // how the chain of moves is doing: { mult 0..9, left 1..0 before it breaks, total points banked }. What happened is read from the change
    setChain(c) {
      const m = c?.mult || 0, tot = c?.total || 0, was = lk.mult; if (m !== was && started) { const now = ctx.currentTime; if (!m && was > 1) { if (tot > lk.total) lk.pend = was; else if (was > 2) { sigh(now, Math.min(1, was / 7)); lk.sag = Math.min(1, was / 6); } } else if (m && m < was - 1) { sigh(now, 0.5); lk.sag = 0.5; } }
      lk.mult = m; lk.total = tot; lk.left = m > 1 ? (c.left ?? 1) : 1;
    },
    get links() { return lk.g; },
    get root() { return H; },
    get mood() { return mood; }, get chase() { return ch.mode; },
    // the scale being played right now, for anything that wants to be in tune with it
    ratio: d => deg(scaleNow(), d),
    update(s) {
      if (!started) return; score = s.score || null; const now = ctx.currentTime; speed += (Math.min(1, s.speed01 || 0) - speed) * 0.03; trip = s.trip || 0; const up = Math.min(1, Math.max(0, (s.height || 0) / 32));
      const T = (p, v, k = 0.25) => p.setTargetAtTime(v, now, k);
      const dt = Math.min(0.1, Math.max(0, now - lastT)), ease = (a, b, k) => a + (b - a) * (1 - Math.exp(-dt / k)); lastT = now;
      if (ch.want && ch.mode === 'off') { ch.mode = 'arm'; ch.peak = 0; }
      if (ch.want) { ch.c = ease(ch.c, ch.want, ch.want > ch.c ? 0.55 : 0.9); if (ch.mode === 'on') ch.peak = Math.max(ch.peak * (1 - dt * 0.06), ch.c); } else if (ch.mode === 'arm') ch.mode = 'off'; else if (ch.mode === 'off') ch.c = ch.c < 0.002 ? 0 : ease(ch.c, 0, 0.8);   // at zero the level holds until the cadence has been played
      for (let i = 0; i < 4; i++) { const w = lk.mult >= AT[i] ? 1 : 0; lk.g[i] = ease(lk.g[i], w, w ? 0.25 : 0.55); if (lk.g[i] < 0.01 && !w) lk.g[i] = 0; } lk.fear = ease(lk.fear, lk.mult > 1 ? ramp(0.42, 0.06, lk.left) * Math.min(1, 0.4 + lk.mult / 8) : 0, 0.12); lk.sag = ease(lk.sag, 0, 0.8);
      boost = ease(boost, s.boost || 0, 0.12); if (boost < 0.01) boost = 0; over = ease(over, s.over ? 1 : 0, 0.7); lift = ease(lift, s.lift || 0, 0.5); climb = ease(climb, up, 1.5);
      const slow = now - moodAt < 5, m = MOODS[mood], K = slow ? 0.9 : 0.25, c = ch.c, live = ch.mode === 'on' || ch.mode === 'end'; if (slow) for (const k in M) M[k] = ease(M[k], m[k], 1.1); else Object.assign(M, m);
      T(level.gain, 0.62 * amount * lerp(M.vol, mood === 'dream' ? 0.70 : 0.95, c) * (1 - 0.13 * c) * (1 - 0.10 * boost) * (1 - 0.35 * lk.sag) * (1 - 0.08 * lk.g[2] - 0.07 * lk.g[3]) * (1 - 0.52 * over) * (1 - 0.30 * trip)); T(wow.gain, M.wow * (1 - 0.6 * c) + 0.0032 * trip); T(fl.gain, M.fl + 0.00006 * trip); T(wet.gain, M.wet + (0.85 - M.wet) * trip); T(dry.gain, M.dry + (0.65 - M.dry) * trip); T(tone.frequency, M.tone - 1200 * trip + 400 * speed + 700 * c + 900 * boost + (mood === 'balloons' ? 1600 * climb : 0) - (M.tone - 1500) * over, K);
      T(drone.gain, M.drone + 0.05 * trip, K); if (mood === 'balloons') T(dLp.frequency, 330 + 700 * climb + 500 * lift, 0.8); T(pad.gain, 0.42 * trip * trip); T(rev.gain, (M.rev + (0.69 - M.rev) * trip) * (1 - 0.45 * c), K); T(eSend.gain, 1); if (trip < 0.04) T(subG.gain, 0, 0.3); padO.forEach((o, i) => T(o.detune, -120 * trip * (i > 1 && i < 4 ? 0.3 : 0) + 14 * Math.sin(now * 0.7 + i) * trip));
      if (now > ch.hit + 0.02 || live) strings(live ? Math.max(M.str, 0.10 * c) : lk.fear > 0.05 ? Math.max(M.str, 0.035 * lk.fear) : now < ch.hit + 0.9 ? 0 : M.str * (mood === 'balloons' ? 0.7 + 0.7 * climb + 0.5 * lift : 1), 700 + 1100 * c + 400 * lk.fear + (mood === 'balloons' ? 900 * climb + 700 * lift : 0), now, dt); motor(mood === 'bigred' && cur === 'bigred', now, dt);
      if (mood === 'dream' || wide) { widen(mood === 'dream' ? 0.7 : 0, now); dO.forEach((o, i) => T(o.detune, mood === 'dream' ? 16 * Math.sin(now * (0.41 + 0.13 * i) + i * 2) : 0, 0.5)); }
      if (next < now - 0.5) next = now + 0.05;                                                    // tab was asleep
      while (next < now + 0.22) { const own = (M.rate + M.sp * speed + M.tr * trip) * (1 + 0.03 * boost) * (1 - 0.10 * over), e8 = 60 / (own + (Math.max(own * 1.06, 162 + 8 * speed) - own) * c) * (1 + 0.02 * trip * (score ? 0 : 1) * Math.sin(step * 0.21)) * (ch.mode === 'end' ? 1 + 0.05 * Math.max(0, ch.k - 1) : 1); tick(next, e8); T(echo.delayTime, e8 * 3, 0.4); next += e8; }
    },
  };
}
