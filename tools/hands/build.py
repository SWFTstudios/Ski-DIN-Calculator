"""Builds the riders' hands: public/cloth/hands.cloth (a bare hand, a glove, a mitten and a trigger mitt that share one set of finger bones).

   python3 -I tools/hands/build.py <makehuman targets.npz> <makehuman-data package folder> <out folder>

The hand, its bones and how the skin follows them come from MakeHuman's base mesh, which MakeHuman releases as CC0
(https://static.makehumancommunity.org/about/license.html). Get them with `pip download --no-deps makehuman==1.3.2` and
`npm pack makehuman-data@0.0.2`. No MakeHuman code is used. Gloves and mittens are grown from that hand here.
Needs numpy, scipy, scikit-image and fast-simplification.

The left hand is stored, in body heights: wrist at 0, fingers down (-y), thumb forward (+z), palm turned in to the body (-x)."""
import json, struct, sys
import numpy as np
from scipy.spatial import cKDTree
from scipy.optimize import minimize
npz, pkg, out = sys.argv[1:4]
m = json.load(open(pkg + '/public/data/models/human_full_size.json')); V = np.array(m['vertices']).reshape(-1, 3); F = np.array(m['faces']).reshape(-1, 10); F = F[F[:, 5] == 0][:, 1:5]
SW, SI, NAMES = np.array(m['skinWeights']).reshape(-1, 4), np.array(m['skinIndices']).reshape(-1, 4), [b['name'].replace('____head', '') for b in m['bones']]; JOINT = m['metadata']['joint_pos_idxs']
z = np.load(npz)
def T(n, w): V[z[f'targets/{n}.index']] += z[f'targets/{n}.vector'] * 1e-3 * w
T('macrodetails/universal-male-young-averagemuscle-averageweight', 1)
for r, w in (('african', .4), ('asian', .2), ('caucasian', .4)): T(f'macrodetails/{r}-male-young', w)
joint = lambda n: V[JOINT[n]].mean(0); norm = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)
tall = V[:, 1].max() - V[:, 1].min()

# ---- our own axes: y runs from the knuckles up to the wrist, z toward the thumb, x out of the back of the hand
W0 = joint('wrist.L____head'); up = norm(W0 - joint('finger3-1.L____head') * .6 - joint('finger4-1.L____head') * .4); side = joint('finger2-1.L____head') - joint('finger5-1.L____head'); fz = norm(side - up * (side @ up)); fx = np.cross(up, fz)
A = np.stack([fx, up, fz]); V = (V - W0) @ A.T / tall; P = lambda n: V[JOINT[n]].mean(0)
if P('finger3-3.L____tail')[0] > P('finger3-1.L____head')[0]: raise SystemExit('the palm is on the wrong side')
BONES = ['wrist'] + [f'finger{f}-{b}' for f in range(1, 6) for b in (1, 2, 3)]  # 0 the hand, 1 to 3 the thumb, then index, middle, ring, little
HEAD = np.array([[0., 0, 0]] + [P(f'{b}.L____head') for b in BONES[1:]]); TAIL = np.array([P('finger3-1.L____head')] + [P(f'{b}.L____tail') for b in BONES[1:]]); UP = [-1, 0, 1, 2, 0, 4, 5, 0, 7, 8, 0, 10, 11, 0, 13, 14]
def slot(n):
    n = n.split('.')[0]; return BONES.index(n) if n in BONES else 0
SLOT = np.array([slot(n) for n in NAMES]); full = np.zeros((len(V), 16))
for k in range(4): np.add.at(full, (np.arange(len(V)), SLOT[SI[:, k]]), SW[:, k])
full /= full.sum(1, keepdims=True)
right = np.array(['.R' in n for n in NAMES]); left = (V[F].mean(1)[:, 1] < .062) & (np.abs(V[F].mean(1)[:, 0]) < .09) & ~right[SI[F[:, 0], 0]]

