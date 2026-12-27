# Changes how a hand hooks round an edge, straight in public/cloth/hands.cloth, without the big files that build.py needs.
#   python3 tools/hands/hook.py      (numpy only)
# HOOK is the same list as in build.py: [knuckle, middle, end, sideways] for each finger, then the thumb. It was found by closing each finger on a
# 14 mm thick ski whose edge runs at EDGE in public/gloves.js, with the grip of a pole lying on top of the ski in the palm.
import json, os, struct, numpy as np
HOOK = {'fingers': [[-.25, .97, .45, .1], [-.03, 1.18, 0, .02], [-.2, 1.08, .29, -.1], [-.25, .15, 1.15, -.2]], 'thumb': [-.12, -.14, .46, .34]}
LOOSE = {'fingers': [[.02, .24, .14, .13], [.12, .32, .18, .02], [.2, .38, .2, -.1], [.26, .42, .22, -.2]], 'thumb': [-.12, .3, -.05, .1]}
F = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/cloth/hands.cloth'); raw = open(F, 'rb').read(); n = struct.unpack('<I', raw[:4])[0]; doc = json.loads(raw[4:4 + n]); blob = raw[4 + n:]
HEAD, TAIL = (np.array(doc['hands']['glove'][k]) for k in ('head', 'tail')); UP = [-1, 0, 1, 2, 0, 4, 5, 0, 7, 8, 0, 10, 11, 0, 13, 14]; norm = lambda v: np.asarray(v, float) / np.linalg.norm(v)
def rot(axis, a): x, y, z = norm(axis); c, s = np.cos(a), np.sin(a); K = np.array([[0, -z, y], [z, 0, -x], [-y, x, 0]]); return np.eye(3) + s * K + (1 - c) * K @ K
HINGE = {}
for b in range(1, 16):
    d = norm(TAIL[b] - HEAD[b])
    if b < 4: HINGE[b] = norm(np.cross(d, [-.6, -1, -.2]))
    else: h = np.array([0, .10 * ((b - 1) // 3 - 2), -1.]); HINGE[b] = norm(h - d * (h @ d))
def bones(pose):
    R, at, T = [np.eye(3)] * 16, HEAD.copy(), np.zeros((16, 4, 4)); T[:, 3, 3] = 1; T[0, :3, :3] = np.eye(3)
    for b in range(1, 16):
        u, f, k = UP[b], (b - 1) // 3, (b - 1) % 3; a = pose['thumb'] if f == 0 else pose['fingers'][f - 1]
        L = (rot([0, 1, 0], a[0]) @ rot([1, 0, 0], a[1]) if k == 0 else rot(HINGE[b], a[k + 1])) if f == 0 else rot(HINGE[b], a[k]) @ (rot([1, 0, 0], a[3]) if k == 0 else np.eye(3))
        R[b] = R[u] @ L; at[b] = at[u] + R[u] @ (HEAD[b] - HEAD[u]); T[b, :3, :3] = R[b]; T[b, :3, 3] = at[b] - R[b] @ HEAD[b]
    return T
mean = lambda f, w: (np.mean([x[:3] for x in f], 0) * w).tolist()
same = lambda p, w=1.: {'fingers': [[*mean(p['fingers'], w), s] for s in (.17, .02, -.15, -.27)], 'thumb': p['thumb']}
block = lambda p, w=1.: {'fingers': [[*p['fingers'][0][:3], .1]] + [[*mean(p['fingers'][1:], w), s] for s in (-.03, -.17, -.29)], 'thumb': p['thumb']}
REST = same(LOOSE, .7); REST['thumb'] = LOOSE['thumb']; TR = block(LOOSE, .8); flat = np.tile(np.eye(4), (16, 1, 1)); MITT = {'fingers': [HOOK['fingers'][1]] * 4, 'thumb': HOOK['thumb']}
for name, bind, was, hook in (('bare', flat, LOOSE, HOOK), ('glove', flat, LOOSE, HOOK), ('mitt', bones(REST), REST, same(MITT)), ('trigger', bones(TR), TR, block({**MITT, 'fingers': [HOOK['fingers'][0]] + MITT['fingers'][1:]}))):
    inv = np.linalg.inv(bind); put = lambda p: (bones(p) @ inv)[:, :3].reshape(16, 12); m = doc['hands'][name]['moves']; off = np.abs(put(was) - np.array(m[0])).max(); assert off < 2e-3, (name, off); m[1] = np.round(put(hook), 5).tolist()
head = json.dumps(doc, separators=(',', ':')).encode(); head += b' ' * (-(len(head) + 4) % 4); open(F, 'wb').write(struct.pack('<I', len(head)) + head + blob); print('hook written,', len(head) + len(blob) + 4, 'bytes')
