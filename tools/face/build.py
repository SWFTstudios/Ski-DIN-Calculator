"""Builds the riders' faces: public/cloth/face.cloth (six head shapes on one mesh) and public/cloth/face.webp (skin).

   python3 -I tools/face/build.py <makehuman targets.npz> <makehuman-data package folder> <out folder>

The head and its six shapes come from MakeHuman's base mesh, targets and skins, which MakeHuman releases as CC0
(https://static.makehumancommunity.org/about/license.html). Get them with `pip download --no-deps makehuman==1.3.2` and
`npm pack makehuman-data@0.0.2`. No MakeHuman code is used. Everything finer than the colour of the cheeks and lips is painted here,
because those skins cover a whole body in 512 pixels. Needs numpy and pillow."""
import json, struct, sys
import numpy as np
from multiprocessing import get_context
from PIL import Image, ImageDraw
npz, pkg, out = sys.argv[1:4]
D = pkg + '/public/data/'; rnd = np.random.default_rng(7)
m = json.load(open(D + 'models/human_full_size.json')); V = np.array(m['vertices']).reshape(-1, 3); F = np.array(m['faces']).reshape(-1, 10); F = F[F[:, 5] == 0]
UV = np.array(m['uvs'][0]).reshape(-1, 2); z = np.load(npz)
def T(n, w=1.):
    d = np.zeros_like(V); d[z[f'targets/{n}.index']] = z[f'targets/{n}.vector'] * 1e-3 * w; return d
both = lambda n, w: T(n.replace('/', '/l-', 1), w) + T(n.replace('/', '/r-', 1), w)
def person(mix, male, more):
    d = V + T('macrodetails/universal-male-young-averagemuscle-averageweight', male) + T('macrodetails/universal-female-young-averagemuscle-averageweight', 1 - male)
    for r, w in zip(('african', 'asian', 'caucasian'), mix): d = d + T(f'macrodetails/{r}-male-young', w * male) + T(f'macrodetails/{r}-female-young', w * (1 - male))
    for n, w in more.items(): d = d + (both(n, w) if n.split('/')[0] == 'cheek' else T(n, w))
    return d
# Six people. Any of them can have any skin tone; the shapes are mixed so none is a stock model.
PEOPLE = [
    person((.7, .1, .2), 1, {'chin/chin-width-incr': .25, 'head/head-fat-decr': .2}),
    person((.15, .15, .7), 1, {'chin/chin-prominent-incr': .3, 'nose/nose-hump-incr': .35, 'cheek/cheek-bones-incr': .3}),
    person((.1, .75, .15), 1, {'head/head-square': .3, 'cheek/cheek-volume-incr': .2}),
    person((.7, .1, .2), .1, {'head/head-oval': .4, 'cheek/cheek-bones-incr': .3}),
    person((.1, .2, .7), .1, {'head/head-diamond': .3, 'nose/nose-point-up': .3}),
    person((.15, .7, .15), .15, {'head/head-round': .35, 'cheek/cheek-volume-incr': .3})]
A = sum(PEOPLE) / 6
eyeIds = m['metadata']['joint_pos_idxs']['eye.L____head']; EYE = A[eyeIds].mean(0); K = .084
q = F[:, 1:5]; keep = (A[q][:, :, 1] > 5.72).all(1); q, qu = q[keep], F[keep][:, 6:10]
tri = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]); tuv = np.concatenate([qu[:, [0, 1, 2]], qu[:, [0, 2, 3]]])

# ---- how open each point is to the sky and snow, by casting rays; this also finds the inside of the mouth, which nobody sees
ids = np.unique(tri); P = A[ids]; fn = np.cross(A[tri[:, 1]] - A[tri[:, 0]], A[tri[:, 2]] - A[tri[:, 0]]); nor = np.zeros_like(A)
for k in range(3): np.add.at(nor, tri[:, k], fn)
nor /= np.linalg.norm(nor, axis=1, keepdims=True) + 1e-12
N = 72; i = np.arange(N) + .5; ph = np.arccos(1 - 2 * i / N); th = np.pi * (1 + 5 ** .5) * i; dirs = np.c_[np.cos(th) * np.sin(ph), np.cos(ph), np.sin(th) * np.sin(ph)]
a0, e1, e2 = A[tri[:, 0]], A[tri[:, 1]] - A[tri[:, 0]], A[tri[:, 2]] - A[tri[:, 0]]; seen, total = np.zeros(len(ids)), np.zeros(len(ids)); start = P + nor[ids] * .006
def cast(d):
    face = np.clip(nor[ids] @ d, 0, None); h = np.cross(d, e2); det = (e1 * h).sum(1); some = np.abs(det) > 1e-9; inv = 1 / det[some]; hit = np.zeros(len(ids), bool); H, A0, E1, E2 = h[some], a0[some], e1[some], e2[some]
    for c in np.array_split(np.nonzero(face > 0)[0], 16):
        s = start[c, None] - A0[None]; u = np.einsum('ijk,jk->ij', s, H) * inv; i, j = np.nonzero((u >= 0) & (u <= 1)); g = np.cross(s[i, j], E1[j]); v = (g @ d) * inv[j]; t = (g * E2[j]).sum(1) * inv[j]
        hit[c[i[(v >= 0) & (u[i, j] + v <= 1) & (t > 1e-4)]]] = True
    return face * ~hit, face
