"""Makes public/foley.mp3: every footstep, rail hit, rail slide and wind in one file, and public/foleymap.js, which says where each one is.
Recordings (raw/) are from Kenney's Impact Sounds, CC0, see SOURCES.md. Everything else is worked out here: snow as thousands of small grains
breaking under a boot, steel as the notes a pipe of that kind rings with.   python3 tools/foley/make.py   (needs numpy and ffmpeg)"""
import json, os, subprocess, sys
import numpy as np
SR=44100; HERE=os.path.dirname(os.path.abspath(__file__)); PUB=os.path.join(HERE,'../../public'); R=np.random.default_rng(226); TAU=2*np.pi
def raw(name,lo=0,hi=20000,rate=1.):
    a=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f'{HERE}/raw/{name}.mp3','-ac','1','-ar',str(int(SR/rate)),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).astype(float)
    a=band(a,lo,hi); return a/(abs(a).max()+1e-9)
def band(a,lo,hi,soft=.5):
    n=len(a)+4096; S=np.fft.rfft(a,n); f=np.fft.rfftfreq(n,1/SR)+1e-6; o=1/soft
    return np.fft.irfft(S/np.sqrt(1+(lo/f)**(2*o))/np.sqrt(1+(f/hi)**(2*o)),n)[:len(a)]
def mixdown(secs,*parts):
    out=np.zeros(int(secs*SR))
    for at,gain,a in parts:
        i=int(at*SR); m=min(len(a),len(out)-i)
        if m>0: out[i:i+m]+=gain*a[:m]
    k=min(len(out),int(.03*SR)); out[-k:]*=np.linspace(1,0,k)**2; return out
def bump(t,at,rise,fall): return np.where(t<at,np.exp(-((t-at)/rise)**2),np.exp(-((t-at)/fall)**2))
def noise(n): return R.standard_normal(n)

# ---------- snow ----------
def grains(secs,press,count,lo,hi,ring,steep):
    """`count` crystals breaking, most of them while the boot presses hardest. Each is a very short knock with a pitch of its own."""
    n=int(secs*SR); t=np.arange(n)/SR; p=press(t); c=np.cumsum(p); c/=c[-1]; out=np.zeros(n)
    for _ in range(count):
        i=int(np.searchsorted(c,R.random())); f=lo*(hi/lo)**R.random(); m=int(ring*SR*(.5+R.random())*(lo/f)**.3); m=min(m*4,n-i)
        if m<8: continue
        u=np.arange(m)/SR; tau=m/4/SR; a=R.random()**steep*p[i]
        out[i:i+m]+=a*np.sin(TAU*f*u+TAU*R.random())*np.exp(-u/tau)*np.minimum(1,u/.0008)
    return out/(abs(out).max()+1e-9)
def heeltoe(heel=.035,toe=.17,k=.7): return lambda t: bump(t,heel,.018,.06)+k*bump(t,toe,.05,.06)
def snow(i,kind):
    v=raw(f'footstep_snow_00{i}',60,3500,.94+.12*R.random()); toe=.15+.05*R.random(); hush=noise(int(.42*SR)); t=np.arange(len(hush))/SR; ht=heeltoe(toe=toe)
    if kind=='packed': return mixdown(.36,(0,.8,v),(0,.55,band(grains(.36,ht,1500,260,1500,.004,3),120,1500)),(0,.05,band(hush,1500,4000)*ht(t)))
    if kind=='powder':
        slow=lambda t: bump(t,.09,.06,.11)
        w=band(hush,70,420)*slow(t); return mixdown(.42,(0,.3,band(v,40,700)),(0,.8,w/abs(w).max()),(0,.22,band(grains(.42,slow,1800,200,700,.005,2),100,700)),(.03,.035,band(hush,2200,6000)*slow(t)))
    if kind=='crisp': return mixdown(.34,(0,.6,v),(0,.6,band(grains(.34,ht,700,500,3200,.003,4),300,3600)),(0,.28,band(grains(.34,ht,45,1200,4200,.006,2),900,5000)))
    if kind=='slush':
        wet=lambda t: bump(t,.05,.03,.09)+.5*bump(t,.22,.04,.05); w=band(hush,180,1300)*wet(t); g=np.zeros(len(hush))
        for _ in range(16): # bubbles closing: each one a small note going up
            i=int((.02+.3*R.random())*SR); m=int((.012+.02*R.random())*SR); u=np.arange(min(m*3,len(g)-i))/SR; f=350+700*R.random(); g[i:i+len(u)]+=R.random()*np.sin(TAU*f*(u+6*u*u))*np.exp(-u*SR/m)
        return mixdown(.4,(0,.45,v),(0,.6,w/abs(w).max()),(0,.35,g/abs(g).max()))