# ---- the bare hand, with every face split in four so its edge is smooth close up
q = F[left]; ids, inv = np.unique(q, return_inverse=True); q = inv.reshape(-1, 4)
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
e = np.concatenate([q[:, [i, (i + 1) % 4]] for i in range(4)]); lab = connected_components(coo_matrix((np.ones(len(e)), e.T), (len(ids),) * 2))[1]; tip = lab[np.argmin(np.linalg.norm(V[ids] - TAIL[9], axis=1))]
q = q[lab[q[:, 0]] == tip]; use, inv = np.unique(q, return_inverse=True); q = inv.reshape(-1, 4); X, SK = V[ids][use], full[ids][use]
def split(X, q):  # Catmull and Clark's rule; returns the new points as weights of the old ones, so anything can ride along
    n = len(X); e = np.sort(np.concatenate([q[:, [i, (i + 1) % 4]] for i in range(4)]), axis=1); E, ei, cnt = np.unique(e, axis=0, return_inverse=True, return_counts=True); ei = ei.reshape(4, -1).T; nf, ne = len(q), len(E)
    face = np.zeros((nf, n)); face[np.arange(nf)[:, None], q] = .25; edge = np.zeros((ne, n)); edge[np.arange(ne)[:, None], E] = .5; rim = cnt == 1
    fe = np.zeros((ne, n)); np.add.at(fe, ei.ravel(), np.repeat(face, 4, 0)); edge2 = np.where(rim[:, None], edge, (edge * 2 + fe) / 4)
    val = np.bincount(E.ravel(), minlength=n); onrim = np.zeros(n, bool); onrim[E[rim].ravel()] = True; fs = np.zeros((n, n)); np.add.at(fs, q.ravel(), np.repeat(face, 4, 0)); fs /= np.bincount(q.ravel(), minlength=n)[:, None]
    es = np.zeros((n, n)); np.add.at(es, E[:, 0], edge); np.add.at(es, E[:, 1], edge); es /= val[:, None]; I = np.eye(n); v = (fs + 2 * es + (val[:, None] - 3) * I) / val[:, None]
    rs = np.zeros((n, n)); np.add.at(rs, E[rim][:, 0], edge[rim]); np.add.at(rs, E[rim][:, 1], edge[rim]); v[onrim] = .5 * I[onrim] + .25 * rs[onrim]
    M = np.concatenate([v, face, edge2]); f0, e0 = n, n + nf; k = np.arange(nf)
    return M, np.concatenate([np.stack([q[:, i], e0 + ei[:, i], f0 + k, e0 + ei[:, (i + 3) % 4]], 1) for i in range(4)])
def nearest(X, SK, Y, k=4):
    d, i = cKDTree(X).query(Y, k); w = 1 / (d + 1e-5) ** 2; w /= w.sum(1, keepdims=True); return (SK[i] * w[..., None]).sum(1)
tris = lambda q: np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])
def normals(X, t):
    f = np.cross(X[t[:, 1]] - X[t[:, 0]], X[t[:, 2]] - X[t[:, 0]]); n = np.zeros_like(X)
    for k in range(3): np.add.at(n, t[:, k], f)
    return norm(n)
def relax(X, t, times, keep=0., w=.5):
    from scipy.sparse import csr_matrix, diags
    e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); e = np.concatenate([e, e[:, ::-1]]); M = csr_matrix((np.ones(len(e)), e.T), (len(X),) * 2); M.data[:] = 1; M = diags(1 / np.asarray(M.sum(1)).ravel()) @ M
    for _ in range(times): X = X + w * (M @ X - X); X = X - (w + .02) * keep * (M @ X - X)
    return X

# ---- how fingers fold. Each finger turns about its own line across the hand, the thumb about its own two
def rot(axis, a):
    x, y, zz = norm(np.asarray(axis, float)); c, s = np.cos(a), np.sin(a); K = np.array([[0, -zz, y], [zz, 0, -x], [-y, x, 0]]); return np.eye(3) + s * K + (1 - c) * K @ K
