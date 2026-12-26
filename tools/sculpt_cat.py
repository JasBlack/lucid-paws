#!/usr/bin/env python3
"""Sculpts the cat as an SDF, meshes it, skins it and bakes fur data -> assets/cat.bin
Sculpt space: x right, y up, f forward (metres). Exported as x, y, z=-f."""
import numpy as np, json, sys, os
from skimage.measure import marching_cubes
import fast_simplification
from scipy.spatial import cKDTree
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','assets')
VOX=float(sys.argv[1]) if len(sys.argv)>1 else 0.0011
A=np.array
# ---------- skeleton (x,y,f), right side; L mirrored -----------------
B={} # name:(parent,head)
def b(n,p,h): B[n]=(p,A(h,float))
b('root',None,(0,.222,-.150))
b('spine1','root',(0,.232,-.095)); b('spine2','spine1',(0,.234,-.030)); b('chest','spine2',(0,.232,.035))
b('neck1','chest',(0,.240,.112)); b('neck2','neck1',(0,.270,.155)); b('head','neck2',(0,.306,.196)); b('jaw','head',(0,.300,.236))
NT=10; T0=A((0,.240,-.205)); T1=A((0,.222,-.520))
for i in range(NT):
    t=i/NT; p=T0+(T1-T0)*t; p[1]+= .012*np.sin(t*np.pi)
    b(f'tail{i}','root' if i==0 else f'tail{i-1}',p)
TEND=T1.copy()
for s,sx in (('R',1),('L',-1)):
    m=lambda x,y,f:(sx*x,y,f)
    b('ear'+s,'head',m(.026,.345,.219))
    b('scap'+s,'chest',m(.026,.256,.078)); b('hum'+s,'scap'+s,m(.041,.182,.122)); b('rad'+s,'hum'+s,m(.044,.135,.076)); b('paw'+s,'rad'+s,m(.040,.042,.092)); b('toe'+s,'paw'+s,m(.040,.014,.106))
    b('fem'+s,'root',m(.034,.205,-.152)); b('tib'+s,'fem'+s,m(.045,.127,-.130)); b('met'+s,'tib'+s,m(.041,.074,-.212)); b('ptoe'+s,'met'+s,m(.041,.014,-.184))
names=list(B); idx={n:i for i,n in enumerate(names)}
H=lambda n:B[n][1]
# ---------- SDF grid ----------------------------------------------
lo=A((-.085,-.004,-.545)); hi=A((.085,.405,.312))
n=np.ceil((hi-lo)/VOX).astype(int)+1
gx,gy,gz=[(lo[i]+np.arange(n[i])*VOX).astype(np.float32) for i in range(3)]
D=np.full(n,.05,np.float32)
def box(c0,c1,m):
    a=np.clip(((np.minimum(c0,c1)-m-lo)/VOX).astype(int),0,n-1); e=np.clip(((np.maximum(c0,c1)+m-lo)/VOX).astype(int)+2,1,n)
    s=tuple(slice(a[i],e[i]) for i in range(3))
    return s,np.stack(np.meshgrid(gx[s[0]],gy[s[1]],gz[s[2]],indexing='ij'),-1)
def smin(a,b,k):
    h=np.maximum(k-np.abs(a-b),0)/k; return np.minimum(a,b)-h*h*h*k/6
def smax(a,b,k): return -smin(-a,-b,k)
def put(s,d,k): D[s]=smin(D[s],d.astype(np.float32),k)
def cone(p,q,r1,r2,k=.012,sc=None):
    """tapered capsule; sc=(axis_vec,scale) squashes along axis"""
    p,q=A(p,float),A(q,float); m=max(r1,r2)*1.6+k+.004; s,P=box(p,q,m)
    ba=q-p; t=np.clip(((P-p)@ba)/(ba@ba),0,1); w=P-(p+t[...,None]*ba); r=r1+(r2-r1)*t
    if sc is not None:
        ax=A(sc[0],float); ax/=np.linalg.norm(ax); c=w@ax; w=w+(c*(1/sc[1]-1))[...,None]*ax
    put(s,np.linalg.norm(w,axis=-1)-r,k)