# ---------- hard floors ----------
def tap(lo,hi,ms): n=int(.06*SR); t=np.arange(n)/SR; a=band(noise(n)*np.exp(-t/(ms/1000)),lo,hi); return a/abs(a).max()
def floor(i,kind):
    j=i%4; k=i%3; late=.075+.03*R.random()
    if kind=='wood': # boards over a hollow: the boom of the floor, the knock of the sole, and the toe coming down after the heel
        return mixdown(.32,(0,.75,raw(f'footstep_wood_00{j}',50,900)),(0,.55,raw(f'impactWood_light_00{j}',150,2200,.82+.1*R.random())),(0,.1,tap(900,3800,2.5)),(late,.28,raw(f'impactWood_light_00{(j+1)%4}',150,1600,.74)))
    if kind=='stone': # no boom at all, a short dry tap and some grit under the sole
        return mixdown(.24,(0,.8,raw(f'footstep_concrete_00{j}',90,3000)),(0,.22,tap(700,4200,2)),(late,.3,raw(f'footstep_concrete_00{(j+1)%4}',120,2500,1.1)),(.01,.13,band(grains(.2,heeltoe(.03,.1,1),90,900,4200,.0025,3),700,5000)))
    if kind=='box': return mixdown(.36,(0,.8,raw(['impactPlank_medium_000','impactPlank_medium_002','impactPlank_medium_004'][k],80,1500,1.05)),(0,.3,tap(500,2500,3)),(late,.3,raw(f'impactSoft_medium_00{[0,1,3][k]}',60,900,1.3)))
    if kind=='metal': return mixdown(.5,(0,.75,raw(['impactPlate_light_001','impactPlate_light_002','impactPlate_light_004'][k],90,4000,.9)),(late,.3,raw(['impactTin_medium_000','impactTin_medium_003','impactTin_medium_004'][k],150,3000)))
def shell(i): # the hard sole of a ski boot
    return mixdown(.12,(0,.7,tap(900,3000,3)),(0,.5,raw(f'impactWood_light_00{i}',350,3000,1.7)),(.028+.01*R.random(),.35,tap(1200,3600,2)))

# ---------- rails ----------
def ring(secs,notes,bright=4000):
    """Notes of a body that was struck: [Hz, how loud, seconds until it is gone]. Each is two notes a hair apart, because no pipe is perfectly round."""
    t=np.arange(int(secs*SR))/SR; out=np.zeros(len(t))
    for f,g,T in notes:
        k=g/(1+(f/bright)**2)
        for d,h in ((-.0016,.6),(.0021,.5)): out+=k*h*np.sin(TAU*f*(1+d*(.6+.8*R.random()))*t+TAU*R.random())*np.exp(-6.9*t/(T*(.85+.3*R.random())))
    out*=np.minimum(1,t/.0006); return out/(abs(out).max()+1e-9)
def thud(hz,ms): t=np.arange(int(.2*SR))/SR; return np.sin(TAU*hz*(t+.004*(1-np.exp(-t/.02))))*np.exp(-t/(ms/1000))
# What each kind rings with when struck, and how long. A thin bar is high and clear, a wide tube low and hollow, a barrel a drum. Snow and a rider on top take most of the ring away.
NOTES={
 'rail':  [(438,.7,.34),(1046,1,.42),(1932,.8,.36),(3040,.5,.26),(4390,.3,.18)],
 'handrail':[(612,.6,.75),(1395,1,.95),(2518,.85,.8),(3890,.55,.55),(5480,.3,.35)],
 'tube':  [(236,.9,.5),(488,1,.55),(861,.75,.42),(1377,.45,.3),(2050,.25,.2)],
 'barrel':[(96,1,.55),(158,.9,.6),(247,.8,.55),(391,.55,.42),(640,.35,.3),(1015,.2,.2)],
 'edge':  [(880,.6,.16),(2210,.9,.18),(3650,.6,.13)],
 'bin':   [(131,.9,.5),(203,.9,.55),(352,.8,.5),(587,.7,.45),(941,.5,.35),(1530,.35,.25)]}
