# An original beat, made of nothing but numbers: free to use anywhere. beat.py <out.wav> <seconds> <calm from:to,…>
import sys,numpy as np
from scipy.signal import butter,sosfilt,fftconvolve
from scipy.io import wavfile
R=48000;out,L=sys.argv[1],float(sys.argv[2]);calm=[tuple(map(float,c.split(':'))) for c in sys.argv[3].split(',')] if len(sys.argv)>3 else []
N=int((L+1)*R);B=.6;rng=np.random.default_rng(5);t_=lambda s:np.arange(int(s*R))/R
f=lambda x,a,k,o=2:sosfilt(butter(o,a,k,fs=R,output='sos'),x)
def put(tr,s,x,g=1):
  i=int(s*R)
  if i<N: x=x[:N-i];tr[i:i+len(x)]+=x*g
hz=lambda m:440*2**((m-69)/12)
drums,bass,pad,pl=[np.zeros(N) for _ in range(4)]
q=t_(.5);kick=np.sin(2*np.pi*(46*q+ 62*.045*(1-np.exp(-q/.045))))*np.exp(-q/.16)+f(rng.normal(size=len(q)),2500,'low')*np.exp(-q/.004)*.25
q=t_(.32);snare=(f(rng.normal(size=len(q)),[900,6500],'band')*np.exp(-q/.085)*.9+np.sin(2*np.pi*182*q)*np.exp(-q/.05)*.6)
q=t_(.09);hat=f(rng.normal(size=len(q)),7500,'high')*np.exp(-q/.018)
q=t_(.35);ohat=f(rng.normal(size=len(q)),7000,'high')*np.exp(-q/.09)
isc=lambda s:any(a<=s<b for a,b in calm)
roots=[33,33,29,31]; chords=[[57,60,64,67],[57,60,64,71],[53,57,60,64],[55,59,62,64]]; tune=[76,None,72,71,None,67,69,None]
bars=int(L/(B*4))+1
for b in range(bars):
  s=b*4*B;c=chords[b%4];q=t_(4*B+.8)
  env=np.minimum(1,q/.35)*np.minimum(1,(q[-1]-q)/.8)
  x=sum(((q*hz(n)*d+.3*i)%1)*2-1 for i,n in enumerate(c) for d in (.996,1.004))*env;put(pad,s,f(x,750,'low'),.05)
  for i in range(8):
    n=tune[(i+3*(b%2))%8]
    if n and (b+i)%3!=1:
      q=t_(.9);x=np.sin(2*np.pi*hz(n)*q+1.6*np.exp(-q/.06)*np.sin(4*np.pi*hz(n)*q))*np.exp(-q/.22);put(pl,s+i*B/2+(.03 if i%2 else 0),x,.10)
  for k,g in [(0,1),(1.5,.75),(2.75 if b%2 else 2.5,.8)]:
    if not isc(s+k*B): put(drums,s+k*B,kick,g)
  for k in (1,3):
    if not isc(s+k*B): put(drums,s+k*B,snare,.55)
  if b%4==3 and not isc(s+3.75*B): put(drums,s+3.75*B,snare,.28)
  for i in range(8):
    if not isc(s+i*B/2): put(drums,s+i*B/2+(.035 if i%2 else 0),ohat if i==7 and b%2 else hat,.22 if i%2 else .32)
  for k,d in [(0,1.4),(1.5,.9),(2.5,1.3)]:
    if not isc(s+k*B):
      q=t_(d*B);w=2*np.pi*hz(roots[b%4]+(12 if hz(roots[b%4])<40 else 0))*q;x=np.tanh(1.6*np.sin(w)+.25*np.sin(2*w))*np.minimum(1,q/.01)*np.minimum(1,(q[-1]-q)/.05);put(bass,s+k*B,x,.34)
duck=np.ones(N)
for b in range(bars):
  for k in (0,1.5,2.75 if b%2 else 2.5):
    s=(b*4+k)*B
    if not isc(s):
      i=int(s*R);q=t_(.3);m=duck[i:i+len(q)];m*=1-.45*np.exp(-q[:len(m)]/.1)
q=t_(1.8);irs=[f(rng.normal(size=len(q)),[250,5000],'band')*np.exp(-q/.45)*.02 for _ in range(2)]
hiss=f(rng.normal(size=N),[1500,6000],'band')*.0035
ch=[]
for ir in irs:
  wet=fftconvolve(pl*1.2+pad*.5+drums*.08,ir)[:N];ch.append((pad+pl+bass)*duck+drums*.75+wet+hiss)
x=np.stack(ch,1)[:int(L*R)];x=np.tanh(x*1.1);k=int(1.2*R);x[-k:]*=np.linspace(1,0,k)[:,None]**1.5
x*=.8/abs(x).max();wavfile.write(out,R,(x*32767).astype('int16'));print('rms dB',20*np.log10(np.sqrt((x**2).mean())))
