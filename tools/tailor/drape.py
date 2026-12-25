import os
OUT=os.path.abspath('out') # Blender needs a full path
import garment as G, numpy as np, ctypes, bpy, bmesh, sys, time, pickle
from scipy.sparse import coo_matrix
from scipy.sparse.linalg import eigsh
M=G.M; lib=ctypes.CDLL('./sim.so')
def quad(f,n,cut):
    v,t=G.surface(f,.010); o=G.obj('a',v,t[:,::-1]); bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=.0015); bmesh.ops.dissolve_degenerate(bm,edges=bm.edges,dist=.0005); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(o.data)
    bpy.context.view_layer.objects.active=o; [x.select_set(False) for x in bpy.data.objects]; o.select_set(True); bpy.ops.object.quadriflow_remesh(mode='FACES',target_faces=n,use_mesh_symmetry=False,seed=1)
    c=np.empty(len(o.data.vertices)*3); o.data.vertices.foreach_get('co',c); v=G.from_bl(c.reshape(-1,3)); q=[tuple(p.vertices) for p in o.data.polygons]; bpy.data.objects.remove(o)
    ok=cut(v); q=[f for f in q if all(ok[i] for i in f)]
    from scipy.sparse.csgraph import connected_components
    e=np.array([(f[0],i) for f in q for i in f[1:]]); lab=connected_components(coo_matrix((np.ones(len(e)),e.T),shape=(len(v),)*2),directed=False)[1]
    best=np.bincount(lab[[f[0] for f in q]]).argmax(); q=[f for f in q if lab[f[0]]==best]; used=np.unique([i for f in q for i in f]); mp=-np.ones(len(v),int); mp[used]=range(len(used)); q=np.array([[mp[i] for i in (f if len(f)==4 else (*f,f[2]))] for f in q]); v=v[used]
    if (G.normals(v,[tuple(a) for a in q])*(v-np.array([0,.05,0]))).sum()<0: q=q[:,::-1]
    return v,q
def smooth_edge(v,q,it=6):
    """the cut edges come out jagged: run a little smoothing along the open edges"""
    e=np.sort(np.concatenate([q[:,[0,1]],q[:,[1,2]],q[:,[2,3]],q[:,[3,0]]]),1); e=e[e[:,0]!=e[:,1]]; u,c=np.unique(e,axis=0,return_counts=True); b=u[c==1]; v=v.copy()
    for _ in range(it):
        s=np.zeros_like(v); k=np.zeros(len(v)); [np.add.at(s,b[:,i],v[b[:,1-i]]) for i in (0,1)]; [np.add.at(k,b[:,i],1) for i in (0,1)]; m=k>1; v[m]=.4*v[m]+.6*s[m]/k[m][:,None]
    return v,np.unique(b)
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
def cinch(sp,v,edge,nm,P):
    if nm=='low':
        e,L,c=sp; on=np.zeros(len(v),bool); on[edge]=True; m=on[e].all(1)&(v[e][:,:,1]<-.3).all(1); L=L.copy(); L[m]*=P['draw']; return e,L,c
    e,L,c=sp; on=np.zeros(len(v),bool); on[edge]=True; y=v[:,1]; m=on[e].all(1)&(y[e]<P['hem']+.02).all(1); L=L.copy(); L[m]*=P.get('draw',.8); L[on[e].all(1)&(v[e][:,:,2]>.0).all(1)&(y[e]>.3).all(1)]*=.92; return e,L,c
