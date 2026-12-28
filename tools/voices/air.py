"""The sound of the place somebody talks in, as two loops without a seam: outside on the hill, and inside the lodge.
python air.py <recordings folder of record.py> <out folder>     Wind, lift, fire and cups are made from noise. The far-off people are our own computer voices, many at once.
Nobody can be understood in it, so it fits every language."""
import glob,os,subprocess,sys,numpy as np,soundfile as sf,librosa
src,out=sys.argv[1:];sr=32000;N=sr*16;R=np.random.default_rng(7);os.makedirs(out,exist_ok=True);F=np.fft.rfftfreq(N,1/sr);t=np.arange(N)/sr
norm=lambda x,db:x*10**(db/20)/np.sqrt((x**2).mean())
def band(x,lo,hi,k=2):return np.fft.irfft(np.fft.rfft(x)/np.sqrt(1+(lo/np.maximum(F,1))**(2*k))/np.sqrt(1+(F/hi)**(2*k)),N) # all filters go round the loop
def slow(n,seed):r=np.random.default_rng(seed);return sum(np.sin(2*np.pi*(k*t/16+r.random()))/k**.5 for k in range(1,n)) # gusts that meet their own start
def room(x,secs,dark):L=int(sr*secs*1.5);ir=np.zeros(N);ir[:L]=R.standard_normal(L)*np.exp(-6.9*np.arange(L)/sr/secs);return band(np.fft.irfft(np.fft.rfft(x)*np.fft.rfft(ir/np.sqrt((ir**2).sum())),N),120,dark)
def people(count,ids,seed):
    r=np.random.default_rng(seed);x=np.zeros(N)
    for _ in range(count):
        who=ids[r.integers(len(ids))];at=int(r.integers(N));loud=10**(r.uniform(-12,0)/20)
        for _ in range(int(r.integers(4,9))): # a few pieces in a row make a sentence
            w,_=librosa.load(r.choice(sorted(glob.glob(f'{src}/{who}/*.wav'))),sr=sr);w=librosa.effects.trim(w,top_db=30)[0];x[(at+np.arange(len(w)))%N]+=w*loud;at+=len(w)+int(sr*r.uniform(.02,.2))
    return x
ids=[d for d in sorted(os.listdir(src)) if os.path.isdir(f'{src}/{d}')];n=lambda:R.standard_normal(N)
g=slow(9,1);g=(g-g.min())/np.ptp(g);h=slow(14,2);h=(h-h.min())/np.ptp(h)
wind=norm(band(n(),90,420)*(.35+g),-30)+norm(band(n(),500,1500)*(.1+g*h),-39)
lift=norm(sum(np.sin(2*np.pi*f*t)/(i+1) for i,f in enumerate((59,118,177))),-50)
for k in range(4):i=(int(k*4*sr)+np.arange(sr//3))%N;lift[i]+=band(np.r_[R.standard_normal(sr//3)*np.exp(-np.arange(sr//3)/sr/.045),np.zeros(N-sr//3)],150,900)[:sr//3]*.02
outside=wind+lift+norm(room(people(9,ids,3),.9,1500),-43)
fire=np.zeros(N)
for _ in range(70):i=int(R.integers(N));L=int(sr*.012);fire[(i+np.arange(L))%N]+=R.standard_normal(L)*np.exp(-np.arange(L)/sr/.0025)*R.random()**3
cups=np.zeros(N)
for _ in range(7):
    i=int(R.integers(N));L=int(sr*.35);a=np.arange(L)/sr;cups[(i+np.arange(L))%N]+=sum(np.sin(2*np.pi*f*R.uniform(.97,1.03)*a)*np.exp(-a/d) for f,d in((2300,.06),(3900,.04),(5600,.025)))*R.uniform(.3,1)
crowd=people(46,ids,5);inside=norm(band(crowd,150,3000)*.35+room(crowd,.7,2600),-31)+norm(band(n(),50,240),-44)+norm(band(fire,900,7000),-46)+norm(room(cups,.6,7000)+cups*.3,-47)
for name,x in(('outside',outside),('inside',inside)):
    x=np.clip(x*2.2,-1,1);sf.write(f'{out}/{name}.wav',np.r_[x,x[:sr//2]],sr) # half a second more than a round, so the game can loop 0.2 to 16.2 s without a gap; quiet as it is, a loop has to sit under a voice
    subprocess.run(['ffmpeg','-v','error','-y','-i',f'{out}/{name}.wav','-b:a','56k','-map_metadata','-1',f'{out}/air-{name}-1.mp3'],check=True);print(name,round(20*np.log10(np.sqrt((x**2).mean())),1),'dB',os.path.getsize(f'{out}/air-{name}-1.mp3')//1000,'KB')
