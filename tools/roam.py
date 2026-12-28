"""Makes a whole mountain you can ride anywhere: python3 tools/roam.py copper. The resort has to be built first (docs/adding-a-resort.md).

Writes public/land/<prefix>roam.js. `s` runs `bearing` degrees from north, the way the mountain mostly falls, and x to the left of it.
Heights every 8 metres in tenths of a metre, how much of each 8 metre square is under trees, and every trail, link and lift in those metres.
Ground: USGS 3DEP. Trees: Meta and World Resources Institute canopy height, CC BY 4.0. Trails and lifts: (c) OpenStreetMap contributors, ODbL."""
import json, os, re, sys
import numpy as np, rasterio
from rasterio.warp import transform_bounds
from scipy.ndimage import gaussian_filter, map_coordinates
import resort as R, terrain as T
BEARING = {'copper': 0, 'breckenridge': 90, 'ruka': 90, 'tremblant': 180}  # quarter turns only: any other angle would leave corners with no survey
STEP = 8
PAD = {'ruka': 240}  # metres of ground past the trail map, where trails run close to its edge
TALL = {'ruka': 2}   # what counts as a tree, in metres: the spruces on Ruka's fell are short and thin

def read(name, *parts):
    text = open(os.path.join(R.PUBLIC, name)).read(); return [json.loads(re.search(r'export const %s=(.*?);\n' % k, text, re.S)[1]) for k in parts]

def usual(rid):
    """A resort from tools/resorts.json: its survey, tree heights, map corner and size, trails [id, name, level, kind, width, line], links and lifts."""
    o = json.load(open(os.path.join(R.HERE, 'resorts.json')))[rid]; r = json.load(open(os.path.join(R.HERE, 'resorts', rid + '.json'))); e0, n0, crs = r['at']; w, h = r['size']
    a, b, c, d = o['box']; q = transform_bounds(4326, crs, a, b, c, d); box = (int(q[0]) - 300, int(q[1]) - 300, int(q[2]) + 300, int(q[3]) + 300)
    dem = R.sheet(rid + '-ground', box, crs, [u for p in o['ground'].split(':')[1].split(',') for u in R.usgs(p, box)])
    lines, links, lifts = read('maps/' + rid + '.js', 'LINES', 'LINKS', 'LIFTS')
    return o['name'], o['prefix'], (e0, n0, w, h), dem, R.canopy(rid, box, crs), [[t[0], t[2], t[3], t[9], t[10], lines[t[0]]] for t in r['trails']], links, lifts, 'Ground: USGS 3D Elevation Program (public domain). Trees: (c) Meta and World Resources Institute, CC BY 4.0.'

def tremblant():
    """Tremblant, whose trails and survey come from terrain.py."""
    book, corner, ground, tall = T.mountain(); (trails,), (links, lifts) = read('tremblant.js', 'TRAILS'), read('tremblantmap.js', 'LINKS', 'LIFTS')
    a = T.AREA; return 'Tremblant', 'trem', (corner[0], corner[1], a[2] - corner[0], a[3] - corner[1]), ground[0], tall, [[t[0], t[2], t[3], t[9], t[10], t[7]] for t in trails if t[9] != 'top'], links, lifts, 'Ground and trees: HRDEM Mosaic, Natural Resources Canada, Open Government Licence - Canada.'

def ruka():
    """Ruka. Its survey is of the treetops' shape, so the ground is the smooth one the slopes use, and the trees come from the canopy map."""
    box = (595600, 7338600, 598700, 7341800); trails, lifts = read('ruka.js', 'SLOPES', 'LIFTS'); kind = {'free': 'bowl', 'park': 'park'}
    level = {'red': 'blue', 'free': 'black', 'park': 'blue'}
    return 'Ruka', 'ruka', (596000, 7339000, 2400, 2400), R.sheet('ruka-ground', box, 32635, T.ARCTIC), R.canopy('ruka', box, 32635), [[t[0], t[2], level.get(t[3], t[3]), kind.get(t[3], ''), 30, t[7]] for t in trails], [], lifts, 'Ground: ArcticDEM version 4.1 (CC BY 4.0), Polar Geospatial Center. Trees: (c) Meta and World Resources Institute, CC BY 4.0.'

