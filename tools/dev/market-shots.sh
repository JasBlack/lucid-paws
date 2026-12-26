#!/bin/bash
# market-shots.sh level out.png "hop1|hop2|..." [cols] [query]: the game camera standing at the take-off of each hop, looking along it
cd $(cd "$(dirname "$0")/../.." && pwd); NODE_PATH=/opt/node22/lib/node_modules timeout ${T:-110} nice -n 5 node tools/dev/play.cjs "level=$1&q=${Q:-med}&nointro&$5" "$2" ${S:-640x360} "
const names='$3'.split('|'), P=game.player, C=game.world.course; let info=[]; try{ await game.start?.() }catch(e){} run(.2);
for(const n of names){ const h=C.hops.find(q=>q.name===n); if(!h){ info.push('no '+n); continue; } const mv=k=>C.movers.find(m=>m.name===k), w=(k,p)=>k?p.clone().applyQuaternion(mv(k).object.quaternion).add(mv(k).object.position):p.clone(); const a=w(h.ma,h.a), b=w(h.m,h.b); P.spawn(a.clone().setY(a.y+.02), Math.atan2(-(b.x-a.x),-(b.z-a.z))); game.snapCam?.(); run(${W:-.35}); snap(); const r=game.renderer.info.render; info.push(n+' '+r.calls+'c '+Math.round(r.triangles/1000)+'k'); }
console.log=()=>{}; window.__info=info.join(', '); document.title=window.__info; console.warn(window.__info); return sheet(${4:-2})"
