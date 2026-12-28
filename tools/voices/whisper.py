"""Turns recorded lines into a whisper: the same words and timing with breath in place of the voice. Needs pyworld.
python whisper.py <in folder> <out folder>"""
import glob,os,sys,numpy as np,pyworld as pw,soundfile as sf
src,out=sys.argv[1:];os.makedirs(out,exist_ok=True)
for p in glob.glob(src+'/*.wav'):
    y,sr=sf.read(p);y=y.astype('float64');y=y.mean(1) if y.ndim>1 else y
    f0,t=pw.harvest(y,sr,f0_floor=50,f0_ceil=420);sp=pw.cheaptrick(y,f0,t,sr,f0_floor=60);f=np.linspace(0,sr/2,sp.shape[1])
    # A whisper has next to nothing at the bottom and more air at the top, and its loud and quiet parts lie closer together.
    tilt=1/(1+(350/np.maximum(f,1))**4)*(1+(f/2500)**1.1)/(1+(f/8500)**6);e=sp.mean(1,keepdims=True);sp=sp*tilt/np.maximum(e,1e-12)**.3
    w=pw.synthesize(np.zeros_like(f0),np.maximum(sp,1e-16),np.ones_like(sp),sr);sf.write(f'{out}/{os.path.basename(p)}',.5*w/np.abs(w).max(),sr)
