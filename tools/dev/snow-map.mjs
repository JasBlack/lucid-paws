// node tools/dev/snow-map.mjs level out.png : the route from above and from the side
import { makeSim } from './sim.mjs'; import { spawnSync } from 'child_process'; const [, , level = 'snow', out = '/tmp/map.png'] = process.argv; const S = await makeSim(level), C = S.course; const H = C.hops.map(h => ({ n: h.name, k: h.kind, p: (h.path || [h.a, h.b]).map(q => q.toArray()) })); const data = JSON.stringify({ H, cp: C.checkpoints.map(c => c.pos.toArray()), gold: (C.gold || []).map(g => g.toArray()), mv: (C.movers || []).map(m => 0) });
const py = `
import sys,json
from PIL import Image,ImageDraw
d=json.load(sys.stdin); P=[q for h in d['H'] for q in h['p']]
xs=[p[0] for p in P]; ys=[p[1] for p in P]; zs=[p[2] for p in P]; W=1300; k=min(900/(max(xs)-min(xs)+20),1000/(max(zs)-min(zs)+20)); im=Image.new('RGB',(W,1050),'white'); g=ImageDraw.Draw(im)
f=lambda p:((p[0]-min(xs)+10)*k,(p[2]-min(zs)+10)*k)
col={'sled':'blue','run':'black','walk':'gray','slide':'purple','bounce':'orange','drop':'orange','grind':'green','swing':'red'}
s=0; sy=lambda y:1040-(y-min(ys))*400/(max(ys)-min(ys)+1)
tot=sum(sum(((a[0]-b[0])**2+(a[2]-b[2])**2)**.5 for a,b in zip(h['p'],h['p'][1:])) for h in d['H'])
for i,h in enumerate(d['H']):
  c=col.get(h['k'],'brown'); g.line([f(p) for p in h['p']],fill=c,width=3); q=f(h['p'][0]); g.text((q[0]+6,q[1]-5),str(i)+' '+h['n'],fill=c)
  for a,b in zip(h['p'],h['p'][1:]):
    l=((a[0]-b[0])**2+(a[2]-b[2])**2)**.5; g.line([(900+s/tot*390,sy(a[1])),(900+(s+l)/tot*390,sy(b[1]))],fill=c,width=2); s+=l
for p in d['cp']: q=f(p); g.ellipse([q[0]-5,q[1]-5,q[0]+5,q[1]+5],outline='red')
for p in d['gold']: q=f(p); g.ellipse([q[0]-4,q[1]-4,q[0]+4,q[1]+4],fill='gold',outline='black')
g.text((900,620),'x %.0f..%.0f y %.0f..%.0f z %.0f..%.0f'%(min(xs),max(xs),min(ys),max(ys),min(zs),max(zs)),fill='black'); im.save(sys.argv[1])`;
const r = spawnSync('python3', ['-c', py, out], { input: data }); if (r.stderr?.length) console.log(String(r.stderr));
