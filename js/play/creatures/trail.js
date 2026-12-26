// The line of silver sardines that draws the route: one instanced draw call, everything that moves is solved on the GPU.
// A flash runs along the line every 2.5 s; each fish does a pirouette as it passes.
import * as THREE from 'three';
import { Geo, V, lerp, curve, TAU, rng } from './lib.js';
import { Inst, GU, BENDS, PATTERNS } from './gad.js';
const PI = Math.PI, SIL = [.80, .84, .90];
// nose to +z, 0.17 m, about 100 triangles. anim 1: swims and turns as a trail fish
export function smallFish(g, anim = 0, mat = null, col = SIL, nu = 7, nv = 6) {
  const b = curve([[0, .085, 0, .001, .001], [.14, .068, .001, .0125, .0170], [.40, .028, .001, .0175, .0265], [.72, -.026, .001, .0105, .0160], [1, -.062, .001, .0025, .0060]]), o = { col, m: [.85, .20, 0, 0], mat };
  g.surf(nu, nv, (u, v, q) => { const [z, y, w, h] = b(u), a = v * TAU; return q.set(w * Math.sin(a), y + h * Math.cos(a), z); }, { ...o, x: (u, v) => [u, v, anim, 1] });
  const tri = (a, c, d) => { const k = g.verts, n = V(1, 0, 0); for (const p of [a, c, d]) g.vert(p, n, { ...o, x: [p.y, p.z, anim, 2] }); g.i.push(k, k + 1, k + 2); };
  tri(V(0, .003, -.058), V(0, .036, -.098), V(0, .004, -.080)); tri(V(0, .003, -.058), V(0, .004, -.080), V(0, -.032, -.096)); tri(V(0, .024, .022), V(0, .043, -.004), V(0, .018, -.020)); tri(V(.008, -.012, .034), V(.024, -.024, .010), V(.010, -.016, .018)); tri(V(-.008, -.012, .034), V(-.010, -.016, .018), V(-.024, -.024, .010));
}
BENDS.push(/* glsl */`if(id<2.5&&aX.z>.5&&aX.z<1.5){ float f=fract(uT/2.5-aS.x/45.)*2.5, dst=distance(uCam,crO); float gone=aS.y>0.?smoothstep(0.,.17,uT-aS.y):0.; vS.w=exp(-f*5.5)*smoothstep(0.,.05,f);
  p.x+=sin(p.z*26.-uT*7.+aS.z*6.28)*.010*smoothstep(.05,-.09,p.z); float sc=1.5*(1.+.045*clamp(dst-4.,0.,26.))*smoothstep(62.,52.,dst)*(1.-gone)*(1.+.28*vS.w); p*=sc; float a=1.12+.34*sin(uT*1.2+aS.z*6.28)+6.28318*smoothstep(0.,.42,f); RY(p,a); RY(n,a); float r=.12*sin(uT*1.7+aS.z*9.); RZ(p,r); RZ(n,r); p.y+=.022*sin(uT*2.1+aS.x*.9); p+=aT.xyz*max(aT.w,gone); }`);
