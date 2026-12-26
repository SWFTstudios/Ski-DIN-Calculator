"""Tailors the riders' clothes. Each garment starts as a loose shell round a mannequin, is draped with a cloth simulation
standing up and again in a deep crouch, and is saved with both shapes so the game can fold it as the knees and elbows bend.
Axes as in rider.js: +x rider's left, +y up, +z the way the chest faces. Units are body heights, hips at the origin."""
import bpy, sys, math, json, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from skimage.measure import marching_cubes
from scipy.ndimage import map_coordinates
M = 1.75  # metres per body height, for the simulation
SPLAY, ARM = .2, .85
TH, SHN, TOR, UP, FO, HIPW, SH = .235, .245, .3, .175, .145, .052, .112
SPINE = [0, .12, .38, .62]
BN = ['pelvis','chest','thighL','thighR','shinL','shinR','upperL','upperR','foreL','foreR','belly','ribs','head']
clamp = lambda x,a=0.,b=1.: np.clip(x,a,b)
def ease(a,b,x): t=clamp((x-a)/(b-a)); return t*t*(3-2*t)
mix = lambda a,b,t: a+(b-a)*t
def smin(a,b,k): h=np.maximum(k-np.abs(a-b),0)/k; return np.minimum(a,b)-h*h*k/4
def smax(a,b,k): return -smin(-a,-b,k)
class Limb:
    def __init__(s,x,y,a,l): s.x,s.y,s.dx,s.dy,s.l=x,y,math.sin(a),-math.cos(a),l
    def end(s): return s.x+s.dx*s.l, s.y+s.dy*s.l
    def on(s,x,y): return ((x-s.x)*s.dx+(y-s.y)*s.dy)/s.l
thigh=Limb(HIPW,0,SPLAY,TH); shin=Limb(*thigh.end(),SPLAY,SHN); upper=Limb(SH,TOR*.88,ARM,UP); fore=Limb(*upper.end(),ARM,FO)
def cone(b,x,y,z,r,ox=0,oz=0):
    t=clamp(b.on(x,y),r[0][0],r[-1][0]); q=np.interp(t,[a for a,_ in r],[c for _,c in r])
    return np.sqrt((x-b.x-b.dx*b.l*t-ox)**2+(y-b.y-b.dy*b.l*t)**2+(z-oz)**2)-q
def egg(x,y,z,c,r):
    l=np.sqrt(((x-c[0])/r[0])**2+((y-c[1])/r[1])**2+((z-c[2])/r[2])**2); return (l-1)*min(r)*np.where(l>1,1,.9)

# ---------- the mannequin under the clothes ----------
def body_low(x0,y,z):
    x=np.abs(x0); d=egg(x,y,z,(0,.02,-.004),(.088,.08,.062)); d=smin(d,egg(x,y,z,(.04,-.03,-.034),(.05,.055,.048)),.04)
    d=smin(d,cone(thigh,x,y,z,[(0,.05),(.4,.047),(1,.035)]),.03)
    return smin(d,cone(shin,x,y,z,[(0,.035),(.3,.037),(.62,.034),(.8,.042),(1.12,.044)],0,-.002),.015)  # the boot fills the cuff
def body_top(x0,y,z):
    x=np.abs(x0); d=egg(x,y,z,(0,.07,0),(.084,.12,.06)); d=smin(d,egg(x,y,z,(0,.19,0),(.096,.1,.068)),.05)
    d=smin(d,egg(x,y,z,(.075,.262,-.006),(.05,.03,.036)),.04); d=smin(d,egg(x,y,z,(0,-.02,0),(.09,.06,.064)),.04)
    d=smin(d,cone(upper,x,y,z,[(0,.034),(.4,.031),(1,.025)]),.025)
    d=smin(d,cone(fore,x,y,z,[(0,.025),(.3,.026),(1,.019),(1.3,.02)]),.01)
    return smin(d,egg(x,y,z,(0,.315,.002),(.04,.05,.042)),.02)
HEAD=(0,TOR+.092,0)
def helmet(x,y,z): return smin(egg(x,y,z,(0,HEAD[1],-.003),(.0725,.074,.081)),egg(x,y,z,(0,HEAD[1]-.045,.012),(.055,.055,.06)),.02)

