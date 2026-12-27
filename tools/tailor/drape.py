import os, json
HERE=os.path.dirname(os.path.abspath(__file__))
OUT=os.path.abspath('out') # Blender needs a full path
import fit, garment as G, numpy as np, ctypes, bpy, bmesh, sys, time, pickle
from scipy.sparse import coo_matrix
from scipy.sparse.linalg import eigsh
M=G.M; lib=ctypes.CDLL('./sim.so')
def quad(f,n,cut,steps=(.010,.0104,.0097,.0108)):
  for step in steps: # the remesher now and then refuses a surface: a slightly different grid gets it through
    v,t=G.surface(f,step); o=G.obj('a',v,t[:,::-1]); bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=.0015); bmesh.ops.dissolve_degenerate(bm,edges=bm.edges,dist=.0005); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(o.data); was=len(o.data.polygons)
    bpy.context.view_layer.objects.active=o; [x.select_set(False) for x in bpy.data.objects]; o.select_set(True); bpy.ops.object.quadriflow_remesh(mode='FACES',target_faces=n,use_mesh_symmetry=False,seed=1)
    if len(o.data.polygons)<was*.6: break
  c=np.empty(len(o.data.vertices)*3); o.data.vertices.foreach_get('co',c); v=G.from_bl(c.reshape(-1,3)); q=[tuple(p.vertices) for p in o.data.polygons]; bpy.data.objects.remove(o)
  ok=cut(v); q=[f for f in q if all(ok[i] for i in f)]
  from scipy.sparse.csgraph import connected_components
  e=np.array([(f[0],i) for f in q for i in f[1:]]); lab=connected_components(coo_matrix((np.ones(len(e)),e.T),shape=(len(v),)*2),directed=False)[1]
  best=np.bincount(lab[[f[0] for f in q]]).argmax(); q=[f for f in q if lab[f[0]]==best]; used=np.unique([i for f in q for i in f]); mp=-np.ones(len(v),int); mp[used]=range(len(used)); q=np.array([[mp[i] for i in (f if len(f)==4 else (*f,f[2]))] for f in q]); v=v[used]
  if (G.normals(v,[tuple(a) for a in q])*(v-np.array([0,.05,0]))).sum()<0: q=q[:,::-1]
  return v,q
def smooth_edge(v,q,it=30):
    """the cut edges come out jagged: round them off along the open edge without letting them shrink, and let the row behind follow"""
    e=np.sort(np.concatenate([q[:,[0,1]],q[:,[1,2]],q[:,[2,3]],q[:,[3,0]]]),1); e=e[e[:,0]!=e[:,1]]; u,c=np.unique(e,axis=0,return_counts=True); b=u[c==1]; v=v.copy(); n=len(v)
    A=coo_matrix((np.ones(len(b)*2),(np.r_[b[:,0],b[:,1]],np.r_[b[:,1],b[:,0]])),shape=(n,n)).tocsr(); d=np.asarray(A.sum(1)).ravel(); m=d>1; E=coo_matrix((np.ones(len(u)*2),(np.r_[u[:,0],u[:,1]],np.r_[u[:,1],u[:,0]])),shape=(n,n)).tocsr(); D=np.asarray(E.sum(1)).ravel()[:,None]
    near=(np.asarray(E@(d>0).astype(float)).ravel()>0)&(d==0); near|=(np.asarray(E@near.astype(float)).ravel()>0)&(d==0)
    for i in range(it): v[m]+=(.6 if i%2==0 else -.615)*((A@v)[m]/d[m][:,None]-v[m])
    for _ in range(6 if it else 0): v[near]=.5*v[near]+.5*((E@v)/D)[near]
    return v,np.unique(b)
