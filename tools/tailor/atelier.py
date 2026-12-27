"""The sewing room. Runs inside Blender (built for 5.1): takes the draped cloth from drape.py, lays the pattern pieces out flat, and adds what a
real garment has: seams with their puckers and stitching, zips, pockets, ribbing, cuffs. The folds and all of that are then baked into pictures the game wraps
round a light mesh. Reads <name>.in.npz, writes <name>.out.npz and a .blend to look at."""
import bpy, numpy as np, os, math, time, hoods
M=1.75; TH, SHN, TOR, UP, FO, HIPW, SH = .235, .245, .3, .175, .145, .052, .112; SPLAY, ARM = .2, .85; HEADY=TOR+.092
def ease(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def limb(x,y,z,ox,oy,a,l):
    dx,dy=math.sin(a),-math.cos(a); return ((x-ox)*dx+(y-oy)*dy)/l, -(x-ox)*dy+(y-oy)*dx
hipk=(HIPW+math.sin(SPLAY)*TH,-math.cos(SPLAY)*TH); elb=(SH+math.sin(ARM)*UP,TOR*.88-math.cos(ARM)*UP)
def h3(i): i=np.floor(i).astype(np.int64); n=(i[...,0]*73856093)^(i[...,1]*19349663)^(i[...,2]*83492791); n=(n^(n>>13))*1274126177&0x7fffffff; return (n%10007)/10007.
def noise(p):
    i=np.floor(p); f=p-i; f=f*f*(3-2*f); o=0
    for c in range(8): k=np.array([c&1,c>>1&1,c>>2]); o=o+h3(i+k)*np.prod(np.where(k==1,f,1-f),-1)
    return o
def box(x,y,cx,cy,w,h,r=.006): a,b=np.abs(x-cx)-w/2+r,np.abs(y-cy)-h/2+r; return np.hypot(np.maximum(a,0),np.maximum(b,0))+np.minimum(np.maximum(a,b),0)-r
line=lambda d,w: np.clip(1.5-np.abs(d)/w,0,1)

HEM={'shell':-.112,'anorak':-.1,'zipup':-.1,'fleece':-.1,'hoodie':-.085,'hoodup':-.085,'puffer':-.07,'flannel':-.1,'tee':-.095,'vest':-.075,'workvest':-.095} # as in garment.py
UP_=('shell','hoodup'); HOODS={'hoodie':{},'anorak':dict(bag=True),'zipup':dict(bag=True),'fleece':dict(bag=True)}
VESTS={'vest':-.03,'workvest':-.04} # how far down the arm the armhole is cut
class Sheet:
    """Height in metres and ink: under 0 is a darker line, over 0 is trim (zip teeth, snaps)."""
    def __init__(s,cut): s.P=cut*M; s.h=np.zeros(cut.shape[:-1],np.float32); s.ink=np.zeros_like(s.h); s.n1=noise(s.P*70); s.n2=noise(s.P*170+9)
    def dash(s,d,along,on=1.,at=0.):
        k=line(d-at,.0009)*on; s.h-=k*(.0005+.0004*(np.abs((along/.0042)%1-.5)<.33)); s.h+=k*(np.abs((along/.0042)%1-.5)<.33)*.0011; s.ink-=k*.16
    def seam(s,d,along,on=1.,lap=1,top=(.006,),pucker=1.):
        near=np.exp(-(d/.011)**2)*on; s.h+=near*pucker*.0011*(np.sin(along*430+s.n1*9)*(.3+s.n2)); s.h-=line(d,.0011)*on*.0013
        if lap: s.h+=ease(-.0012,.0012,d*lap)*np.exp(-np.maximum(d*lap,0)/.02)*.0009*on
        s.ink-=line(d,.0011)*on*.42
        for t in top: s.dash(d*(lap or 1),along,on,t); 
        if not lap: [s.dash(d,along,on,-t) for t in top]
    def patch(s,d,along,on=1.,thick=.0026,top=(.0025,.0085)):
        s.h+=(1-ease(-.0018,.0008,d))*thick*on; s.ink-=line(d-.0008,.0012)*on*.5
        s.h+=np.exp(-((d+.006)/.008)**2)*(d<0)*on*.0009*np.sin(along*300+s.n1*8)
        for t in top: s.dash(-d,along,on*(d<0),t)
    def zip(s,d,along,on=1.,garage=.006):
        s.h-=(1-ease(garage*.75,garage*1.15,np.abs(d)))*.0022*on; c=line(d,.0021)*on; s.h+=c*(.0016+.0011*(np.sin(along*2100)>0)); s.ink=np.where(c>.3,.75,s.ink); k=(np.abs(d)<garage)*on*(c<=.3); s.ink=np.where(k>.5,-.55,s.ink)
        for t in (garage*1.6,): s.dash(np.abs(d),along,on,t); s.ink-=line(np.abs(d)-garage,.0009)*on*.3
    def snap(s,x,y,cx,cy,r=.0065,on=1.): q=np.hypot(x-cx,y-cy)/r; m=(q<1)*on; s.h+=m*(.0022*np.sqrt(np.clip(1-q*q,0,1))+.0005); s.h-=np.exp(-((q-.55)/.12)**2)*m*.0008; s.ink=np.where(m>.5,.6,s.ink)
    def rib(s,around,on,pitch=.0062): w=np.sin(around/pitch*2*np.pi); s.h+=on*w*.0011; s.ink+=on*(w-1)*.09

def tailor(kind,detail,cut):
    x,y,z=cut[...,0],cut[...,1],cut[...,2]; ax=np.abs(x); S=Sheet(cut); X,Y,Z=x*M,y*M,z*M; AX=np.abs(X); fr=z>0
    if kind=='low':
        t,o1=limb(ax,y,z,HIPW,0,SPLAY,TH); u,_=limb(ax,y,z,*hipk,SPLAY,SHN); l=np.where(t<1,t*TH,TH+u*SHN)*M; phi=np.arctan2(z,o1-.005); r=.122; a=phi*r; back=(np.pi-np.abs(phi))*r
        leg=ease(-.06,-.1,y); end=(TH+1.235*SHN)*M
        S.seam(a,l,leg,1,(.006,.0125)); S.seam(back*np.sign(phi),l,leg,1,(.006,)); S.seam(X,Y+Z,1-leg,1,(.006,.012))
        f=a-np.pi/2*r     # 0 down the front of the leg
        knee=TH*M
        for at,b in ((knee-.085,1),(knee+.075,-1)): S.seam(l-at-b*2.2*f*f,f,leg*(np.abs(f)<.12),b,(.006,.012))
        S.h+=leg*(np.abs(f)<.12)*ease(knee-.09,knee-.08,l-2.2*f*f)*(1-ease(knee+.07,knee+.08,l+2.2*f*f))*.0006
        if detail=='wide':
            on=leg; c=(.012,knee-.12); S.patch(box(a,l,*c,.17,.2,.012),a+l,on,.0042); S.seam(a-c[0],l,on*(box(a,l,*c,.17,.2)<-.01),0,(.004,),.4)
            S.patch(box(a,l,c[0],c[1]-.092,.182,.066,.01),a+l,on,.0036); [S.snap(a,l,c[0]+s*.062,c[1]-.076,.0068,on) for s in (-1,1)]
        else:
            S.zip(a+.021,l,leg*(l>knee-.2)*(l<knee+.02)); S.patch(box(a,l,-.021,knee+.03,.03,.022,.004),l,leg,.0016,(.003,))
            S.zip(a-.0,l,leg*(l>end-.2),.0055)
            bk=box(a+np.pi/2*r+.02,l,0,.2,.12,.13,.008); S.patch(bk,a+l,leg,.002)
        kick=(back<.075)&(l>end-.13); S.patch(np.maximum(back-.075,(end-.13)-l),l+a,leg,.0016); S.ink-=kick*leg*.12
        S.seam(l-(end-.024),a,leg,-1,(.004,.010)); S.h+=(l>end-.02)*leg*.0012
        return S
    q,o1=limb(ax,y,z,SH,TOR*.88,ARM,UP); w,o2=limb(ax,y,z,*elb,ARM,FO); l=np.where(q<1,q*UP,UP+w*FO)*M; phi=np.arctan2(z,o1); a=phi*.087; under=(np.pi-np.abs(phi))*.087
    slv=ease(.115,.075,np.abs(o1))*ease(-.12,-.02,q)*(ax>SH*.8); slv=slv*(detail not in VESTS); cuffl=(UP+FO*.99)*M; body=1-slv; hem=HEM[detail]*M; hood=ease(TOR+.028,TOR+.04,y)*(ax<.13) if detail in UP_ else np.zeros_like(x)
    tor=body*(1-hood)*(1-ease(TOR-.02,TOR,y) if detail not in UP_ else 1); arm=slv; down=HOODS.get(detail); lie=0*x
    if down is not None: # the sack of a hood that is down has none of the seams of the back behind it
        d,out,rim,wide=hoods.sack(x,y,z,down); lie=ease(.008,.004,np.abs(d))*(y>TOR-.13)*(z<(-.0 if down else .06)); tor=tor*(1-lie); turn=np.arctan2(x,-z)*.1*M; outer=lie*ease(-.011,-.007,out-wide); S.seam((rim-y)*M-.03,turn,outer,-1,(.003,.007)); S.seam(X,Y,lie*(z<-.03),1,(.004,.008))
    # drop shoulder seam, side seams, under-sleeve seam
    detail in VESTS or S.seam((q-.02)*UP*M,a,(ax>SH*.7)*(np.abs(o1)<.11),1,(.006,.012) if detail in ('shell','zipup','anorak') else (.004,.008)); S.seam(under*np.sign(phi),l,arm,1,(.006,)); S.seam(Z+.004,Y,tor*(ax>.07)*(y<TOR*.62),1,(.006,))
    if detail in UP_: h,e=hoods.hooded(x,y,z,dict(zip=1) if detail=='shell' else {}); S.seam(-e*M-.03,Y+X,hood*1.,-1,(.003,.007))
    if detail in ('hoodie','hoodup'):
        rh=ease(hem+.056,hem+.053,Y)*tor; rc=ease(cuffl-.075,cuffl-.072,l)*arm; S.rib(np.arctan2(x,z)*.18,rh); S.rib(a,rc); S.seam(Y-hem-.057,X+Z,tor,1,(.004,.008)); S.seam(l-cuffl+.077,a,arm,-1,(.004,.008))
        k=np.maximum(AX*.80+np.maximum(Y-.015,0)*.6-.135,np.abs(Y-.023)-.085); S.patch(k,X+Y,tor*fr,.0045,(.003,.009))
        
        for s in (-1,1): # the eyelets the cords come out of. The cords themselves are loose (public/wear.js)
            S.snap(X,Y,s*.036,TOR*M-.045,.0055,fr*1.)
        S.seam(np.hypot(x/.075,(z+.004)/.072)*.075*M-.075*M,X+Z,(np.abs(y-TOR+.02)<.05)*(1-arm)*(z<.02)*(1-lie)*(detail=='hoodie'),1,(.005,),.6)
        S.seam(AX-.058-.02*(z<0),Z+Y,hood,-1,(.004,.008)); S.seam(Y-(TOR+.034)*M,X+Z,(ax<.13)*((z<.03)|(ax>.05))*(detail=='hoodup'),1,(.004,.008))
        S.h+=(S.n2-.5)*.0009
        return S
    if detail in VESTS: # the armhole is bound with a stitched edge
        off=np.abs(o1); rim_=np.minimum((.074-off)*-1.,9.); ed=np.maximum(VESTS[detail]-q,0)*UP; ed=np.where((off<.074)&(ax>.075),ed,np.hypot(ed*0,np.maximum(off-.074,0))+np.where(ax>.075,0,.05)); on=(ed<.03)*(y>.12); S.seam(ed*M-.012,Y+Z,on,-1,(.003,)); S.h+=(ed*M<.012)*on*.0012
    if detail in ('puffer','vest'):
        ul=(l/M-.02*UP)/.054; ub=(y-HEM[detail]-.022)/.058; u=np.where(arm>.5,ul,ub); dist=np.minimum(u%1,1-u%1)*np.where(arm>.5,.054,.058)*M; al=np.where(arm>.5,a,np.arctan2(x,z)*.2); on=np.where(y>TOR-.02,0,1.)*(l<cuffl-.05)*(Y>hem+.02)
        # the thread gathers the shell: short fine puckers that run straight out from every stitched line and die away
        S.h+=np.exp(-dist/.009)*on*.0017*np.abs(np.sin(al*170+S.n1*2.2))**1.5*(.3+S.n2); S.h-=np.exp(-(dist/.0032)**2)*on*.002; S.dash(dist,al,on); S.ink-=np.exp(-(dist/.003)**2)*on*.3
        rc=ease(cuffl-.05,cuffl-.047,l)*arm; S.rib(a,rc); S.seam(l-cuffl+.052,a,arm,-1,()); S.patch(np.abs(X)-.022,Y,fr*1.,.0028,(.0035,)); S.zip(X,Y,fr*1.,.0066); S.seam(Y-hem-.022,X+Z,tor,1,(.004,))
        for q_ in (-1,1): S.zip(q_*X-.13-(Y-.0)*-.3,Y,tor*fr*(np.abs(Y-.01)<.08),.0056)
        S.seam(Y-(TOR-.012)*M,X+Z,body*1.,1,(.006,)); return S
    rad=np.hypot(x/.062,(z-.004)/.058)*.06*M
    if detail=='workvest': # canvas: a yoke, a zip under a snapped flap, two chest pockets, two big ones at the hips
        S.seam(Y-.205*M-AX*.1,X,tor*fr*(AX>.03),-1,(.004,.010)); S.seam(Y-.215*M+AX*.12,X,tor*(1-fr),-1,(.004,.010)); S.patch(np.abs(X-.004)-.024,Y,fr*1.,.0026,(.003,.0085)); [S.snap(X,Y,.017,(TOR+.018)*M-k*.105,.0062,fr*1.) for k in range(7)]
        for s in (-1,1):
            S.patch(box(X,Y,s*.108,.245,.1,.115,.008),X+Y,tor*fr,.0032,(.003,.009)); S.patch(box(X,Y,s*.108,.288,.108,.044,.006),X+Y,tor*fr,.0026,(.003,.009)); S.snap(X,Y,s*.108,.274,.006,tor*fr)
            S.patch(box(X,Y,s*.125,-.02,.15,.17,.01),X+Y,tor*fr,.004,(.003,.0095)); S.seam(np.abs(X-s*.125)*.3+Y-.045-.02,X,tor*fr*(box(X,Y,s*.125,-.02,.15,.17)<-.006),-1,(.003,.009))
        S.seam(Y-hem-.028,X+Z,tor,1,(.004,.010)); S.seam(Y-(TOR-.004)*M,X+Z,(ax<.09)*1.,1,(.005,)); S.h+=(S.n2-.5)*.0005; return S
    if detail=='tee':
        turn=np.arctan2(x,z); near=rad<.074*M; k=np.clip(((turn+np.pi)/(2*np.pi)*48).astype(int),0,47); top=np.array([y[near&(k==i)].max(initial=TOR-.06) for i in range(48)]); top=np.convolve(np.r_[top[-2:],top,top[:2]],np.ones(5)/5,'valid'); edge=np.maximum(rad-.069*M,(np.interp(turn,(np.arange(48)+.5)/48*2*np.pi-np.pi,top,period=2*np.pi)-.011-y)*M); rib=1-ease(-.002,.002,edge); S.rib(np.arctan2(x,z)*.11,rib,.0032); S.seam(edge-.002,X+Z,(y>TOR-.09)*1.,1,(.004,),.7); S.seam(Z+.006,X,(ax<SH)*(y>TOR-.05)*(1-rib),1,(.004,),.5)
        end=.62*UP*M; [S.dash(l,a,arm,end-t) for t in (.018,.022)]; [S.dash(Y,X+Z,tor,hem+t) for t in (.02,.024)]; S.h+=((l>end-.02)*arm+(Y<hem+.022)*tor)*.0008; return S
    if detail=='flannel':
        S.patch(np.abs(X)-.016,Y,fr*tor,.0016,(.003,)); [S.snap(X,Y,0,(TOR-.035)*M-k*.088,.0052,fr*1.) for k in range(8)]
        for s in (-1,1): # chest pockets with pointed flaps and a button
            cx,cy=s*.098,.262; pk=np.maximum(box(X,Y,cx,cy,.108,.125,.006),-(Y-cy+.0625)+np.abs(X-cx)*-.0+.0); S.patch(pk,X+Y,tor*fr,.0016,(.0025,)); S.patch(np.maximum(box(X,Y,cx,cy+.036,.114,.066,.004),(cy+.004)-Y+np.abs(X-cx)*.32-.006),X+Y,tor*fr,.0018,(.0025,.007)); S.snap(X,Y,cx,cy+.02,.0048,tor*fr)
        S.seam(Y-.235*M,X,tor*(1-fr),1,(.004,.009)); S.seam(l-cuffl+.062,a,arm,-1,(.003,.055)); S.snap(l,a,cuffl-.032,.02,.0048,arm); [S.dash(Y,X+Z,tor,hem+t) for t in (.007,.012)]
        S.seam(Y-(TOR-.012)*M,X+Z,(rad<.085*M)*1.,1,(.004,),.5); return S
    # jackets
    yf,yb=.192*M,.215*M; S.seam(Y-yf-AX*.12,X,tor*fr*(1-(AX<.012)),-1,(.006,.012)); S.seam(Y-yb+AX*.1,X,tor*(1-fr),-1,(.006,.012))
    S.seam(l-UP*M+.02-.06*np.cos(phi),a,arm*(np.cos(phi)<.6),1,(.006,)); S.seam(l-UP*M-.05+.05*np.cos(phi),a,arm*(np.cos(phi)<.6),-1,(.006,))
    # cuffs: a stitched edge and a hook-and-loop tab
    S.seam(l-cuffl+.03,a,arm,-1,(.004,)); tab=box(l,a,cuffl-.034,.03,.034,.095,.008); S.patch(tab,a,arm,.0032,(.003,)); S.seam(Y-hem-.026,X+Z,tor,1,(.004,))
    top=(TOR+.012)*M
    if detail in ('shell','zipup'):
        S.patch(np.maximum(np.abs(X-.004)-.021,Y-top-.02),Y,fr*1.,.0024,(.003,)); S.zip(X-.004,Y,fr*1.*(Y<top+.05),.0062)
        for s in (-1,1):
            dx=s*X-.115-(Y-.02)*-.32; S.zip(dx,Y,tor*fr*(np.abs(Y-.035)<.085),.0056); S.h+=tor*fr*np.exp(-np.maximum(np.abs(dx)-.008,0)/.01)*(np.abs(Y-.035)<.09)*.001
        S.zip(X-.088-(Y-.27)*.1,Y,tor*fr*(np.abs(Y-.27)<.06),.005)
        S.patch(box(X,Y,-.1,.275,.05,.028,.004),X+Y,tor*fr,.0012,(.0025,))       # a blank badge
        hd=hood; S.seam(AX-.058-.02*(z<0),Z+Y,hd,-1,(.006,.012)); S.seam(Y-(TOR+.034)*M,X+Z,1.*(ax<.13)*((z<.03)|(ax>.05)),1,(.006,))
        S.patch(box(X,Y,0,(HEADY+.0)*M,.034,.05,.006),X+Y,hd*(z<-.03),.0022,(.003,)); S.snap(X,Y,0,HEADY*M,.007,hd*(z<-.03))
    elif detail=='fleece': # a teddy fleece: full zip, bound edges, one woven chest pocket
        S.patch(np.abs(X)-.014,Y,fr*1.,.0016,(.003,)); S.zip(X,Y,fr*1.,.0062); S.patch(np.maximum(box(X,Y,.098,.275,.118,.13,.008),-9),X+Y,tor*fr,.0034,(.003,.0085)); S.zip(Y-.325,X,tor*fr*(np.abs(X-.098)<.05),.005)
        for s in (-1,1): S.zip(s*X-.15-(Y-.02)*-.2,Y,tor*fr*(np.abs(Y-.01)<.08),.0052)
        S.seam(Y-(TOR-.002)*M,X+Z,(ax<.09)*1.,1,(.005,)); S.seam(Y-hem-.03,X+Z,tor,1,(.004,))
    else: # anorak: half zip up through the collar, a storm flap, one big front pocket with a flap, hand warmers behind it
        S.patch(np.maximum(np.abs(X)-.022,.115*M-Y),Y,fr*1.,.0022,(.003,)); S.zip(X,Y,fr*1.*(Y>.215),.0062); S.patch(box(X,Y,.0,.207,.03,.02,.004),X+Y,fr*1.,.0014,(.0025,))
        S.patch(box(X,Y,0,.062,.29,.2,.012),X+Y,tor*fr,.0048,(.003,.010)); S.patch(box(X,Y,0,.152,.302,.052,.008),X+Y,tor*fr,.0036,(.003,.009)); [S.snap(X,Y,s*.115,.141,.007,tor*fr) for s in (-1,1)]
        for s in (-1,1): S.zip(s*X-.13+(Y-.05)*.14,Y,tor*fr*(np.abs(Y-.045)<.065),.005)
        S.seam(Y-(TOR-.002)*M,X+Z,(ax<.09)*1.,1,(.005,)); S.patch(box(X,Y,.0,(TOR-.06)*M,.05,.024,.004),X+Y,tor*(1-fr),.0012,(.0025,))
    return S

# ---------- blender ----------
bl=lambda v: np.c_[v[:,0],-v[:,2],v[:,1]]*M
def mesh(name,v,q,uv=None,att={},smooth=True):
    m=bpy.data.meshes.new(name); tri=q[:,2]==q[:,3]; cnt=np.where(tri,3,4); keep=np.ones(q.shape,bool); keep[:,3]=~tri
    m.vertices.add(len(v)); m.vertices.foreach_set('co',bl(v).astype(np.float32).ravel()); m.loops.add(int(cnt.sum())); m.loops.foreach_set('vertex_index',q[keep].astype(np.int32)); m.polygons.add(len(q)); m.polygons.foreach_set('loop_start',np.r_[0,np.cumsum(cnt)[:-1]].astype(np.int32)); m.update(calc_edges=True)
    if uv is not None: u=m.uv_layers.new(name='map'); u.data.foreach_set('uv',uv[keep].astype(np.float32).ravel())
    for k,a in att.items(): t=m.attributes.new(k,'FLOAT_VECTOR','POINT'); t.data.foreach_set('vector',a.astype(np.float32).ravel())
    if smooth: m.polygons.foreach_set('use_smooth',np.ones(len(q),bool))
    o=bpy.data.objects.new(name,m); bpy.context.scene.collection.objects.link(o); return o
def only(o): bpy.context.view_layer.update(); [x.select_set(False) for x in bpy.context.view_layer.objects if x]; o.select_set(True); bpy.context.view_layer.objects.active=o
def pieces(kind,c,hood,sack=None):
    """which pattern piece each face belongs to"""
    x,y,z=c.T; ax=np.abs(x); right=(x<0)*1
    if kind=='low':
        t,o=limb(ax,y,z,HIPW,0,SPLAY,TH); return right*2+(z>-.004)
    q,o=limb(ax,y,z,SH,TOR*.88,ARM,UP); slv=(q>.02)&(np.abs(o)<.11)&(ax>SH*.9); f=(z>-.002)*1
    lab=np.where(slv,2+right*2+f,f); up=y>(TOR+.034 if hood else TOR-.004); lab=np.where(up&~slv,(6+right) if hood else 6+right+2*(np.hypot(x,z+.005)>.066+.0*x),lab)
    if sack is not None: # the open sack: its outside and its lining are pieces of their own
        d,out,rim,wide=hoods.sack(x,y,z,sack); on=(np.abs(d)<.006)&(out>.004)&((z<.02)|(not sack))&~slv; lab=np.where(on,np.where(out-wide>-.006,12+right,14+right),lab)
    return lab
def unwrap(v,q,lab,size):
    o=mesh('flat',v,q,np.zeros((*q.shape,2)),smooth=False); me=o.data; ed={}
    for i,p in enumerate(me.polygons):
        for e in p.edge_keys: ed.setdefault(e,[]).append(lab[i])
    seam=np.array([len(set(ed[tuple(sorted(e.vertices))]))>1 for e in me.edges]); me.edges.foreach_set('use_seam',seam); only(o)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.unwrap(method='MINIMUM_STRETCH',iterations=30,margin=.004); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(rotate=True,margin_method='FRACTION',margin=6/size); bpy.ops.object.mode_set(mode='OBJECT')
    u=np.empty(len(me.loops)*2,np.float32); me.uv_layers[0].data.foreach_get('uv',u); u=u.reshape(-1,2); out=np.empty((*q.shape,2),np.float32); tri=q[:,2]==q[:,3]; keep=np.ones(q.shape,bool); keep[:,3]=~tri; out[keep]=u; out[tri,3]=out[tri,2]; bpy.data.objects.remove(o); return out
def image(name,size,data=None,fl=True):
    i=bpy.data.images.new(name,size,size,alpha=False,float_buffer=fl); i.colorspace_settings.name='Non-Color'
    if data is not None: i.pixels.foreach_set(np.concatenate([np.broadcast_to(data[...,None],(*data.shape,3)) if data.ndim==2 else data,np.ones((*data.shape[:2],1))],-1).astype(np.float32).ravel())
    return i
def read(i,size): a=np.empty(size*size*4,np.float32); i.pixels.foreach_get(a); return a.reshape(size,size,4)[...,:3]
def bake(o,size,kind,src=None,height=None,samples=1,margin=12):
    m=bpy.data.materials.new('bake'); m.use_nodes=True; n=m.node_tree.nodes; n.clear(); L=m.node_tree.links.new; out=n.new('ShaderNodeOutputMaterial'); im=image('t',size); t=n.new('ShaderNodeTexImage'); t.image=im
    if kind=='EMIT': e=n.new('ShaderNodeEmission'); a=n.new('ShaderNodeAttribute') if src!='pos' else n.new('ShaderNodeNewGeometry'); L(a.outputs['Vector' if src!='pos' else 'Position'],e.inputs[0]); L(e.outputs[0],out.inputs[0]); 
    else:
        b=n.new('ShaderNodeBsdfDiffuse'); L(b.outputs[0],out.inputs[0])
        if height is not None: h=n.new('ShaderNodeTexImage'); h.image=height; h.interpolation='Cubic'; k=n.new('ShaderNodeBump'); k.inputs['Strength'].default_value=1; k.inputs['Distance'].default_value=1; L(h.outputs[0],k.inputs['Height']); L(k.outputs[0],b.inputs['Normal'])
    if kind=='EMIT' and src!='pos': a.attribute_name=src
    n.active=t; t.select=True; o.data.materials.clear(); o.data.materials.append(m); only(o); [setattr(x,'hide_render',x is not o) for x in bpy.data.objects]; s=bpy.context.scene; s.cycles.samples=samples; k={'normal_space':'OBJECT'} if kind=='NORMAL' else {}
    bpy.ops.object.bake(type=kind,margin=margin,margin_type='EXTEND',use_clear=True,**k); a=read(im,size); bpy.data.images.remove(im); bpy.data.materials.remove(m); return a
def setup():
    bpy.ops.wm.read_factory_settings(use_empty=True) if bpy.app.background else [bpy.data.objects.remove(o) for o in list(bpy.data.objects)]
    s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.device='GPU' if any(d.type=='METAL' for d in devices()) else 'CPU'; s.cycles.use_denoising=False; w=s.world or bpy.data.worlds.new('w'); s.world=w
def devices():
    try: c=bpy.context.preferences.addons['cycles'].preferences; c.get_devices(); return [d for d in c.devices if d.use]
    except Exception: return []
yup=lambda n: np.stack([n[...,0],n[...,2],-n[...,1]],-1)
def crease(o,frames=9,extra=.022):
    # a last short cloth simulation on the fine mesh: a touch too much fabric, held near its shape, so it buckles into small sharp creases
    only(o); n=len(o.data.vertices); c=np.empty(n*3,np.float32); o.data.vertices.foreach_get('co',c); was=c.reshape(-1,3).copy(); g=o.vertex_groups.new(name='hold'); g.add(range(n),.16,'REPLACE')
    m=o.modifiers.new('Cloth','CLOTH'); k=m.settings; k.quality=4; k.mass=.15; k.air_damping=4; k.tension_stiffness=k.compression_stiffness=30; k.shear_stiffness=12; k.bending_stiffness=.05; k.vertex_group_mass='hold'; k.pin_stiffness=.6; k.shrink_min=-extra; k.effector_weights.gravity=.15; m.collision_settings.use_self_collision=False; m.collision_settings.use_collision=False
    s=bpy.context.scene; m.point_cache.frame_start=1; m.point_cache.frame_end=frames
    for f in range(1,frames+1): s.frame_set(f)
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()); e.data.vertices.foreach_get('co',c); now=c.reshape(-1,3).copy(); s.frame_set(1); o.modifiers.remove(m); d=now-was; l=np.linalg.norm(d,axis=1); print('crease',l.mean(),l.max(),flush=True)
    d*=np.minimum(1,.006/np.maximum(l,1e-9))[:,None]; d[~np.isfinite(d).all(1)]=0; o.data.vertices.foreach_set('co',(was+d).astype(np.float32).ravel()); o.data.update()