def prims(hood):
    b,k,d=[],[],[]
    def egg(bone,c,r): b.append(G.BN.index(bone)); k.append(0); d.append([*(np.array(c)*M),*(np.array(r)*M),0,0])
    def con(bone,l,t0,t1,r0,r1,s,oz=0): b.append(G.BN.index(bone)); k.append(1); P=lambda t:np.array([s*(l.x+l.dx*l.l*t),l.y+l.dy*l.l*t,oz])*M; d.append([*P(t0),*P(t1),r0*M,r1*M])
    egg('pelvis',(0,.02,-.004),(.088,.08,.062)); egg('pelvis',(0,-.025,0),(.088,.06,.064)); egg('belly',(0,.085,0),(.084,.075,.06)); egg('ribs',(0,.15,0),(.092,.075,.066)); egg('chest',(0,.215,0),(.098,.08,.068)); egg('chest',(0,.315,.002),(.04,.05,.042))
    for s,z in ((1,'L'),(-1,'R')):
        egg('pelvis',(s*.04,-.03,-.034),(.05,.055,.048)); egg('chest',(s*.078,.262,-.004),(.05,.034,.04))
        con('thigh'+z,G.thigh,0,.5,.052,.046,s); con('thigh'+z,G.thigh,.5,1,.046,.036,s); con('shin'+z,G.shin,0,.35,.036,.038,s); con('shin'+z,G.shin,.35,.7,.038,.036,s); con('shin'+z,G.shin,.72,1.15,.044,.047,s,.004)
        con('upper'+z,G.upper,0,.5,.036,.031,s); con('upper'+z,G.upper,.5,1,.031,.026,s); con('fore'+z,G.fore,0,.4,.026,.026,s); con('fore'+z,G.fore,.4,1.1,.026,.02,s)
        egg('shin'+z,(s*(G.shin.x+G.shin.dx*G.shin.l*1.12),G.shin.y+G.shin.dy*G.shin.l*1.12-.008,.045),(.036,.034,.075))  # the boot
    if hood: egg('head',(0,G.HEAD[1],-.003),(.0715,.073,.08)); egg('head',(0,G.HEAD[1]-.045,.012),(.055,.055,.06))
    return np.array(b,np.int32),np.array(k,np.int32),np.array(d,np.float32)
