"""Puts the recorded lines of a voice into the one file the game loads: a list of where each line is, then the lines as MP3s.
python pack.py <recordings folder> <script.json> <out folder> [ids]"""
import json,os,struct,subprocess,sys,numpy as np,soundfile as sf
src,script,out,*ids=sys.argv[1:];lines=json.load(open(script));os.makedirs(out,exist_ok=True)
def clean(w,sr):
    w=w.astype('float32');k=int(sr*.01);e=np.sqrt(np.convolve(w*w,np.ones(k)/k,'same'));on=np.where(e>max(.012,e.max()*.05))[0]
    if len(on)<k:raise SystemExit('silent line')
    w=w[max(0,on[0]-int(sr*.015)):on[-1]+int(sr*.05)].copy();f=int(sr*.006);w[:f]*=np.linspace(0,1,f);t=int(sr*.03);w[-t:]*=np.linspace(1,0,t)
    e=e[on];w*=.13/np.sqrt((e**2).mean());return np.tanh(w*1.1)/1.1 # every line as loud as the next
for who in ids or sorted(os.listdir(src)):
    at,body={},b''
    for n,line in enumerate(lines):
        w,sr=sf.read(f'{src}/{who}/{n}.wav');w=clean(w,sr)
        mp3=subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(sr),'-ac','1','-i','-','-ar','24000','-b:a','48k','-write_xing','0','-map_metadata','-1','-id3v2_version','0','-f','mp3','-'],input=w.astype('<f4').tobytes(),capture_output=True,check=True).stdout
        at[line]=[len(body),len(mp3)];body+=mp3
    head=json.dumps(at,separators=(',',':')).encode();open(f'{out}/voice-{who}-1.bin','wb').write(struct.pack('>I',len(head))+head+body);print(who,len(lines),'lines',round((len(body)+len(head))/1e6,2),'MB')