HINGE = {}
for f in range(2, 6):
    b = 1 + (f - 1) * 3
    for k in range(3): d = norm(TAIL[b + k] - HEAD[b + k]); h = np.array([0, .10 * (f - 3), -1.]); HINGE[b + k] = norm(h - d * (h @ d))
td = norm(TAIL[2] - HEAD[2]); th = np.array([-.35, -.35, -1.]); 
for b in (1, 2, 3): d = norm(TAIL[b] - HEAD[b]); n = np.cross(d, np.array([-.6, -1, -.2])); n = norm(n); HINGE[b] = n  # folding brings the thumb across the palm
# a pose is [knuckle, middle, end, sideways] for each of the four fingers, and [across, toward the fingers, middle, end] for the thumb. In radians, from the resting mesh.
def bones(pose):
    R, at = [np.eye(3)] * 16, HEAD.copy(); R = list(R); T4 = np.zeros((16, 3, 4)); T4[0, :, :3] = np.eye(3)
    for b in range(1, 16):
        u = UP[b]; f = (b - 1) // 3; k = (b - 1) % 3
        if f == 0: a = pose['thumb']; L = rot([0, 1, 0], a[0]) @ rot([1, 0, 0], a[1]) if k == 0 else rot(HINGE[b], a[k + 1])
        else: a = pose['fingers'][f - 1]; L = rot(HINGE[b], a[k]); L = L @ rot([1, 0, 0], a[3]) if k == 0 else L
        R[b] = R[u] @ L; at[b] = at[u] + R[u] @ (HEAD[b] - HEAD[u]); T4[b, :, :3] = R[b]; T4[b, :, 3] = at[b] - R[b] @ HEAD[b]
    return T4
def bend(X, SK, pose): T4 = bones(pose); return np.einsum('vb,bij,vj->vi', SK, T4, np.c_[X, np.ones(len(X))])
ends = lambda pose: (lambda T4: (np.einsum('bij,bj->bi', T4[:, :, :3], HEAD) + T4[:, :, 3], np.einsum('bij,bj->bi', T4[:, :, :3], TAIL) + T4[:, :, 3]))(bones(pose))
if __name__ == '__main__' and len(sys.argv) > 4 and sys.argv[4] == 'look':
    np.savez('hand.npz', X=X, q=q, SK=SK, HEAD=HEAD, TAIL=TAIL)
    print(len(X), len(q)); np.set_printoptions(precision=4, suppress=True)
    for b in range(16): print(BONES[b], HEAD[b], TAIL[b], 'long', np.linalg.norm(TAIL[b] - HEAD[b]))
    print('box', X.min(0), X.max(0)); sys.exit()

