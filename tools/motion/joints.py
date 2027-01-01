"""Real recorded motion as plain joints. Every source ends up the same: `J`, an array of frames x 13 joints x (x, y up, z) in body heights, and `fps`.
   Joints, left then right: hips 0 1, shoulders 2 3, elbows 4 5, wrists 6 7, knees 8 9, ankles 10 11, and the head 12. With `more`, the tips of the feet too, 13 14.
   A .bvh file is read here. A video becomes a .npz of the same thing with watch.py."""
import json
import numpy as np

CMU = ['lfemur', 'rfemur', 'lhumerus', 'rhumerus', 'lradius', 'rradius', 'lwrist', 'rwrist', 'ltibia', 'rtibia', 'lfoot', 'rfoot', 'head']
# The same recordings come with these names from cgspeed's copies, which start with one frame of somebody standing like a T.
PLAIN = ['LeftUpLeg', 'RightUpLeg', 'LeftArm', 'RightArm', 'LeftForeArm', 'RightForeArm', 'LeftHand', 'RightHand', 'LeftLeg', 'RightLeg', 'LeftFoot', 'RightFoot', 'Head']
AXIS = {'X': lambda o, z, c, s: [[o, z, z], [z, c, -s], [z, s, c]], 'Y': lambda o, z, c, s: [[c, z, s], [z, o, z], [-s, z, c]], 'Z': lambda o, z, c, s: [[c, -s, z], [s, c, z], [z, z, o]]}

def bvh(path, more=0):
    lines = open(path).read().split('\n'); bones, stack, i = [], [], 0
    while 'MOTION' not in lines[i]:
        t = lines[i].split(); i += 1
        if not t: continue
        if t[0] in ('ROOT', 'JOINT', 'End'):
            name = t[1] if t[0] != 'End' else bones[stack[-1]]['name'] + '_end'
            bones.append(dict(name=name, up=stack[-1] if stack else -1, off=None, ch=[])); stack.append(len(bones) - 1)
        elif t[0] == 'OFFSET': bones[stack[-1]]['off'] = np.array(list(map(float, t[1:4])))
        elif t[0] == 'CHANNELS': bones[stack[-1]]['ch'] = t[2:]
        elif t[0] == '}': stack.pop()
    n, dt = int(lines[i + 1].split()[1]), float(lines[i + 2].split()[2]); D = np.array([list(map(float, x.split())) for x in lines[i + 3:i + 3 + n]])
    k, P, R = 0, [], []
    for b in bones:
        turn, at = np.tile(np.eye(3), (n, 1, 1)), np.tile(b['off'], (n, 1))
        for c in b['ch']:
            v = D[:, k]; k += 1
            if 'position' in c: at[:, 'XYZ'.index(c[0])] = v
            else: a = np.radians(v); turn = turn @ np.moveaxis(np.array(AXIS[c[0]](np.ones_like(a), np.zeros_like(a), np.cos(a), np.sin(a))), 2, 0)
        up = b['up']
        if up < 0: P.append(at); R.append(turn)
        else: P.append(P[up] + np.einsum('nij,nj->ni', R[up], at)); R.append(R[up] @ turn)
    names = [b['name'] for b in bones]; P = np.stack(P, 1); f = lambda s: names.index(s); plain = 'LeftUpLeg' in names
    toes = ['LeftToeBase_end', 'RightToeBase_end'] if plain else ['ltoes', 'rtoes']
    tall = np.percentile(P[:, f('Head_end' if plain else 'head_end'), 1] - P[:, [f(t) for t in toes], 1].min(1), 98) * 1.02
    return P[int(plain):, [f(s) for s in (PLAIN if plain else CMU) + toes * more]] / tall, 1 / dt