def rotm(pitch=0,yaw=0,roll=0):
    cp,sp,cy,sy,cr,sr=np.cos(pitch),np.sin(pitch),np.cos(yaw),np.sin(yaw),np.cos(roll),np.sin(roll)
    X=A([[1,0,0],[0,cp,sp],[0,-sp,cp]]); Y=A([[cy,0,sy],[0,1,0],[-sy,0,cy]]); Z=A([[cr,-sr,0],[sr,cr,0],[0,0,1]])
    return Y@X@Z # columns = local axes; pitch>0 tilts forward axis up
def ell_d(P,c,r,R=None):
    q=P-A(c); 
    if R is not None: q=q@R
    r=A(r); k0=np.linalg.norm(q/r,axis=-1); k1=np.linalg.norm(q/(r*r),axis=-1)+1e-9
    return k0*(k0-1)/k1
def ell(c,r,k=.012,R=None):
    c=A(c,float); m=max(r)+k+.004; s,P=box(c,c,m); put(s,ell_d(P,c,r,R),k)
def both(fn):
    for sx in (1,-1): fn(sx)
# --- torso
ell((0,.192,.060),(.048,.064,.092),.02,rotm(.12))          # ribcage
ell((0,.184,.108),(.033,.044,.040),.022)                   # sternum/breast
ell((0,.196,-.018),(.048,.058,.088),.026)                   # barrel
ell((0,.201,-.085),(.043,.048,.072),.026)                   # loin/belly
ell((0,.210,-.148),(.043,.050,.060),.03)                   # pelvis
ell((0,.226,-.190),(.026,.026,.028),.02)
cone((0,.244,.075),(0,.246,-.12),.018,.020,.03)            # epaxial muscles
def leg(sx):
    m=lambda x,y,f:(sx*x,y,f)
    # front
    cone(m(.022,.250,.076),m(.038,.186,.114),.020,.026,.02,((1,0,0),.62))   # scapula
    cone(m(.038,.186,.114),m(.043,.140,.080),.0235,.0165,.018)               # upper arm
    cone(m(.0435,.139,.077),m(.041,.090,.086),.0170,.0128,.012)               # forearm
    cone(m(.041,.090,.086),m(.040,.044,.092),.0128,.0105,.010)
    cone(m(.040,.044,.092),m(.040,.019,.101),.0106,.0118,.008)                # carpus->paw
    ell(m(.040,.0125,.108),(.0150,.0104,.0155),.006)
    for j,(dx,df,dy) in enumerate(((-.0098,.114,.0085),(-.0035,.1205,.0092),(.0036,.1205,.0092),(.0098,.114,.0085))):
        ell(m(.040+dx,dy,df),(.0052,.0072,.0088),.0022)
    ell(m(.040,.0045,.104),(.0075,.004,.0065),.002)
    # hind
    cone(m(.026,.212,-.154),m(.041,.140,-.134),.041,.028,.024,((1,0,0),.68))  # thigh
    cone(m(.028,.200,-.187),m(.042,.124,-.166),.025,.012,.022,((1,0,0),.7))   # hamstring
    cone(m(.0440,.131,-.135),m(.042,.093,-.183),.0225,.0135,.014)             # calf
    cone(m(.042,.093,-.183),m(.041,.074,-.211),.0132,.0108,.010)
    cone(m(.041,.0755,-.2135),m(.041,.030,-.192),.0108,.0106,.007)            # metatarsus
    cone(m(.041,.030,-.192),m(.041,.014,-.178),.0106,.0112,.007)
    ell(m(.041,.0115,-.170),(.0150,.0102,.0165),.006)
    for j,(dx,df,dy) in enumerate(((-.0094,-.163,.0080),(-.0034,-.1565,.0086),(.0035,-.1565,.0086),(.0094,-.163,.0080))):
        ell(m(.041+dx,dy,df),(.0056,.0075,.0098),.0024)
    ell(m(.041,.0042,-.174),(.007,.0038,.0065),.002)