# ---------- the patterns ----------
# `pad` is how firmly the filling holds the cut shape. Without them cloth hangs like a wet sheet.
PANTS={ # thigh, knee, shin, cuff radius; how far past the ankle; extra cloth
 'baggy': dict(r=(.074,.069,.068,.064),long=1.19,seat=.03,slack=(.006,.05),draw=.84,bend=2e-6,iron=6,pad=.02),
 'wide':  dict(r=(.082,.08,.082,.084),long=1.23,seat=.045,slack=(.006,.035),draw=.97,bend=2e-6,iron=8,pad=.02)}
TOPS={ # chest and hem: half width and half depth. sleeve: radius at the shoulder, elbow, forearm and cuff
 'shell': dict(hem=-.112,chest=(.128,.093),skirt=(.149,.114),sleeve=(.053,.05,.047,.038),slack=(.006,.016),hood=True,neck='hood',zip=True,draw=.9,cuff=.88,bend=6e-7,iron=9,pad=.02),
 'jacket':dict(hem=-.1,chest=(.13,.094),skirt=(.149,.114),sleeve=(.053,.05,.047,.038),slack=(.006,.016),hood=False,neck='collar',bag=True,zip=True,draw=.86,cuff=.86,bend=6e-7,iron=9,pad=.02),
 'hoodie':dict(hem=-.085,chest=(.127,.09),skirt=(.146,.112),sleeve=(.051,.048,.046,.036),slack=(.008,.022),hood=False,neck='cowl',draw=.74,cuff=.82,bend=9e-7,iron=9,pad=.018),
 'puffer':dict(hem=-.07,chest=(.134,.1),skirt=(.15,.118),sleeve=(.057,.055,.052,.039),slack=(.0,.01),hood=False,neck='collar',zip=True,draw=.8,cuff=.82,bend=1e-6,iron=12,pad=.05,tall=1.12,thick=1.25),
 'shirt': dict(hem=-.1,chest=(.127,.09),skirt=(.152,.116),sleeve=(.049,.046,.044,.037),slack=(.008,.02),hood=False,neck='leaf',draw=1.,cuff=.88,bend=1.2e-6,iron=6,pad=.012),
 'tee':   dict(hem=-.095,chest=(.122,.086),skirt=(.151,.115),sleeve=(.05,.052,.05,.05),slack=(.008,.02),hood=False,neck='crew',ends=.62,draw=1.,cuff=1.,bend=2e-6,iron=5,pad=.008)}
# A hood that is down: a soft roll crossing at the throat and rising round the back of the neck, with the bag hanging behind it.
RX,RZ,RC=.068,.066,-.008
def ring(x,z,P):
    a=np.arctan2(x/RX,(z-RC)/RZ); b=(1-np.cos(a))/2; e=ease(.02,.8,b)
    out=(x-np.sin(a)*RX)*np.sin(a)+(z-RC-np.cos(a)*RZ)*np.cos(a); return b,out,mix(TOR-.012,TOR+.04,e),mix(.0125,.0185,e)
def cowl(x,y,z,P):
    b,out,cy,r=ring(x,z,P); roll=np.sqrt((out/r)**2+((y-cy)/(r*1.3))**2); roll=(roll-1)*r
    under=np.maximum(np.maximum(np.abs(out)-r*.75,y-cy),TOR-.045-y)
    return smin(smin(roll,under,.012),bag(x,y,z),.022)
def bag(x,y,z): # the hood lying down the back: broad where it joins the neck, narrowing to a soft point
    return smin(egg(x,y,z,(0,TOR+.012,-.074),(.074,.03,.03)),egg(x,y,z,(0,TOR-.034,-.094),(.056,.046,.022)),.035)
# A stand-up collar, zipped to the chin: a padded tube leaning a little forward, higher at the back.
def stand(x,y,z,P):
    k=P.get('thick',1.); c=.004+(y-TOR)*.22; r=np.hypot(x/.063,(z-c)/.066); out=(r-1)*.064; top=TOR+mix(.05,.036,ease(-.03,.06,z))*P.get('tall',1.); t=.0095*k
    q=np.stack([np.maximum(np.abs(out)-t*.35,0),np.maximum(y-top+t,0)]); return np.maximum(np.hypot(q[0],q[1])-t*.65,TOR-.05-y),out,top
def crew(x,y,z): # the ribbed ring of a tee
    r=np.hypot(x/.062,(z-.004)/.058); out=(r-1)*.06; cy=TOR-.004-ease(-.03,.06,z)*.022; return np.hypot(out,(y-cy)*.7)-.0095
