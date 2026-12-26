#!/bin/bash
# closeups.sh outprefix : each cat, walking and upright, in the real world
S=$1; D=$(dirname $0)
C="game.start();const P=game.player,V=P.P.constructor;const close=(dx,dy,dz,ty,f=30)=>{const c=game.camera;c.position.set(P.P.x+dx,P.P.y+dy,P.P.z+dz);c.lookAt(P.P.x,P.P.y+ty,P.P.z);c.fov=f;c.updateProjectionMatrix();snap()};game.G.cp=1;game.toCheckpoint();run(1.5,{y:-1});"
for k in ${2:-pamuk boncuk duman zeytin}; do
 timeout 110 node $D/play.cjs "q=high&cat=$k" $S-$k.jpg 480x480 "$C close(.75,.32,-1.2,.16);run(.02,{standHit:true});run(1.1);close(-.8,.35,-1.7,.27,24);return sheet(2)" 2>&1 | grep -v parallel &
done; wait