for s, f in get_context('fork').Pool().map(cast, dirs): seen += s; total += f
ao = np.zeros(len(V)); ao[ids] = seen / total
inside = lambda p: (np.abs(p[:, 0]) < .3) & (p[:, 2] < 1.36) & (p[:, 2] > .3) & (p[:, 1] > 6.4) & (p[:, 1] < 7.2)
show = (ao[tri].max(1) > .05) & ~(inside(A[tri].mean(1)) & (ao[tri].mean(1) < .3)); tri, tuv = tri[show], tuv[show]

# ---- one flat picture, unrolled around the head: across is the angle, up is the height
ang = np.arctan2(A[:, 0], A[:, 2] - .42); LO, HI = 5.7, 8.45; S = 512
tu = ang[tri] / (2 * np.pi) + .5; wrap = tu.max(1) - tu.min(1) > .5; tu = np.where(wrap[:, None] & (tu < .5), tu + 1, tu); tv = (A[tri][:, :, 1] - LO) / (HI - LO)
rad = np.hypot(A[:, 0], A[:, 2] - .42)
skins = [np.asarray(Image.open(f'{D}skins/{n}').convert('RGB')).astype(float) for n in ('young_caucasian_male/textures/young_lightskinned_male_diffuse.png', 'young_caucasian_female/textures/young_lightskinned_female_diffuse.png', 'young_african_male/textures/young_darkskinned_male_diffuse.png')]
def sample(img, uv):
    x, y = np.clip(uv[..., 0] * 512 - .5, 0, 510.99), np.clip((1 - uv[..., 1]) * 512 - .5, 0, 510.99); i, j = x.astype(int), y.astype(int); f, g = (x - i)[..., None], (y - j)[..., None]
    return (img[j, i] * (1 - f) + img[j, i + 1] * f) * (1 - g) + (img[j + 1, i] * (1 - f) + img[j + 1, i + 1] * f) * g