both(leg)
# --- neck
cone((0,.222,.105),(0,.272,.160),.046,.040,.03); cone((0,.272,.160),(0,.306,.200),.039,.035,.02)
cone((0,.205,.125),(0,.270,.180),.030,.026,.03)
# --- tail
pts=[H(f'tail{i}') for i in range(NT)]+[TEND]
cone((0,.236,-.180),pts[0],.017,.0115,.02)
for i in range(NT): cone(pts[i],pts[i+1],.0105-.0055*i/NT,.0105-.0055*(i+1)/NT,.01)
# --- head  (skull ~ .068 wide, fur brings it to ~.09)
ell((0,.3215,.218),(.0355,.0315,.0380),.014)               # cranium
ell((0,.3300,.236),(.0250,.0200,.0240),.014)               # forehead
def face(sx):
    m=lambda x,y,f:(sx*x,y,f)
    ell(m(.0225,.3080,.2330),(.0150,.0150,.0190),.012)      # cheekbone
    ell(m(.0170,.2960,.2220),(.0190,.0170,.0225),.014)      # jaw muscle
    ell(m(.0083,.2990,.2705),(.0106,.0086,.0104),.006)      # whisker pad
    ell(m(.0135,.3260,.2520),(.0090,.0055,.0085),.008)      # brow
both(face)
cone((0,.3240,.2490),(0,.3085,.2755),.0105,.0058,.010)     # nose bridge
ell((0,.3045,.2700),(.0085,.0070,.0095),.006)
ell((0,.3070,.2795),(.0045,.0032,.0030),.0025)             # nose leather
cone((0,.2940,.2350),(0,.2905,.2640),.0150,.0072,.012)     # lower jaw/chin
# --- eyes: lids are a shell round the eyeball with an almond opening
EYE=A((.0172,.3130,.2478)); ER=.0104; EW=.0098
def eyeframe(sx):
    fw=A((sx*.36,.055,1.)); fw/=np.linalg.norm(fw); rt=np.cross((0,1,0),fw); rt/=np.linalg.norm(rt); up=np.cross(fw,rt)
    a=sx*.20; r2=rt*np.cos(a)+up*np.sin(a); u2=-rt*np.sin(a)+up*np.cos(a)
    return r2,u2,fw   # r2 -> +x, outer corner raised
def eye(sx):
    c=EYE*A((sx,1,1)); r2,u2,fw=eyeframe(sx); s,P=box(c,c,.024)
    q=P-c; dist=np.linalg.norm(q,axis=-1)
    D[s]=smin(D[s],(dist-(ER+.0017)).astype(np.float32),.007)
    u=(q@r2)*sx; v=q@u2; w=q@fw
    U=np.clip(u/EW,-1,1); top=.0074*(1-np.abs(U)**2.3)**.8; bot=.0060*(1-np.abs(U)**2.0)**.85
    op=np.maximum(np.maximum(v-top,-v-bot),np.abs(u)-EW)*.8; op=np.where(w<.0,np.maximum(op,-w),op)
    D[s]=smax(D[s],(-op).astype(np.float32),.0012)
    D[s]=np.where((w>-.001)&(dist<ER+.0004),np.maximum(D[s],(ER-.0002-dist).astype(np.float32)),D[s])
both(eye)
# --- mouth and nostril grooves
def carve(p,q,r,k=.0015):
    p,q=A(p,float),A(q,float); s,P=box(p,q,.006); ba=q-p; t=np.clip(((P-p)@ba)/(ba@ba),0,1)
    D[s]=smax(D[s],(r-np.linalg.norm(P-(p+t[...,None]*ba),axis=-1)).astype(np.float32),k)