def finer(v,q,f):
    # every square becomes four; the points it started with stay first, so the game's mesh is a subset of the simulated one
    e=np.concatenate([q[:,[0,1]],q[:,[1,2]],q[:,[2,3]],q[:,[3,0]]]); s=np.sort(e,1); u,ix=np.unique(s,axis=0,return_inverse=True); ix=ix.reshape(4,-1).T; n,m=len(v),len(u); tri=q[:,2]==q[:,3]
    c=np.where(tri[:,None],(v[q[:,0]]+v[q[:,1]]+v[q[:,2]])/3,v[q].mean(1)); V=np.r_[v,(v[u[:,0]]+v[u[:,1]])/2,c]; C=n+m+np.arange(len(q)); E=n+ix; Q=[];K=[]
    for k in range(4):
        a=np.c_[q[:,k],E[:,k],C,E[:,k-1]]; bad=(q[:,k]==q[:,k-1])|((k==2)&tri); fix=tri&(k==2); a[fix,1]=E[fix,3]; ok=~(tri&(k==3)); Q.append(a[ok]); K.append(np.c_[np.nonzero(ok)[0],np.full(ok.sum(),k)])
    Q=np.concatenate(Q); finer.how=np.concatenate(K); h=1e-4; inner=np.ones(len(V),bool); cnt=np.bincount(ix.ravel(),minlength=m); inner[n:n+m]=cnt>1; inner[:n]=False
    P=V[inner]; g=f(*P.T); G_=np.stack([f(*(P+h*np.eye(3)[i]).T)-g for i in range(3)],1)/h; P=P-np.clip(g,-.004,.004)[:,None]*G_/np.maximum((G_**2).sum(1),.3)[:,None]; V[inner]=P; return V,Q
def springs(v,q,slack,bend,stiff):
    e=np.concatenate([q[:,[0,1]],q[:,[1,2]],q[:,[2,3]],q[:,[3,0]]]); e=np.unique(np.sort(e,1)[e[:,0]!=e[:,1]],axis=0); d=np.concatenate([q[:,[0,2]],q[:,[1,3]]]); d=d[d[:,0]!=d[:,1]]
    # bending: join each point to the ones two steps away, straight across
    nb=[set() for _ in v]; [ (nb[a].add(b),nb[b].add(a)) for a,b in e.tolist()]; B=[]
    for i,s in enumerate(nb):
        s=list(s)
        for a in range(len(s)):
            for b in range(a+1,len(s)):
                if s[b] in nb[s[a]]: continue
                A,C=v[s[a]]-v[i],v[s[b]]-v[i]
                if A@C<-.75*np.linalg.norm(A)*np.linalg.norm(C): B.append((s[a],s[b]))
    B=np.array(B); L=lambda p: np.linalg.norm((v[p[:,0]]-v[p[:,1]]),axis=1)*M
    vert=lambda p: np.abs((v[p[:,0]]-v[p[:,1]])[:,1])/np.maximum(L(p)/M,1e-9)
    k=lambda p:1+slack[0]+(slack[1]-slack[0])*vert(p) # more cloth lengthwise makes it stack
    return np.concatenate([e,d,B]),np.concatenate([L(e)*k(e),L(d)*k(d),L(B)*k(B)*1.0]),np.concatenate([np.full(len(e),stiff),np.full(len(d),stiff*12),np.full(len(B),bend)])
def taut(sp,v,q,slack):
    # the coarse grid holds the length, so fine cloth never stretches like elastic. It only pulls, so folds stay free.
    a=springs(v[:q.max()+1],q,slack,0,0); m=len(a[0])-0; k=np.arange(m)<np.searchsorted(np.cumsum(np.ones(m)),m); e,L=a[0],a[1]
    return np.concatenate([sp[0],e]),np.concatenate([sp[1],L*1.01]),np.concatenate([sp[2],np.full(len(e),2.)])
def cinch(sp,v,edge,nm,P):
    if nm=='low':
        e,L,c=sp; on=np.zeros(len(v),bool); on[edge]=True; m=on[e].all(1)&(v[e][:,:,1]<-.3).all(1); L=L.copy(); L[m]*=P['draw']; return e,L,c
    e,L,c=sp; L=L.copy(); y=v[:,1]; mid=(v[e[:,0]]+v[e[:,1]])/2; d=v[e[:,1]]-v[e[:,0]]; ln=np.maximum(np.linalg.norm(d,axis=1),1e-9); flat=1-np.abs(d[:,1])/ln
    body=np.abs(mid[:,0])<.2; L*=np.where(body&(mid[:,1]<P['hem']+.024)&(flat>.6),P['draw'],1.)
    t=G.fore.on(np.abs(mid[:,0]),mid[:,1]); al=np.abs(np.where(mid[:,0]>0,1,-1)*d[:,0]*G.fore.dx+d[:,1]*G.fore.dy)/ln; arm=(np.abs(mid[:,0])>.2); L*=np.where(arm&(t>.84)&(al<.6),P['cuff'],1.)
    if P['hood']: L*=np.where((mid[:,1]>G.TOR+.03),1/(1+np.mean(P['slack'])*.8),1.); on=np.zeros(len(v),bool); on[edge]=True; L[on[e].all(1)&(v[e][:,:,2]>.0).all(1)&(y[e]>.3).all(1)]*=.95
    return e,L,c