def hit(i,kind):
    j=[0,1,3][i%3]; gap=.016+.02*R.random(); slap=tap(700,3200,4)  # two skis, or nose and tail, never come down at the same instant
    M=lambda n,*a: raw(n,*a)
    if kind in('rail','handrail'):
        r=ring(.95 if kind=='handrail' else .6,NOTES[kind]); m=M(f'impactMetal_medium_00{j}',250,7000,1.0 if kind=='rail' else 1.25)
        return mixdown(len(r)/SR,(0,.6,r),(gap,.35,r),(0,.5,m),(gap,.28,m),(0,.3,slap),(0,.4,thud(118,26)))
    if kind=='tube': r=ring(.7,NOTES[kind],2500); m=M(f'impactMetal_medium_00{j}',150,3500,.62); return mixdown(.7,(0,.65,r),(gap,.4,r),(0,.45,m),(0,.3,slap),(0,.45,thud(96,34)))
    if kind=='barrel': r=ring(.8,NOTES[kind],1500); m=M(['impactPlate_heavy_000','impactPlate_heavy_002','impactPlate_heavy_004'][i%3],50,2500,.9); return mixdown(.8,(0,.7,r),(gap,.4,r),(0,.55,m),(0,.22,slap))
    if kind=='bin': r=ring(.7,NOTES[kind],2500); m=M(['impactPlate_medium_000','impactPlate_medium_002','impactPlate_medium_003'][i%3],60,5000); return mixdown(.75,(0,.45,r),(gap,.3,r),(0,.7,m),(0,.2,slap))
    if kind=='box': m=M(['impactPlank_medium_000','impactPlank_medium_002','impactPlank_medium_004'][i%3],60,2200); s=M(f'impactSoft_medium_00{j}',60,1500,1.4); return mixdown(.42,(0,.8,m),(gap,.4,m),(0,.45,slap),(gap,.35,slap),(0,.5,s),(0,.4,thud(104,40)))
    if kind=='edge': r=ring(.28,NOTES[kind]); m=M(f'impactWood_medium_00{[0,2,4][i%3]}',70,1500); return mixdown(.4,(0,.35,r),(gap,.22,r),(0,.7,m),(0,.3,slap),(0,.2,M(f'impactMetal_light_00{j}',600,7000,.9)))
    if kind=='stone': c=M(f'footstep_concrete_00{i%4}',70,3000,.85); g=band(grains(.22,lambda t:bump(t,.004,.004,.05),160,1200,5200,.002,3),900,6000); return mixdown(.3,(0,.9,c),(gap,.5,c),(0,.4,slap),(0,.28,g),(0,.16,ring(.12,[(2890,1,.07),(4310,.7,.05)],6000)))
    if kind=='wood': m=M(f'impactWood_medium_00{[0,2,4][i%3]}',70,2000,.9); l=M(f'impactWood_light_00{i%4}',150,2600,.8); return mixdown(.36,(0,.8,m),(gap,.45,l),(0,.45,l),(0,.14,band(grains(.2,lambda t:bump(t,.01,.006,.05),70,700,2600,.004,3),500,3000)))
    if kind=='wall': m=M(['impactPlank_medium_000','impactPlank_medium_002','impactPlank_medium_004'][i%3],60,2000,.8); return mixdown(.5,(0,.9,m),(gap+.012,.55,m),(0,.35,slap))

# ---------- sliding ----------
def around(secs,shape): # noise that joins its own start, with `shape(f)` as its spectrum
    n=int(secs*SR); f=np.fft.rfftfreq(n,1/SR)+1e-3; a=np.fft.irfft(shape(f)*np.exp(1j*TAU*R.random(len(f)))*np.sqrt(-2*np.log(R.random(len(f))+1e-12)),n); return a/np.sqrt(np.mean(a*a))
def bell(f,at,lo,hi): return 1/(1+(at/f)**(2*lo))/(1+(f/at)**(2*hi))
def peaks(f,notes,q,bright=4000): return sum(g/(1+(h/bright)**2)/np.sqrt(1+(q*(f/h-h/f))**2) for h,g,_ in notes)
def wander(secs,lo,hi,deep): # a slow, uneven swell that also joins up
    n=int(secs*SR); f=np.fft.rfftfreq(n,1/SR); S=np.where((f>=lo)&(f<=hi),1,0)*np.exp(1j*TAU*R.random(len(f))); S[0]=0; a=np.fft.irfft(S,n); return np.exp(deep*a/(np.sqrt(np.mean(a*a))+1e-12))
