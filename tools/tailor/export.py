import os
OUT=os.path.abspath('out') # Blender needs a full path

import drape as D, garment as G, numpy as np, json, sys
SC=32767/.72
def soften(r,times=60):
    """Shares the pull of the arm out over a wider band round the armhole, so the cloth there bends in a round fold and not a sharp tuck. The draped shape stays the same."""
    import scipy.sparse as S
    q=r['q']; n=len(r['v']); a=np.concatenate([q[:,i] for i in range(4)]); b=np.concatenate([q[:,(i+1)%4] for i in range(4)]); on=a!=b; a,b=a[on],b[on]
    A=S.coo_matrix((np.ones(2*len(a)),(np.r_[a,b],np.r_[b,a])),(n,n)).tocsr(); A.data[:]=1; A=S.diags(1/np.maximum(A.sum(1).A1 if hasattr(A.sum(1),'A1') else np.asarray(A.sum(1)).ravel(),1))@A
    W=r['W'].copy(); arm=W[:,6:10].sum(1); near=4*arm*(1-arm); X=W.copy()
    for _ in range(times): X=.5*X+.5*(A@X); near=np.maximum(near,.5*near+.5*(A@near))
    k=np.clip(near*1.6,0,1)[:,None]; W=W*(1-k)+X*k
    if r['P'].get('neck')=='cowl' or r['P'].get('bag'): # the two walls of an open hood lie a finger apart: both follow the same bones, or the lining comes out through the outside when an arm moves
        from scipy.spatial import cKDTree
        v=r['v']; d,out,*_=G.sack(*v.T,r['P']); g=G.ease(.02,.006,np.abs(d))*G.ease(.03,.0,v[:,2])*(v[:,1]>G.TOR-.16); K=cKDTree(v).sparse_distance_matrix(cKDTree(v),.05,output_type='coo_matrix').tocsr(); K.data=np.exp(-(K.data/.022)**2); K=K+S.identity(n); K=S.diags(1/np.asarray(K.sum(1)).ravel())@K
        for _ in range(6): g=np.maximum(g,.85*(A@g))
        W=W*(1-g[:,None])+(K@W)*g[:,None]
    o=np.argsort(-W,1)[:,:4]; w=np.take_along_axis(W,o,1); w/=w.sum(1,keepdims=True); W=G.full(o,w)
    def undo(p,m): M=np.einsum('nb,bij->nij',W,m); return np.einsum('nij,nj->ni',np.linalg.inv(M),np.c_[p,np.ones(n)])[:,:3]
    r=dict(r); r.update(W=W,o=o,w=w,rest=undo(r['stand'],r['m'][0]),bent=undo(r['deep'],r['m'][1])); return r
