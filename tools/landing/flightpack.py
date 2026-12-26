# Packs the flight: pictures in eight files, every eighth one first, so a rough flight is there early and fills in.
import io,struct,sys,glob
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
src,out,name,q=sys.argv[1],sys.argv[2],sys.argv[3],int(sys.argv[4])
f=sorted(glob.glob(src+'/night*.jpg'))+sorted(glob.glob(src+'/day*.jpg'))
def enc(p):
    b=io.BytesIO();Image.open(p).convert('RGB').save(b,'WEBP',quality=q,method=5);return b.getvalue()
with ThreadPoolExecutor(4) as e: d=list(e.map(enc,f))
n=len(d);order=[0,4,2,6,1,3,5,7];tot=0
for c,k in enumerate(order):
    ids=list(range(k,n,8));h=struct.pack('<I',len(ids))+b''.join(struct.pack('<II',i,len(d[i])) for i in ids)
    open(f'{out}/flight-{name}-{c}.bin','wb').write(h+b''.join(d[i] for i in ids));tot+=sum(len(d[i]) for i in ids)
print(name,n,'pictures',sum('night' in p for p in f),'at night',round(tot/1e6,1),'MB')
