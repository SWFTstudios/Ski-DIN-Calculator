"""Makes public/foley.mp3: every footstep, rail hit, rail slide and wind in one file, and public/foleymap.js, which says where each one is.
Recordings (raw/) are Kenney's, CC0, and two walks on snow, CC BY, see SOURCES.md. Everything else is worked out here: snow as runs of tiny slips
under a boot, steel as the notes a pipe of that kind rings with.   python3 tools/foley/make.py   (needs numpy and ffmpeg)"""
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

# ---------- boots ----------
"""A step is two sounds: the heel going down and the toe coming after it, because the game knows when each lands. Snow is never one burst of noise. It gives
way in cracks, each a run of tiny slips a few thousandths of a second apart, with quiet between them, and no two steps crack at the same moments. That is what
two recordings of people walking on snow show (walk_*.mp3 and .opus), and pieces of those steps lie under the snow here."""
def crush(secs,press,cracks,lo,hi,ring=.0022,slip=.0045,run=9,steep=2.6):
    """`cracks` of them, where `press` leans hardest. Each is a run of about `run` slips, `slip` seconds apart and slowing, with one pitch that sags as it goes."""
    n=int(secs*SR); t=np.arange(n)/SR; p=np.maximum(press(t),0); c=np.cumsum(p); c/=c[-1]; out=np.zeros(n)
    for _ in range(cracks):
        at=np.searchsorted(c,R.random())/SR; big=R.random()**steep; f=lo*(hi/lo)**R.random(); m=1+R.poisson(run*(.3+big)); gap=slip*(.5+R.random())
        for j in range(m):
            i=int(at*SR); L=int(ring*7*SR*(lo/f)**.25)
            if i>=n: break
            u=np.arange(min(L,n-i))/SR; g=f*(1-.18*j/m)*(.94+.12*R.random())
            out[i:i+len(u)]+=(.25+big)*p[i]*(.35+.65*R.random())*np.sin(TAU*g*u+TAU*R.random())*np.exp(-u/ring/(lo/f)**.25)*np.minimum(1,u/.0004)
            at+=gap*(.6+.8*R.random())*(1+.05*j)
    return out/(abs(out).max()+1e-9)
def push(at,rise,fall): return lambda t: bump(t,at,rise,fall)
def uneven(secs): return np.minimum(wander(secs,18,190,1.05),5) # it comes in bits, not as one hush
def lean(secs,at,rise,fall,lo,hi): # soft snow pressed together under a sole: no crack in it at all
    n=int(secs*SR); a=band(noise(n)*uneven(secs),lo,hi,.35)*bump(np.arange(n)/SR,at,rise,fall)*uneven(secs); return a/(abs(a).max()+1e-9)