carve((0,.3035,.2822),(0,.2965,.2812),.0008)
both(lambda sx:(carve((0,.2962,.2805),(sx*.0060,.2930,.2765),.0006),carve((sx*.0060,.2930,.2765),(sx*.0135,.2945,.2650),.0005),carve((sx*.0028,.3066,.2828),(sx*.0042,.3072,.2805),.0007)))
# --- ears
EARD={}
def ear(sx):
    base=A((sx*.0245,.3400,.2190)); tip=A((sx*.0385,.3820,.2145)); ax=tip-base; L=np.linalg.norm(ax); ax/=L
    fc=A((sx*.42,0,1.)); fc-=ax*(fc@ax); fc/=np.linalg.norm(fc); sd=np.cross(ax,fc)
    s,P=box(base,tip,.026); q=P-base; h=q@ax; u=q@sd; w=q@fc; t=np.clip(h/L,-.15,1)
    wid=.0182*np.maximum(1-t,0)**.72*(1+.25*t)+.0012; dep=.0125*np.maximum(1-t,0)**.8+.0012
    e=lambda u,w,a,b:(np.sqrt((u/a)**2+(w/b)**2)-1)*np.minimum(a,b)
    outer=np.maximum(e(u,w,wid,dep),np.maximum(h-L,-h-.008))
    inner=np.maximum(e(u,w-.0052,wid-.0011,dep),-(h-.003))
    # open the front
    d=np.maximum(outer,-np.minimum(inner,99)); d=np.maximum(d,(w-.0045*(1-t)-.0005))
    # Henry's pocket side fold
    D[s]=smin(D[s],(d*.85).astype(np.float32),.005)
    EARD[sx]=(base,ax,L,fc,sd)
both(ear)
D[:,gy<.0008,:]=np.maximum(D[:,gy<.0008,:],.0005)
# ---------- mesh ---------------------------------------------------
v,f,_,_=marching_cubes(D,0,spacing=(VOX,)*3); v=v+lo
# keep largest component
import scipy.sparse as sp, scipy.sparse.csgraph as cg
def comp(v,f):
    N=len(v); g=sp.coo_matrix((np.ones(len(f)*2),(np.r_[f[:,0],f[:,1]],np.r_[f[:,1],f[:,2]])),(N,N)); c,l=cg.connected_components(g,False)
    k=np.argmax(np.bincount(l)); keep=l==k; m=np.cumsum(keep)-1; return v[keep],m[f[keep[f[:,0]]]]
v,f=comp(v,f); print('mc',len(v),len(f))
def sdf(P,grid=D):
    g=(P-lo)/VOX; from scipy.ndimage import map_coordinates
    return map_coordinates(grid,g.T,order=1,mode='nearest')
def sdfn(P):
    e=VOX*1.2; g=np.stack([sdf(P+e*np.eye(3)[i])-sdf(P-e*np.eye(3)[i]) for i in range(3)],-1); return g/(np.linalg.norm(g,axis=1,keepdims=True)+1e-9)
def smooth(x,t):
    return t[np.clip(x,0,1)] if 0 else None
