"""python3 tools/motion/bake.py <folder with the recordings>
   Cuts the pieces named in takes.json out of the recordings and writes them as a few hundred small numbers into public/takes.js."""
import glob, json, os, sys
import numpy as np
from joints import load, body
HZ = 30; here = os.path.dirname(os.path.abspath(__file__)); plan = json.load(open(here + '/takes.json')); src = {}
def cut(t):
    if t['file'] not in src:
        found = [f for f in glob.glob(sys.argv[1] + '/' + t['file'] + '*') if f.endswith(('.bvh', '.npz'))]
        if not found: sys.exit('No recording called ' + t['file'])
        J, fps = load(found[0]); src[t['file']] = (body(J, fps), fps)
    b, fps = src[t['file']]; at = np.arange(t['from'], t['to'] + 1e-6, 1 / HZ) * fps; x = np.arange(len(b['lean'])); get = lambda v: np.interp(at, x, v)
    cols = [get(b[k]) for k in ('lean', 'tilt', 'twist')] + [get(b[k][:, i]) for k in 'LR' for i in range(3)]
    # A recording of someone jumping on the spot is never quite straight. What stays the same all the way through is how they stood, not the move.
    for i in (1, 2): cols[i] = cols[i] - np.mean(cols[i])
    out = {'n': len(at), 'd': np.round(np.stack(cols, 1) * 1000).astype(int).ravel().tolist()}
    if 'off' in t: out['off'] = round(t['off'] - t['from'], 3)
    return out
made = {k: {part: [cut(t) for t in ts] for part, ts in v.items()} for k, v in plan.items() if k != 'about'}
text = """/* Real people moving, cut into pieces by tools/motion/bake.py. Don't edit by hand: change tools/motion/takes.json and run it again.
   Each piece has `n` moments, %d a second, of 9 numbers in thousandths: how far the chest leans, tilts and twists (radians), then where the
   left and the right hand are from their shoulder (x to the left, y up, z ahead, in body heights). real.js plays them.
   The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217. */
export const HZ=%d;
export const TAKES=%s;
""" % (HZ, HZ, json.dumps(made, separators=(',', ':')))
open(here + '/../../public/takes.js', 'w').write(text); print(len(text), 'bytes')