LIMBS=json.load(open(os.path.join(HERE,'limbs.json')))
def prims(hood,who='body'):
    """the body as rounded limbs, each on its own bone (tools/body made them, just inside the skin), with the boots and helmet added"""
    b,k,d=[],[],[]
    def egg(bone,c,r): b.append(G.BN.index(bone)); k.append(0); d.append([*(np.array(c)*M),*(np.array(r)*M),0,0,1])
    for l in LIMBS[who]:
        i=G.BN.index(l['bone']); at=lambda p:(G.BIND[i]@np.array([*p,1.]))[:3]*M; (rx,rz),(sx,sz)=l['ra'],l['rb']; b.append(i); k.append(1); d.append([*at(l['a']),*at(l['b']),rx*M,sx*M,(rx/rz+sx/sz)/2])
    for s,z in ((1,'L'),(-1,'R')):
        ex,ey=G.shin.x+G.shin.dx*G.shin.l,G.shin.y+G.shin.dy*G.shin.l; b.append(G.BN.index('shin'+z)); k.append(1); d.append([s*(G.shin.x+G.shin.dx*G.shin.l*.72)*M,(G.shin.y+G.shin.dy*G.shin.l*.72)*M,.004*M,s*(ex+.012)*M,(ey-.03)*M,.004*M,.044*M,.047*M,1])
        egg('shin'+z,(s*(ex+.006),ey-.036,.045),(.036,.034,.075))  # the boot
    if hood: egg('head',(0,G.HEAD[1]+.002,-.006),(.076,.079,.087)); egg('head',(0,G.HEAD[1]-.045,.012),(.055,.055,.06))
    return np.array(b,np.int32),np.array(k,np.int32),np.array(d,np.float32)