def seg(P,p,q):
    ba=q-p; t=np.clip(((P-p)@ba)/(ba@ba+1e-12),0,1); return np.linalg.norm(P-(p+t[:,None]*ba),axis=1),t
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def build(target):
    V,F=fast_simplification.simplify(v.astype(np.float32),f.astype(np.int32),target_reduction=1-target/len(f),agg=3)
    V=V.astype(float); V,F=comp(V,F); N=sdfn(V); nV=len(V)
    # ---- skin weights: distance to bone capsules
    kids={n:[c for c in names if B[c][0]==n] for n in names}
    segs={}
    for nme in names:
        h=H(nme); 
        if nme=='root': ends=[H('spine1'),H('tail0')]
        elif nme=='chest': ends=[H('neck1'),A((0,.185,.10))]
        elif nme=='head': ends=[A((0,.312,.262))]
        elif nme=='jaw': ends=[A((0,.2895,.268))]
        elif nme.startswith('ear'): sx=1 if nme[-1]=='R' else -1; ends=[A((sx*.0385,.3820,.2145))]
        elif nme=='tail9': ends=[TEND]
        elif nme.startswith('toe'): ends=[h+A((0,-.004,.016))]
        elif nme.startswith('ptoe'): ends=[h+A((0,-.004,.024))]
        else: ends=[H(kids[nme][0])]
        segs[nme]=[(h,e) for e in ends]
    rad=dict(root=.042,spine1=.044,spine2=.049,chest=.052,neck1=.040,neck2=.034,head=.036,jaw=.006,scap=.022,hum=.019,rad=.012,paw=.010,toe=.010,fem=.027,tib=.013,met=.008,ptoe=.010,ear=.006)
    W=np.zeros((nV,len(names)))
    for i,nme in enumerate(names):
        r=rad.get(nme) or rad.get(nme[:-1]) or .0085
        W[:,i]=np.min([seg(V,p,q)[0] for p,q in segs[nme]],0)-r
        side=nme[-1]
        if side in 'RL' and nme[:-1] in rad:
            W[:,i]+=np.maximum(0,-V[:,0]*(1 if side=='R' else -1)-.002)*4
            if nme[:-1] in ('tib','met','ptoe','rad','paw','toe'): W[:,i]+=np.maximum(0,W[:,i]-.003)*5
            if nme[:-1] in ('fem','hum'): W[:,i]+=np.maximum(0,.030-np.abs(V[:,0]))*np.where(V[:,1]>.13,1.6,0)
    sharp=np.full(nV,.0085); dm=W.min(1,keepdims=True); W=np.exp(-(W-dm)/sharp[:,None])
    # head region belongs rigidly to the head (except ears/jaw)
    hs=ss(.200,.222,V[:,2]+.45*(V[:,1]-.300)); hm=(V[:,2]>.15)&(V[:,1]>.25)
    keepears=[idx['earR'],idx['earL'],idx['jaw']]
    W/=W.sum(1,keepdims=True); hw=np.where(hm,hs,0)[:,None]; W=W*(1-hw); W[:,idx['head']]+=hw[:,0]
    earm=np.zeros(nV)
    for sx,s in ((1,'R'),(-1,'L')):
        base,ax,L,fc,sd=EARD[sx]; h=(V-base)@ax; u=np.abs((V-base)@sd); w=(V-base)@fc
        e=ss(.004,.016,h)*(np.sign(V[:,0])==sx)*(V[:,1]>.335); W*=(1-e)[:,None]; W[:,idx['ear'+s]]+=e; earm=np.maximum(earm,e)
    jw=ss(.2965,.2925,V[:,1])*ss(.246,.262,V[:,2]); W*=(1-jw)[:,None]; W[:,idx['jaw']]+=jw
    # laplacian smoothing off the head
    E=np.r_[F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]; G=sp.coo_matrix((np.ones(len(E)*2),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),(nV,nV)).tocsr(); G.data[:]=1
    G=sp.diags(1/np.maximum(A(G.sum(1)).ravel(),1))@G; hk=(1-np.maximum(hw[:,0],0))[:,None]
    for _ in range(14): W=W*(1-hk*.6)+(G@W)*(hk*.6)
    o=np.argsort(-W,1)[:,:4]; w4=np.take_along_axis(W,o,1); w4/=w4.sum(1,keepdims=True)
    # ---- fur length (m) and comb direction
    X,Y,Z=V.T; ax_=np.abs(X); head=np.maximum(hw[:,0],earm)
    d2={n_:np.min([seg(V,p,q)[0] for p,q in segs[n_]],0) for n_ in names}
    low=lambda ns:np.min([d2[a+s] for a in ns for s in 'RL'],0)
    fl=np.full(nV,.0092)
    fl+=.0045*ss(.19,.150,Y)*(Z>-.2)*(Z<.13)*(ax_<.034)*ss(.022,.034,low(['rad','tib'])+0)      # belly
    fl+=.0045*ss(.10,.15,Z)*ss(.262,.215,Y)*(1-head)                                      # chest ruff
    fl+=.0040*ss(.13,.17,Z)*ss(.30,.25,Y)*(1-ss(.225,.24,Z))
    lf=ss(.150,.115,Y); isleg=ss(.030,.016,low(['rad','paw','toe','tib','met','ptoe']))
    fl=fl*(1-lf*isleg)+ (.0048+.0022*(Z<-.05))*(lf*isleg); pw=ss(.055,.022,Y); fl=fl*(1-pw)+.0026*pw
    tailw=W[:,[idx[f'tail{i}'] for i in range(NT)]].sum(1); fl=fl*(1-tailw)+.0095*tailw
    # head: long on the cheeks, very short towards the muzzle
    nose=A((0,.3055,.281)); dn=np.linalg.norm(V-nose,axis=1); hf=.0010+.0075*ss(.016,.075,dn)
    chk=ss(.022,.036,ax_)*ss(.325,.300,Y)*ss(.255,.225,Z); hf+=.0055*chk; hf-=.0028*ss(.325,.345,Y)
    hf=np.maximum(hf,.0009); fl=fl*(1-head)+hf*head; 
    inner=np.zeros(nV)
    for sx in (1,-1):
        base,ax,L,fc,sd=EARD[sx]; q=V-base; inn=(N@fc>.15)&(q@ax>.004)&(np.sign(X)==sx)&(earm>.05); inner=np.maximum(inner,inn*ss(.004,.012,q@ax))
    fl=fl*(1-earm)+.0022*earm; 
    eyed=np.full(nV,9.)
    lid=np.zeros(nV)
    for sx in (1,-1):
        c=EYE*A((sx,1,1)); r2,u2,fw=eyeframe(sx); q=V-c; dist=np.linalg.norm(q,axis=1); u=(q@r2)*sx; vv=q@u2; w=q@fw
        U=np.clip(u/EW,-1,1); top=.0074*(1-np.abs(U)**2.3)**.8; bot=.0060*(1-np.abs(U)**2.0)**.85
        op=np.maximum(np.maximum(vv-top,-vv-bot),np.abs(u)-EW); op=np.where((w>0)&(dist<.022),op,9.); eyed=np.minimum(eyed,op)
        # tear line at inner corner
    lid=ss(.0017,.0004,eyed); fl*=ss(.0010,.0060,eyed)*.9+.1; fl=np.where(eyed<.0012,0,fl)
    nl=np.sqrt((X/.0056)**2+((Y-.3068)/.0040)**2+((Z-.2815)/.0062)**2); nosem=ss(1.10,.90,nl)*(Z>.274); fl*=1-nosem
    # mouth line darkening
    ml=np.full(nV,9.)
    for sx in (1,-1):
        for p,q in (((0,.2962,.2805),(sx*.0060,.2930,.2765)),((sx*.0060,.2930,.2765),(sx*.0135,.2945,.2650)),((0,.3035,.2822),(0,.2965,.2812))): ml=np.minimum(ml,seg(V,A(p),A(q))[0])
    mouth=ss(.0024,.0010,ml)*head; fl*=1-.8*mouth
    pads=(ss(.0052,.0030,Y)*(N[:,1]<-.35)); fl*=1-pads
    # comb
    nsub=lambda d:d/(np.linalg.norm(d,axis=1,keepdims=True)+1e-9)
    C=np.tile(A((0,-.22,-1.)),(nV,1)); 
    down=np.tile(A((0,-1.,-.12)),(nV,1)); C=C*(1-(lf*isleg)[:,None])+down*(lf*isleg)[:,None]
    ch=ss(.09,.15,Z)*ss(.265,.20,Y); C=C*(1-ch[:,None])+A((0,-1.,-.15))*ch[:,None]
    pp=pw[:,None]*isleg[:,None]; C=C*(1-pp)+A((0,-.3,.8))*pp
    HD=nsub(V-A((0,.3055,.290))); HD[:,1]*=.9; C=C*(1-head[:,None])+HD*head[:,None]
    er=np.zeros((nV,3)); 
    for sx in (1,-1): er+=(np.sign(X)==sx)[:,None]*EARD[sx][1]
    C=C*(1-earm[:,None])+er*earm[:,None]; C[:]=C-(np.sum(C*N,1)[:,None])*N; C=nsub(C)
    for _ in range(4): C=nsub(C+G@C); C-=np.sum(C*N,1)[:,None]*N
    C=nsub(C)
    # ---- AO from the SDF
    ao=np.zeros(nV)
    for h in (.006,.014,.028,.05): ao+=np.clip((h-np.minimum(sdf(V+N*h),h))/h,0,1)*.25
    ao=1-np.clip(ao*1.15,0,1)
    tailT=np.clip((-.205-Z)/.315,0,1)*tailw
    F=F[:,::-1] if np.mean(np.einsum('ij,ij->i',np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]),N[F[:,0]]))>0 else F
    # z=-f mirrors handedness: outward faces need reversed order in export space
    q=lambda a:np.clip(np.round(a*255),0,255).astype(np.uint8); sn=lambda a:np.clip(np.round(a*127),-127,127).astype(np.int8)
    M=A((1,1,-1.))
    wq=np.floor(w4*255).astype(int); wq[:,0]+=255-wq.sum(1); wq=wq.astype(np.uint8)
    return dict(pos=(V*M).astype(np.float32),nrm=sn(np.c_[N*M,np.zeros(nV)]),comb=sn(np.c_[C*M,np.zeros(nV)]),
      si=o.astype(np.uint8),sw=wq,fur=q(np.c_[fl/.016,ao,np.maximum(lid,mouth*.75),np.maximum(nosem,np.maximum(pads,inner*.55))]),
      reg=q(np.c_[tailT,head,earm,inner]),idx=F.astype(np.uint32)),len(V),len(F)
