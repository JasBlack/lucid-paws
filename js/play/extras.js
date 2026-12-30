// Reasons to come back tomorrow: cat crimes (an album of silly feats) and a daily dare (a level, a twist and a streak).
import { createBook } from '../tricks.js';
export const CRIMES = [
  ['knock', 'Gravity inspector', 'Knock 10 things off in one run'], ['eat', 'Grand theft sardine', 'Eat 150 sardines in one run'], ['bop3', 'Air pigeon', 'Bounce off 3 pigeons without landing'], ['front2', 'Front page news', 'Land a double front flip'],
  ['spin3', 'Washing machine', 'Land any triple spin'], ['heli', 'Helicatter', 'Land a helicat'], ['flat', 'Flat cat', 'Land on your face'], ['cuke', 'That was no snake', 'Meet a cucumber'],
  ['post', 'Express delivery', 'Leave by cardboard box'], ['fits', 'If I fits', 'Sit in 10 boxes'], ['tray', 'Tray service', 'Land a jump on a baking tray'], ['dot', 'It was right there', 'Catch the red dot'],
  ['thief', 'Citizen arrest', 'Catch the dinner thief'], ['vac', 'Not today', 'Outrun a vacuum'], ['gull', 'Air traffic control', 'Swat 3 gulls'], ['meow', 'Breakfast at 5', 'Meow 10 times in one run'],
  ['seven', 'Used them all', 'Lose all seven lives'], ['x9', 'Show off', 'Reach a x9 chain'], ['purr', 'Purrfect', 'Earn a Purrfect rank'], ['ghost', 'Beside myself', 'Beat your own ghost'],
  ['bite', 'Love bite', 'Pet the cat once too often'], ['splash', 'Not a swimmer', 'Fall in the sea'], ['legs', 'Middle management', 'Walk 25 m on two legs'], ['three', 'It is 3 am', 'Play between 3 and 4 at night'], ['ten', 'Every dinner', 'Finish every level'],
  ['red300', 'Fast food', 'Outrun Big Red for 300 m on Endless Roofs'], ['clean', 'Always on my feet', 'Finish without falling'], ['hat', 'Dressed for dinner', 'Finish wearing a hat'], ['dare', 'Dared', 'Win a daily dare'], ['red', 'Unplugged', 'Switch off Big Red'],
  ['mice', 'Cat and mice', 'Catch five mice in the Grand Bazaar'], ['flood', 'Head above the clouds', 'Outclimb the clouds at Galata'], ['snowmen', 'Heads will roll', 'Win the snowball fight on Snow Day'], ['ducklings', 'Foster cat', 'Bring the ducklings home'],
  ['owls', 'Nobody was here', 'Get past the owls unseen'], ['rings', 'Loop the loops', 'Fly the rings at Balloon Dawn'], ['pack', 'Not it', 'Lose the dogs on The Last Tram'], ['echo', 'One step ahead', 'Outrun your own shadow'],
  ['king', 'Regime change', 'Dethrone the Gull King in the harbour'], ['snowball', 'Snow joke', 'Send Kartopu into seven taxis'],
].map(([id, name, how]) => ({ id, name, how }));
export const TWISTS = [
  { id: 'moon', name: 'Moon cat', how: 'Half the gravity', k: 1.1 }, { id: 'zoom', name: 'Endless zoomies', how: 'The bar never runs out', k: .82 }, { id: 'mirror', name: 'Mirror world', how: 'Left is right', k: 1.12 },
  { id: 'one', name: 'Last life', how: 'You only have one', k: 1.25 }, { id: 'nip', name: 'Catnip breakfast', how: 'It never wears off', k: 1.05 }, { id: 'fast', name: 'Double espresso', how: 'The whole city runs faster', k: 1.08 },
];
const day = (d = new Date()) => Math.floor((d.getTime() - d.getTimezoneOffset() * 6e4) / 864e5), mix = n => { n = Math.imul(n ^ n >>> 15, 0x2c1b3c6d); n = Math.imul(n ^ n >>> 12, 0x297a2d39); return (n ^ n >>> 15) >>> 0; };
export function createExtras({ store, levels, onCrime }) {
  const got = store.get('crimes', {}), n = store.get('counts', {}); let run = {}; const book = createBook(store);
  const X = { got, open: () => true, count: () => CRIMES.filter(c => got[c.id]).length,
    crime(id) { if (got[id]) return false; const c = CRIMES.find(c => c.id === id); if (!c) return false; got[id] = 1; store.set('crimes', got); onCrime(c); return true; },
    // things that happen; key counts live for one run, `life` ones for ever
    did(k, v = 1) { run[k] = (run[k] || 0) + v; if (k === 'box' || k === 'gull') { n[k] = (n[k] || 0) + v; store.set('counts', n); } if (k === 'knock' && run.knock >= 10) X.crime('knock'); if (k === 'eat' && run.eat >= 150) X.crime('eat'); if (k === 'meow' && run.meow >= 10) X.crime('meow'); if (k === 'box' && n.box >= 10) X.crime('fits'); if (k === 'gull' && n.gull >= 3) X.crime('gull'); },
    book, trick(kind, k) { if (kind === 'front' && k >= 2) X.crime('front2'); if (k >= 3) X.crime('spin3'); if (kind === 'heli') X.crime('heli'); return book.learn(kind); }, newRun() { run = {}; },
    // ---- the dare of the day: the same for everyone on the same date
    dare(at = day()) { const a = mix(at * 2 + 77), b = mix(at * 7 + 5), L = levels.filter(l => X.open(l.id)), l = L[a % L.length], t = TWISTS[b % TWISTS.length]; return { day: at, level: l, twist: t }; },
    get streak() { const s = store.get('dare', null); return s && day() - s.day <= 1 ? s.streak : 0; }, get doneToday() { return store.get('dare', null)?.day === day(); },
    winDare() { if (X.doneToday) return X.streak; const s = X.streak + 1; store.set('dare', { day: day(), streak: s, best: Math.max(s, store.get('dare', {})?.best || 0) }); X.crime('dare'); return s; } };
  const did = X.did; X.did = (k, v) => { if (k === 'king' || k === 'snowball') X.crime(k); did(k, v); };   // the bosses
  return X;
}