# ---- the three things a hand does: hang loose, hook round the edge of a ski or board, and close on a pole
R_POLE, ROUND = .0082, .0062  # the grip, and from the middle of a finger to its skin plus a little glove
LOOSE = {'fingers': [[.02, .24, .14, .13], [.12, .32, .18, .02], [.2, .38, .2, -.1], [.26, .42, .22, -.2]], 'thumb': [-.12, .3, -.05, .1]}
HOOK = {'fingers': [[-.25, .97, .45, .1], [-.03, 1.18, 0, .02], [-.2, 1.08, .29, -.1], [-.25, .15, 1.15, -.2]], 'thumb': [-.12, -.14, .46, .34]}  # see hook.py, which can change just this
MITT = {'fingers': [HOOK['fingers'][1]] * 4, 'thumb': HOOK['thumb']}
HOLD = np.array([-.0198, -.0575])  # where the middle of the pole runs, across and down
def close():
    pose = {'fingers': [], 'thumb': [0, 0, 0, 0]}
    for f in range(4):
        b = 4 + f * 3
        def cost(a):
            p = {'fingers': [[0, 0, 0, 0]] * 4, 'thumb': [0] * 4}; p['fingers'][f] = [*a, [.12, .02, -.09, -.16][f]]; h, t = ends(p); pts = np.array([(h[b] + t[b]) / 2, (h[b + 1] + t[b + 1]) / 2, (h[b + 2] + t[b + 2]) / 2, t[b + 2]]); d = np.linalg.norm(pts[:, :2] - HOLD, axis=1)
            return ((d - R_POLE - ROUND) ** 2 * [1, 1, 1, .5]).sum() * 1e5 + .02 * ((np.array(a) - [1.1, 1.35, .8]) ** 2).sum()
        a = minimize(cost, [1.1, 1.3, .7], bounds=[(.2, 1.6), (.4, 1.9), (.2, 1.3)]).x; pose['fingers'].append([*a, [.12, .02, -.09, -.16][f]])
    def cost(a):
        p = {**pose, 'thumb': list(a)}; h, t = ends(p); far = R_POLE + ROUND + .0012; return ((t[2] - [HOLD[0] - .78 * far, HOLD[1] + .62 * far, .0335]) ** 2).sum() * 4e4 + ((t[3] - [HOLD[0] - .8 * far, HOLD[1] - .6 * far, .030]) ** 2).sum() * 6e4 + .02 * (np.array(a) ** 2).sum()  # over the top of the pole and down its far side
    best = min((minimize(cost, s, bounds=[(-1.3, .5), (-.7, .8), (-.4, 1.2), (-.2, 1.5)]) for s in ([-.3, 0, .2, .4], [-.8, .2, .4, .8], [-.6, -.3, .3, 1], [-.1, .3, .1, .3])), key=lambda r: r.fun); pose['thumb'] = best.x.tolist(); return pose
FIST = close(); print('fist', np.round(FIST['fingers'], 2).tolist(), np.round(FIST['thumb'], 2).tolist()); same = lambda p, w=1.: {'fingers': [[*np.mean([f[:3] for f in p['fingers']], 0) * w, s] for s in (.17, .02, -.15, -.27)], 'thumb': p['thumb']}
block = lambda p, w=1.: {'fingers': [[*p['fingers'][0][:3], .1]] + [[*np.mean([f[:3] for f in p['fingers'][1:]], 0) * w, s] for s in (-.03, -.17, -.29)], 'thumb': p['thumb']}

# ---- shapes
import fast_simplification as fs
from skimage.measure import marching_cubes
from scipy.ndimage import distance_transform_edt, gaussian_filter
def thin(X, t, faces):
    if len(t) <= faces: return X, t
    X, t = fs.simplify(X.astype(np.float32), t.astype(np.int32), target_count=faces, agg=2); X, t = X.astype(float), t.astype(int); u, i = np.unique(t, return_inverse=True); return X[u], i.reshape(-1, 3)
def cut(X, t, y):  # a straight end
    X, t, _, (up_,) = panels(X, t, np.zeros((len(X), 0)), [.5 + (X[:, 1] - y) * 30], (0,)); t = t[up_[t[:, 0]] == 0]; u, i = np.unique(t, return_inverse=True); return X[u], i.reshape(-1, 3)
M, q2 = split(X, q); FX, FS = M @ X, M @ SK; FT = tris(q2); FN = normals(FX, FT)
if ((FX[FT].mean(1) - FX[:].mean(0)) * np.cross(FX[FT[:, 1]] - FX[FT[:, 0]], FX[FT[:, 2]] - FX[FT[:, 0]])).sum() < 0: FT = FT[:, ::-1]; FN = -FN
def place(p):  # where a point sits on the hand: which bone, how far down it, and how far round to the back of the hand
    b = np.argmax(nearest(FX, FS, p, 3), 1); d = TAIL[b] - HEAD[b]; L = np.linalg.norm(d, axis=1); d = d / L[:, None]; r = p - HEAD[b]; s = (r * d).sum(1) / L; o = r - (r * d).sum(1)[:, None] * d; return b, s, norm(o)