def leaf(x,y,z,P): # a shirt collar: a low stand with the fall folded over it, open in a V at the throat
    r=np.hypot(x/.06,(z-.002)/.06); out=(r-1)*.06; top=TOR+.03-ease(-.03,.06,z)*.022; fall=np.abs(out-.004-(top-y)*.42)-.0075
    return smax(np.maximum(fall,y-top),TOR-.012-ease(0,.06,z)*.03-y,.006)
def neck_field(x,y,z,P):
    if P['neck']=='cowl': return cowl(x,y,z,P)
    if P['neck']=='crew': return crew(x,y,z)
    if P['neck']=='leaf': return leaf(x,y,z,P)
    d=stand(x,y,z,P)[0]; return smin(d,bag(x,y+.006,z),.006) if P.get('bag') else d
def inside(v,P):
    x,y,z=np.abs(v[:,0]),v[:,1],v[:,2]
    if P['neck']=='cowl': b,out,cy,r=ring(x,z,P); return (out<-r*.35)&(y<cy+r*.4)&(y>TOR-.075)&(np.hypot(x/RX,(z-RC)/RZ)<.95)
    if P['neck']=='crew': return (np.hypot(x/.062,(z-.004)/.058)<.9)&(y>TOR-.09)
    if P['neck']=='leaf': return (np.hypot(x/.06,(z-.002)/.06)<1.0)&(y<TOR+.03-ease(-.03,.06,z)*.022-.005)&(y>TOR-.09)|((x<(y-TOR+.05)*.4)&(z>.02)&(y>TOR-.05))
    _,out,top=stand(x,y,z,P); return (out<-.002)&(y<top-.012)&(y>TOR-.09)
def pants_field(P):
    a,b,c,e=P['r']
    def f(x0,y,z):
        x=np.abs(x0); d=egg(x,y,z,(0,.02,-.004),(.093,.1,.069)); d=smin(d,egg(x,y,z,(.043,-.036,-.03),(.058,.06,.056)),.04)
        d=smin(d,egg(x,y,z,(.012,-.05-P['seat']*.7,-.004),(.045,.05,.066)),.04)
        leg=cone(thigh,x,y,z,[(0,a*.8),(.3,a*.9),(.6,a),(1,b)],.004,0); leg=smin(leg,cone(shin,x,y,z,[(0,b),(.35,c),(.8,e),(1.3,e)],.004,-.004),.015)
        # the legs are two tubes, never a skirt: keep them from joining past the crotch
        gap=ease(-.07-P['seat'],-.13-P['seat'],y)*.006
        return smin(d,np.maximum(leg,-(x-gap)),.02)
    return f
def tube(x,z,w,d,n=2.5): # a rounded box from above: how far outside it a point is
    l=(np.abs(x/w)**n+np.abs(z/d)**n)**(1/n); return (l-1)*np.minimum(w,d)
def top_field(P):
    a,b,c,e=P['sleeve']; (cw,cd),(hw,hd)=P['chest'],P['skirt']
    def f(x0,y,z):
        x=np.abs(x0); t=ease(.16,P['hem'],y); up=ease(.17,.29,y)
        # the body is cut like a real one: front and back panels, a sloped shoulder, a little shape at the waist
        waist=np.exp(-((y-.03)/.05)**2)*.004; w=mix(cw,hw,t)-waist-up*.012; d_=mix(cd,hd,t)-waist-up*.028; d=tube(x,z+.004-up*.004,w,d_)
        roof=(y-(.31-np.clip(x-.05,0,1)*.2-np.abs(z)*.16)); d=smax(d,roof,.03); d=smax(d,P['hem']-.05-y,.01)
        arm=cone(upper,x,y,z,[(0,a),(.4,a*.99),(1,b)],0,-.002); arm=smin(arm,cone(fore,x,y,z,[(0,b),(.4,c),(.86,e*1.15),(1.2,e*.98)]),.015); d=smin(d,arm,.022)
        d=smin(d,egg(x,y,z,(0,.285,-.004),(.07,.034,.058)),.03)
        if P['hood']:
            h=egg(x,y,z,(0,HEAD[1]+.004,-.008),(.084,.087,.096)); h=smin(h,egg(x,y,z,(0,HEAD[1]+.012,-.04),(.06,.074,.084)),.03); h=smin(h,egg(x,y,z,(0,HEAD[1]+.058,.045),(.058,.022,.05)),.02)
            h=smin(h,egg(x,y,z,(0,TOR+.02,.006),(.078,.06,.078)),.03); d=smin(d,h,.026)
        else: d=smin(d,neck_field(x,y,z,P),.012)
        return d
    return f