os.makedirs(OUT,exist_ok=True)
meta=dict(bones=[dict(name=nme,parent=(idx[B[nme][0]] if B[nme][0] else -1),pos=[float(H(nme)[0]),float(H(nme)[1]),float(-H(nme)[2])]) for nme in names],
  eye=dict(pos=[float(EYE[0]),float(EYE[1]),float(-EYE[2])],r=ER,dir=[.36,.055,-1.]),tailEnd=[0,float(TEND[1]),float(-TEND[2])],furMax=.016,lods=[])
blob=b''
for tgt in ([46000,15000]):
    d,nv,nf=build(tgt); L=dict(nv=nv,nf=nf,at={})
    for k,a in d.items():
        a=np.ascontiguousarray(a); 
        while len(blob)%4: blob+=b'\0'
        L['at'][k]=dict(off=len(blob),n=int(a.size),t=a.dtype.name,w=1 if k=='idx' else a.shape[1]); blob+=a.tobytes()
    meta['lods'].append(L); print('lod',nv,nf)
open(f'{OUT}/cat.bin','wb').write(blob); json.dump(meta,open(f'{OUT}/cat.json','w')); print(len(blob)/1e6,'MB')

# the page loads the mesh as script data, so it also works where .bin files are only offered as downloads
import base64 as _b, os as _o
_a = _o.path.join(_o.path.dirname(_o.path.abspath(__file__)), '..', 'assets')
open(_o.path.join(_a, 'cat-data.js'), 'w').write('// cat mesh from tools/sculpt_cat.py, base64 of assets/cat.bin\nexport default "' + _b.b64encode(open(_o.path.join(_a, 'cat.bin'), 'rb').read()).decode() + '";\n')
