#!/bin/bash
# J=1 takes them in mid-air. endless-shots.sh <seed> out.png "<regex of hop names>|..." [cols]: the game camera at the take-off of the first hop that matches each name part. ROOT = folder of a copy with the level wired in
HOP=''; [ -n "$J" ] && HOP='run(.42,{y:-1,sprint:true,jump:true,jumpHit:true});'
cd ${ROOT:-$(cd "$(dirname "$0")/../.." && pwd)}; NODE_PATH=/opt/node22/lib/node_modules timeout ${T:-110} nice -n 5 node tools/dev/play.cjs "level=endless&seed=$1&q=${Q:-low}&nointro&$5" "$2" ${S:-640x360} "
const names='$3'.split('|'), P=game.player, C=game.world.course; let info=[]; try{ await game.start?.() }catch(e){} run(.2);
for(const n of names){ const h=C.hops.find(q=>q.name===n)||C.hops.find(q=>q.name.startsWith(n)); if(!h){ info.push('no '+n); continue; } const a=h.a, b=h.b; P.spawn(a.clone().setY(a.y+.02), Math.atan2(-(b.x-a.x),-(b.z-a.z))); game.snapCam?.(); run(${W:-.35}); $HOP snap(); const r=game.renderer.info.render; info.push(h.name+' '+r.calls+'c '+Math.round(r.triangles/1000)+'k'); }
console.log=()=>{}; console.warn(info.join(', ')); return sheet(${4:-2})"