def run(low,top,n=(8200,9800),keys=None):
    bpy.ops.wm.read_factory_settings(use_empty=True); keys=keys or KEYS; PL,PT=G.PANTS[low],G.TOPS[top]; t0=time.time(); parts=[]; F=keys[-1][0]+1
    mats=np.empty((F,13,4,4)); ks=[k for k,_ in keys]
    for f in range(F): i=min(max(np.searchsorted(ks,f,side='right')-1,0),len(ks)-2); u=(f-ks[i])/(ks[i+1]-ks[i]); mats[f]=keys[i][1]*(1-u)+keys[i+1][1]*u
    mm=mats.copy(); mm[:,:,:3,3]*=M
    for nm,f,P,cut,k in (('low',G.pants_field(PL),PL,G.keep_pants,n[0]),('top',G.top_field(PT),PT,G.keep_top,n[1])):
        v,q=quad(f,k,lambda a:cut(P,a)); v,edge=smooth_edge(v,q); o,w=G.weights(v,nm,P); x,y,z=np.abs(v[:,0]),v[:,1],v[:,2]
        if nm=='low': pin=np.where(y>.04,1.,0)
        else:
            pin=np.where((G.fore.on(x,y)>.93)&(x>.2),1.,0)
            if P['hood']: pin=np.maximum(pin,np.where((z>.03)&(y>G.HEAD[1]+.05),.6,0))
            else: pin=np.maximum(pin,np.where(y>G.TOR+.012,1.,0))
        parts.append(dict(nm=nm,v=v,q=q,o=o,w=w,W=G.full(o,w),pin=pin,edge=edge,P=P,sp=cinch(springs(v,q,P['slack'],P.get('bend',2.5e-5),2e-8),v,edge,nm,P)))
    N=[len(p['v']) for p in parts]; off=[0,N[0]]; cat=lambda f:np.concatenate([f(p,o) for p,o in zip(parts,off)]); f32=lambda a:np.ascontiguousarray(a,np.float32); i32=lambda a:np.ascontiguousarray(a,np.int32); pt=lambda a:a.ctypes.data_as(ctypes.c_void_p)
    pos=f32(cat(lambda p,o:p['v']*M)); goal=f32(np.concatenate([cat(lambda p,o:G.lbs(p['v'],p['W'],mats[f])*M) for f in range(F)])); pin=f32(cat(lambda p,o:p['pin'])); lay=i32(cat(lambda p,o:np.full(len(p['v']),o>0))); ei=i32(cat(lambda p,o:p['sp'][0]+o)); er=f32(cat(lambda p,o:p['sp'][1])); ec=f32(cat(lambda p,o:p['sp'][2])); pb,pk,pd=prims(PT['hood'])
    snap=i32([F1,F2]); out=np.empty((2,sum(N),3),np.float32); fl=ctypes.c_float; t1=time.time()
    ma=f32(mm); lib.drape(sum(N),pt(pos),pt(goal),F,pt(pin),pt(lay),len(ei),pt(ei),pt(er),pt(ec),len(pb),pt(pb),pt(pk),pt(pd),13,pt(ma),F,16,pt(snap),2,pt(out),fl(.004),fl(.011),fl(9.8),fl(2.),fl(.5))
    print(low,top,N,'mesh',round(t1-t0,1),'sim',round(time.time()-t1,1),flush=True); res={}
    for p,o in zip(parts,off):
        r={k:p[k] for k in 'v q o w W edge P'.split()}; qq=[tuple(a) for a in p['q']]
        for k,nm,f in ((0,'stand',F1),(1,'deep',F2)): a=out[k,o:o+len(p['v'])]/M; r[nm]=a.astype(float); r['n_'+nm]=G.normals(r[nm],qq); r['bad_'+nm]=int((~np.isfinite(a)).sum())
        r['rest']=G.unlbs(r['stand'],r['W'],mats[F1]); r['bent']=G.unlbs(r['deep'],r['W'],mats[F2]); calm(r); res[p['nm']]=r
    res['mats']=(mats[F1],mats[F2]); return res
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
def look(res,out,ang=(.5,2.4,1.57)):
    """quick clay render to judge the folds"""
    bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; mat={}
    for nm,c in (('low',(.09,.09,.1)),('top',(.75,.72,.66)),('skin',(.02,.02,.02))): m=bpy.data.materials.new(nm); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=.85; mat[nm]=m
    x=0
    for pi,pn in enumerate(('stand','deep')):
        for a in ang:
            R=G.rz(0); c,s=np.cos(a),np.sin(a); R=np.array([[c,0,-s],[0,1,0],[s,0,c]])
            for nm in ('low','top'): r=res[nm]; o=G.obj(nm,r[pn]@R.T+[x,0,0],[tuple(f) for f in r['q']]); o.data.materials.append(mat[nm]); [setattr(p,'use_smooth',True) for p in o.data.polygons]
            v,t=G.surface(G.body_low,.014); o_,w=G.weights(v,'low',{}); vv=G.lbs(v,G.full(o_,w),res['mats'][pi]); o=G.obj('b',vv@R.T+[x,0,0],t); o.data.materials.append(mat['skin'])
            v,t=G.surface(G.helmet,.014); vv=G.lbs(v,np.eye(13)[np.full(len(v),12)],res['mats'][pi]); o=G.obj('h',vv@R.T+[x,0,0],t); o.data.materials.append(mat['skin']); x+=.62
    cam=bpy.data.objects.new('c',bpy.data.cameras.new('c')); sc.collection.objects.link(cam); cam.data.type='ORTHO'; cam.data.ortho_scale=x*G.M; cam.location=((x/2-.31)*G.M,-10,-.02*G.M); cam.rotation_euler=(np.pi/2,0,0); sc.camera=cam
    for e,r,s in ((3.2,(.9,0,.7),.1),(.8,(1.2,0,-1.2),.5)): l=bpy.data.objects.new('l',bpy.data.lights.new('l','SUN')); l.data.energy=e; l.data.angle=s; l.rotation_euler=r; sc.collection.objects.link(l)
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.45,.55,.7,1); w.node_tree.nodes['Background'].inputs[1].default_value=.6
    sc.render.engine='CYCLES'; sc.cycles.samples=24; sc.cycles.device='CPU'; sc.cycles.use_denoising=True; sc.render.resolution_x=1980; sc.render.resolution_y=int(1980*1.16/x); sc.render.filepath=out; sc.render.image_settings.file_format='JPEG'; bpy.ops.render.render(write_still=True)
if __name__=='__main__':
    r=run(*sys.argv[1:3]); print({k:(r[k]['bad_stand'],r[k]['bad_deep']) for k in ('low','top')}); pickle.dump(r,open(f'out/{sys.argv[1]}-{sys.argv[2]}.pkl','wb')); look(r,f'{OUT}/{sys.argv[1]}-{sys.argv[2]}.jpg')
