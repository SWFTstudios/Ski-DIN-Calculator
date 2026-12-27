"""Builds public/cloth/moods.cloth: how every point of the riders' faces moves when a brow lifts, an eye shuts or a mouth smiles.

   python3 -I tools/face/moods.py <makehuman targets.npz> <makehuman-data package folder> <public/cloth folder>

The movements are MakeHuman's expression units, which it releases as CC0 like the head they belong to (see build.py for where to get both).
face.cloth is read and not changed: its points are found again in the full figure, so this can run on its own. Needs numpy."""
import json, struct, sys
import numpy as np
npz, pkg, out = sys.argv[1:4]
z = np.load(npz); V = np.array(json.load(open(pkg + '/public/data/models/human_full_size.json'))['vertices']).reshape(-1, 3); K = .084
raw = open(out + '/face.cloth', 'rb').read(); n = struct.unpack('<I', raw[:4])[0]; head = json.loads(raw[4:4 + n]); at, size, *_ = head['parts']['shapes']
shapes = np.frombuffer(raw, np.int16, size, 4 + n + at).reshape(head['people'], -1, 3) * head['scale']
def T(n, w=1.):
    d = np.zeros_like(V); d[z[f'targets/{n}.index']] = z[f'targets/{n}.vector'] * 1e-3 * w; return d
# the six people of build.py, to find the points by
def person(mix, male, more):
    d = V + T('macrodetails/universal-male-young-averagemuscle-averageweight', male) + T('macrodetails/universal-female-young-averagemuscle-averageweight', 1 - male)
    for r, w in zip(('african', 'asian', 'caucasian'), mix): d = d + T(f'macrodetails/{r}-male-young', w * male) + T(f'macrodetails/{r}-female-young', w * (1 - male))
    for k, w in more.items(): d = d + (T(k.replace('/', '/l-'), w) + T(k.replace('/', '/r-'), w) if k[:5] == 'cheek' else T(k, w))
    return d
src = open(__file__.replace('moods.py', 'build.py')).read(); PEOPLE = eval(src[src.index('PEOPLE = [') + 9:src.index('A = sum(PEOPLE)')])
eye = json.load(open(pkg + '/public/data/models/human_full_size.json'))['metadata']['joint_pos_idxs']['eye.L____head']; E = (sum(PEOPLE) / 6)[eye].mean(0); full = []
for p in PEOPLE: e = p[eye].mean(0); full.append(p + np.array([0, E[1] - e[1], E[2] - e[2]]))
to = lambda p: (p - np.array([0, E[1], .5])) * K + np.array([0, .004, -.003])
A = np.concatenate([to(p) for p in full], 1) / K; B = np.concatenate(list(shapes), 1) / K
vid = np.empty(len(B), int); err = 0
for i in range(0, len(B), 500):
    d = ((B[i:i + 500, None] - A[None]) ** 2).sum(2); vid[i:i + 500] = d.argmin(1); err = max(err, d.min(1).max())
assert err < 1e-4, f'the points of face.cloth were not found again ({err})'
UNITS = ['eye-left-closure', 'eye-right-closure', 'eye-left-opened-up', 'eye-right-opened-up', 'eye-left-slit', 'eye-right-slit', 'eyebrows-left-down', 'eyebrows-right-down', 'eyebrows-left-extern-up', 'eyebrows-right-extern-up',
    'eyebrows-left-inner-up', 'eyebrows-right-inner-up', 'eyebrows-left-up', 'eyebrows-right-up', 'mouth-compression', 'mouth-corner-puller', 'mouth-depression', 'mouth-depression-retraction', 'mouth-elevation', 'mouth-eversion', 'mouth-open',
    'mouth-parling', 'mouth-part-later', 'mouth-protusion', 'mouth-pursing', 'mouth-retraction', 'mouth-upward-retraction', 'neck-platysma', 'nose-compression', 'nose-left-elevation', 'nose-right-elevation', 'nose-left-dilatation', 'nose-right-dilatation']
parts, blob, Q = {}, b'', None
D = [sum(T(f'expression/units/{r}/{u}') for r in ('african', 'asian', 'caucasian'))[vid] / 3 * K for u in UNITS]; Q = max(np.abs(d).max() for d in D) / 32767
for u, d in zip(UNITS, D): # only the points that move
    some = np.nonzero(np.abs(d).max(1) > 4e-5)[0]; blob += b'\0' * (-len(blob) % 4); parts[u] = [len(blob), len(some)]; blob += some.astype(np.uint16).tobytes(); blob += np.round(d[some] / Q).astype(np.int16).tobytes()
    print(u, len(some), round(np.abs(d).max(), 4), 'up' , np.round(d[np.abs(d).sum(1).argmax()], 4))
h = json.dumps({'scale': Q, 'count': len(vid), 'units': parts}).encode(); h += b' ' * (-len(h) % 4); open(out + '/moods.cloth', 'wb').write(struct.pack('<I', len(h)) + h + blob); print(len(blob), 'bytes', len(vid), 'points')
print('eyes', [np.round(to(p)[eye].mean(0), 4).tolist() for p in full])