def glb(path, more=0):
    """The same recordings as single .glb files of bare bones (huggingface.co/datasets/codepawl/cmu-mocap-glb, folder skeleton), for when mocap.cs.cmu.edu can't be reached."""
    raw = open(path, 'rb').read(); n = int.from_bytes(raw[12:16], 'little'); D = json.loads(raw[20:20 + n]); body = raw[28 + n:]
    def read(i):
        a = D['accessors'][i]; v = D['bufferViews'][a['bufferView']]; w = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}[a['type']]
        return np.frombuffer(body, '<f4', a['count'] * w, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, w).astype(float)
    A = D['animations'][0]; end = max(read(s['input'])[-1, 0] for s in A['samplers']); fps = 60; t = np.arange(0, end, 1 / fps); move = {}
    for c in A['channels']:
        s = A['samplers'][c['sampler']]; at, v = read(s['input'])[:, 0], read(s['output']).copy()
        if v.shape[1] == 4:
            for i in range(1, len(v)): v[i] *= 1 if v[i] @ v[i - 1] >= 0 else -1
        move[c['target']['node'], c['target']['path']] = np.stack([np.interp(t, at, x) for x in v.T], 1)
    N = D['nodes']; up = {k: i for i, b in enumerate(N) for k in b.get('children', [])}; P, R = {}, {}
    def turn(q):
        x, y, z, w = (q / np.linalg.norm(q, axis=1, keepdims=True)).T
        return np.moveaxis(np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]]), 2, 0)
    def place(i):
        if i in P: return
        b = N[i]; at = move.get((i, 'translation'), np.tile(b.get('translation', [0, 0, 0]), (len(t), 1))); q = turn(move.get((i, 'rotation'), np.tile(b.get('rotation', [0, 0, 0, 1]), (len(t), 1)).astype(float)))
        if i not in up: P[i], R[i] = at, q; return
        k = up[i]; place(k); P[i] = P[k] + np.einsum('nij,nj->ni', R[k], at); R[i] = R[k] @ q
    for i in range(len(N)): place(i)
    names = [b.get('name') for b in N]; f = lambda s: P[names.index(s)]; low = np.minimum(f('ltoes')[:, 1], f('rtoes')[:, 1])
    tall = np.percentile(f('head_end')[:, 1] - low, 98) * 1.02
    return np.stack([f(s) for s in CMU + ['ltoes', 'rtoes'] * more], 1) / tall, fps

def load(path):
    if path.endswith('.glb'): return glb(path)
    if path.endswith('.bvh'): return bvh(path)
    d = np.load(path); return d['J'], float(d['fps'])

def smooth(x, fps, hz=7):
    """No lag: a bell-shaped average that keeps everything slower than about `hz` times a second."""
    s = .19 * fps / hz * 1.0; r = int(np.ceil(3 * s)); k = np.exp(-.5 * (np.arange(-r, r + 1) / s) ** 2); k /= k.sum()
    return np.apply_along_axis(lambda v: np.convolve(np.pad(v, r, 'edge'), k, 'valid'), 0, x)

def body(J, fps):
    """What the body does, free of where it stands and which way it faces: the numbers rider.js poses with."""
    J = smooth(J, fps); mid = lambda a, b: (J[:, a] + J[:, b]) / 2; hip, neck = mid(0, 1), mid(2, 3)
    flat = lambda v: np.unwrap(np.arctan2(-v[:, 2], v[:, 0])); yaw = flat(J[:, 0] - J[:, 1]); c, s = np.cos(yaw), np.sin(yaw)
    own = lambda v: np.stack([c * v[:, 0] - s * v[:, 2], v[:, 1], s * v[:, 0] + c * v[:, 2]], 1) # x to your left, y up, z ahead
    t = own(neck - hip); out = dict(yaw=yaw, lean=np.arctan2(t[:, 2], t[:, 1]), tilt=-np.arctan2(t[:, 0], np.hypot(t[:, 1], t[:, 2])), twist=flat(J[:, 2] - J[:, 3]) - yaw,
        hip=hip[:, 1] - np.minimum(J[:, 10, 1], J[:, 11, 1]), foot=np.minimum(J[:, 10, 1], J[:, 11, 1]))
    for n, k in (('L', 0), ('R', 1)): out[n] = own(J[:, 6 + k] - J[:, 2 + k])
    return out