back = np.zeros((16, 3)); back[0] = [1, 0, 0]
for b in range(4, 16): d = norm(TAIL[b] - HEAD[b]); back[b] = norm(np.cross(HINGE[b], d)) * -1
for b in (1, 2, 3): d = norm(TAIL[b] - HEAD[b]); back[b] = -norm(np.cross(HINGE[b], d))
def welded(X, t):
    u, i = np.unique(np.round(X * 2e5), axis=0, return_inverse=True); i = i.ravel(); return normals(np.stack([np.bincount(i, X[:, k]) / np.bincount(i) for k in range(3)], 1), i[t])[i]
bump = lambda x, w: np.exp(-(x / w) ** 2); step = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def shade(X, t, N):  # how much sky each point sees, so the gaps between fingers go dark
    i = np.arange(48) + .5; ph = np.arccos(1 - 2 * i / 48); th = np.pi * (1 + 5 ** .5) * i; D = np.c_[np.cos(th) * np.sin(ph), np.cos(ph), np.sin(th) * np.sin(ph)]; sx, st = thin(X, t, 1500); a, e1, e2 = sx[st[:, 0]], sx[st[:, 1]] - sx[st[:, 0]], sx[st[:, 2]] - sx[st[:, 0]]; seen = np.zeros(len(X)); tot = np.zeros(len(X)); O = X + N * .0022
    for d in D:
        f = np.clip(N @ d, 0, None); h = np.cross(d, e2); det = (e1 * h).sum(1); ok = np.abs(det) > 1e-14; iv = 1 / det[ok]; A0, H, E1, E2 = a[ok], h[ok], e1[ok], e2[ok]; hit = np.zeros(len(X), bool)
        for c in np.array_split(np.nonzero(f > 0)[0], 4):
            s = O[c, None] - A0[None]; u = np.einsum('ijk,jk->ij', s, H) * iv; g = np.cross(s, E1[None]); v = (g @ d) * iv; tt = np.einsum('ijk,jk->ij', g, E2) * iv; hit[c] = ((u >= 0) & (v >= 0) & (u + v <= 1) & (tt > 1e-5) & (tt < .04)).any(1)
        seen += f * ~hit; tot += f
    return seen / tot
def links(n, t):
    from scipy.sparse import csr_matrix, diags
    e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); L = csr_matrix((np.ones(2 * len(e)), np.concatenate([e, e[:, ::-1]]).T), (n, n)); L.data[:] = 1; return diags(1 / np.asarray(L.sum(1)).ravel()) @ L
def soften(m, t, times=6):
    L = links(len(m), t)
    for _ in range(times): m = .4 * m + .6 * (L @ m)
    return m
def panels(X, t, SK, masks, cuts):  # cuts the mesh along the edge of each panel, so its colour stops in a clean line. `cuts` says which masks are panels
    n = X.shape[1]; D = np.concatenate([X, SK, np.stack(masks, 1)], 1); base = n + SK.shape[1]; side = np.zeros((len(t), 0), int)
    for c in cuts:
        v = D[:, base + c] - .5; v[np.abs(v) < .012] = np.where(v[np.abs(v) < .012] < 0, -.012, .012); new, made, faces, keep = {}, [], [], []
        def mid(a, b):
            k = (min(a, b), max(a, b))
            if k not in new: f = v[k[0]] / (v[k[0]] - v[k[1]]); new[k] = len(D) + len(made); made.append(D[k[0]] * (1 - f) + D[k[1]] * f)
            return new[k]
        for i, f in enumerate(t):
            up = v[f] > 0
            if up.all() or not up.any(): faces.append((*f, int(up[0]))); keep.append(i); continue
            j = int(np.nonzero(up == (up.sum() == 1))[0][0]); a, b, d = f[j], f[(j + 1) % 3], f[(j + 2) % 3]; p, q = mid(a, b), mid(a, d); faces += [(a, p, q, int(up[j])), (p, b, d, int(not up[j])), (p, d, q, int(not up[j]))]; keep += [i] * 3
        faces = np.array(faces); side = np.c_[side[keep], faces[:, 3]]; t = faces[:, :3]; D = np.concatenate([D, made]) if made else D
    key = side @ (2 ** np.arange(len(cuts))); pair = np.stack([t, np.repeat(key[:, None], 3, 1)], -1).reshape(-1, 2); u, i = np.unique(pair, axis=0, return_inverse=True); D = D[u[:, 0]]
    for k, c in enumerate(cuts): D[:, base + c] = u[:, 1] >> k & 1
    return D[:, :n], i.reshape(-1, 3), D[:, n:base], [D[:, base + c] for c in range(len(masks))]
