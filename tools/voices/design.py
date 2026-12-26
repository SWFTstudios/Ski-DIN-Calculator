"""Makes one sample of each voice in people.json from its description: refs/<id>.wav. The rest of the lines copy that sample.
python design.py <model folder> <out folder> [ids]"""
import json,sys,os,torch,librosa,soundfile as sf
from qwen_tts import Qwen3TTSModel
model,out,*ids=sys.argv[1:];here=os.path.dirname(os.path.abspath(__file__));people=json.load(open(here+'/people.json'))
TEXT="Alright, here we go! Going for a switch five, mute. Oh, yeah! Okay, next one, right side rail slide, two-seventy out."
os.makedirs(out,exist_ok=True);torch.set_num_threads(int(os.environ.get('THREADS','4')))
m=Qwen3TTSModel.from_pretrained(model,device_map='cpu',dtype=torch.bfloat16 if os.environ.get('BF16') else torch.float32)
for i in ids or people:
    torch.manual_seed(people[i]['seed'])
    w,sr=m.generate_voice_design(text=TEXT,language='English',instruct=people[i]['who'],max_new_tokens=260)
    w=[librosa.effects.pitch_shift(w[0],sr=sr,n_steps=people[i].get('shift',0))] # semitones, to land a voice in between
    sf.write(f'{out}/{i}.wav',w[0],sr);print(i,len(w[0])/sr,flush=True)