def keep_pants(P,v): x,y,z=np.abs(v[:,0]),v[:,1],v[:,2]; return (y<.062)&~((shin.on(x,y)>P['long'])&(y<-.3))
def keep_top(P,v):
    x,y,z=np.abs(v[:,0]),v[:,1],v[:,2]; k=(y>P['hem'])&~((upper.on(x,y)>P['ends'])&(np.abs((x-upper.x)*upper.dy-(y-upper.y)*upper.dx)<.085)&(x>.14)&(y>.02) if 'ends' in P else (fore.on(x,y)>1.0)&(x>.2))
    if P['hood']:
        q=y-(HEAD[1]-.006); return k&~((z>.034)&((x/.071)**2+(q/np.where(q>0,.066,.078))**2<1))   # the face window
    return k&~inside(v,P)

def surface(f,step=.0085,lo=(-.42,-.6,-.17),hi=(.42,.53,.17)):
    g=[np.arange(a,b,step) for a,b in zip(lo,hi)]; X,Y,Z=np.meshgrid(*g,indexing='ij'); D=f(X,Y,Z)
    v,t,_,_=marching_cubes(D,0); return v*step+np.array(lo),t

# ---------- skin weights ----------
def weights(v,kind,P):
    x0,y,z=v.T; ax=np.abs(x0); right=(x0<0).astype(int); top=kind=='top'; n=len(v); W=np.zeros((n,13)); I=np.arange(n)
    t,u,a,q=thigh.on(ax,y),shin.on(ax,y),upper.on(ax,y),fore.on(ax,y)
    off=np.abs((ax-upper.x)*upper.dy-(y-upper.y)*upper.dx)
    hem=P.get('hem',0)
    arm=ease(-.26,.4,a)*ease(.125,.075,off)*ease(SH*.38,SH*1.05,ax) if top else np.zeros(n); elbow=ease(-.26,.26,q)
    if top: leg=.55*ease(.015,-.16,y)
    else: leg=mix(ease(.03,.34,t)*ease(.012,-.05,y),ease(.1,.48,t)*ease(-.045,-.115,y),ease(.01,-.05,z))
    knee=ease(-.18,.18,u); upv=y/TOR; b1=ease(-.02,.26,upv); b2=ease(.24,.52,upv); b3=ease(.48,.76,upv)
    head=ease(TOR-.005,TOR+.075,y)*(ax<.12) if top and P['hood'] else np.zeros(n)
    W[I,6+right]=arm*(1-elbow); W[I,8+right]=arm*elbow; rest=1-arm; W[I,2+right]=rest*leg*(1-knee); W[I,4+right]=rest*leg*knee
    back=rest*(1-leg); W[:,0]=back*(1-b1); W[:,10]=back*b1*(1-b2); W[:,11]=back*b1*b2*(1-b3); W[:,1]=back*b1*b2*b3*(1-head); W[:,12]=back*b1*b2*b3*head
    share=.07 if top else .03; m=W[I,2+right]*.5*(1-ease(0,share,ax)); W[I,2+right]-=m; W[I,3-right]+=m
    o=np.argsort(-W,1)[:,:4]; w=np.take_along_axis(W,o,1); w/=w.sum(1,keepdims=True); return o,w
def full(o,w): W=np.zeros((len(o),13)); np.put_along_axis(W,o,w,1); return W

# ---------- poses ----------
def T(R,p): m=np.eye(4); m[:3,:3]=R; m[:3,3]=p; return m
def rx(a): c,s=math.cos(a),math.sin(a); return np.array([[1,0,0],[0,c,-s],[0,s,c]])
def rz(a): c,s=math.cos(a),math.sin(a); return np.array([[c,-s,0],[s,c,0],[0,0,1]])
def frame(a,b,face):
    by=(a-b)/np.linalg.norm(a-b); bz=face-by*face.dot(by); bz/=np.linalg.norm(bz); return np.stack([np.cross(by,bz),by,bz],1)
def swing(a,b):
    v=np.cross(a,b); c=a@b; K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]); return np.eye(3)+K+K@K/(1+c)