def pack(r,kind,P,ao,ao2,uv,hidden=None):
    """r: the game's points only. A point on a pattern edge is stored once for each piece it belongs to."""
    if kind=='top': r=soften(r)
    q=r['q']; keep=np.ones(len(r['v']),bool) if hidden is None else ~hidden; fi=np.nonzero(keep[q].any(1))[0]; q=q[fi]; uv=uv[fi]; key={}; u=[]; at=[]; tri=[]; pos=r['stand']
    def corner(v,t):
        k=(int(v),*(np.round(t*4096).astype(int)))
        if k not in key: key[k]=len(u); u.append(int(v)); at.append(t)
        return key[k]
    for f,t in zip(q,uv):
        n=3 if f[2]==f[3] else 4; c=[corner(f[i],t[i]) for i in range(n)]
        if n==3: tri.append(c); continue
        tri+=[[c[0],c[1],c[2]],[c[0],c[2],c[3]]] if np.linalg.norm(pos[f[0]]-pos[f[2]])<np.linalg.norm(pos[f[1]]-pos[f[3]]) else [[c[0],c[1],c[3]],[c[1],c[2],c[3]]]
    u=np.array(u); at=np.array(at); tri=np.array(tri,np.uint16); assert len(u)<65536
    # normals are worked out in the draped pose, then turned back by each point's own bones, so shading matches the simulation
    def back(n,m): A=np.einsum('nb,bij->nij',r['W'],m)[:,:3,:3]; k=np.einsum('nji,nj->ni',A,n); return k/np.linalg.norm(k,axis=1,keepdims=True)
    n0,n1=back(r['n_stand'],r['m'][0]),back(r['n_deep'],r['m'][1])
    v=r['v']; ax=np.abs(v[:,0]); t,s=G.thigh.on(ax,v[:,1]),G.shin.on(ax,v[:,1]); a,b=G.upper.on(ax,v[:,1]),G.fore.on(ax,v[:,1]); arm=r['W'][:,6:10].sum(1)
    if kind=='low': wear=np.c_[np.clip(t,0,1)+np.clip(s/P['long']*1.05,0,1.1),(ax-G.thigh.x-.004-G.thigh.dx*G.TH*t)/(P['r'][1]*1.08),v[:,2]/(P['r'][1]*1.08)]
    else: wear=np.c_[np.where(arm>.3,np.clip(a,0,1)+np.clip(b,0,1.1),0),v[:,0],arm]
    I=lambda x,s:np.clip(np.round(x*s),-32767,32767).astype(np.int16)
    # the lighter version is thinned on the whole cloth, then each corner finds its own piece again
    return dict(position=I(r['rest'][u],SC),dpos=I((r['bent']-r['rest'])[u],SC),cut=I(v[u],SC),wear=I(wear[u],10000),uv=np.round(at.clip(0,1)*65535).astype(np.uint16),normal=np.c_[I(n0[u],127),0*u].astype(np.int8),dnor=np.c_[I(n1[u],127),0*u].astype(np.int8),open=np.c_[ao[u],ao2[u]].clip(0,1).__mul__(255).astype(np.uint8),bone=r['o'][u].astype(np.uint8),share=np.round(r['w'][u]*255).astype(np.uint8),index=tri,lite=lite(tri,r['stand'][u],r['deep'][u],.42))
def lite(tri,p0,p1,share):
    # Fewer triangles from the same points: the flattest, shortest edges close up first. Open edges (hems, cuffs, hood) keep their points.
    import heapq
    from collections import defaultdict
    T=[list(t) for t in tri.astype(int)]; at=defaultdict(set); count=defaultdict(int)
    for i,t in enumerate(T):
        for k in range(3): at[t[k]].add(i); count[tuple(sorted((t[k],t[(k+1)%3])))]+=1
    fixed={v for e,c in count.items() if c==1 for v in e}; Q=defaultdict(lambda:np.zeros((2,4,4)))
    def plane(t,p): n=np.cross(p[t[1]]-p[t[0]],p[t[2]]-p[t[0]]); l=np.linalg.norm(n); n=n/max(l,1e-12); q=np.r_[n,-n@p[t[0]]]; return np.outer(q,q)*l
    for t in T:
        k=np.array([plane(t,p0),plane(t,p1)])
        for v in t: Q[v]=Q[v]+k
    def cost(a,b): h0,h1=np.r_[p0[b],1],np.r_[p1[b],1]; q=Q[a]+Q[b]; return h0@q[0]@h0+h1@q[1]@h1+1e-9*(np.sum((p0[a]-p0[b])**2)+np.sum((p1[a]-p1[b])**2))
    heap=[]; ver=defaultdict(int)
    def push(a,b):
        if a not in fixed: heapq.heappush(heap,(cost(a,b),a,b,ver[a],ver[b]))
    for a,b in count: push(a,b); push(b,a)
    alive=len(T); goal=int(len(T)*share); dead=set()
    while heap and alive>goal:
        c,a,b,va,vb=heapq.heappop(heap)
        if a in dead or b in dead or ver[a]!=va or ver[b]!=vb: continue
        mine=list(at[a]); keep=[i for i in mine if b not in T[i]]; na={v for i in mine for v in T[i]}-{a}; nb={v for i in at[b] for v in T[i]}-{b}
        if len(na&nb)!=2: continue
        bad=False
        for i in keep:
            t=T[i]; n=[b if v==a else v for v in t]
            for p in (p0,p1):
                x,y=np.cross(p[t[1]]-p[t[0]],p[t[2]]-p[t[0]]),np.cross(p[n[1]]-p[n[0]],p[n[2]]-p[n[0]])
                if x@y<.35*np.linalg.norm(x)*np.linalg.norm(y): bad=True
        if bad: continue
        for i in mine:
            if i in keep: T[i]=[b if v==a else v for v in T[i]]; at[b].add(i)
            else:
                for v in T[i]:
                    if v!=a: at[v].discard(i)
                T[i]=None; alive-=1
        Q[b]=Q[b]+Q[a]; dead.add(a); ver[b]+=1
        for v in {v for i in at[b] for v in T[i]}-{b}: push(v,b); push(b,v)
    return np.array([t for t in T if t],np.uint16)
