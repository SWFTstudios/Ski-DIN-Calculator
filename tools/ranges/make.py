"""The real mountains round a resort, as you see them from there: python3 tools/ranges/make.py copper

Writes public/ranges/<resort>.webp, a view all the way round, from 20 degrees below level to 34 above. It holds no light, only shape, so the game
can light it for any hour. Three sheets lie under each other: how the ground leans east, how it leans south, and what it is
(red: nearness, 0 is sky; green: bare rock; blue: forest).
Heights: Terrain Tiles on AWS (Mapzen, Joerd): USGS 3DEP and SRTM in the USA, CDEM in Canada, and others. See docs/real-ranges.md for the credits."""
import json, os, sys, math, io, urllib.request, concurrent.futures as cf
import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates, gaussian_filter
HERE = os.path.dirname(os.path.abspath(__file__)); PUBLIC = os.path.join(HERE, '../../public/ranges'); W, H, LOW, HIGH, NEAR, FAR = 4096, 640, -20, 34, 420, 46000

def tiles(z, lat, lon, reach):
    n = 2 ** z; fx = (lon + 180) / 360 * n; fy = (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n
    m = 156543.034 * math.cos(math.radians(lat)) / n; k = int(math.ceil(reach / m / 256)); x0, y0 = int(fx) - k, int(fy) - k
    def get(x, y):
        f = os.path.join(HERE, 'cache', f'{z}-{x}-{y}.png')
        if not os.path.exists(f):
            b = urllib.request.urlopen(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png', timeout=40).read(); open(f, 'wb').write(b)
        a = np.asarray(Image.open(f).convert('RGB')).astype('f4'); return a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
    os.makedirs(os.path.join(HERE, 'cache'), exist_ok=True); at = [(x, y) for y in range(y0, y0 + 2 * k + 1) for x in range(x0, x0 + 2 * k + 1)]
    with cf.ThreadPoolExecutor(16) as p: got = list(p.map(lambda a: get(*a), at))
    side = 2 * k + 1; return np.block([[got[j * side + i] for i in range(side)] for j in range(side)]), m, (fx - x0) * 256, (fy - y0) * 256
def noise(x, y, seed):
    i, j = np.floor(x), np.floor(y); u, v = x - i, y - j; u, v = u * u * (3 - 2 * u), v * v * (3 - 2 * v)
    h = lambda a, b: (lambda s: s - np.floor(s))(np.sin(a * 127.1 + b * 311.7 + seed) * 43758.5453)
    return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v

def make(name, lat, lon, line, up=None):
    """`line`: how high the forest reaches, in metres."""
    fine, fm, fx, fy = tiles(13, lat, lon, 12000); wide, wm, wx, wy = tiles(11, lat, lon, FAR)
    fine, wide = gaussian_filter(fine, .7), gaussian_filter(wide, .5)
    def height(e, s): # metres east and south of the eye
        r = np.hypot(e, s); k = np.clip((r - 9000) / 2500, 0, 1); a = map_coordinates(fine, [fy + s / fm - .5, fx + e / fm - .5], order=1, mode='nearest'); b = map_coordinates(wide, [wy + s / wm - .5, wx + e / wm - .5], order=1, mode='nearest'); return a * (1 - k) + b * k
    here = fine[int(fy) - 90:int(fy) + 90, int(fx) - 90:int(fx) + 90]; eye = up or float(np.percentile(here, 82)); print(name, 'eye', round(eye), 'top', round(here.max()))
    az = np.arange(W) / W * 2 * np.pi; r = NEAR * (FAR / NEAR) ** (np.arange(2200) / 2199.); E, S = np.sin(az)[:, None] * r, np.cos(az)[:, None] * r # column 0 looks south, a quarter on looks east
    z = height(E, S) - eye - (r * r) / (2 * 7.4e6); ang = np.maximum.accumulate(np.degrees(np.arctan2(z, r)), 1); rows = LOW + (np.arange(H) + .5) / H * (HIGH - LOW); near = np.zeros((H, W), 'f4')
    for c in range(W):
        i = np.searchsorted(ang[c], rows); ok = i < len(r); j = np.clip(i, 1, len(r) - 1); a, b = ang[c][j - 1], ang[c][j]; t = np.clip((rows - a) / np.maximum(b - a, 1e-6), 0, 1); near[:, c] = np.where(ok, r[j - 1] + (r[j] - r[j - 1]) * t, 0); under = rows < ang[c][0]; near[under, c] = NEAR * np.tan(np.radians(max(.5, -ang[c][0]))) / np.tan(np.radians(np.maximum(.5, -rows[under]))) # below the first look: the same slope, coming closer
    land = near > 0; e, s = np.sin(az)[None] * near, np.cos(az)[None] * near
    q = np.maximum(14, near * .0016); h = lambda a, b: height(a, b) + 0
    rough = lambda a, b: 9 * np.abs(2 * noise(a / 95, b / 95, 1) - 1) + 5 * noise(a / 37, b / 37, 2) + 2.6 * noise(a / 15, b / 15, 3)
    ge, gs = (h(e + q, s) - h(e - q, s)) / (2 * q), (h(e, s + q) - h(e, s - q)) / (2 * q); steep = np.hypot(ge, gs); g = np.clip((steep - .35) / .5, .12, 1); p = np.maximum(6, near * .0011)
    ge += g * (rough(e + p, s) - rough(e - p, s)) / (2 * p) * 1.5; gs += g * (rough(e, s + p) - rough(e, s - p)) / (2 * p) * 1.5
    full = np.sqrt(1 + ge ** 2 + gs ** 2); y = h(e, s); n1, n2, n3 = noise(e / 420, s / 420, 4), noise(e / 110, s / 110, 5), noise(e / 34, s / 34, 6)
    # How much of the sky a spot sees: gullies are darker than ridges.
    broad = gaussian_filter(fine, 9); dip = np.where(near < 9500, map_coordinates(broad, [fy + s / fm - .5, fx + e / fm - .5], order=1, mode='nearest') - y, 0)
    bare = np.clip((np.hypot(ge, gs) - .95 - .35 * (n2 - .5) - .3 * (n3 - .5)) / .42, 0, 1)
    edge = line + 170 * (n1 - .5) + 120 * (n2 - .5); slides = np.clip((noise((ge * s - gs * e) / np.maximum(steep, .1) / 260, y / 900, 7) - .60) / .08, 0, 1) * np.clip((steep - .38) / .15, 0, 1)
    wood = np.clip((edge - y) / 70, 0, 1) * np.clip((.98 - steep) / .2, 0, 1) * (1 - .9 * slides) * np.clip((n1 * .5 + n2 * .3 + n3 * .35 - .24) / .16, 0, 1) * np.clip((steep - .035) / .06, 0, 1)
    enc = lambda v: np.clip(v * 127 + 128, 1, 255); shade = np.clip(1 - np.clip(dip, 0, 90) / 170, .4, 1)
    A = np.where(land, enc(-ge / full), 128); B = np.where(land, enc(-gs / full), 128); D = np.where(land, 60 + 195 * (1 - np.log(np.maximum(near, NEAR) / NEAR) / math.log(FAR / NEAR)), 0)
    top = lambda a: a[::-1].astype('u1'); os.makedirs(PUBLIC, exist_ok=True); f = os.path.join(PUBLIC, name + '.webp')
    sheet = np.vstack([np.repeat(top(A)[..., None], 3, 2), np.repeat(top(B)[..., None], 3, 2), np.stack([top(D), top(bare * 255), top(wood * 255)], -1)]); Image.fromarray(sheet).save(f, quality=74, method=6); print(name, os.path.getsize(f) // 1024, 'KB', 'skyline', round(float(ang[:, -1].max()), 1))
if __name__ == '__main__':
    P = json.load(open(os.path.join(HERE, 'ranges.json')))
    for n in sys.argv[1:] or P: make(n, *P[n]['at'], P[n]['trees'])