depth = np.full((S, S), -1.); pos = np.zeros((S, S, 3)); col = np.zeros((3, S, S, 3))
for t in range(len(tri)):
    for off in (0, -1):
        x, y = (tu[t] + off) * S - .5, tv[t] * S - .5; x0, x1, y0, y1 = max(0, int(np.floor(x.min()))), min(S - 1, int(np.ceil(x.max()))), max(0, int(np.floor(y.min()))), min(S - 1, int(np.ceil(y.max())))
        if x1 < x0 or y1 < y0: continue
        X, Y = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1)); area = (x[1] - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (y[1] - y[0])
        if abs(area) < 1e-9: continue
        b1 = ((X - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (Y - y[0])) / area; b2 = ((x[1] - x[0]) * (Y - y[0]) - (X - x[0]) * (y[1] - y[0])) / area; b0 = 1 - b1 - b2
        r = b0 * rad[tri[t, 0]] + b1 * rad[tri[t, 1]] + b2 * rad[tri[t, 2]]; ok = (b0 >= -.02) & (b1 >= -.02) & (b2 >= -.02) & (r > depth[Y, X])
        if not ok.any(): continue
        b = np.stack([b0, b1, b2], -1)[ok]; yy, xx = Y[ok], X[ok]; depth[yy, xx] = r[ok]; pos[yy, xx] = b @ A[tri[t]]
        for s in range(3): col[s, yy, xx] = sample(skins[s], b @ UV[tuv[t]])
def blur(a, r, wide=1.): # wraps round the head
    f = np.fft.fftfreq(S); return np.fft.ifft2(np.fft.fft2(a) * np.exp(-2 * (np.pi * r) ** 2 * ((f[None] * wide) ** 2 + f[:, None] ** 2))).real
# fill the holes from their neighbours
have = (depth > 0).astype(float)
for r in (2, 5, 12, 40):
    w = blur(have, r) + 1e-6; gap = (depth <= 0) & (w > .02) & (have < 1)
    for arr in [pos] + list(col):
        for c in range(3): arr[..., c] = np.where(gap, blur(arr[..., c] * have, r) / w, arr[..., c])
    have = np.where(gap, 1., have)
X, Y, Z = pos[..., 0], pos[..., 1], pos[..., 2]; AX = np.abs(X); E = EYE[1]; st = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); front = st(.55, .8, Z)
noise = lambda r: (lambda n: (n - n.mean()) / n.std())(blur(rnd.standard_normal((S, S)), r, .55)) # a dot across the cheek is as wide as it is tall

# lips, found by their redness and then sharpened
light = (col[0] + col[1]) / 2; red = light[..., 0] / np.maximum(1, light[..., 1]); red = blur(red, 1.6); boxed = front * st(.44, .36, AX) * st(E - .5, E - .54, Y) * st(E - .9, E - .84, Y)
lips = st(.3, .55, (red - 1.32) / max(1e-3, np.percentile(red[boxed > .9], 97) - 1.32)) * boxed; lips = blur(lips, .8)
# broad colour from the skins, as a ratio to plain skin, evened out so it says nothing about the light it was photographed in
ratio = np.zeros((S, S, 3))
for s, w in ((0, .35), (1, .3), (2, .35)):
    c = col[s] / 255; plain = np.median(c[(front > .9) & (Y > E - 1.) & (Y < E + .5)], 0); r = np.clip(c / plain, .35, 1.7)
    for k in range(3): ratio[..., k] += w * blur(r[..., k], 1.4)
bare = st(E + .45, E + .2, Y) * st(1.9, 1.5, np.abs((np.arange(S) + .5) / S - .5)[None] * 2 * np.pi); mean = ratio.mean(2, keepdims=True); ratio = 1 + (ratio - 1) * (bare[..., None] * .8)
ratio = np.where(lips[..., None] > .02, ratio * (1 - lips[..., None]) + lips[..., None] * np.array([.93, .66, .66]) * (.9 + .1 * mean), ratio)
flush = np.exp(-(((AX - .47) / .2) ** 2 + ((Y - (E - .42)) / .2) ** 2)) * front + .9 * np.exp(-((AX / .13) ** 2 + ((Y - (E - .36)) / .1) ** 2)) * front # cold cheeks and nose
ratio *= 1 - flush[..., None] * np.array([-.03, .13, .1]); ratio *= 1 - .09 * (np.exp(-(((AX - .3) / .16) ** 2 + ((Y - (E - .17)) / .05) ** 2)) * front)[..., None]
ratio *= (1 + .035 * noise(3) * .6 + .02 * noise(9))[..., None]
# seam between the lips
seam = np.exp(-((Y - (E - .665 + .02 * (AX / .3) ** 2)) / .011) ** 2) * st(.31, .26, AX) * front; ratio *= 1 - .55 * seam[..., None]
hgt = np.full((S, S), .5); pores = noise(1.0); hgt += pores * .035 * (.6 + .8 * flush) * (1 - lips); hgt += .05 * noise(1.6) * (1 - lips) * .6
crease = np.asarray(Image.fromarray(rnd.standard_normal((S // 8, S)).astype(np.float32)).resize((S, S), Image.BICUBIC)); hgt += lips * .075 * blur(crease, .7); gloss = np.clip(.5 + .28 * lips + .13 * np.exp(-((AX / .3) ** 2)) * front * st(E - .75, E - .2, Y) + .03 * noise(2), 0, 1)
freckle = noise(1.1) + .5 * noise(.8); ratio *= 1 - (.1 * st(1.7, 2.6, freckle) * np.clip(flush * 1.2, 0, 1))[..., None]
# eyebrows and stubble, hair by hair
big = 4; brow, stub = Image.new('L', (S * big, S * big), 0), Image.new('L', (S * big, S * big), 0); bd, sd = ImageDraw.Draw(brow), ImageDraw.Draw(stub)
px = lambda a, y: ((a / (2 * np.pi) + .5) * S * big, (y - LO) / (HI - LO) * S * big)
for side in (1, -1):
    for _ in range(420):
        t = rnd.random() ** .9; x = .1 + .47 * t; mid = E + .175 + .075 * np.sin(min(1, t * 1.25) * np.pi * .62) - .1 * max(0, t - .6) ** 1.3; wide = .05 * (1 - t) ** .55 + .008; y = mid + rnd.uniform(-1, 1) * wide * .8; a = np.arctan2(x, .97 - .28 * t * t); lean = .35 + 1.0 * min(1, t * 2.2) - (y - mid) * 6; l = .05 + .03 * rnd.random()
        p0, p1 = px(side * a, y), px(side * (a + l * np.sin(lean) / 1.0), y + l * np.cos(lean) * .75); bd.line([p0, p1], fill=int(150 + 90 * rnd.random()), width=int(rnd.integers(3, 6)))
def beardAt(x, y, zz):
    x = np.abs(x); jaw = st(.62, .3, zz) * 0; line = np.interp(x, [0, .2, .33, .45, .6, .72, .9], [E - .47, E - .47, E - .56, E - .6, E - .42, E + .05, E + .1]) # the cheek line rises to the sideburns
    w = st(line + .03, line - .05, y) * st(E - 1.33, E - 1.16, y) * st(.02, .22, zz); mouth = ((x / .33) ** 2 + ((y - (E - .66)) / .125) ** 2); return w * st(.85, 1.25, mouth)
for _ in range(26000):
    a, y = rnd.uniform(-1.75, 1.75), rnd.uniform(E - 1.35, E + .1); i, j = int((a / (2 * np.pi) + .5) * S), int((y - LO) / (HI - LO) * S)
    if rnd.random() < beardAt(X[j, i], Y[j, i], Z[j, i]): p = px(a, y); sd.line([p, (p[0] + rnd.uniform(-2, 2), p[1] - rnd.uniform(3, 8))], fill=int(110 + 130 * rnd.random()), width=2)
brow, stub = [np.asarray(b.resize((S, S), Image.LANCZOS)).astype(float) / 255 for b in (brow, stub)]
brow = np.clip(brow * 1.15 + .25 * blur(brow, 2), 0, 1); ratio *= 1 - brow[..., None] * np.array([.74, .8, .82]); hgt += brow * .16; stub = np.clip(stub + .35 * blur(stub, 2.5), 0, 1)
left = np.clip(ratio * .5, 0, 1); right = np.stack([np.clip(hgt, 0, 1), gloss, stub], -1)
Image.fromarray((np.concatenate([left, right], 1)[::-1] * 255).round().astype(np.uint8)).save(out + '/face.webp', quality=88, method=6)

# ---- the mesh, with the seam at the back of the head split so the picture doesn't smear
key, verts, index = {}, [], []
for t in range(len(tri)):
    for k in range(3):
        u = tu[t, k]; w = (int(tri[t, k]), bool(u > 1) or bool(wrap[t] and u >= 1))
        if w not in key: key[w] = len(verts); verts.append((w[0], u, tv[t, k]))
        index.append(key[w])
vid = np.array([v[0] for v in verts]); uv = np.array([[v[1], v[2]] for v in verts]); index = np.array(index, np.uint16)
to = lambda p: (p - np.array([0, EYE[1], .5])) * K + np.array([0, .004, -.003])
shapes = []
for p in PEOPLE: # every face keeps its eyes where the goggles sit
    e = p[eyeIds].mean(0); p = p + np.array([0, EYE[1] - e[1], EYE[2] - e[2]]); shapes.append(to(p[vid]))
Q = .2 / 32767; bx = beardAt(A[vid, 0], A[vid, 1], A[vid, 2]); a = np.abs(ang[vid]); y = A[vid, 1]
low = np.interp(a, [0, .5, .85, 1.0, 1.35, 1.9, 2.3, 3.15], [E + .62, E + .6, E + .42, E + .1, E - .15, E - .4, E - .85, E - .95]); hair = st(low - .03, low + .07, y); hair *= 1 - st(.76, .8, np.abs(A[vid, 0])) * st(E + .15, E + .05, y)
parts, blob = {}, b''
def add(name, arr, kind, width):
    global blob
    blob += b'\0' * (-len(blob) % 4); parts[name] = [len(blob), int(arr.size), kind, width]; blob += arr.tobytes()
add('shapes', np.concatenate([np.round(s / Q).astype(np.int16).ravel() for s in shapes]), 'int16', 3); add('uv', np.round(np.clip(uv / 2, 0, 1) * 65535).astype(np.uint16).ravel(), 'uint16', 2)
add('index', index, 'uint16', 1); add('wear', np.round(np.clip(np.c_[ao[vid], bx, hair], 0, 1) * 255).astype(np.uint8).ravel(), 'uint8', 3)
head = json.dumps({'scale': Q, 'count': len(vid), 'people': len(PEOPLE), 'parts': parts}).encode(); head += b' ' * (-len(head) % 4)
open(out + '/face.cloth', 'wb').write(struct.pack('<I', len(head)) + head + blob)
print(len(vid), 'points', len(index) // 3, 'triangles', len(blob), 'bytes', 'y', shapes[0][:, 1].min(), shapes[0][:, 1].max(), 'z', shapes[0][:, 2].max(), 'x', shapes[0][:, 0].max())