def soft(ao,q,times=7):
    # shade eased along the cloth, so one pinched spot never shows as a stain
    e=np.array([(a[i],a[(i+1)%4]) for a in q for i in range(4) if a[i]!=a[(i+1)%4]]); e=np.r_[e,e[:,::-1]]; n=np.bincount(e[:,0],minlength=len(ao)).clip(1)
    ao=np.maximum(ao,.12)
    for _ in range(times): ao=.4*ao+.6*np.bincount(e[:,0],ao[e[:,1]],len(ao))/n
    return ao
def write(name,parts,kind,P):
    # 4-byte aligned blocks behind a JSON header
    head,blob,at={},[],0
    for k,a in parts.items(): b=a.tobytes(); b+=b"\0"*(-len(b)%4); head[k]=[at,int(a.size),a.dtype.name,int(a.shape[1])]; at+=len(b); blob.append(b)
    h=json.dumps(dict(kind=kind,hem=P.get('hem',0),scale=1/SC,parts=head)).encode(); h+=b' '*(-len(h)%4)
    open(f'out/{name}.cloth','wb').write(len(h).to_bytes(4,'little')+h+b''.join(blob)); print(name,len(parts['position']),'verts',len(parts['index']),'tris',len(parts['lite']),'lite',at//1024,'KB',flush=True)
def picture(name,out,det,size):
    # four grey pictures in one file: the slope of the cloth sideways and upward, how shaded it is, and the ink (dark seams, bright trim)
    from PIL import Image
    n=out['n_'+det]; ao=out['ao']/255; ao=(255*np.where(ao<.7,ao+.5*(1-ao/.7)**2,ao)).astype(np.uint8)   # cloth that lay pressed under the hood at the cutting table is only dim, since it opens up when the rider moves
    t=[n[...,0],n[...,1],ao,out['ink_'+det]]; t=[np.asarray(Image.fromarray(a[::-1]).resize((size,size),Image.LANCZOS)) for a in t]
    Image.fromarray(np.block([[t[0],t[1]],[t[2],t[3]]])).convert('RGB').save(f'out/{det}.webp',quality=82,method=6); print(det,os.path.getsize(f'out/{det}.webp')//1024,'KB',flush=True)
def finish(low,top,names,size=1536):
    r=D.pickle.load(open(f'out/{low}-{top}.pkl','rb')); m=r['mats']
    R={}
    for n in ('low','top'):
        x=r[n]; k=x['n0']; R[n]=dict(q=x['q0'],v=x['v'][:k],o=x['o'][:k],w=x['w'][:k],W=x['W'][:k],stand=x['lo_stand'],deep=x['lo_deep'],rest=x['lo_rest'],bent=x['lo_bent'],n_stand=x['nl_stand'],n_deep=x['nl_deep'],P=x['P'],m=m)
    meshes=lambda p:[(R[n][p],[tuple(a) for a in R[n]['q']]) for n in ('low','top')]
    for n,nm in names.items():
        x=R[n]; out=np.load(f'out/{nm}.out.npz'); ao,ao2=G.shade(x['stand'],x['n_stand'],meshes('stand'),32),G.shade(x['deep'],x['n_deep'],meshes('deep'),32); ao,ao2=soft(ao,x['q'],3),soft(ao2,x['q'],3)
        hid=(x['v'][:,1]>-.05) if n=='low' else None   # pants the shortest jacket always covers
        write(nm,pack(x,n,x['P'],ao,ao2,out['uv0'],hid),n,x['P']); [picture(nm,out,k[2:],size) for k in out.files if k.startswith('n_')]
if __name__=='__main__': low,top=sys.argv[1:3]; finish(low,top,{**({'low':low} if f'{low} {top}' in ('wide hoodie','baggy shell') else {}),'top':top})
