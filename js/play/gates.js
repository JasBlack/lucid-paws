// Slalom gates on the sled runs: slip between the two poles for points, five in a row fill the zoom bar. Where they stand comes from the course (course.gates: { pos, dir, w, run, i, n, feet: [left, right] }).
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), NOTES = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21], NEED = 5, TALL = 1.5;
// one pole with its flag, painted white to be tinted per gate. The flag points to +x
function poleGeo() { const p = [], c = [], q = (a, b, d, e, k) => { for (const v of [a, b, d, a, d, e]) { p.push(...v); c.push(k, k, k); } }, n = 6, r = 0.028; for (const [y0, y1, k] of [[-0.3, 0.42, 1], [0.42, 0.5, 0.06], [0.5, TALL, 1], [TALL, TALL + 0.07, 0.06]]) for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2, s = k * (0.78 + 0.22 * Math.cos(a - 0.8)), A = [Math.cos(a) * r, Math.sin(a) * r], B = [Math.cos(b) * r, Math.sin(b) * r]; q([A[0], y0, A[1]], [A[0], y1, A[1]], [B[0], y1, B[1]], [B[0], y0, B[1]], s); }
  const f = (x0, x1, y0, y1, z, k) => { q([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], k); }; f(0.02, 0.52, 0.86, 1.4, 0, 0.06); for (const z of [-0.012, 0.012]) f(0.05, 0.49, 0.89, 1.37, z, 1);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g; }

export function createGates({ scene, list, player, say, audio, C, ui }) {
  if (!list?.length) return null; const mesh = new THREE.InstancedMesh(poleGeo(), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), list.length * 2); mesh.name = 'slalom'; mesh.frustumCulled = false; mesh.castShadow = true; mesh.userData.noTrip = true; mesh.raycast = () => { };
  const TINT = [0xff2f5e, 0x1546ff].map(h => new THREE.Color(h)), HOT = new THREE.Color(0xeaff3b).multiplyScalar(1.7), col = new THREE.Color(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), qy = new THREE.Quaternion(), one = V(1, 1, 1), was = V(1e9), v = V(), side = V(), at = V();
  const G = list.map(g => ({ ...g, hot: 0, got: false, yaw: Math.atan2(-g.dir.x, -g.dir.z), over: V(-g.dir.z, 0, g.dir.x) }));
  // hot 1..0: the poles swing away in the direction of travel, wobble back and shine meanwhile
  const pose = g => { const k = g.hot, lean = k > 0 ? 0.85 * k * k * Math.cos((1 - k) * 15) : -1.42 * (g.down || 0); q.setFromAxisAngle(g.over, -lean); col.copy(TINT[g.i % 2]).lerp(HOT, Math.min(1, k * 1.6)); for (const s of [0, 1]) { const j = (g.id * 2) + s; qy.setFromAxisAngle(UP, g.yaw + (s ? 0 : Math.PI)); mesh.setMatrixAt(j, m.compose(g.feet[s], qy.premultiply(q), one)); mesh.setColorAt(j, col); } mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true; };
  G.forEach((g, i) => { g.id = i; pose(g); }); scene.add(mesh);
  const S = { row: 0, best: 0, passed: 0, missed: 0, list: G, mesh }; let on = false;
  const show = () => ui.task('Slalom', Math.min(1, S.row / NEED), S.row > NEED ? `${S.row}` : `${S.row}/${NEED}`);
  function pass(g) { S.row++; S.passed++; S.best = Math.max(S.best, S.row); g.hot = 1; audio.play('combo', { vol: 1.1, rate: 2 ** (NOTES[Math.min(NOTES.length, S.row) - 1] / 12) }); at.copy(g.pos).addScaledVector(UP, 0.45); C.burst?.ring(at, 0xeaff3b, 2.4); v.copy(player.v).multiplyScalar(0.7); for (const f of g.feet) C.burst?.sparks(at.copy(f).addScaledVector(UP, 1.1), 5, undefined, 0.8, v);
    if (!g.got) { g.got = true; say('Gate', 40 + 8 * Math.min(6, S.row), 'gate' + S.row % 2); player.zoomAdd(0.04); }
    if (S.row === NEED) { say('Slalom!', 200, 'slalom' + g.run); player.zoomAdd(1); ui.pop('SLALOM!', 200); audio.play('medal', { vol: 0.45 }); C.burst?.confetti(at.copy(player.P).addScaledVector(player.v, 0.45).addScaledVector(UP, 0.4), 36); } else if (S.row === g.n) { say('Not one missed', 300, 'allgates' + g.run); ui.pop('Not one missed', 300); C.burst?.confetti(at.copy(player.P).addScaledVector(player.v, 0.45).addScaledVector(UP, 0.4), 36); } show(); }
  function miss() { S.missed++; if (S.row > 1) ui.note(S.row >= NEED ? `Row of ${S.row}. The snow did it` : 'Missed one. Nobody saw'); S.row = 0; show(); }
  // something large has rolled over them: those poles lie flat and do not count
  S.flatten = (p, r) => { for (const g of G) { if (!g.down && Math.abs(g.pos.y - p.y) < 3 && Math.hypot(g.pos.x - p.x, g.pos.z - p.z) < r) g.down = .01; if (g.down && g.down < 1) { g.down = Math.min(1, g.down + .12); pose(g); } } };
  S.reset = all => { for (const g of G) if (g.down) { g.down = 0; pose(g); } S.row = 0; on = false; was.set(1e9, 0, 0); if (all) { S.best = S.passed = S.missed = 0; for (const g of G) g.got = false; } for (const g of G) if (g.hot) { g.hot = 0; pose(g); } };
  S.update = dt => { for (const g of G) if (g.hot > 0) { g.hot = Math.max(0, g.hot - dt / 1.1); pose(g); }
    const P = player.P; if (player.mode !== 'sled') { if (on) { on = false; S.row = 0; ui.task(null); } was.copy(P); return; } if (!on) { on = true; S.row = 0; show(); }
    if (was.distanceToSquared(P) < 9) for (const g of G) { if (g.down) continue; const a = v.subVectors(was, g.pos).dot(g.dir); if (a >= 0 || a < -3) continue; const b = side.subVectors(P, g.pos).dot(g.dir); if (b < 0) continue; const x = v.lerp(side, a / (a - b)).dot(g.over); if (Math.abs(x) > 5 || Math.abs(v.y) > 4) continue; if (Math.abs(x) < g.w && v.y < 1.9) pass(g); else miss(); } was.copy(P); };
  return S;
}