def add(name, X, t, SK, masks, bind, poses, cuts=()):
    if cuts: X, t, SK, masks = panels(X, t, SK, masks, cuts)
    B = bones(bind) if bind else np.tile(np.eye(3, 4), (16, 1, 1)); h = lambda T4: np.concatenate([T4, np.tile([[[0, 0, 0, 1.]]], (16, 1, 1))], 1); inv = np.linalg.inv(h(B)); moves = [(h(bones(p)) @ inv)[:, :3] for p in poses]
    w = SK.copy(); top = np.argsort(-w, 1)[:, :4]; ww = np.take_along_axis(w, top, 1); ww /= ww.sum(1, keepdims=True); wb = np.round(ww * 255).astype(int); wb[:, 0] += 255 - wb.sum(1)
    P = np.einsum('vb,bij,vj->vi', SK, moves[0], np.c_[X, np.ones(len(X))]); ao = shade(P, t, welded(P, t)); at = np.einsum('bij,bj->bi', h(B)[:, :3, :3], HEAD) + h(B)[:, :3, 3]; to = np.einsum('bij,bj->bi', h(B)[:, :3, :3], TAIL) + h(B)[:, :3, 3]
    return name, dict(X=X, t=t, bone=top, w=wb, masks=np.stack([ao, *masks], 1), moves=moves, head=at, tail=to, back=np.einsum('bij,bj->bi', h(B)[:, :3, :3], back))

# bare: nails, creases over the knuckles, a paler palm
def bare():
    X, t = thin(FX, FT, 7200); N = normals(X, t); SK = nearest(FX, FS, X); b, s, o = place(X); k = (b - 1) % 3; top = (o * back[b]).sum(1); finger = b > 0; N0 = (N * back[b]).sum(1)
    nail = np.where(finger & (k == 2), step(.42, .52, s) * step(.42, .6, N0) * step(1.12, 1.02, s), 0)
    crease = np.where(finger, bump(s, .1) * np.where(b < 4, k == 2, k > 0) * step(.1, .7, top), 0) + np.where(finger, (bump(s - .04, .05) + bump(s - 1, .05)) * step(-.3, -.8, top) * .8, 0)
    palm = step(.25, -.35, np.where(finger, (N * back[b]).sum(1), N[:, 0])) * step(.012, -.002, X[:, 1]); knuckle = np.where(finger & (k < 2), bump(s, .32) * step(.2, .8, top), 0)
    return add('bare', X, t, SK, [palm, nail, np.clip(crease + .35 * knuckle, 0, 1)], None, [LOOSE, HOOK, FIST])