def run(low,top,n=(7000,8800),keys=None):
    bpy.ops.wm.read_factory_settings(use_empty=True); keys=keys or KEYS; PL,PT=G.PANTS[low],G.TOPS[top]; t0=time.time(); parts=[]; F=keys[-1][0]+1
    mats=np.empty((F,13,4,4)); ks=[k for k,_ in keys]
    for f in range(F): i=min(max(np.searchsorted(ks,f,side='right')-1,0),len(ks)-2); u=(f-ks[i])/(ks[i+1]-ks[i]); mats[f]=keys[i][1]*(1-u)+keys[i+1][1]*u
    mm=mats.copy(); mm[:,:,:3,3]*=M
    for nm,f,P,cut,k in (('low',G.pants_field(PL),PL,G.keep_pants,n[0]),('top',G.top_field(PT),PT,G.keep_top,n[1])):
        fine=nm=='top' and P['neck'] in ('hood','cowl','collar'); v,q=quad(f,int(k*(1.12 if fine and top not in ('puffer','vest') else 1)),lambda a:cut(P,a),*([(.0078,.0081,.0075,.0084)] if fine and top not in ('puffer','vest') else [])); v,edge=smooth_edge(v,q); v0,q0=v,q; v,q=finer(v,q,f); how=finer.how; edge=smooth_edge(v,q,0)[1]; o,w=G.weights(v,nm,P); x,y,z=np.abs(v[:,0]),v[:,1],v[:,2]
        if nm=='low': pin=np.where(y>.04,1.,0)
        else:
            pin=np.where((G.fore.on(x,y)>.93)&(x>.2)&('ends' not in P)&('hole' not in P),1.,0)
            if P['hood']: h,e=G.hooded(x,y,z,P); pin=np.maximum(pin,np.where((e>-.03)&(y>G.HEAD[1]+.03),.5,np.where((e>-.03)&(y>G.TOR+.02),.2,np.where(y>G.TOR+.03,.03,0))))
            elif P['neck']=='cowl' or P.get('bag'): lie=np.abs(G.sack(v[:,0],y,z,P)[0])<.006; pin=np.maximum(pin,np.where(lie,.04+.5*G.ease(-.035,-.07,z)+.26*G.ease(.02,.05,z),0)*(y>G.TOR-.13)); pin=np.maximum(pin,np.where((P['neck']!='cowl')&(G.stand(x,y,z,P)[0]<.004)&(y>G.TOR-.02),np.where(y>G.TOR+.012,.55,np.where(z>0,.3,.16)),0))
            else: pin=np.maximum(pin,np.where(G.neck_field(x,y,z,P)<.004,np.where(y>G.TOR+.012,.55,np.where(z>0,.3,.16)),0)*(y>G.TOR-.02))
            if P.get('zip'): pin=np.maximum(pin,.03*G.ease(.024,.012,x)*(z>0)*(y<G.TOR+.02))   # the zip and its facing hold the front straight
            pin=np.maximum(pin,.05*(y<P['hem']+.02)*(x<.2))
        # the filling: a gentle pull back to the cut shape, let go where a joint has to fold
        W=G.full(o,w); one=np.maximum(W[:,[0,1,10,11,12]].sum(1),W[:,2:10].max(1)); fill=P.get('pad',0)*(.15+.85*G.ease(.6,.96,one)); fill=fill*np.where((nm=='top')&(z>0)&(x<.13),1-.85*G.ease(.23,.12,y),1)*np.where((nm=='top')&(y<.02),.4,1); pin=np.where(pin>0,pin,fill)   # below the chest the front hangs by its own weight
        parts.append(dict(nm=nm,v=v,q=q,o=o,w=w,W=G.full(o,w),pin=pin,edge=edge,P=P,q0=q0,n0=len(v0),how=how,sp=cinch(taut(springs(v,q,P['slack'],P.get('bend',2.5e-5),2e-8),v,q0,P['slack']),v,edge,nm,P)))
    N=[len(p['v']) for p in parts]; off=[0,N[0]]; cat=lambda f:np.concatenate([f(p,o) for p,o in zip(parts,off)]); f32=lambda a:np.ascontiguousarray(a,np.float32); i32=lambda a:np.ascontiguousarray(a,np.int32); pt=lambda a:a.ctypes.data_as(ctypes.c_void_p)
    pos=f32(cat(lambda p,o:p['v']*M)); goal=f32(np.concatenate([cat(lambda p,o:G.lbs(p['v'],p['W'],mats[f])*M) for f in range(F)])); pin=f32(cat(lambda p,o:p['pin'])); lay=i32(cat(lambda p,o:np.full(len(p['v']),o>0))); ei=i32(cat(lambda p,o:p['sp'][0]+o)); er=f32(cat(lambda p,o:p['sp'][1])); ec=f32(cat(lambda p,o:p['sp'][2])); pb,pk,pd=prims(PT['hood'])
    snap=i32([F1,F2]); out=np.empty((2,sum(N),3),np.float32); fl=ctypes.c_float; t1=time.time()
    KR=.016; VN=np.zeros_like(fit.V); a_,b_,c_=fit.F.T; nf=np.cross(fit.V[b_]-fit.V[a_],fit.V[c_]-fit.V[a_]); [np.add.at(VN,i,nf) for i in (a_,b_,c_)]; VN/=np.maximum(np.linalg.norm(VN,axis=1,keepdims=True),1e-12); VN*=np.sign((VN*fit.V*[1,0,1]).sum())
    use=(fit.V[:,1]>-.46)&~((G.fore.on(np.abs(fit.V[:,0]),fit.V[:,1])>.2)&(np.abs(fit.V[:,0])>.2)&(fit.V[:,1]>0)); ball=fit.V[use]-VN[use]*(KR+.0015); sk=f32(np.concatenate([G.lbs(ball,fit.W[use],mats[f])*M for f in range(F)]))
    ma=f32(mm); lib.drape(sum(N),pt(pos),pt(goal),F,pt(pin),pt(lay),len(ei),pt(ei),pt(er),pt(ec),len(pb),pt(pb),pt(pk),pt(pd),13,pt(ma),F,16,pt(snap),2,pt(out),fl(.004),fl(.011),fl(5.),fl(2.),fl(.5),int(use.sum()),pt(sk),fl(KR*M))
    print(low,top,N,'mesh',round(t1-t0,1),'sim',round(time.time()-t1,1),flush=True); res={}
    for p,o in zip(parts,off):
        r={k:p[k] for k in 'v q o w W edge P q0 n0 how'.split()}; qq=[tuple(a) for a in p['q']]
        for k,nm,f in ((0,'stand',F1),(1,'deep',F2)): a=out[k,o:o+len(p['v'])]/M; r[nm]=even(a.astype(float),p['q'],p['P'].get('iron',0),keep(p['v'],p['P'])); r['n_'+nm]=G.normals(r[nm],qq); r['bad_'+nm]=int((~np.isfinite(a)).sum()); r[nm]=r[nm]+(r['n_'+nm]*puff(p['v'],p['P'])[:,None] *p['P'].get('puff',1.) if top in ('puffer','vest') and p['nm']=='top' else 0); r['n_'+nm]=G.normals(r[nm],qq)
        r['rest']=G.unlbs(r['stand'],r['W'],mats[F1]); r['bent']=G.unlbs(r['deep'],r['W'],mats[F2]); calm(r); res[p['nm']]=r
    res['mats']=(mats[F1],mats[F2]); return res