_walk={}
def walked(name): # a recording with the wind and the hiss of the microphone taken out: what is no louder than between two steps goes
    if name not in _walk:
        a=band(np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f'{HERE}/raw/{name}','-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).astype(float),170,11000)
        N,H=1024,256; w=np.hanning(N+1)[:-1]; S=np.array([np.fft.rfft(a[i:i+N]*w) for i in range(0,len(a)-N,H)]); M=abs(S); floor_=np.percentile(M,30,axis=0)*2.2; k=np.clip((M-floor_)/(M+1e-9),0,1)
        k=(k+np.roll(k,1,0)+np.roll(k,-1,0))/3; out=np.zeros(len(a))
        for j,x in enumerate(S*k): out[j*H:j*H+N]+=np.fft.irfft(x)*w/1.5
        _walk[name]=out
    return _walk[name]
def piece(name,at,secs,lo=170,hi=9000): # part of one real step
    a=band(walked(name)[int((at-.012)*SR):int((at-.012+secs)*SR)].copy(),lo,hi); k=int(.004*SR); a[:k]*=np.linspace(0,1,k); m=int(.09*SR); a[-m:]*=np.linspace(1,0,m)**1.5; return a/(abs(a).max()+1e-9)
CRISP='walk_spanac.opus'; DEEP='walk_beck.mp3' # one on firm, crackling snow, one through soft snow
STEPS_AT={CRISP:[4.56,5.13,5.74,6.19,6.69,7.26,8.39,9.57,10.68,11.22,11.68,12.36,12.96,13.46,14.06,14.6,15.32,15.68],DEEP:[1.76,4.36,5.08,6.2,8.0,9.0,9.86,10.45,11.18,12.73]}
def real(name,i,secs,lo,hi): l=STEPS_AT[name]; return piece(name,l[i%len(l)],secs,lo,hi)
def weight(hz,ms,at=.012): # you, coming down on it
    t=np.arange(int(.22*SR))/SR; return np.sin(TAU*(hz*t+hz*.012*(1-np.exp(-t/.03))))*bump(t,at,at*.6,ms/1000)

def snowstep(i,kind,toe):
    """Heel: short, with your weight in it. Toe: later, longer and lighter, the snow squeezed forward and let go."""
    j=i+(7 if toe else 0); s=.3 if toe else .27; at=.055 if toe else .026; P=push(at,.028 if toe else .012,.07 if toe else .05); w=.35 if toe else 1
    if kind=='groomed': # firm and dry: a tight, low creak more than a crunch
        return mixdown(s,(0,1,real(CRISP,j,s,200,2600)),(0,.5,crush(s,P,8,330,1250,.0032,.0052,12)),(0,.3,lean(s,at,.02,.05,120,700)),(0,.36*w,weight(92,40)))
    if kind=='powder': # the boot sinks: air and loose snow, and at the bottom a soft creak
        return mixdown(.36,(0,.42,lean(.36,.1,.06,.1,60,420)),(0,.8,real(DEEP,j,.34,170,1700)),(.05,.22,crush(.3,push(.07,.03,.06),9,240,620,.0045,.007,10)),(0,.07,lean(.36,.09,.05,.12,1500,5200)),(.03,.3*w,weight(58,60,.04)))
    if kind=='crud': # cut up and set again: lumps that break, roll and drop
        lumps=[(.015+.2*R.random()**1.4,.3+.5*R.random(),crush(.1,push(.008,.004,.02),4,260,1500,.003,.0035,7)) for _ in range(4 if toe else 5)]
        return mixdown(.36,(0,.9,real(DEEP if i%2 else CRISP,j,.32,180,2400)),(0,.25,lean(.36,at,.02,.08,100,600)),(0,.3*w,weight(84,44)),*lumps)
    if kind=='crust': # it holds, then the plate snaps and you drop into what is soft below
        snap=.045+.03*R.random(); plate=ring(.05,[(1300+500*R.random(),1,.03),(2700+700*R.random(),.7,.022),(4300,.3,.014)],5200)
        if toe: return mixdown(.32,(0,.7,real(CRISP,j,.3,350,5200)),(0,.6,crush(.3,P,11,900,3300,.0016,.004,6)),(.05*R.random(),.25,plate),(0,.3,lean(.32,.07,.03,.08,90,500)))
        return mixdown(.36,(0,.22,crush(.1,push(.03,.02,.012),5,700,1500,.002,.006,8)),(snap,.6,plate),(snap,.85,crush(.2,push(.006,.003,.035),13,800,3600,.0016,.0035,5)),(snap+.012,.55,lean(.26,.045,.02,.07,70,520)),(snap+.02,.24,weight(74,50,.02)),(.02,.35,real(CRISP,j,.3,300,4200)))
    if kind=='ice': # nothing gives: the hard sole knocks, slips a hair and scratches
        n=int(.2*SR); t=np.arange(n)/SR; scratch=band(noise(n)*uneven(.2),1700,6000)*bump(t,.03,.012,.03)*np.clip(np.sin(TAU*(95*t+260*t*t)),0,1)**.5; scratch/=abs(scratch).max(); hard=ring(.07,[(690,.8,.05),(1540,1,.04),(3150,.6,.028),(5200,.25,.016)],5200)
        return mixdown(.26,(0,.75*(.6 if toe else 1),hard),(.004,.3 if toe else .18,scratch),(.012,.22,crush(.18,push(.02,.01,.05),7,1900,4800,.001,.005,3)),(0,.18*w,weight(130,20,.006)),(0,.25,tap(500,2600,3)))
    if kind in('slush','water'):
        deep=kind=='water'; S=.42 if deep else .36; n=int(S*SR); t=np.arange(n)/SR; g=np.zeros(n)
        for _ in range(34 if deep else 15): # bubbles closing: each a small note going up
            k=int((.03+(.32 if deep else .24)*R.random()**1.5)*SR); m=.004+.013*R.random(); f=(420 if deep else 300)*(5 if deep else 3)**R.random(); u=np.arange(min(int(m*6*SR),n-k))/SR; g[k:k+len(u)]+=R.random()**1.6*np.sin(TAU*f*(u+5*u*u))*np.exp(-u/m)
        sheet=band(noise(n)*uneven(S),500 if deep else 220,4200 if deep else 1500)*uneven(S)*(bump(t,.02,.008,.05)+(.45 if deep else .3)*bump(t,.11,.04,.08))*wander(S,9,40,.6); sheet/=abs(sheet).max()
        a=[(0,.5 if deep else .55,sheet),(0,.07 if deep else 0,g/abs(g).max()),(0,.25*w,weight(96,36))]
        return mixdown(S,*a) if deep else mixdown(S,*a,(0,.4,real(DEEP,j,.3,180,1500)),(.01,.2,crush(.25,P,8,260,800,.004,.006,7)))
    if kind=='grass': # dry stems standing in thin snow: they brush the shell and a few snap
        g=raw(f'footstep_grass_00{i%5}',220,3800,.92+.16*R.random()); return mixdown(.32,(0,.5,g[:int(.32*SR)]),(0,.3,real(CRISP,j,.28,200,2200)),(0,.16,lean(.32,.08,.05,.08,1800,4800)),(0,.3,crush(.3,push(.06,.04,.07),6,1500,3800,.0008,.012,2)),(0,.2*w,weight(90,36)))

def tap(lo,hi,ms): n=int(.06*SR); t=np.arange(n)/SR; a=band(noise(n)*np.exp(-t/(ms/1000)),lo,hi); return a/abs(a).max()
def clomp(toe): # the shell of a ski boot, thick plastic and hollow, on something that doesn't give. The heel is a small, hard block, the toe a flat plate.
    o=.92+.16*R.random(); return ring(.13,[(f*o,g,T) for f,g,T in ([(430,.8,.06),(910,1,.05),(1690,.55,.035),(2900,.25,.02)] if toe else [(255,1,.08),(560,.9,.07),(1180,.55,.045),(2250,.3,.026)])],3200)
def floorstep(i,kind,toe):
    j=i%4; k=i%3; q=.62 if toe else 1
    if kind=='wood': # boards over a hollow: the floor booms, the sole knocks
        return mixdown(.32,(0,.32*q,raw(f'footstep_wood_00{j}',90,1100,.9+.12*R.random())),(0,.5*q,ring(.2,[(104+14*R.random(),.55,.14),(196+20*R.random(),1,.11),(352,.7,.08),(610,.4,.05)],900)),(0,.6,clomp(toe)),(0,.4,raw(f'impactWood_light_00{j}',150,2000,.78+.12*R.random())),(0,.1,tap(900,3800,2)))
    if kind=='concrete': # dead and dry, with grit rolling under the plastic
        return mixdown(.24,(0,.5*q,raw(f'footstep_concrete_00{j}',80,2200,.88)),(0,.55,clomp(toe)),(0,.2,tap(500,2600,2)),(.006,.3 if toe else .16,crush(.2,push(.02,.01,.05),16,1400,5200,.0006,.006,2)),(0,.18*q,weight(120,18,.005)))
    if kind=='stone': # harder and brighter, and the block answers for a moment
        return mixdown(.26,(0,.4*q,raw(f'footstep_concrete_00{j}',150,4200,1.12)),(0,.55,clomp(toe)),(0,.32,ring(.12,[(1480*(.95+.1*R.random()),.8,.07),(2960,1,.06),(4620,.5,.035)],6500)),(0,.26,tap(1200,5600,1.4)),(0,.3*q,weight(132,15,.004)))
    if kind=='box': return mixdown(.34,(0,.5*q,raw(['impactPlank_medium_000','impactPlank_medium_002','impactPlank_medium_004'][k],130,1800,1.05)),(0,.6,clomp(toe)),(0,.2,tap(500,2500,3)))
    if kind=='metal': return mixdown(.5,(0,.6*q,raw(['impactPlate_light_001','impactPlate_light_002','impactPlate_light_004'][k],200,4500,.9)),(0,.45,clomp(toe)),(0,.2,raw(['impactTin_medium_000','impactTin_medium_003','impactTin_medium_004'][k],150,3000)))
def flex(i): # the cuff bending over the foot as you roll forward: stiff plastic creaking, and now and then a buckle ticks
    n=int(.26*SR); a=mixdown(.26,(0,.8,crush(.26,push(.1,.05,.06),3,520,980,.0028,.0085,17,1)),(0,.35,raw(f'creak{1+i%2}',350,2600,1.5+.3*R.random())[int(.1*SR):]))
    if i%2: a=mixdown(.26,(0,1,a),(.06+.1*R.random(),.22,ring(.06,[(3900,1,.035),(6100,.6,.02)],7000)))
    a=a*bump(np.arange(len(a))/SR,.1,.05,.08); return a/abs(a).max()

# ---------- rails ----------
def grains(secs,press,count,lo,hi,ring,steep):
    """`count` crumbs breaking, most of them while it presses hardest. Each is a very short knock with a pitch of its own."""
    n=int(secs*SR); t=np.arange(n)/SR; p=press(t); c=np.cumsum(p); c/=c[-1]; out=np.zeros(n)
    for _ in range(count):
        i=int(np.searchsorted(c,R.random())); f=lo*(hi/lo)**R.random(); m=int(ring*SR*(.5+R.random())*(lo/f)**.3); m=min(m*4,n-i)
        if m<8: continue
        u=np.arange(m)/SR; tau=m/4/SR; a=R.random()**steep*p[i]
        out[i:i+m]+=a*np.sin(TAU*f*u+TAU*R.random())*np.exp(-u/tau)*np.minimum(1,u/.0008)
    return out/(abs(out).max()+1e-9)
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
"""Wind that swells and dies as one is what surf on a beach sounds like (Elombe: "an ocean resort"). So none of these ever gets louder or quieter as a whole.
Mountain wind is a low, steady push with nothing bright in it, and a few thin whistles in it that come and go one by one, never together."""
def whistles(secs,notes,deep): # [Hz, how loud, how narrow, whole waves round the loop]
    out=0
    for hz,g,q,k in notes:
        a=slow((k,1),(k+2,.6)); p=slow((k+1,.6),(k+4,.4)); out=out+g*moving(secs,lambda f,u: np.exp(deep*a(u))/np.sqrt(1+(q*(f/(hz*np.exp(.09*p(u)))-hz*np.exp(.09*p(u))/f))**2))/3
    return out
def even(a,rms,step=.35): # the last of the swell is taken out, going round the join
    k=int(step*SR); f=np.fft.rfft(np.hanning(2*k)/np.hanning(2*k).sum(),len(a)); e=np.sqrt(np.maximum(np.roll(np.fft.irfft(np.fft.rfft(a*a)*f,len(a)),-k),1e-12)); return np.tanh(a/e*rms*1.1)/1.1
def air(kind):
    if kind=='pines': return even(moving(7,lambda f,u: bell(f,190,1.2,1.0))+whistles(7,[(430,.9,5,2),(610,.7,7,3),(860,.35,9,5)],.5),.115)
    if kind=='ridge': return even(moving(7,lambda f,u: bell(f,120,1.2,.9))+whistles(7,[(330,.9,8,3),(495,.6,11,2)],.55),.115)
    if kind=='town': return even(moving(4,lambda f,u: bell(f,85,1.6,1.2)),.115) # a town under snow: a far hum and nothing else
    if kind=='fire': # logs burning: dry snaps, sharp and far apart, some in quick runs, over a soft flutter
        n=int(6*SR); out=.024*around(6,lambda f: bell(f,95,1.2,.9))*wander(6,3,11,.35)
        for _ in range(32):
            i=R.integers(n); big=R.random()**2.2
            for _ in range(1+R.poisson(1.6)):
                m=int(SR*.012); u=np.arange(m)/SR; lo=900+2600*R.random(); a=band(noise(m)*np.exp(-u/(.0006+.0016*R.random())),lo,9000); a/=abs(a).max(); out[(i+np.arange(m))%n]+=(.08+.85*big)*a*(.4+.6*R.random()); i+=int(SR*(.012+.06*R.random()))
        return np.tanh(out)*.9
    # Skis going past on packed snow: steel edges chattering, dry and scratchy, not a hiss
    a=around(2.6,lambda f: bell(f,2300,.7,.8)+.5*bell(f,620,.8,.8))*wander(2.6,24,130,.75); return np.tanh(a/np.sqrt(np.mean(a*a))*.16)*.75
"""What people do at the bottom of a ski hill, one at a time: skis knocked together, buckles snapped shut, a boot pushed into a binding, somebody stopping."""
def life(kind,i):
    if kind=='clack': # two skis, hollow and stiff, tapped base to base, then once more
        o=.9+.2*R.random(); c=lambda: ring(.16,[(310*o,.7,.07),(790*o,1,.06),(1460*o,.6,.045),(2700*o,.3,.03)],3400); return mixdown(.5,(0,.8,c()),(0,.3,tap(900,5200,1.5)),(.11+.09*R.random(),.45,c()),(.23+.1*R.random(),.2*(i%2),c()))
    if kind=='buckle': # the ratchet, then the lever snapping flat
        t=lambda g:ring(.05,[(2300,1,.02),(3900,.7,.018),(6200,.35,.012)],6500)*g; return mixdown(.5,*[(.04*k+.01*R.random(),.22,t(1)) for k in range(2+i)],(.24,.8,t(1)),(.24,.5,ring(.09,[(620,1,.04),(1240,.5,.03)],3000)))
    if kind=='bind': # toe down, then the heel piece claps shut
        return mixdown(.6,(0,.35,ring(.08,[(540,1,.04),(1500,.5,.03)],3000)),(.22+.05*R.random(),.9,ring(.14,[(240,.8,.06),(980,1,.05),(2150,.7,.035),(3900,.3,.02)],4200)),(.22,.35,tap(900,6000,2)))
    n=int(.75*SR); t=np.arange(n)/SR; a=band(noise(n),700,5200)*bump(t,.16,.09,.16)*wander(.75,28,120,.8)[:n]; return a/abs(a).max() # edges set hard across the hill

# ---------- all of it in one file ----------
SNOWS=['groomed','powder','crud','crust','ice','slush','water','grass']; FLOORS=['wood','concrete','stone','box','metal']; KINDS=['rail','handrail','tube','barrel','box','edge','stone','wood','bin','wall']; AIRS=['pines','ridge','town','fire','skis']; LIFE=['clack','buckle','bind','stop']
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
    for k in SNOWS+FLOORS:
        for toe in (0,1):
            for i in range(6 if k=='groomed' else 3 if k in('box','metal','water') else 4): put(('toe_' if toe else 'heel_')+k,level((snowstep if k in SNOWS else floorstep)(i,k,toe),.24))
    for i in range(4): put('boot_flex',level(flex(i),.2))
    for k in KINDS:
        for i in range(2): put('hit_'+k,level(hit(i,k),.34))
    for k in KINDS: put('rub_'+k,slide(k),1)
    for k in AIRS: put('air_'+k,air(k),1)
    for k in LIFE:
        for i in range(3): put('life_'+k,level(life(k,i),.2))
    return np.concatenate(out),at
if __name__=='__main__':
    a,at=build(); print(f'{len(a)/SR:.1f} s, top {abs(a).max():.2f}')
    if len(sys.argv)>1: np.save(sys.argv[1],a)
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-b:a','72k','-ar',str(SR),'-map_metadata','-1',f'{PUB}/foley.mp3'],input=np.clip(a,-1,1).astype(np.float32).tobytes(),check=True)
    with open(f'{PUB}/foleymap.js','w') as f: f.write("/* Where each sound is in foley.mp3, in seconds after the click at its start: [from, how long]. Made by tools/foley/make.py, so change it there. */\nexport const MAP="+json.dumps({k:[[round(s-.1003,4),d] for s,d in v] for k,v in at.items()},separators=(',',':'))+";\n")
    print(os.path.getsize(f'{PUB}/foley.mp3')//1024,'KB')