def bind():
    e=thigh.end(); f=upper.end(); B=[None]*13
    for i,s in enumerate([1,-1]):
        B[2+i]=T(rz(s*SPLAY),(s*HIPW,0,0)); B[4+i]=T(rz(s*SPLAY),(s*e[0],e[1],0)); B[6+i]=T(rz(s*ARM),(s*SH,TOR*.88,0)); B[8+i]=T(rz(s*ARM),(s*f[0],f[1],0))
    B[0]=B[1]=np.eye(4); B[10]=T(np.eye(3),(0,SPINE[1]*TOR,0)); B[11]=T(np.eye(3),(0,SPINE[2]*TOR,0)); B[12]=T(np.eye(3),(0,TOR,0)); return np.array(B)
BIND=bind(); IB=np.linalg.inv(BIND)
def pose(lean,hip,knee,out,arm,elbow,aout,k=1.):
    """angles in radians at full strength, blended from the sculpting pose by k"""
    lean*=k; hip*=k; knee*=k; out=mix(SPLAY,out,k); arm*=k; elbow*=k; aout=mix(ARM,aout,k); B=[None]*13; BACK=[(0,0),(10,.4),(11,.72),(1,1)]; p=np.zeros(3); last=None
    for i,(n,s) in enumerate(BACK):
        R=rx(lean*(.62+.62*s))
        if i: p=p+last@np.array([0,(SPINE[i]-SPINE[i-1])*TOR,0])
        B[n]=T(R,p); last=R
    chest=B[1][:3,:3]; B[1]=T(chest,B[1][:3,3]-chest@np.array([0,SPINE[3]*TOR,0])); neck=B[1][:3,3]+chest@np.array([0,TOR,0]); B[12]=T(rx(lean*1.24*.15),neck)
    pel=np.array([1,0,0])
    for i,s in enumerate([1,-1]):
        h=np.array([s*HIPW,0,0]); d=lambda f,o: np.array([s*math.sin(o)*math.cos(f),-math.cos(o)*math.cos(f),math.sin(f)])
        kn=h+TH*d(hip,out); an=kn+SHN*d(hip-knee,out*.6); face=np.array([s*.25,.2,1.])
        B[2+i]=T(frame(h,kn,face),h); B[4+i]=T(frame(kn,an,face),kn)
        sh=(B[1]@np.array([s*SH,TOR*.88,0,1]))[:3]; el=sh+UP*d(arm,aout); wr=el+FO*d(arm+elbow,aout*.5)
        # the arm swings from its cutting pose without twisting, the way rider.js turns it
        d0=chest@np.array([s*math.sin(ARM),-math.cos(ARM),0]); u1=(el-sh)/UP; u2=(wr-el)/FO; A=swing(d0,u1)@chest@rz(s*ARM)
        B[6+i]=T(A,sh); B[8+i]=T(swing(u1,u2)@A,el)
    return np.array(B)@IB
STAND=dict(lean=.16,hip=.3,knee=.42,out=.1,arm=.12,elbow=.4,aout=.24)
DEEP=dict(lean=.85,hip=1.15,knee=1.6,out=.24,arm=.55,elbow=1.15,aout=.42)
def between(a,b,t): return {k:mix(a[k],b[k],t) for k in a}
KEYS=[(0,pose(**STAND,k=0.))]+[(4+3*i,pose(**STAND,k=(i+1)/6)) for i in range(6)]
F1=62; KEYS+=[(F1,KEYS[-1][1])]+[(F1+4*(i+1),pose(**between(STAND,DEEP,(i+1)/8))) for i in range(8)]; F2=F1+32+30
def lbs(v,W,mats): h=np.c_[v,np.ones(len(v))]; return np.einsum('nb,bij,nj->ni',W,mats,h)[:,:3]
def unlbs(v,W,mats): A=np.einsum('nb,bij->nij',W,mats); return np.linalg.solve(A,np.c_[v,np.ones(len(v))][...,None])[:,:3,0]
to_bl=lambda v: np.c_[v[:,0],-v[:,2],v[:,1]]*M
from_bl=lambda v: np.c_[v[:,0],v[:,2],-v[:,1]]/M

# ---------- blender ----------
def obj(name,v,faces):
    m=bpy.data.meshes.new(name); m.from_pydata(to_bl(v).tolist(),[],[list(map(int,f)) for f in faces]); m.update(); o=bpy.data.objects.new(name,m); bpy.context.collection.objects.link(o); return o