def keep(v,P): # a hood that is down is already smooth where it is cut, and ironing would melt its hem and folds
    return np.where((np.abs(G.sack(*v.T,P)[0])<.01)&(v[:,1]>G.TOR-.14),.12,1.)[:,None] if P.get('neck')=='cowl' or P.get('bag') else 1.
def even(v,q,times,much=1.):
    # padding is too stiff for small creases: iron them out, keep the big shape
    e=np.concatenate([q[:,[0,1]],q[:,[1,2]],q[:,[2,3]],q[:,[3,0]]]); e=e[e[:,0]!=e[:,1]]; A=coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(len(v),)*2).tocsr(); d=np.asarray(A.sum(1)).ravel()[:,None]
    for i in range(times): v=v+much*(.62 if i%2==0 else -.55)*((A@v)/d-v)
    return v
def puff(v,P):
    # down fills the space between stitched lines: fat in the middle of each baffle, pinched at the thread and at every seam
    x,y,z=np.abs(v[:,0]),v[:,1],v[:,2]; t=G.upper.on(x,y); off=np.abs((x-G.upper.x)*G.upper.dy-(y-G.upper.y)*G.upper.dx); arm=(t>.02)&(off<.09)&(x>G.SH*.9)&('hole' not in P); l=np.where(t<1,t*G.UP,G.UP+G.fore.on(x,y)*G.FO); u=np.where(arm,(l-.02*G.UP)/.054,(y-P['hem']-.022)/.058); k=np.abs(u%1-.5)*2
    seam=np.where(off<.09,G.ease(.0,.02,np.abs(t-.02)*G.UP),1); front=np.where(z>0,G.ease(.006,.022,x),1); neck=G.ease(G.TOR-.03,G.TOR-.01,y)*(~arm)
    if 'hole' in P: front=front*G.ease(.0,.03,np.where((off<.09)&(x>.07),(P['hole']-t)*G.UP,1))
    return .019*(np.sqrt(np.clip(1-k**2.2,0,1))*np.minimum(seam,np.where(arm,1,front))-.35)*(1-neck)*np.where(arm,G.ease(1.02,.88,G.fore.on(x,y)),1)
