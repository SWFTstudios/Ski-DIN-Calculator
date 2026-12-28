"""python3 tools/motion/walks.py <folder with the recordings>
   Finds whole strides in the recorded walks named below, one heel landing to the next, and writes how the body goes with them into public/walks.js."""
import glob, json, os, sys
import numpy as np
from joints import bvh, smooth
WALKS = [('91_29', 5), ('91_23', 4)]  # one person out for a stroll, how many strides of each: ordinary and easy. Subject 8, used before, marches: their hands swing 30 cm each way, these 10
TURNS = 4; M = 48; here = os.path.dirname(os.path.abspath(__file__))
# Sideways, up and ahead in body heights, the rest in radians. What never changes along the way is how they stood, so only the hands keep it.
NAMES = ['hipX', 'hipY', 'hipZ', 'hips', 'drop', 'lean', 'tilt', 'twist', 'nod', 'lx', 'ly', 'lz', 'rx', 'ry', 'rz']

def strides(path):
    J, fps = bvh(path, 1); J = smooth(J, fps, 8); hip = (J[:, 0] + J[:, 1]) / 2; neck = (J[:, 2] + J[:, 3]) / 2
    slow = smooth(hip, fps, .55); d = np.gradient(slow, axis=0) * fps; yaw = np.unwrap(np.arctan2(d[:, 0], d[:, 2])); c, s = np.cos(yaw), np.sin(yaw)
    own = lambda v: np.stack([c * v[:, 0] - s * v[:, 2], v[:, 1], s * v[:, 0] + c * v[:, 2]], 1); round_ = lambda v: np.arctan2(-v[:, 2], v[:, 0])
    side, across, up, off, head = own(J[:, 0] - J[:, 1]), own(J[:, 2] - J[:, 3]), own(neck - hip), own(hip - slow), own(J[:, 12] - neck)
    cols = [off[:, 0], hip[:, 1], off[:, 2], round_(side), np.arctan2(-side[:, 1], np.hypot(side[:, 0], side[:, 2])), np.arctan2(up[:, 2], up[:, 1]), -np.arctan2(up[:, 0], np.hypot(up[:, 1], up[:, 2])), round_(across), np.arctan2(head[:, 2], head[:, 1])]
    for k in (0, 1): cols += list(own(J[:, 6 + k] - J[:, 2 + k]).T)
    X = np.stack(cols, 1); w = int(.3 * fps)
    ahead = [own(J[:, 10 + k] - hip)[:, 2] for k in (0, 1)]; land = [[i for i in range(w, len(z) - w) if z[i] == z[i - w:i + w + 1].max() and z[i] > .08] for z in ahead]
    for a, b in zip(land[0], land[0][1:]):
        m = [r for r in land[1] if a < r < b]
        if len(m) == 1 and (b - a) / fps < 1.7 and abs(yaw[b] - yaw[a]) < .35:
            u = np.arange(M) / M; t = np.where(u < .5, a + (m[0] - a) * u * 2, m[0] + (b - m[0]) * (u - .5) * 2)
            yield np.stack([np.interp(t, np.arange(len(X)), v) for v in X.T], 1)

u = np.arange(M) / M; waves = np.stack([np.ones(M)] + [f(2 * np.pi * n * u) for n in range(1, TURNS + 1) for f in (np.cos, np.sin)], 1); out = []
drift = np.concatenate([waves, (u - .5)[:, None]], 1)  # they were not going perfectly evenly: the drift goes
for S in [s for w, n in WALKS for s in list(strides(f'{sys.argv[1]}/{w}.bvh'))[1:n + 1]]:
    k = np.linalg.lstsq(drift, S, rcond=None)[0][:-1]; k[0, :9] = 0; out.append(np.round(k.T * 10000).astype(int).ravel().tolist())
text = """/* How a real person's body goes with their steps, made from recordings by tools/motion/walks.py. Don't edit by hand, run it again.
   Nine strides. Each starts as the left heel lands and has, for every one of %s,
   its middle and then %d waves (cos, sin) in ten-thousandths. onfoot.js plays them.
   The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217. */
export const WAVES=%d;
export const WALKS=%s;
""" % (', '.join(NAMES), TURNS, TURNS, json.dumps(out, separators=(',', ':')))
open(here + '/../../public/walks.js', 'w').write(text); print(len(text), 'bytes')