def ticks(secs,per,one): # small knocks all the way along
    n=int(secs*SR); out=np.zeros(n)
    for _ in range(int(per*secs)): a=one(); i=R.integers(n); out[(i+np.arange(len(a)))%n]+=R.random()**2*a
    return out/(np.sqrt(np.mean(out*out))+1e-9)
def slide(kind,secs=1.7):
    A=lambda s: around(secs,s); hiss=A(lambda f: bell(f,2600,1.2,1.6)); rub=A(lambda f: bell(f,900,1,1.3)); g=lambda k: k*k*(ring(.12,NOTES[kind]) if kind in NOTES else 1)
    if kind=='rail': a=1.0*A(lambda f: peaks(f,NOTES[kind],22))*wander(secs,6,38,.35)+.5*hiss+.25*rub+.4*ticks(secs,26,lambda:ring(.09,NOTES[kind]))
    elif kind=='handrail': a=1.1*A(lambda f: peaks(f,NOTES[kind],46,6000))*wander(secs,8,55,.5)+.32*hiss+.15*rub+.5*ticks(secs,34,lambda:ring(.16,NOTES[kind]))
    elif kind=='tube': a=1.0*A(lambda f: peaks(f,NOTES[kind],14,2200))*wander(secs,4,26,.3)+.28*A(lambda f: bell(f,1500,1.2,1.8))+.35*rub+.35*ticks(secs,16,lambda:ring(.14,NOTES[kind],2200))
    elif kind=='barrel': a=1.0*A(lambda f: peaks(f,NOTES[kind],7,900))*wander(secs,3,18,.3)+.3*A(lambda f: bell(f,900,1,1.6))+.3*ticks(secs,9,lambda:ring(.2,NOTES[kind],900))
    elif kind=='box': a=1.0*A(lambda f: bell(f,430,1.1,1.25))*wander(secs,2,11,.16)+.3*A(lambda f: bell(f,1700,1.4,2))+.22*A(lambda f: bell(f,150,2,2.5))
    elif kind=='edge': a=.75*A(lambda f: peaks(f,NOTES[kind],6,5000))*wander(secs,6,40,.35)+.55*hiss+.5*A(lambda f: bell(f,380,1.3,1.6))
    elif kind=='stone': # rough: edges catching on every pebble
        a=.7*A(lambda f: bell(f,2100,.8,1.1))*wander(secs,14,110,.6)+.45*rub+.8*ticks(secs,420,lambda:band(tap(900,5200,1.2),700,6500))+.12*A(lambda f: peaks(f,[(2890,1,0),(4310,.8,0)],20,8000))
    elif kind=='wood': a=.9*A(lambda f: bell(f,310,1.1,1.2))*wander(secs,5,30,.5)+.3*A(lambda f: bell(f,1300,1.2,1.6))+.65*ticks(secs,30,lambda:raw(f'impactWood_light_00{R.integers(4)}',150,1500,.7+.5*R.random())[:4000])
    elif kind=='bin': a=.9*A(lambda f: peaks(f,NOTES[kind],7,1800))*wander(secs,5,34,.45)+.3*A(lambda f: bell(f,1500,1.1,1.5))+.5*ticks(secs,18,lambda:ring(.18,NOTES[kind],1800))
    elif kind=='wall': a=1.0*A(lambda f: bell(f,260,1.2,1.1))*wander(secs,3,16,.35)+.3*A(lambda f: bell(f,1500,1.3,1.8))+.3*ticks(secs,8,lambda:raw('impactPlank_medium_002',60,900,.9)[:6000])
    a=np.tanh(a/np.sqrt(np.mean(a*a))*.45); return a/np.sqrt(np.mean(a*a))*.2

# ---------- the air ----------
def moving(secs,shape,step=2048): # noise whose spectrum changes as it goes: shape(f, u) with u from 0 to 1 all the way round
    n=int(secs*SR)//step*step; white=noise(n); w=np.hanning(2*step+1)[:-1]; f=np.fft.rfftfreq(2*step,1/SR)+1e-3; out=np.zeros(n)
    for i in range(0,n,step): k=(i+np.arange(2*step))%n; out[k]+=np.fft.irfft(np.fft.rfft(white[k]*np.sqrt(w))*shape(f,i/n))*np.sqrt(w)
    return out