def calm(r):
    # where bones pull hard against each other the way back is touchy: ease big jumps toward the neighbours
    v,q=r['v'],r['q']; e=np.concatenate([q[:,[0,1]],q[:,[1,2]],q[:,[2,3]],q[:,[3,0]]]); n=len(v); A=coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(n,n)).tocsr(); deg=np.asarray(A.sum(1)).ravel()[:,None]
    for k in ('rest','bent'):
        d=r[k]-v; s=d.copy()
        for _ in range(25): s=(A@s)/deg
        off=np.linalg.norm(d-s,axis=1); bad=(off>.022)|(np.linalg.norm(d,axis=1)>.15); near=bad.astype(float)[:,None]; print(k,'largest move',np.linalg.norm(d,axis=1).max().round(3),'eased',int(bad.sum()),'of',n)
        for _ in range(5): near=np.maximum(near,(A@near)/deg*.9)
        l=np.linalg.norm(s,axis=1,keepdims=True); s=s*np.minimum(1,.12/np.maximum(l,1e-9)); d=d*(1-near)+s*near
        for _ in range(6): d=d*(1-near*.6)+(A@d)/deg*near*.6
        r[k]=v+d
S0,D0=G.STAND,G.DEEP
KEYS=[(0,G.pose(**S0,k=0.))]+[(3+3*i,G.pose(**S0,k=(i+1)/6)) for i in range(6)]; F1=50; KEYS+=[(F1,KEYS[-1][1])]+[(F1+3*(i+1),G.pose(**G.between(S0,D0,(i+1)/10))) for i in range(10)]; F2=F1+30+25; KEYS+=[(F2,KEYS[-1][1])]
def settle(d,q,most=.022):
    # neighbours that would travel far apart between standing and crouching get evened out, so the way there never tears
    n=len(d); e=np.concatenate([q[:,[0,1]],q[:,[1,2]],q[:,[2,3]],q[:,[3,0]]]); e=e[e[:,0]!=e[:,1]]; A=coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(n,n)).tocsr(); A.data[:]=1; k=np.asarray(A.sum(1)).ravel()[:,None]
    for _ in range(12): g=np.zeros(n); l=np.linalg.norm(d[e[:,0]]-d[e[:,1]],axis=1); [np.maximum.at(g,e[:,i],l) for i in (0,1)]; w=np.clip((g-most*.6)/most,0,1)[:,None]; d=d+w*.6*((A@d)/k-d)
    return d
def unfold(p,q,rounds=60):
    # where a tight fold has turned a face right over, the skin of the cloth crosses itself and looks torn: open just those spots
    n=len(p); e=np.concatenate([q[:,[0,1]],q[:,[1,2]],q[:,[2,3]],q[:,[3,0]]]); e=e[e[:,0]!=e[:,1]]; A=coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(n,n)).tocsr(); A.data[:]=1; d=np.asarray(A.sum(1)).ravel()[:,None]; p=p.copy(); first=None
    for _ in range(rounds):
        a=np.cross(p[q[:,1]]-p[q[:,0]],p[q[:,2]]-p[q[:,0]]); b=np.cross(p[q[:,2]]-p[q[:,0]],p[q[:,3]]-p[q[:,0]]); N=np.zeros((n,3)); [np.add.at(N,q[:,i],a+b) for i in range(4)]
        for _ in range(3): N=N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-12); N=N+(A@N)/d
        m=N[q].sum(1); u=lambda x:x/np.maximum(np.linalg.norm(x,axis=1,keepdims=True),1e-12); bad=((u(a)*u(m)).sum(1)<.25)|(((u(b)*u(m)).sum(1)<.25)&(q[:,2]!=q[:,3])); first=int(bad.sum()) if first is None else first
        if not bad.any(): break
        w=np.zeros((n,1)); w[np.unique(q[bad])]=1; w=np.maximum(w,.6*((A@w)>0)); p=p+w*.6*((A@p)/d-p)
    print('folded over',first,'left',int(bad.sum()),flush=True); return p