def build(rid):
    os.makedirs(R.CACHE, exist_ok=True); name, prefix, (e0, n0, w, h), dem, trees, trails, links, lifts, credit = {'tremblant': tremblant, 'ruka': ruka}.get(rid, lambda: usual(rid))()
    t = np.radians(BEARING.get(rid, 0)); down = np.array([np.sin(t), np.cos(t)]); left = np.array([-down[1], down[0]])
    m = PAD.get(rid, 0); corners = np.array([[x, y] for x in (-m, w + m) for y in (-m, h + m)], float); lo, mid = (corners @ down).min(), (corners @ left).mean(); wide = np.ptp(corners @ left); origin = down * lo + left * mid
    rows, cols = int(np.ptp(corners @ down) // STEP), int(wide // STEP); x0 = -(cols - 1) * STEP / 2
    place = lambda east, north: (np.stack([np.asarray(east, float), np.asarray(north, float)], -1) - origin) @ np.stack([down, left], 1)
    ss, xx = np.mgrid[0:rows, 0:cols]; at = origin + (ss * STEP)[..., None] * down + (xx * STEP + x0)[..., None] * left
    def sheet(path, work, past='nearest'):
        with rasterio.open(path) as f: z = f.read(1); f0 = f.transform
        return map_coordinates(work(z), [(f0.f - (at[..., 1] + n0)) - .5, (at[..., 0] + e0 - f0.c) - .5], order=1, mode=past)
    def ground(z):
        hole = z < 1; print('holes', hole.mean(), file=sys.stderr); z = z.astype('f4')
        if hole.any(): z[hole] = z[~hole].min()
        return gaussian_filter(z, 4)
    y = sheet(dem, ground); cover = sheet(trees, lambda z: gaussian_filter((z - 1 > TALL.get(rid, 3.5)).astype('f4'), 3.2), 'mirror')
    top = float(y[0:rows].max()); g = np.round((y - top) * 10).astype(int); k = np.clip(np.round(cover * 8.99 - .5), 0, 8).astype(int)
    if k.shape[1] % 2: k = np.hstack((k, k[:, -1:]))
    pairs = ''.join(T.SIGNS[v] for v in (k[:, 0::2] * 9 + k[:, 1::2]).ravel())
    way = lambda line: np.round(place(*np.array([p.split(',') for p in line.split(' ')], float).T * np.array([[1], [-1]]) + np.array([[0], [h]]))).astype(int).tolist()
    out = dict(step=STEP, s0=0, x0=x0, rows=rows, cols=cols, unit=10, top=round(top), along=True, map=dict(origin=np.round(origin, 2).tolist(), down=np.round(down, 6).tolist(), tall=h),
        trails=[[*t[:5], way(t[5])] for t in trails], links=[way(l) for l in links],
        lifts=[[n, kind, *np.round(np.concatenate([place(x1, h - y1), place(x2, h - y2)])).astype(int).tolist()] for n, kind, x1, y1, x2, y2 in lifts], heights=T.pack(g), trees=pairs)
    f = os.path.join(R.PUBLIC, 'land', prefix + 'roam.js')
    open(f, 'w').write(f"/* Made by tools/roam.py: the whole of {name} as one open mountain. Heights are tenths of a metre every {STEP} metres.\n   {credit} Trails and lifts: (c) OpenStreetMap contributors, ODbL. */\nexport default " + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
    print(rid, rows, cols, 'top', top, 'low', y.min(), 'cover', cover.mean(), 'bytes', os.path.getsize(f))
build(sys.argv[1])
