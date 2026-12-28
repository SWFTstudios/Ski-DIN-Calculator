"""Records what the people of the story say, several times each, and packs the takes you keep.
python cast.py act <1.7B-Base folder> <refs folder> <lines.json> <out folder> [takes]     lines.json is the story's own [[who, text], ...]
python cast.py pack <lines.json> <out folder> <packs folder> <version> [take of each line, in order]
The voices come from the descriptions in cast.json, see design.py. A reference is <refs>/<who>.wav, reading the "text" there."""
import json,os,struct,subprocess,sys,soundfile as sf
here=os.path.dirname(os.path.abspath(__file__));job,*a=sys.argv[1:]
if job=='act':
    import torch;from qwen_tts import Qwen3TTSModel
    model,refs,lines,out,*n=a;L=json.load(open(lines));P=json.load(open(here+'/cast.json'));os.makedirs(out,exist_ok=True)
    m=Qwen3TTSModel.from_pretrained(model,device_map='cpu',dtype=torch.bfloat16)
    pr={k:m.create_voice_clone_prompt(ref_audio=f'{refs}/{k}.wav',ref_text=P[k]['text'])[0] for k in {x[0] for x in L}}
    for t in range(1,int(n[0] if n else 3)+1):
        torch.manual_seed(t*31)
        for i in range(0,len(L),8):
            part=L[i:i+8];ws,sr=m.generate_voice_clone(text=[x[1] for x in part],language=['English']*len(part),voice_clone_prompt=[pr[x[0]] for x in part],max_new_tokens=200)
            for k,w in enumerate(ws):sf.write(f'{out}/line-{i+k}-{t}.wav',w,sr)
else:
    lines,out,packs,version,*keep=a;L=json.load(open(lines));os.makedirs(packs,exist_ok=True)
    for who in dict.fromkeys(x[0] for x in L):
        at,body={},b''
        for i,(w,text) in enumerate(L):
            if w!=who:continue
            f=f'{out}/line-{i}-{keep[i] if keep else 1}.wav' # silence off both ends, then every line equally loud
            cut='silenceremove=start_periods=1:start_threshold=-45dB'
            mp3=subprocess.run(['ffmpeg','-v','error','-i',f,'-af',f'{cut},areverse,{cut},areverse,loudnorm=I=-18:TP=-2,apad=pad_dur=0.08','-ar','24000','-ac','1','-b:a','48k','-write_xing','0','-map_metadata','-1','-id3v2_version','0','-f','mp3','-'],capture_output=True,check=True).stdout
            at[text]=[len(body),len(mp3)];body+=mp3
        head=json.dumps(at,separators=(',',':')).encode();f=f'{packs}/say-{who}-en-{version}.bin';open(f,'wb').write(struct.pack('>I',len(head))+head+body);print(f,len(at),'lines',round((len(body)+len(head))/1e3),'KB')
