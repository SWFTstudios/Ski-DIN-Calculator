"""Makes a whole mountain you can ride anywhere: python3 tools/roam.py copper. The resort has to be built first (docs/adding-a-resort.md).

Writes public/land/<prefix>roam.js. `s` runs `bearing` degrees from north, the way the mountain mostly falls, and x to the left of it.
Heights every 8 metres in tenths of a metre, how much of each 8 metre square is under trees, and every trail, link and lift in those metres.
Ground: USGS 3DEP. Trees: Meta and World Resources Institute canopy height, CC BY 4.0. Trails and lifts: (c) OpenStreetMap contributors, ODbL."""
import json, os, re, sys
import numpy as np, rasterio
from rasterio.warp import transform_bounds
from scipy.ndimage import gaussian_filter, map_coordinates
import resort as R, terrain as T
BEARING = {'copper': 0, 'breckenridge': 90}  # quarter turns only: any other angle would leave corners with no survey
STEP = 8

def build(rid):
    o = json.load(open(os.path.join(R.HERE, 'resorts.json')))[rid]; r = json.load(open(os.path.join(R.HERE, 'resorts', rid + '.json'))); e0, n0, crs = r['at']; w, h = r['size']
    a, b, c, d = o['box']; q = transform_bounds(4326, crs, a, b, c, d); box = (int(q[0]) - 300, int(q[1]) - 300, int(q[2]) + 300, int(q[3]) + 300); os.makedirs(R.CACHE, exist_ok=True)
    dem = R.sheet(rid + '-ground', box, crs, [u for p in o['ground'].split(':')[1].split(',') for u in R.usgs(p, box)]); trees = R.canopy(rid, box, crs)
    text = open(os.path.join(R.PUBLIC, 'maps', rid + '.js')).read(); part = lambda k: json.loads(re.search(r'export const %s=(.*);\n' % k, text)[1])
    t = np.radians(BEARING.get(rid, 0)); down = np.array([np.sin(t), np.cos(t)]); left = np.array([-down[1], down[0]])
    corners = np.array([[x, y] for x in (0, w) for y in (0, h)], float); lo, mid = (corners @ down).min(), (corners @ left).mean(); wide = np.ptp(corners @ left); origin = down * lo + left * mid
    rows, cols = int(np.ptp(corners @ down) // STEP), int(wide // STEP); x0 = -(cols - 1) * STEP / 2
    place = lambda east, north: (np.stack([np.asarray(east, float), np.asarray(north, float)], -1) - origin) @ np.stack([down, left], 1)
    ss, xx = np.mgrid[0:rows, 0:cols]; at = origin + (ss * STEP)[..., None] * down + (xx * STEP + x0)[..., None] * left
    def sheet(path, work):
        with rasterio.open(path) as f: z = f.read(1); f0 = f.transform
        return map_coordinates(work(z), [(f0.f - (at[..., 1] + n0)) - .5, (at[..., 0] + e0 - f0.c) - .5], order=1, mode='nearest')
    def ground(z):
        hole = z < 1; print('holes', hole.mean(), file=sys.stderr); z = z.astype('f4')
        if hole.any(): z[hole] = z[~hole].min()
        return gaussian_filter(z, 4)
    y = sheet(dem, ground); cover = sheet(trees, lambda z: gaussian_filter((z - 1 > 3.5).astype('f4'), 3.2))
    top = float(y[0:rows].max()); g = np.round((y - top) * 10).astype(int); k = np.clip(np.round(cover * 8.99 - .5), 0, 8).astype(int)
    if k.shape[1] % 2: k = np.hstack((k, k[:, -1:]))
    pairs = ''.join(T.SIGNS[v] for v in (k[:, 0::2] * 9 + k[:, 1::2]).ravel())
    way = lambda line: np.round(place(*np.array([p.split(',') for p in line.split(' ')], float).T * np.array([[1], [-1]]) + np.array([[0], [h]]))).astype(int).tolist()
    lines = part('LINES'); out = dict(step=STEP, s0=0, x0=x0, rows=rows, cols=cols, unit=10, top=round(top), along=True, map=dict(origin=np.round(origin, 2).tolist(), down=np.round(down, 6).tolist(), tall=h),
        trails=[[t[0], t[2], t[3], t[9], t[10], way(lines[t[0]])] for t in r['trails']], links=[way(l) for l in part('LINKS')],
        lifts=[[n, kind, *np.round(np.concatenate([place(x1, h - y1), place(x2, h - y2)])).astype(int).tolist()] for n, kind, x1, y1, x2, y2 in part('LIFTS')], heights=T.pack(g), trees=pairs)
    f = os.path.join(R.PUBLIC, 'land', o['prefix'] + 'roam.js')
    open(f, 'w').write(f"/* Made by tools/roam.py: the whole of {o['name']} as one open mountain. Heights are tenths of a metre every {STEP} metres.\n   Ground: USGS 3D Elevation Program (public domain). Trees: (c) Meta and World Resources Institute, CC BY 4.0. Trails and lifts: (c) OpenStreetMap contributors, ODbL. */\nexport default " + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
    print(rid, rows, cols, 'top', top, 'low', y.min(), 'cover', cover.mean(), 'bytes', os.path.getsize(f))
build(sys.argv[1])
