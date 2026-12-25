import os
OUT=os.path.abspath('out') # Blender needs a full path

import drape as D, garment as G, numpy as np, json, sys
SC=32767/.72
def pack(r,kind,P,ao,ao2,hidden=None):
    q=r['q']; keep=np.ones(len(r['v']),bool)
    if hidden is not None: keep=~hidden
    f=[a for a in q if keep[a].any()]; used=np.unique(np.concatenate(f)); mp=-np.ones(len(keep),int); mp[used]=range(len(used)); tri=[]
    pos=r['stand']
    for a in f:
        a=list(a)
        if a[2]==a[3]: tri.append(a[:3]); continue
        if np.linalg.norm(pos[a[0]]-pos[a[2]])<np.linalg.norm(pos[a[1]]-pos[a[3]]): tri+= [[a[0],a[1],a[2]],[a[0],a[2],a[3]]]
        else: tri+= [[a[0],a[1],a[3]],[a[1],a[2],a[3]]]
    tri=mp[np.array(tri)].astype(np.uint16); u=used; qs=[tuple(a) for a in q]
    # normals are worked out in the draped pose, then turned back by each point's own bones, so shading matches the simulation
    def back(n,m): A=np.einsum('nb,bij->nij',r['W'],m)[:,:3,:3]; k=np.einsum('nji,nj->ni',A,n); return k/np.linalg.norm(k,axis=1,keepdims=True)
    n0,n1=back(r['n_stand'],r['m'][0]),back(r['n_deep'],r['m'][1])
    v=r['v']; ax=np.abs(v[:,0]); t,s=G.thigh.on(ax,v[:,1]),G.shin.on(ax,v[:,1]); a,b=G.upper.on(ax,v[:,1]),G.fore.on(ax,v[:,1]); arm=r['W'][:,6:10].sum(1)
    if kind=='low': wear=np.c_[np.clip(t,0,1)+np.clip(s/P['long']*1.05,0,1.1),(ax-G.thigh.x-.004-G.thigh.dx*G.TH*t)/(P['r'][1]*1.08),v[:,2]/(P['r'][1]*1.08)]
    else: wear=np.c_[np.where(arm>.3,np.clip(a,0,1)+np.clip(b,0,1.1),0),v[:,0],arm]
    I=lambda x,s:np.clip(np.round(x*s),-32767,32767).astype(np.int16)
    parts=dict(position=I(r['rest'][u],SC),dpos=I((r['bent']-r['rest'])[u],SC),cut=I(v[u],SC),wear=I(wear[u],10000),normal=np.c_[I(n0[u],127),0*u].astype(np.int8),dnor=np.c_[I(n1[u],127),0*u].astype(np.int8),open=np.c_[ao[u],ao2[u]].clip(0,1).__mul__(255).astype(np.uint8),bone=r['o'][u].astype(np.uint8),share=np.round(r['w'][u]*255).astype(np.uint8),index=tri)
    return parts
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
    open(f'out/{name}.cloth','wb').write(len(h).to_bytes(4,'little')+h+b''.join(blob)); print(name,len(parts['position']),'verts',len(parts['index']),'tris',at//1024,'KB',flush=True)
low,top=sys.argv[1:3]; r=D.run(low,top); D.pickle.dump(r,open(f'out/{low}-{top}.pkl','wb')); m=r['mats']; meshes=lambda p:[(r[n][p],[tuple(a) for a in r[n]['q']]) for n in ('low','top')]
for n,nm in (('low',low),('top',top)):
    x=r[n]; x['m']=m; ao,ao2=G.shade(x['stand'],x['n_stand'],meshes('stand'),32),G.shade(x['deep'],x['n_deep'],meshes('deep'),32)
    ao,ao2=soft(ao,x['q']),soft(ao2,x['q'])
    hid=(x['v'][:,1]>-.062) if n=='low' else None   # pants the shortest jacket always covers
    write(nm,pack(x,n,x['P'],ao,ao2,hid),n,x['P'])
if '-look' in sys.argv: D.look(r,OUT+'/'+low+'-'+top+'.jpg')