def sew(folder,name,details,size=2048,fine=True):
    t0=time.time(); d=np.load(f'{folder}/{name}.in.npz'); kind=str(d['kind']); q0,q,parent,corner=d['q0'],d['q'],d['parent'],d['corner']; n0=int(d['n0']); lap=lambda s:print(name,s,round(time.time()-t0,1),flush=True)
    c0=d['cut'][:n0]; lab=pieces(kind,c0[q0].mean(1),name in UP_,{'hoodie':{},'jacket':dict(bag=True)}.get(name)); uv0=unwrap(c0,q0,lab,size); lap('flat')
    r=np.arange(len(parent)); g=lambda k:uv0[parent,(corner+k)%4]; mid=uv0[parent].mean(1); tr=q0[parent,2]==q0[parent,3]; mid[tr]=uv0[parent[tr],:3].mean(1); prev=(g(0)+g(3))/2; prev[tr&(corner==0)]=((uv0[parent,0]+uv0[parent,2])/2)[tr&(corner==0)]; nxt=(g(0)+g(1))/2; nxt[tr&(corner==2)]=((uv0[parent,2]+uv0[parent,0])/2)[tr&(corner==2)]
    uv=np.stack([g(0),nxt,mid,prev],1); hi=mesh(name+' cloth',d['stand'],q,uv,{'cut':d['cut']}); sub=hi.modifiers.new('fine','SUBSURF'); sub.levels=sub.render_levels=1; sub.uv_smooth='NONE'; only(hi); bpy.ops.object.modifier_apply(modifier='fine'); (fine and name!='puffer') and crease(hi); lap('creased')
    cut=bake(hi,size,'EMIT','cut',margin=24); ao=bake(hi,size,'AO',samples=48)[...,0]; lap('cut and shade')
    lo=mesh(name+' game',d['low'],q0,uv0); lo.data.normals_split_custom_set_from_vertices(bl(d['nlow'])/M); lo.hide_render=False
    N=bake(lo,size,'NORMAL')*2-1; P=bake(lo,size,'EMIT','pos',margin=24); lap('game mesh')
    out=dict(uv0=uv0,ao=(ao*255).astype(np.uint8)); Pu=np.gradient(P,axis=1); Pv=np.gradient(P,axis=0); g=lambda a,b:np.cross(a,b); gu,gv=g(Pv,N),g(N,Pu); k=1/np.maximum(np.maximum((gu*gu).sum(-1),(gv*gv).sum(-1)),1e-20)**.5; gu*=k[...,None]; gv*=k[...,None]; B=np.stack([gu,gv,N],-1); bad=np.abs(np.linalg.det(B))<.05; B[bad]=np.eye(3); first=None
    for dn in details:
        S=tailor(kind,dn,cut); hm=image('h',size,S.h.astype(np.float32)); n=bake(hi,size,'NORMAL',height=hm)*2-1; t=np.linalg.solve(B,n[...,None])[...,0]; t[bad]=(0,0,1); t/=np.maximum(np.linalg.norm(t,axis=-1,keepdims=True),1e-6); t[...,2]=np.maximum(t[...,2],.15)
        out['n_'+dn]=np.round((t[...,:2]*.5+.5)*255).clip(0,255).astype(np.uint8); out['ink_'+dn]=np.round((S.ink.clip(-1,1)*.5+.5)*255).astype(np.uint8); lap(dn); first=first or (hm,S)
        im=image(dn+' ink',size,np.clip(.62*(1+S.ink.clip(-1,0)*.8),0,1)*np.where(S.ink>.3,.15,1)); im.pack(); hm.name=dn+' height'; hm.pack(); im['detail']=dn
    np.savez(f'{folder}/{name}.out.npz',**out); lo.hide_render=True; hi.hide_render=False; lo.hide_viewport=True; lap('saved'); return hi,lo
