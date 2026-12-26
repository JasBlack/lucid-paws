#!/bin/bash
# draw calls and triangles at every hop, with and without the cat: domes-perf.sh <level> [quality]
cd "$(dirname "$0")/../.."; export NODE_PATH=${NODE_PATH:-/opt/node22/lib/node_modules}
timeout ${T:-170} nice -n 5 node tools/dev/play.cjs "q=${2:-med}&level=$1&cat=boncuk&nointro" /dev/null 160x90 "
const W=game.world,P=game.player,I=game.renderer.info;I.autoReset=false;game.start();run(.05);const out=[];let pk=[0,0],pc=[0,0];const m=()=>{I.reset();game.draw();return [I.render.calls,I.render.triangles/1000|0]};
W.course.hops.forEach((h,i)=>{if(i%(${3:-2}))return;const b=h.b||h.a;let p=h.a.clone();const mv=h.ma&&W.movers.find(x=>x.name===h.ma);if(mv&&mv.object){mv.object.updateMatrixWorld();p.applyMatrix4(mv.object.matrixWorld)}P.spawn(p,Math.atan2(-(b.x-h.a.x),-(b.z-h.a.z)));game.cam.yaw=P.yaw;game.cam.first=true;for(let j=0;j<2;j++)W.update(.05,j*.05,{cat:P.P,vel:P.v,trip:0,camera:game.camera});run(.04);const A=m();game.model.group.visible=false;const B=m();game.model.group.visible=true;out.push(h.name+' '+B[0]+'/'+B[1]+'k');for(const k of[0,1]){pk[k]=Math.max(pk[k],B[k]);pc[k]=Math.max(pc[k],A[k])}});
console.warn('peak without cat '+pk[0]+' calls '+pk[1]+'k tris, with cat '+pc[0]+' calls '+pc[1]+'k');console.warn(out.join(' | '));return 'data:image/png;base64,'" 2>&1 | grep "warning\|rror" | sed 's/^warning //'
