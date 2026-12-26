#!/bin/bash
# true pictures from the run: bigred-shots.sh out.jpg "<hop name+offset;...>" [quality] [columns] [size]. The cat is carried along the recorded run for 1.4 s before every picture, so the camera is where a player has it
cd "$(dirname "$0")/../.."; export NODE_PATH=${NODE_PATH:-/opt/node22/lib/node_modules}
timeout ${T:-280} nice -n 5 node tools/dev/play.cjs "q=${3:-med}&level=${L:-bigred}&cat=${CAT:-boncuk}&nointro" "$1" ${5:-960x540} "
const W=game.world,P=game.player,T=(await import('/js/play/tracks/${L:-bigred}.js')).default,b=Uint8Array.from(atob(T.data),c=>c.charCodeAt(0)),I=new Int16Array(b.buffer),V=P.P.constructor,raw=i=>{i=Math.max(0,Math.min(T.n-1,i))*8;return new V(T.o[0]+I[i]/100,T.o[1]+I[i+1]/100,T.o[2]+I[i+2]/100)},at=t=>{const f=t*T.hz,i=Math.floor(f);return raw(i).lerp(raw(i+1),f-i)};game.start();run(.1);let info=[];
for(const k0 of '$2'.split(';')){const m=k0.match(/^(.*?)([+-][\d.]+)?\$/),t1=m[1] in T.marks?T.marks[m[1]]/T.hz+(+m[2]||0):+k0;let t=Math.max(0,t1-1.4),yaw=null;game.G.lives=7;P.spawn(at(t),0);
for(;t<t1;t+=1/60){const p=at(t),q=at(t+.05),z=at(t+1);const y=Math.atan2(-(z.x-p.x),-(z.z-p.z));if(yaw===null){yaw=y;game.cam.first=true}else{let d=y-yaw;d-=Math.round(d/6.2832)*6.2832;yaw+=d*.08}game.cam.yaw=yaw;game.cam.pitch=.23;P.P.copy(p);P.v.copy(q).sub(p).multiplyScalar(20);P.clock=t;game.play.S.peek=0;game.step(1/60)}
P.P.copy(at(t1));game.play.S.peek=0;${EXTRA}W.update(1/60,t1,{cat:P.P,vel:P.v,trip:0,camera:game.camera,clock:t1});snap();game.renderer.info.autoReset=false;game.renderer.info.reset();game.draw();info.push(k0+': '+game.renderer.info.render.calls+' / '+(game.renderer.info.render.triangles/1000|0)+'k');}
console.warn(info.join(' | '));return sheet(${4:-3})" 2>&1 | grep -v parallel
