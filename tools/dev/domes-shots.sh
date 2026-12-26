#!/bin/bash
# pictures from the game camera: domes-shots.sh <level> out.jpg "<track seconds or hop names, comma separated>" [quality] [columns] [size]
# the cat is put on the recorded run at that moment, so this is what a player sees there
cd "$(dirname "$0")/../.."; export NODE_PATH=${NODE_PATH:-/opt/node22/lib/node_modules}
timeout ${T:-150} nice -n 5 node tools/dev/play.cjs "q=${4:-med}&level=$1&cat=${CAT:-boncuk}&nointro" "$2" ${6:-640x360} "
const W=game.world,P=game.player,T=(await import('/js/play/tracks/$1.js')).default,b=Uint8Array.from(atob(T.data),c=>c.charCodeAt(0)),I=new Int16Array(b.buffer),V=P.P.constructor,at=t=>{const i=Math.max(0,Math.min(T.n-1,Math.round(t*T.hz)))*8;return new V(T.o[0]+I[i]/100,T.o[1]+I[i+1]/100,T.o[2]+I[i+2]/100)};game.start();run(.2);const keys='$3'.split(';');let info=[];
for(const k0 of keys){const [k,dt]=k0.split('+');let t=k in T.marks?T.marks[k]/T.hz+(+dt||0):+k0;const p=at(t),q=at(t+1.1),yaw=Math.atan2(-(q.x-p.x),-(q.z-p.z));game.G.lives=7;P.spawn(p,yaw);P.clock=t;const sp=Math.min(7,Math.hypot(q.x-p.x,q.z-p.z)*2);game.cam.yaw=yaw;game.cam.pitch=.23;game.cam.first=true;P.v.set(-Math.sin(yaw)*sp,0,-Math.cos(yaw)*sp);P.speed=sp;for(let j=0;j<3;j++)W.update(.05,t+j*.05,{cat:P.P,vel:P.v,trip:0,camera:game.camera,clock:t});run(.12,{sprint:1,y:1});${EXTRA}snap();game.renderer.info.autoReset=false;game.renderer.info.reset();game.draw();info.push(k0+': '+game.renderer.info.render.calls+' calls '+(game.renderer.info.render.triangles/1000|0)+'k');}
console.warn(info.join(' | '));return sheet(${5:-3})" 2>&1 | grep -v parallel