def animate(o,v,W):
    o.shape_key_add(name='Basis'); prev=None
    for i,(f,mats) in enumerate(KEYS):
        k=o.shape_key_add(name=f'k{i}',from_mix=False); k.data.foreach_set('co',to_bl(lbs(v,W,mats)).ravel().astype(np.float32)); k.slider_max=1
        if i: k.value=0; k.keyframe_insert('value',frame=KEYS[i-1][0])
        k.value=1; k.keyframe_insert('value',frame=f)
        if i+1<len(KEYS): k.value=0; k.keyframe_insert('value',frame=KEYS[i+1][0])
    ad=o.data.shape_keys.animation_data
    acts=ad.action
    curves=acts.fcurves if hasattr(acts,'fcurves') else [c for l in acts.layers for s in l.strips for b in s.channelbags for c in b.fcurves]
    for c in curves:
        for p in c.keyframe_points: p.interpolation='LINEAR'
def remesh(v,t,target,cut):
    o=obj('tmp',v,t); bpy.context.view_layer.objects.active=o; o.select_set(True)
    bpy.ops.object.quadriflow_remesh(mode='FACES',target_faces=target,use_mesh_symmetry=False,use_preserve_sharp=False,use_preserve_boundary=False,seed=1)
    n=len(o.data.vertices); c=np.empty(n*3); o.data.vertices.foreach_get('co',c); v=from_bl(c.reshape(-1,3)); faces=[tuple(p.vertices) for p in o.data.polygons]; bpy.data.objects.remove(o)
    ok=cut(v); faces=[f for f in faces if all(ok[i] for i in f)]
    # keep the biggest piece
    par=np.arange(len(v))
    def find(i):
        while par[i]!=i: par[i]=par[par[i]]; i=par[i]
        return i
    for f in faces:
        r=find(f[0])
        for i in f[1:]: par[find(i)]=r
    roots=[find(f[0]) for f in faces]; best=max(set(roots),key=roots.count); faces=[f for f,r in zip(faces,roots) if r==best]
    used=sorted({i for f in faces for i in f}); mp={i:n for n,i in enumerate(used)}; return v[used],[tuple(mp[i] for i in f) for f in faces]
def cloth(o,pin,P,layer=None):
    g=o.vertex_groups.new(name='pin')
    for i in np.nonzero(pin>0)[0]: g.add([int(i)],float(pin[i]),'REPLACE')
    m=o.modifiers.new('Cloth','CLOTH'); s=m.settings; s.quality=10; s.mass=.28; s.air_damping=1.2; s.tension_stiffness=25; s.compression_stiffness=22; s.shear_stiffness=8; s.bending_stiffness=P.get('bend',.9)
    s.tension_damping=8; s.compression_damping=8; s.shear_damping=8; s.bending_damping=.6; s.vertex_group_mass='pin'; s.pin_stiffness=1; s.shrink_min=-P['slack']
    c=m.collision_settings; c.collision_quality=4; c.distance_min=.006; c.use_self_collision=True; c.self_distance_min=.006; c.self_friction=6; c.friction=8
    m.point_cache.frame_start=0; m.point_cache.frame_end=F2; return m
def collide(o,thick=.004): m=o.modifiers.new('Collision','COLLISION'); o.collision.thickness_outer=thick; o.collision.cloth_friction=9
def now(o):
    d=bpy.context.evaluated_depsgraph_get(); e=o.evaluated_get(d); c=np.empty(len(e.data.vertices)*3); e.data.vertices.foreach_get('co',c); return from_bl(c.reshape(-1,3))
def normals(v,faces):
    q=np.array([f if len(f)==4 else (*f,f[2]) for f in faces]); n=np.cross(v[q[:,2]]-v[q[:,0]],v[q[:,3]]-v[q[:,1]]); tri=np.array([len(f)==3 for f in faces]); n[tri]=np.cross(v[q[tri,1]]-v[q[tri,0]],v[q[tri,2]]-v[q[tri,0]])
    N=np.zeros_like(v); [np.add.at(N,q[:,i],n) for i in range(4)]; return N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-12)