# a glove: the same hand without nails or creases, padded on the back, quilted at every joint, with a panel on the palm and seams down the fingers
def glove():
    X0 = relax(FX, FT, 26, .75); X1, t = thin(X0, FT, 7600); X1, t = cut(X1, t, .036); SK = nearest(FX, FS, X1); N = normals(X1, t); b, s, o = place(X1); k = (b - 1) % 3; top = (N * back[b]).sum(1); finger = b > 0
    joint_ = np.where(finger, np.where((k > 0) | (b == 1), bump(s, .13), 0) + np.where(k < 2, bump(s - 1, .13), 0), 0) * step(-.1, .6, top); seam = np.where(finger, bump(top + .28, .13), bump(N[:, 0] + .3, .16) * (X1[:, 1] < -.008))
    pad = np.where(finger, .0011 * step(-.2, .7, top), .0019 * step(0, .8, N[:, 0]) * step(.004, -.012, X1[:, 1])); wrist = bump(X1[:, 1] - .004, .009); NS = norm(soften(N, t, 45)); field = soften(.5 + np.min([(NS[:, 0] - .5) * 1.1, (-.036 - X1[:, 1]) * 35, (X1[:, 1] + .072) * 35, (.032 - X1[:, 2]) * 35], 0), t, 0); guard = step(.3, .7, field)
    X1 = X1 + N * (.0021 + pad - .0010 * joint_ - .0007 * seam + .0016 * guard + .0016 * step(.012, .034, X1[:, 1]) - .0004 * wrist)[:, None]
    palm = .5 + np.min([(-.3 - NS[:, 0]) * .9, (-.008 - X1[:, 1]) * 40], 0); tips = np.where((b == 6) | (b == 3), .5 + (s - .2) * 1.2, np.where((b == 5) | (b == 2), .5 + (s - 1.2) * 1.2, 0))
    return add('glove', X1, t, SK, [palm, field, np.clip(.8 * seam + .55 * joint_, 0, 1), tips, guard], None, [LOOSE, HOOK, FIST], (0, 1, 3))
# mittens: the fingers are held together, wrapped in one soft skin, and that skin follows them
STEP = .0012; LOW, HIGH = np.array([-.092, -.158, -.08]), np.array([.062, .058, .094]); SHAPE = np.ceil((HIGH - LOW) / STEP).astype(int); GRID = np.stack(np.meshgrid(*[LOW[i] + np.arange(SHAPE[i]) * STEP for i in range(3)], indexing='ij'), -1).reshape(-1, 3)
def solid(X, N):  # how far every point of the grid is from the hand (less than 0 inside it), and which bone is nearest
    d, i = cKDTree(X).query(GRID, 5, workers=-1); w = 1 / (d + 1e-4) ** 2; s = (np.einsum('ijk,ijk->ij', GRID[:, None] - X[i], N[i]) * w).sum(1); return (np.sign(s) * d[:, 0]).reshape(SHAPE), np.argmax(FS, 1)[i[:, 0]].reshape(SHAPE)
def wrapped(far, own, pick, fill, thick):  # one part of the hand, its hollows filled as if by a ball of size `fill`, then grown by `thick`
    part = (far < 0) & np.isin(own, pick); d = distance_transform_edt(~part) * STEP - np.where(part, -np.minimum(far, 0), 0); big = d < fill
    return np.where(big, fill - distance_transform_edt(big) * STEP, fill + distance_transform_edt(~big) * STEP) - thick
