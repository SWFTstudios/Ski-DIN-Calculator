"""Records every line of a script in one voice: <out>/<id>/<n>.wav. Lines already there are kept, so it can be stopped and started.
python record.py <base model folder> <refs folder> <out folder> <script.json> <id> [first] [last]"""
import json,sys,os,time,torch,soundfile as sf
from qwen_tts import Qwen3TTSModel

TEXT=os.environ.get('SAID') or "Alright, here we go! Going for a switch five, mute. Oh, yeah! Okay, next one, right side rail slide, two-seventy out."
model,refs,out,script,who,*r=sys.argv[1:];lines=json.load(open(script));a,b=(int(r[0]),int(r[1])) if r else (0,len(lines))
os.makedirs(f'{out}/{who}',exist_ok=True);torch.set_num_threads(int(os.environ.get('THREADS','4')))
todo=[n for n in range(a,min(b,len(lines))) if not os.path.exists(f'{out}/{who}/{n}.wav')]
todo.sort(key=lambda n:len(lines[n])) # lines of a like length go together, so none waits for a long one
m=Qwen3TTSModel.from_pretrained(model,device_map='cpu',dtype=torch.bfloat16 if os.environ.get('BF16') else torch.float32)
prompt=m.create_voice_clone_prompt(ref_audio=f'{refs}/{who}.wav',ref_text=TEXT)
say=lambda s:s[0].upper()+s[1:]+('' if s[-1] in '!?.' else os.environ.get('END','!') if len(s.split())>1 else '.')
B=int(os.environ.get('BATCH','12'))
for i in range(0,len(todo),B):
    ns=todo[i:i+B];t=time.time();torch.manual_seed(100+i+int(os.environ.get('TRY','0'))*7919)
    ws,sr=m.generate_voice_clone(text=[say(lines[n]) for n in ns],language=['English']*len(ns),voice_clone_prompt=prompt,max_new_tokens=max(16,10+5*max(len(lines[n].replace("-"," ").split()) for n in ns)))
    for n,w in zip(ns,ws):sf.write(f'{out}/{who}/{n}.wav',w,sr)
    print(who,i+len(ns),'/',len(todo),round(time.time()-t,1),'s for',round(sum(len(w) for w in ws)/sr,1),flush=True)
