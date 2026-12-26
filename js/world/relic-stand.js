// Simple turned shapes that stand in for a relic whose model file is not there yet (see relic-model.js).
// standIn(shape, { lo, tint }) gives a THREE.Group about one metre tall, standing on y = 0, looking towards -z, with one ordinary material.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const lathe = (p, n) => new THREE.LatheGeometry(p.map(q => new THREE.Vector2(q[0], q[1])), n), put = (g, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) => g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)));
const ears = (y, w, s = 1) => [-1, 1].map(k => put(new THREE.ConeGeometry(.09 * s, .2 * s, 8), k * w, y, 0, 1, 1, .5, 0, 0, -k * .22));
const SHAPE = {
  lounge: n => [put(new THREE.BoxGeometry(1.1, .3, .6), 0, .15, 0), put(new THREE.CapsuleGeometry(.17, .5, 6, n), 0, .5, 0, 1, 1, 1, 0, 0, Math.PI / 2), put(new THREE.SphereGeometry(.17, n, n / 2), -.42, .74, 0), put(new THREE.CapsuleGeometry(.05, .3, 4, 8), .45, .35, .1, 1, 1, 1, .3, 0, 0), ...ears(.93, .09, .6).map(g => g.translate(-.42, 0, 0))],
  trophy: n => [lathe([[0, 0], [.28, 0], [.28, .1], [.1, .16], [.07, .34], [.16, .42], [.32, .6], [.36, .86], [.33, .86], [.28, .62], [0, .48]], n), ...[-1, 1].map(k => put(new THREE.TorusGeometry(.15, .035, 8, 18), k * .37, .66, 0)), ...ears(.93, .25)],
  teapot: n => [lathe([[0, 0], [.3, 0], [.38, .16], [.33, .36], [.2, .46], [.22, .5], [.27, .62], [.22, .76], [.08, .82], [0, .82]], n), put(new THREE.CylinderGeometry(.04, .08, .4, 10), -.46, .3, 0, 1, 1, 1, 0, 0, .8), put(new THREE.TorusGeometry(.15, .03, 8, 18), .4, .28, 0), ...ears(.9, .13, .8)],
  tin: n => [put(new THREE.CapsuleGeometry(.3, .5, 4, n), 0, .16, 0, 1, 1, .55, Math.PI / 2, 0, Math.PI / 2), put(new THREE.CylinderGeometry(.09, .09, .55, n), 0, .75, .28, 1, 1, 1, 0, 0, Math.PI / 2), put(new THREE.BoxGeometry(.7, .5, .02), 0, .5, .3), ...[-.16, 0, .16].map(z => put(new THREE.SphereGeometry(.09, 10, 8), 0, .34, z, 3.2, .7, .8))],
  mask: n => [put(new THREE.SphereGeometry(.42, n, n / 2), 0, .46, 0, 1, 1.05, .35), ...ears(.93, .26, 1.3), ...[[-.17, .5], [.17, .5], [0, .72]].map(([x, y]) => put(new THREE.SphereGeometry(.08, 12, 8), x, y, -.13, 1, 1, .5)), put(new THREE.ConeGeometry(.05, .09, 8), 0, .34, -.17, 1, 1, 1, -1.2, 0, 0)],
  turban: n => [lathe([[0, .1], [.34, .1], [.36, .2], [.2, .7], [0, .78]], n), ...[0, 1, 2, 3].map(i => put(new THREE.TorusGeometry(.36 - i * .05, .12, 10, n), 0, .16 + i * .16, 0, 1, 1, 1, Math.PI / 2 + (i % 2 ? .16 : -.16), 0, 0)), put(new THREE.SphereGeometry(.08, 12, 8), 0, .5, -.42), put(new THREE.ConeGeometry(.06, .4, 8), 0, .8, -.4)],
};
const BASE = { lounge: [0xf2f4ff, .35, 0], trophy: [0xffc93a, .25, 1], teapot: [0xd4703a, .3, 1], tin: [0xc9d6ee, .28, 1], mask: [0x1fd6d2, .45, 0], turban: [0xffffff, .7, 0] };
export function standIn(shape, { lo = false, tint } = {}) {
  const parts = SHAPE[shape](lo ? 16 : 28).map(g => { g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; }), geo = mergeGeometries(parts); for (const p of parts) p.dispose(); geo.computeBoundingBox();
  const b = BASE[shape], m = new THREE.MeshStandardMaterial({ color: tint ?? b[0], roughness: b[1], metalness: b[2] }), o = new THREE.Mesh(geo, m), g = new THREE.Group(); o.position.y = -geo.boundingBox.min.y; o.castShadow = o.receiveShadow = true; g.add(o); g.name = 'relic ' + shape; return g;
}
