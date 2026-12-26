// Curated palettes for the trip. Slots: 0 ink (deep), 1 main, 2 counter, 3 light, 4 hot accent.
// They cross-fade in OKLab, so in-between colours stay as rich as the ends (no grey, no HSV rainbow).
import * as THREE from 'three';

export const PALETTES = {
  iznik:     ['#0a2463', '#12a0b0', '#d1422a', '#f6ead0', '#2c8c57'],
  lale:      ['#3b0d4f', '#e23d78', '#f79a1e', '#ffe3c2', '#0f8f88'],
  catnip:    ['#0d3a2a', '#86c926', '#b184ea', '#f3f6cb', '#ff5a9c'],
  bosphorus: ['#151b63', '#2a72f2', '#ff7455', '#ffe7b0', '#10c4a2'],
  sherbet:   ['#4c1450', '#ff8562', '#38bfc6', '#ffeed4', '#ffc22b'],
};
const ORDER = ['iznik', 'lale', 'bosphorus', 'catnip', 'sherbet'];

function toLab(c) {
  const l = Math.cbrt(0.4122214708 * c.r + 0.5363325363 * c.g + 0.0514459929 * c.b);
  const m = Math.cbrt(0.2119034982 * c.r + 0.6806995451 * c.g + 0.1073969566 * c.b);
  const s = Math.cbrt(0.0883024619 * c.r + 0.2817188376 * c.g + 0.6299787005 * c.b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
function fromLab([L, a, b], v) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return v.set(Math.max(0, 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s), Math.max(0, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s), Math.max(0, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s));
}

export function createPaletteDrift(order = ORDER, hold = 7, fade = 5) {
  const labs = order.map(n => (Array.isArray(n) ? n : PALETTES[n]).map(h => toLab(new THREE.Color(h))));
  const value = Array.from({ length: 5 }, () => new THREE.Vector3());
  const lab = [0, 0, 0];
  return {
    value,
    update(t) {
      const k = Math.max(0, t) / (hold + fade), i = Math.floor(k) % labs.length, j = (i + 1) % labs.length;
      for (let s = 0; s < 5; s++) {
        // slots change one after another, so the palette pours through the picture instead of switching
        const local = (k % 1) * (hold + fade) - hold + (2 - s) * 0.8;
        let f = Math.min(1, Math.max(0, local / (fade - 1.6) + 0.18)); f = f * f * (3 - 2 * f);
        const A = labs[i][s], B = labs[j][s];
        for (let c = 0; c < 3; c++) lab[c] = A[c] + (B[c] - A[c]) * f;
        const cA = Math.hypot(A[1], A[2]), cB = Math.hypot(B[1], B[2]), cM = Math.hypot(lab[1], lab[2]);
        if (cM > 1e-4) { const g = (cA + (cB - cA) * f) / cM, q = 1 + (Math.min(g, 2.2) - 1) * 0.7; lab[1] *= q; lab[2] *= q; }
        fromLab(lab, value[s]);
      }
    },
  };
}