def dress(o,detail,color,rough=.85):
    m=bpy.data.materials.new(detail+' fabric'); m.use_nodes=True; n=m.node_tree.nodes; L=m.node_tree.links.new; b=n['Principled BSDF']; b.inputs['Roughness'].default_value=rough
    if 'Sheen Weight' in b.inputs: b.inputs['Sheen Weight'].default_value=.25
    h=n.new('ShaderNodeTexImage'); h.image=bpy.data.images[detail+' height']; h.interpolation='Cubic'; k=n.new('ShaderNodeBump'); k.inputs['Distance'].default_value=1; k.inputs['Strength'].default_value=1; L(h.outputs[0],k.inputs['Height']); L(k.outputs[0],b.inputs['Normal'])
    i=n.new('ShaderNodeTexImage'); i.image=bpy.data.images[detail+' ink']; x=n.new('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type='MULTIPLY'; x.inputs['Factor'].default_value=1; x.inputs['A'].default_value=(*[c/.62 for c in color],1); L(i.outputs[0],x.inputs['B']); L(x.outputs['Result'],b.inputs['Base Color']); o.data.materials.clear(); o.data.materials.append(m)
def photo(path,at,w=1200,h=1500,cam=((0,-5.2,.25),(0,0,-.02)),lens=85,samples=96):
    from mathutils import Vector
    s=bpy.context.scene; c=bpy.data.objects.get('cam') or bpy.data.objects.new('cam',bpy.data.cameras.new('cam')); (c.name in s.collection.objects) or s.collection.objects.link(c); c.location=cam[0]; c.rotation_euler=(Vector(cam[1])-Vector(cam[0])).to_track_quat('-Z','Y').to_euler(); c.data.lens=lens; s.camera=c
    if 'key' not in bpy.data.objects:
        for nm,e,sz,loc in (('key',260,1.2,(-2.4,-2.6,2.6)),('rim',300,1.5,(2.6,2.2,2)),('fill',45,3,(3,-3,.5))): l=bpy.data.objects.new(nm,bpy.data.lights.new(nm,'AREA')); l.data.energy=e; l.data.size=sz; l.location=loc; l.rotation_euler=(-Vector(loc)).to_track_quat('-Z','Y').to_euler(); s.collection.objects.link(l)
        s.world.use_nodes=True; g=s.world.node_tree.nodes.get('Background') or s.world.node_tree.nodes.new('ShaderNodeBackground'); g.inputs[0].default_value=(.16,.19,.24,1); g.inputs[1].default_value=.9
    s.cycles.samples=samples; s.cycles.use_denoising=True; s.render.resolution_x=w; s.render.resolution_y=h; s.render.resolution_percentage=100; s.render.image_settings.file_format='JPEG'; s.render.filepath=path; s.view_settings.view_transform='AgX'; bpy.ops.render.render(write_still=True)