def slow(*parts): c=[(k,a,TAU*R.random()) for k,a in parts]; return lambda u: sum(a*np.sin(TAU*k*u+p) for k,a,p in c) # whole waves only, so it joins up
def air(kind,secs=11):
    if kind=='pines': # needles sigh higher and louder as a gust comes through
        g=slow((1,.8),(2,.7),(5,.35),(9,.2)); h=slow((1,.6),(3,.6),(7,.3))
        a=moving(secs,lambda f,u: np.exp(.75*g(u))*(bell(f,560*np.exp(.28*g(u)),1.3,1.15)+.5*np.exp(.4*h(u))*bell(f,150,1.4,1.4)))
    elif kind=='ridge': # open ground: lower, hollow, with a note in it that wanders
        g=slow((1,.7),(3,.6),(4,.4),(11,.2)); h=slow((2,.5),(3,.5),(8,.2))
        a=moving(secs,lambda f,u: np.exp(.8*g(u))*(bell(f,170*np.exp(.3*g(u)),1.4,1.5)+.55/np.sqrt(1+(5*(f/(390*np.exp(.22*h(u)))-(390*np.exp(.22*h(u)))/f))**2)*bell(f,420,.5,1)))
    else: # a town with snow on it: a far hum, and now and then a car going by a few streets away
        cars=[(.12,.05,1),(.43,.07,.7),(.71,.04,.9)]; near=lambda u: sum(k*np.exp(-(((u-c+.5)%1-.5)/w)**2) for c,w,k in cars)
        a=moving(secs,lambda f,u: .8*bell(f,85,1.6,1.3)+near(u)*(1.0*bell(f,300,1.2,1.5)+.35*bell(f,900,1.5,2)))
    a=a/np.sqrt(np.mean(a*a))*.13; return np.tanh(a*1.2)/1.2

# ---------- all of it in one file ----------
STEPS=['packed','powder','crisp','slush','wood','stone','box','metal','shell']; KINDS=['rail','handrail','tube','barrel','box','edge','stone','wood','bin','wall']; AIRS=['pines','ridge','town']
def level(a,rms): # as loud as its neighbours over its loudest 50 ms, whatever its peak
    k=int(.05*SR); e=np.sqrt(np.convolve(a*a,np.ones(k)/k,'same').max()); a=a*rms/e; return np.tanh(a*1.1)/1.1
def build():
    at={}; out=[np.zeros(int(.1*SR))]; pulse=np.zeros(int(.1*SR)); pulse[:44]=.95*np.hanning(44); out.append(pulse)
    now=.2
    def put(name,a,loop=0):
        nonlocal now; lead=np.zeros(int(.03*SR))
        if loop: pad=int(.06*SR); body=np.concatenate([a[-pad:],a,a[:pad]]); at.setdefault(name,[]).append([round(now+.03+.06,4),round(len(a)/SR,4)])
        else: body=a; at.setdefault(name,[]).append([round(now+.03,4),round(len(a)/SR,4)])
        out.extend([lead,body]); now+=(len(lead)+len(body))/SR
    for k in STEPS:
        for i in range(3 if k in('shell','metal','box') else 5 if k=='packed' else 4): put('step_'+k,level(shell(i) if k=='shell' else snow(i,k) if k in('packed','powder','crisp','slush') else floor(i,k),.3))
    for k in KINDS:
        for i in range(2): put('hit_'+k,level(hit(i,k),.34))
    for k in KINDS: put('rub_'+k,slide(k),1)
    for k in AIRS: put('air_'+k,air(k),1)
    return np.concatenate(out),at
if __name__=='__main__':
    a,at=build(); print(f'{len(a)/SR:.1f} s, top {abs(a).max():.2f}')
    if len(sys.argv)>1: np.save(sys.argv[1],a)
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-b:a','72k','-ar',str(SR),'-map_metadata','-1',f'{PUB}/foley.mp3'],input=np.clip(a,-1,1).astype(np.float32).tobytes(),check=True)
    with open(f'{PUB}/foleymap.js','w') as f: f.write("/* Where each sound is in foley.mp3, in seconds after the click at its start: [from, how long]. Made by tools/foley/make.py, so change it there. */\nexport const MAP="+json.dumps({k:[[round(s-.1003,4),d] for s,d in v] for k,v in at.items()},separators=(',',':'))+";\n")
    print(os.path.getsize(f'{PUB}/foley.mp3')//1024,'KB')