def melt(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
def mitten(name, bind, poses, groups, thick, faces):
    P = bend(FX, FS, bind); far, own = solid(P, normals(P, FT)); f = None
    for bones_, fill in groups: g = wrapped(far, own, bones_, fill, thick); f = g if f is None else melt(f, g, .006)
    f = gaussian_filter(f, 2); X, t, _, _ = marching_cubes(f, 0, spacing=(STEP,) * 3); X = X + LOW; X = relax(X, t, 12, .9); e = np.cross(X[t[:, 1]] - X[t[:, 0]], X[t[:, 2]] - X[t[:, 0]])
    if (X[t].mean(1) * e).sum() - (X.mean(0) * e).sum() < 0: t = t[:, ::-1]
    X, t = thin(X, t, faces); X, t = cut(X, t, .036); N = normals(X, t); SK = nearest(P, FS, X, 24)
    from scipy.sparse import csr_matrix, diags
    e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); L = csr_matrix((np.ones(2 * len(e)), np.concatenate([e, e[:, ::-1]]).T), (len(X),) * 2); L.data[:] = 1; L = diags(1 / np.asarray(L.sum(1)).ravel()) @ L
    for _ in range(6): SK = .5 * SK + .5 * (L @ SK)
    SK /= SK.sum(1, keepdims=True); thumb = SK[:, 1:4].sum(1); seam = bump(N[:, 0] + .12, .13) * (thumb < .5) * step(-.01, -.03, X[:, 1]); index = SK[:, 4:7].sum(1)
    folds = np.clip(sum(bump((X[:, 1] - y), .0022) for y in (-.071, -.0885)) * step(0, .6, N[:, 0]) * (thumb < .3), 0, 1) if name == 'mitt' else 0 * thumb
    NS = norm(soften(N, t, 45)); field = soften(.5 + np.min([(NS[:, 0] - .5) * 1.1, (-.020 - X[:, 1]) * 35, (X[:, 1] + .060) * 35, (.35 - thumb) * 1.5], 0), t, 0); cap = step(.3, .7, field); X = X - N * (.0009 * folds + .0007 * seam - .0012 * cap)[:, None]
    return add(name, X, t, SK, [.5 + np.min([(-.42 - NS[:, 0]) * .9, (-.012 - X[:, 1]) * 40], 0), field, np.clip(seam + .6 * folds, 0, 1), index if name == 'trigger' else thumb, cap], bind, poses, (0, 1, 3) if name == 'trigger' else (0, 1))
REST = same(LOOSE, .7); REST['thumb'] = LOOSE['thumb']; TR = block(LOOSE, .8)
JOBS = [bare, glove,
    lambda: mitten('mitt', REST, [REST, same(MITT), same(FIST, .95)], [([0, 1] + list(range(4, 16)), .034), ([1, 2, 3], .004)], .0030, 5200),
    lambda: mitten('trigger', TR, [TR, block({**MITT, 'fingers': [HOOK['fingers'][0]] + MITT['fingers'][1:]}), block(FIST, .97)], [([0, 1] + list(range(7, 16)), .034), ([0, 4, 5, 6], .003), ([1, 2, 3], .003)], .0026, 6000)]
def work(i): return JOBS[i]()
from multiprocessing import get_context
OUT = dict(get_context('fork').Pool(4).map(work, range(4), 1))
for n, o in OUT.items(): print(n, len(o['X']), 'points', len(o['t']), 'faces')

# ---- one file: a note of what is where, then the numbers
SCALE = 1 / 200000; parts, blob = {}, b''
def put(k, a, kind):
    global blob
    blob += b'\0' * (-len(blob) % 4); a = np.asarray(a).astype(kind); parts[k] = [len(blob), a.size, kind]; blob += a.tobytes()
hands = {}
for n, o in OUT.items():
    put(n + '.at', np.round(o['X'] / SCALE), 'int16'); put(n + '.bone', o['bone'], 'uint8'); put(n + '.pull', o['w'], 'uint8'); put(n + '.mask', np.round(np.clip(o['masks'], 0, 1) * 255), 'uint8'); put(n + '.faces', o['t'], 'uint16')
    r = lambda a, k=5: np.round(np.asarray(a), k).tolist(); hands[n] = dict(count=len(o['X']), masks=o['masks'].shape[1], moves=[r(np.asarray(M).reshape(16, 12)) for M in o['moves']], head=r(o['head']), tail=r(o['tail']), back=r(o['back'], 3))
head = json.dumps(dict(scale=SCALE, hold=HOLD.tolist(), hands=hands, parts=parts), separators=(',', ':')).encode(); head += b' ' * (-(len(head) + 4) % 4)
open(out + '/hands.cloth', 'wb').write(struct.pack('<I', len(head)) + head + blob); print(len(head) + len(blob) + 4, 'bytes')