def look(res,out,ang=(.5,2.4,1.57)):
    """quick clay render to judge the folds"""
    bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; mat={}
    for nm,c in (('low',(.09,.09,.1)),('top',(.75,.72,.66)),('skin',(.25,.1,.06))): m=bpy.data.materials.new(nm); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=.85; mat[nm]=m
    x=0
    for pi,pn in enumerate(('stand','deep')):
        for a in ang:
            R=G.rz(0); c,s=np.cos(a),np.sin(a); R=np.array([[c,0,-s],[0,1,0],[s,0,c]])
            for nm in ('low','top'): r=res[nm]; o=G.obj(nm,r[pn]@R.T+[x,0,0],[tuple(f) for f in r['q']]); o.data.materials.append(mat[nm]); [setattr(p,'use_smooth',True) for p in o.data.polygons]
            vv=G.lbs(fit.V,fit.W,res['mats'][pi]); o=G.obj('b',vv@R.T+[x,0,0],fit.F); [setattr(p,'use_smooth',True) for p in o.data.polygons]; o.data.materials.append(mat['skin'])
            v,t=G.surface(G.helmet,.014); vv=G.lbs(v,np.eye(13)[np.full(len(v),12)],res['mats'][pi]); o=G.obj('h',vv@R.T+[x,0,0],t); o.data.materials.append(mat['skin']); x+=.62
    cam=bpy.data.objects.new('c',bpy.data.cameras.new('c')); sc.collection.objects.link(cam); cam.data.type='ORTHO'; cam.data.ortho_scale=x*G.M; cam.location=((x/2-.31)*G.M,-10,-.02*G.M); cam.rotation_euler=(np.pi/2,0,0); sc.camera=cam
    for e,r,s in ((3.2,(.9,0,.7),.1),(.8,(1.2,0,-1.2),.5)): l=bpy.data.objects.new('l',bpy.data.lights.new('l','SUN')); l.data.energy=e; l.data.angle=s; l.rotation_euler=r; sc.collection.objects.link(l)
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.45,.55,.7,1); w.node_tree.nodes['Background'].inputs[1].default_value=.6
    sc.render.engine='CYCLES'; sc.cycles.samples=24; sc.cycles.device='CPU'; sc.cycles.use_denoising=True; sc.render.resolution_x=1980; sc.render.resolution_y=int(1980*1.16/x); sc.render.filepath=out; sc.render.image_settings.file_format='JPEG'; bpy.ops.render.render(write_still=True)
def hand(r,names,folder):
    # what the sewing room (atelier.py) needs, one file per garment
    for nm in ('low','top'):
        x=r[nm]; name=names.get(nm); n0=x['n0']; q0=x['q0']; q=x['q']; low=x['stand'][:n0].copy(); e=np.concatenate([q[:,[0,1]],q[:,[1,2]],q[:,[2,3]],q[:,[3,0]]]); e=e[e[:,0]!=e[:,1]]; n=len(x['v']); A=coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(n,n)).tocsr(); d=np.asarray(A.sum(1)).ravel()[:,None]
        for k in ('stand','deep','rest','bent'): x['lo_'+k]=(.5*x[k]+.5*(A@x[k])/d)[:n0]   # the game's points sit in the middle of the fine folds
        for k,m,back in (('stand',r['mats'][0],'rest'),('deep',r['mats'][1],'bent')): y=smooth_edge(unfold(x['lo_'+k],q0),q0,14)[0]; x['lo_'+k]=y; x['lo_'+back]=G.unlbs(y,x['W'][:n0],m)
        x['lo_bent']=x['lo_rest']+settle(x['lo_bent']-x['lo_rest'],q0)
        qq=[tuple(a) for a in q0]; x['nl_stand'],x['nl_deep']=G.normals(x['lo_stand'],qq),G.normals(x['lo_deep'],qq)
        name and np.savez(f'{folder}/{name}.in.npz',kind=nm,q0=q0,q=q,parent=x['how'][:,0],corner=x['how'][:,1],n0=n0,cut=x['v'],stand=x['stand'],low=x['lo_stand'],nlow=x['nl_stand'])
if __name__=='__main__':
    r=run(*sys.argv[1:3]); print({k:(r[k]['bad_stand'],r[k]['bad_deep']) for k in ('low','top')}); hand(r,{**({'low':sys.argv[1]} if f'{sys.argv[1]} {sys.argv[2]}' in ('wide hoodie','baggy shell') else {}),'top':sys.argv[2]},OUT); pickle.dump(r,open(f'out/{sys.argv[1]}-{sys.argv[2]}.pkl','wb')); os.environ.get('LOOK','1')=='1' and look(r,f'{OUT}/{sys.argv[1]}-{sys.argv[2]}.jpg')
