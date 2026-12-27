#!/bin/bash
# breeds.sh out.jpg [ids] : body and face of each breed in rest pose
S=$1; D=$(dirname $0); L=(${2:-0 1 2 3 4 5 6 7 8 9 10 11}); T=$(mktemp -d)
one(){ timeout 100 node $D/shot.cjs "/tools/dev/cat.html?cats=$1&q=high&fov=26" $T/$1.png 1000x460 "shot([{p:[1.15,.42,-.85],t:[0,.2,.06]},{p:[.20,.36,-.72],t:[0,.312,-.2]}])"; }
for ((i=0;i<${#L[@]};i+=4)); do for k in ${L[@]:i:4}; do one $k & done; wait; done
python3 - $S $T ${L[@]} <<'P'
import sys;from PIL import Image
S,T,L=sys.argv[1],sys.argv[2],sys.argv[3:];n=len(L);im=Image.new('RGB',(2000,460*((n+1)//2)))
for i,k in enumerate(L): im.paste(Image.open(f'{T}/{k}.png').convert('RGB'),((i%2)*1000,i//2*460))
im.save(S,quality=90)
P