def shade(v,n,meshes,rays=48,far=.16):
    """how open each point is to the sky, from rays against everything worn"""
    vs,fs=[],[]
    for a,f in meshes: fs+=[tuple(i+sum(map(len,vs)) for i in q) for q in f]; vs.append(a)
    tree=BVHTree.FromPolygons(np.concatenate(vs).tolist(),fs); i=np.arange(rays)+.5; ph=i*2.399963; r=np.sqrt(i/rays); d=np.c_[r*np.cos(ph),r*np.sin(ph),np.sqrt(1-i/rays)]; out=np.empty(len(v))
    for k,(p,m) in enumerate(zip(v,n)):
        t=np.cross(m,(0,1,0) if abs(m[1])<.9 else (1,0,0)); t/=np.linalg.norm(t); b=np.cross(m,t); D=d@np.stack([t,b,m]); o_=Vector(p+m*.003); s=0.
        for q in D: h=tree.ray_cast(o_,Vector(q),far); s+=0 if h[0] is None else 1-h[3]/far
        out[k]=1-s/rays
    return out

def make(low,top,faces=(8000,10500)):
    bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; sc.frame_start=0; sc.frame_end=F2; sc.render.fps=30
    PL,PT=PANTS[low],TOPS[top]
    # mannequin: legs, body, head
    for name,f,kind,PP in [('legs',body_low,'low',{}),('chest',body_top,'top',dict(hem=-.1,hood=True))]+([('head',helmet,'head',{})] if PT['hood'] else []):
        v,t=surface(f,.012); o,w=(np.full((len(v),4),12),np.tile([1.,0,0,0],(len(v),1))) if kind=='head' else weights(v,kind,PP); W=np.zeros((len(v),13))
        for j in range(4): W[np.arange(len(v)),o[:,j]]+=w[:,j]
        b=obj(name,v,t[:,::-1]); animate(b,v,W); collide(b)
    res={}
    for nm,f,P,keepf,kind,n in [('low',pants_field(PL),PL,keep_pants,'low',faces[0]),('top',top_field(PT),PT,keep_top,'top',faces[1])]:
        v,t=surface(f); v,q=remesh(v,t[:,::-1],n,lambda a:keepf(P,a)); nn=normals(v,q)
        if (nn*(v-np.array([0,.05,0]))).sum()<0: q=[f_[::-1] for f_ in q]
        o,w=weights(v,kind,P); W=full(o,w); x,y=np.abs(v[:,0]),v[:,1]
        if kind=='low': pin=ease(.03,.045,y)
        else:
            pin=ease(.965,.985,fore.on(x,y))*(x>.2)
            if P['hood']: pin=np.maximum(pin,.85*(v[:,2]>.02)*(y>HEAD[1]+.045)*(y<HEAD[1]+.1)*ease(.03,.05,v[:,2]))
            else: pin=np.maximum(pin,ease(TOR+.012,TOR+.024,y))
        b=obj(nm,v,q); animate(b,v,W); cloth(b,pin,P)
        if kind=='low': collide(b,.003)
        res[nm]=dict(v=v,q=q,o=o,w=w,W=W,obj=b); print(nm,len(v),len(q),flush=True)
    mats={F1:KEYS[7][1],F2:KEYS[-1][1]}; got={}
    for f in range(F2+1):
        sc.frame_set(f)
        if f in mats: got[f]={n:now(r['obj']) for n,r in res.items()}
        if f%20==0: print('frame',f,flush=True)
    for n,r in res.items():
        r['stand']=got[F1][n]; r['deep']=got[F2][n]
        print(n,'moved',np.abs(r['stand']-lbs(r['v'],r['W'],mats[F1])).max().round(3),np.abs(r['deep']-lbs(r['v'],r['W'],mats[F2])).max().round(3))
        r['rest']=unlbs(r['stand'],r['W'],mats[F1]); r['bent']=unlbs(r['deep'],r['W'],mats[F2])
        for k in ('stand','deep'): r['n_'+k]=normals(r[k],r['q'])
        r['ao']=shade(r['stand'],r['n_stand'],[(z['stand'],z['q']) for z in res.values()]); r['ao2']=shade(r['deep'],r['n_deep'],[(z['deep'],z['q']) for z in res.values()])
    return res,mats
if __name__=='__main__':
    import pickle; low,top=sys.argv[1:3]; res,_=make(low,top); [r.pop('obj') for r in res.values()]
    pickle.dump(res,open(f'out/{low}-{top}.pkl','wb')); print('done')