PATTERNS.push(/* glsl */`if(id==1.){ float u=vX.x, v=vX.y, top=cos(v*6.28318); float px=smoothstep(1.4,.3,fwidth(u)*16.); vec3 back=vec3(.018,.060,.115), side=vec3(.80,.85,.90); float b=smoothstep(.15,.62,top+.12*sin(u*40.)*px); vec3 base=col; col=mix(base*side*1.2,back,b); float sp=smoothstep(.030,.018,length(vec2((fract(u*9.)-.5)*.11,(abs(top)-.12)*.11)))*step(.24,u)*step(u,.75); col=mix(col,back,sp*.8*px); vec2 q=vec2(u*15.,v*13.+.5*mod(floor(u*15.),2.)); float sc=length(vec2(fract(q.x),fract(q.y)-.5)); rough+=.16*smoothstep(.45,.62,sc)*px; col*=1.-.22*smoothstep(.5,.62,sc)*px*step(.22,u);
    float e=length(vec2((u-.115)*.155*1.05,(top-.30)*.0145)); col=mix(col,vec3(.82,1.,.045),smoothstep(.0072,.0060,e)); col=mix(col,vec3(.003),smoothstep(.0046,.0036,e)); metal*=smoothstep(.004,.008,e); float gl=smoothstep(.010,.0,abs(u-.215))*px; col*=1.-.55*gl; if(vX.z>.5) glow+=vec3(.92,1.,.35)*(vS.w*(.7+1.6*fres)+.55*fres*fres)+mix(vec3(.62,.70,.78),vec3(.03,.16,.55),b)*.42+mix(vec3(.95,1.,.55),vec3(1.,.03,.12),b)*smoothstep(.1,.6,tripL)*1.1; else metal*=.8; }
  if(id==2.){ col*=mix(vec3(.30,.36,.45),vec3(.62,.68,.74),smoothstep(.2,.9,fract(vX.x*170.))); metal=.35; rough=.45; if(vX.z>.5) glow+=vec3(.75,.90,1.)*vS.w*.5; }`);
export function createTrail(env) {
  let I = null, n = 0, taken = [], ch = false, left = 0; const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = [], Qi = [], a = V(), b = V(), c = V(), UP = V(0, 1, 0), one = V(1, 1, 1), R = rng(5);
  const api = { get active() { return !!I && n > 0 && I.m.visible; }, get count() { return n; }, get mesh() { return I?.m; },
    build(points, dirs) { api.clear(); n = points.length; if (!n) return; const g = new Geo(); smallFish(g, 1); if (I) { env.group.remove(I.m); I.m.dispose(); } I = new Inst(env, g.build(), n, { name: 'trail', receive: false }); let s = 0; I.begin();
      points.forEach((p, i) => { P[i] = V().copy(p); if (i) s += P[i].distanceTo(P[i - 1]); c.copy(dirs?.[i] || (points[i + 1] ? a.copy(points[i + 1]).sub(p) : a.copy(p).sub(points[i - 1] || p))); if (c.lengthSq() < 1e-8) c.set(0, 0, -1); c.normalize(); a.crossVectors(UP, c); if (a.lengthSq() < 1e-4) a.set(1, 0, 0); a.normalize(); b.crossVectors(c, a); M.makeBasis(a, b, c); Q.setFromRotationMatrix(M); Qi[i] = Q.clone().invert(); I.put(M.compose(P[i], Q, one), s, 0, R(), 0); }); I.end(); left = n; },
    // quick swallow; it flies the last bit to the pull target
    take(i) { if (!I || i < 0 || i >= n || taken[i]) return; taken[i] = true; left--; I.aS.array[i * 4 + 1] = Math.max(1e-3, GU.uT.value); ch = true; if (I.aT.array[i * 4 + 3] < .01) { a.set(0, .10, 0).applyQuaternion(Qi[i]); a.toArray(I.aT.array, i * 4); } },
    // magnet: k 0 at home, 1 at target (world)
    pull(i, target, k) { if (!I || i < 0 || i >= n || taken[i]) return; a.copy(target).sub(P[i]).applyQuaternion(Qi[i]); a.toArray(I.aT.array, i * 4); I.aT.array[i * 4 + 3] = k; ch = true; },
    reset() { if (!I) return; taken.length = 0; left = n; for (let i = 0; i < n; i++) { I.aS.array[i * 4 + 1] = 0; I.aT.array.fill(0, i * 4, i * 4 + 4); } I.m.visible = n > 0; ch = true; },
    clear() { taken.length = 0; n = left = 0; if (I) I.m.visible = false; },
    show(v) { if (I) I.m.visible = !!v && n > 0; },
    update() { if (ch) { I.aS.needsUpdate = I.aT.needsUpdate = true; ch = false; } } };
  return api;
}
