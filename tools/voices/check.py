"""Listens to every line and lists the ones a speech recogniser doesn't hear right, or that run far too long, so they can be recorded again.
python check.py <recordings folder> <script.json> <id> [--redo]   (--redo deletes the bad ones; run record.py again with another TRY)
Lines that passed are remembered in <id>/ok.json and not heard again."""
import json,os,re,sys,librosa,numpy as np,soundfile as sf
from difflib import SequenceMatcher
from faster_whisper import WhisperModel
src,script,who,*o=sys.argv[1:];lines=json.load(open(script));m=WhisperModel(os.environ.get('EARS','small.en'),device='cpu',compute_type='int8',cpu_threads=int(os.environ.get('THREADS','2')))
NUM={'90':'ninety','180':'one eighty','270':'two seventy','360':'three sixty','450':'four fifty','630':'six thirty','810':'eight ten','50':'fifty','5':'five','3':'three','7':'seven','9':'nine','10':'ten','12':'twelve','14':'fourteen','16':'sixteen','18':'eighteen'}
norm=lambda s:re.sub(r'[^a-z]','',re.sub(r'\d+',lambda x:NUM.get(x[0],x[0]),s.lower().replace("i'm",'im')))
bad=[];memo=f'{src}/{who}/ok.json';ok=set(json.load(open(memo))) if os.path.exists(memo) else set()
for n,l in enumerate(lines):
    p=f'{src}/{who}/{n}.wav'
    if n in ok or not os.path.exists(p):continue
    y,sr=sf.read(p,dtype='float32');y=librosa.effects.trim(y,top_db=32)[0];d=len(y)/sr;y=np.pad(y,sr//4);seg,_=m.transcribe(librosa.resample(y,orig_sr=sr,target_sr=16000),language='en',beam_size=1,initial_prompt='Freeski and snowboard trick names: switch left five, mute, japan, stalefish, rail slide, lip slide, two-seventy on, cork seven.')
    h=' '.join(s.text for s in seg).strip();r=SequenceMatcher(None,norm(l),norm(h)).ratio()
    if r<.7 or d>.9+.42*len(re.split(r'[ -]',l)):bad.append(n);print(f'{n}\t{l}\t->\t{h}\t{r:.2f}\t{d:.1f}s',flush=True)
    else:ok.add(n)
json.dump(sorted(ok),open(memo,'w'));print(who,len(bad),'to redo of',len(lines))
if '--redo' in o:
    for n in bad:os.remove(f'{src}/{who}/{n}.wav')
