"""Builds a whole resort from one entry in tools/resorts.json: ground, trails, lifts and trail map. Run it by way of `node tools/resort.mjs <id>`,
which also sets out the jumps, joins the trails down to the base, rides every one of them and prints a few lines. See docs/adding-a-resort.md.

Trail lines and lifts: OpenStreetMap by way of Overture Maps (ODbL).  Ground: USGS 3DEP (public domain) or Canada's HRDEM Mosaic (OGL - Canada).
Trees: HRDEM where it has them, or else the 1 metre canopy height map by Meta and the World Resources Institute (CC BY 4.0).
Everything fetched is kept in ~/.cache/steez-ground, so a second go is quick."""
import json, os, pickle, re, sys, unicodedata, urllib.parse, urllib.request
import numpy as np, rasterio
from multiprocessing import Pool
from rasterio.vrt import WarpedVRT
from rasterio.warp import transform, transform_bounds, reproject, Resampling
from rasterio.windows import from_bounds, Window
from scipy.ndimage import gaussian_filter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import terrain as T
HERE = os.path.dirname(os.path.abspath(__file__)); PUBLIC = os.path.join(HERE, '..', 'public'); CACHE = os.path.expanduser('~/.cache/steez-ground')
RELEASE = 'overturemaps-us-west-2/release/2026-12-16.0/theme=base/type='
LEVEL = {'novice': 'green', 'easy': 'green', 'intermediate': 'blue', 'advanced': 'black', 'expert': 'double', 'extreme': 'double', 'freeride': 'double'}
os.environ.update(GDAL_CACHEMAX='1500', GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_MAX_RETRY='5', GDAL_HTTP_RETRY_DELAY='2')
SAY = lambda *a: print(*a, file=sys.stderr)

# ---------- what the map says ----------
def overture(rid, kind, want, box):
    """The features of one kind in the box, kept on this computer."""
    out = os.path.join(CACHE, f'{rid}-{kind}.json')
    if os.path.exists(out): return json.load(open(out))
    import pyarrow.compute as pc, pyarrow.dataset as ds, pyarrow.fs as fs, shapely
    f = pc.field; a, b, c, d = box
    t = ds.dataset(RELEASE + kind, filesystem=fs.S3FileSystem(anonymous=True, region='us-west-2'), format='parquet').to_table(columns=['class', 'names', 'source_tags', 'geometry'],
        filter=(f('subtype') == want) & (f('bbox', 'xmin') < c) & (f('bbox', 'xmax') > a) & (f('bbox', 'ymin') < d) & (f('bbox', 'ymax') > b))
    rows = [dict(kind=r['class'], name=(r['names'] or {}).get('primary') or '', tags=dict(r['source_tags'] or []), at=list(g.coords)) for r in t.to_pylist() for g in [shapely.from_wkb(r['geometry'])] if g.geom_type == 'LineString']
    json.dump(rows, open(out, 'w')); return rows

# ---------- the ground ----------
def usgs(project, box):
    """The 1 metre tiles of this project that touch the box."""
    keys, more = [], ''
    while more is not None:
        t = urllib.request.urlopen('https://prd-tnm.s3.amazonaws.com/?list-type=2&prefix=StagedProducts/Elevation/1m/Projects/%s/TIFF/' % project + more, timeout=60).read().decode()
        keys += re.findall(r'<Key>([^<]*\.tif)</Key>', t); m = re.search(r'<NextContinuationToken>([^<]*)<', t); more = '&continuation-token=' + urllib.parse.quote(m[1], safe='') if m else None
    hit = lambda k: (m := re.search(r'x(\d+)y(\d+)_', k)) and box[0] < int(m[1]) * 1e4 + 1e4 and box[2] > int(m[1]) * 1e4 and box[1] < int(m[2]) * 1e4 and box[3] > int(m[2]) * 1e4 - 1e4
    return ['/vsicurl/https://prd-tnm.s3.amazonaws.com/' + k for k in keys if hit(k)]

def sheet(name, box, crs, urls):
    """One file for the whole resort, 1 metre a cell. Where several surveys overlap, the first that has a value counts."""
    out = os.path.join(CACHE, name + '.tif')
    if os.path.exists(out): return out
    w, h = int(box[2] - box[0]), int(box[3] - box[1]); z = np.zeros((h, w), 'f4'); to = rasterio.transform.from_bounds(*box, w, h)
    for u in urls:
        with rasterio.open(u) as f, WarpedVRT(f, crs=crs, transform=to, width=w, height=h, resampling=Resampling.bilinear, nodata=f.nodata if f.nodata is not None else -999999) as v:
            for y in range(0, h, 1024):
                k = Window(0, y, w, min(1024, h - y)); a = v.read(1, window=k); hole = z[y:y + a.shape[0]] == 0; ok = hole & (a > -400) & (a < 9000) & (a != 0) & np.isfinite(a); z[y:y + a.shape[0]][ok] = a[ok]
    with rasterio.open(out + '.part', 'w', driver='GTiff', width=w, height=h, count=1, dtype='float32', crs=crs, transform=to, compress='deflate', tiled=True, blockxsize=512, blockysize=512, nodata=0) as f: f.write(z, 1)
    os.rename(out + '.part', out); return out

def quadkey(lon, lat, z=9):
    n = 2 ** z; x = int((lon + 180) / 360 * n); y = int((1 - np.arcsinh(np.tan(np.radians(lat))) / np.pi) / 2 * n)
    return ''.join(str((x >> i & 1) + 2 * (y >> i & 1)) for i in range(z - 1, -1, -1))

def canopy(rid, box, crs):
    """How high the trees are, plus one metre, since the survey treats 0 as a hole."""
    out = os.path.join(CACHE, rid + '-trees.tif')
    if os.path.exists(out): return out
    w, h = int(box[2] - box[0]), int(box[3] - box[1]); to = rasterio.transform.from_bounds(*box, w, h); z = np.zeros((h, w), 'f4')
    a, b, c, d = transform_bounds(crs, 4326, *box)
    for q in sorted({quadkey(x, y) for x in (a, c) for y in (b, d)}):
        with rasterio.open('/vsicurl/https://dataforgood-fb-data.s3.amazonaws.com/forests/v1/alsgedi_global_v6_float/chm/%s.tif' % q) as f:
            k = from_bounds(*transform_bounds(crs, 3857, *box), transform=f.transform).intersection(Window(0, 0, f.width, f.height)).round_offsets().round_lengths()
            s = f.read(1, window=k); part = np.zeros((h, w), 'f4'); reproject(s.astype('f4'), part, src_transform=f.window_transform(k), src_crs=f.crs, dst_transform=to, dst_crs=crs, resampling=Resampling.bilinear); z = np.maximum(z, part)
    with rasterio.open(out, 'w', driver='GTiff', width=w, height=h, count=1, dtype='float32', crs=crs, transform=to, compress='deflate', tiled=True, blockxsize=512, blockysize=512) as f: f.write(z + 1, 1)
    return out

# ---------- trails from pieces ----------
def neat(name):
    n = re.sub(r'\s+', ' ', re.sub(r'\(.*?\)', '', name)).strip(' -'); m = re.match(r'(.+?) - (Lower|Upper|Middle|Mid)$', n); return (m[2] + ' ' + m[1] if m else n)[:40]

def reach(seg): return float(np.hypot(*np.diff(seg, axis=0).T).sum())

def chains(segs, high):
    """Pieces with the same name, each turned to run downhill, strung together from the top."""
    segs = [s if high(s[0]) >= high(s[-1]) else s[::-1] for s in segs]; left = sorted(segs, key=lambda s: -high(s[0])); out = []
    while left:
        line = left.pop(0)
        while True:
            near = [(np.hypot(*(s[0] - line[-1])) > 5, -reach(s), i) for i, s in enumerate(left) if np.hypot(*(s[0] - line[-1])) < 45]
            if near: line = np.vstack((line, left.pop(min(near)[2]))); continue
            near = [(np.hypot(*(s[-1] - line[0])) > 5, -reach(s), i) for i, s in enumerate(left) if np.hypot(*(s[-1] - line[0])) < 45]
            if near: line = np.vstack((left.pop(min(near)[2]), line)); continue
            break
        out.append(line[np.r_[True, np.hypot(*np.diff(line, axis=0).T) > .5]])
    return sorted(out, key=lambda l: -reach(l))

def apart(p, lines):
    """How far, on average, a line is from the others."""
    q = np.vstack([np.column_stack([np.interp(np.linspace(0, 1, 60), np.linspace(0, 1, len(l)), l[:, i]) for i in (0, 1)]) for l in lines]); return float(np.mean([np.hypot(*(q - a).T).min() for a in p]))

def toward(p, a, b):
    d = b - a; t = np.clip(((p - a) @ d) / max(1, d @ d), 0, 1); return np.hypot(*(p - a - t[:, None] * d).T)

def book(rid, o, box, crs, dem):
    """Every trail with its name, colour, side and kind, and the lifts. What can't be a trail is kept as a thin grey line."""
    flat = lambda at: np.column_stack(transform(4326, crs, *zip(*at))); inside = lambda p: ((p > np.array(box[:2]) + 170) & (p < np.array(box[2:]) - 170)).all()
    lifts = [(neat(r['name']), r['kind'], flat([r['at'][0], r['at'][-1]])) for r in overture(rid, 'infrastructure', 'aerialway', o['box']) if r['kind'] in ('chair_lift', 'gondola', 'cable_car', 't-bar', 'platter', 'mixed_lift', 'drag_lift', 'rope_tow', 'magic_carpet')]
    lifts = [l for l in lifts if inside(l[2])]
    east = o.get('east', {}); edge = float(transform(4326, crs, [east['of']], [(o['box'][1] + o['box'][3]) / 2])[0][0]) if east else None
    side = lambda n, l: east['side'] if east and l[0][0] > edge else next((s for s, names in o['sides'].items() if any(n.lower().startswith(x.lower()) for x in names)), next(iter(o['sides'])))
    home = [(side(n, l), l) for n, k, l in lifts if k != 'magic_carpet']
    parks, skip, named, links = {neat(p): v for p, v in o.get('parks', {}).items()}, set(o.get('skip', [])), {}, []
    with rasterio.open(dem) as f:
        high = lambda p: float(next(f.sample([p]))[0])
        # Parks the map leaves out are drawn by hand in the entry, under `add`.
        extra = [dict(kind='downhill', name=e['name'], at=e['line'], tags={'piste:difficulty': {v: k for k, v in LEVEL.items() if k in ('easy', 'intermediate', 'advanced', 'expert')}[e['level']]}) for e in o.get('add', [])]; own = {neat(e['name']): e.get('id') for e in o.get('add', [])}
        for r in overture(rid, 'land_use', 'winter_sports', o['box']) + extra:
            t = r['tags']; p = flat(r['at'])
            if r['kind'] not in ('downhill', 'snow_park') or t.get('area') == 'yes' or t.get('access') == 'no' or not inside(p) or r['name'] in skip: continue
            far = [(float(toward(p, *l).min()), s) for s, l in home]; mid = min((float(toward(p[len(p) // 2:len(p) // 2 + 1], *l)[0]), s) for s, l in home)
            if min(far)[0] > o.get('reach', 500) or mid[1] == '-': continue
            n = neat(r['name'])
            if not n: links.append(p); continue
            g = named.setdefault((n, mid[1]) if any(k[0] == n for k in named) else (n, mid[1]), dict(segs=[], levels={}, tags={}, park=False)); g['segs'].append(p); g['tags'].update(t); g['park'] |= r['kind'] == 'snow_park' or n in parks
            lv = LEVEL.get(t.get('piste:difficulty'), ''); g['levels'][lv] = g['levels'].get(lv, 0) + reach(p)
        trails, used = [], set()
        for (n, s), g in sorted(named.items()):
            level = max(g['levels'], key=g['levels'].get) or 'blue'; kept = []
            for line in chains(g['segs'], high):
                if reach(line) < (120 if not kept else 220) or high(line[0]) - high(line[-1]) < 12 or kept and apart(line, kept) < 30: links.append(line); continue
                kept.append(line); title = n + (f' {len(kept)}' if len(kept) > 1 else '')
                if parks.get(n) == 'pipe' and reach(line) < 330 and n not in own:  # the map shows only the pipe itself: add a run in and a run out
                    on = lambda a, b, m: a + (a - b) / np.hypot(*(a - b)) * m; line = np.vstack((on(line[0], line[min(3, len(line) - 1)], 70), line, on(line[-1], line[max(-4, -len(line))], 120)))
                slug = own.get(n) or o['prefix'] + re.sub(r'[^a-z0-9]', '', unicodedata.normalize('NFKD', title).encode('ascii', 'ignore').decode().lower())[:13]; k = 2; sid = slug
                while sid in used: sid = f'{slug}{k}'; k += 1
                size = parks.get(n, 'M' if g['park'] else ''); used.add(sid); kind = 'pipe' if size == 'pipe' else 'park' if g['park'] else 'glade' if g['tags'].get('gladed') == 'yes' or re.search(r'\bglades?\b|\btrees\b', n, re.I) else 'mogul' if g['tags'].get('piste:grooming') == 'mogul' else ''
                trails.append(dict(id=sid, title=title, level=level, side=s, kind=kind, size=size, line=line.tolist()))
    for name in o.get('parks', {}):
        if not any(t['title'] == neat(name) for t in trails): SAY(f'  park not found on the map: {name}')
    return trails, links, [l for l in lifts if side(l[0], l[2]) != '-']

# ---------- one trail ----------
JOB = {}
def ready(*a): JOB.update(zip(('o', 'dem', 'trees', 'note'), a))
def piece(t):
    """Measures one trail and writes its ground. Returns the trail with its numbers, or why it was left out."""
    sys.stdout = open(os.devnull, 'w'); o, dem, trees, note = (JOB[k] for k in ('o', 'dem', 'trees', 'note')); line = np.array(t['line']); name = t['id']
    if len(line) < 3: line = np.linspace(line[0], line[-1], 4)
    try:
        left, right = T.clearing(line, dict(tiles=[trees])); n = len(left)
        floor = np.clip((np.minimum(left, 30) + np.maximum(right, -30)) / 2, -10, 10) if t['kind'] != 'glade' else np.zeros(n)
        wide = np.full(n, 15. if t['kind'] == 'glade' else 60.) if t['kind'] in ('glade', 'pipe') else np.clip(np.minimum(left - floor, floor - right) * 2, 30 if t['kind'] == 'park' else 14, 56)
        r = dict(tiles=[dem], top=6, finish=0, floor=[[i, float(floor[i])] for i in range(0, n, 6)], blur=(9, 3), round=24, line=line, glide=.055, calm=float(np.percentile(wide, 90)) / 2 + 6)
        meta, grid = T.measure(name, r); end = r['finish']; way, high = T.WAYS[name]
        if end < 100: return dict(t, no='too short')
        moved = float(np.abs(T.survey(r, way) - high).max()); s = np.arange(len(high)); steep = np.degrees(np.arctan((high[:-24:4] - high[24::4]) / 24)).max() if len(high) > 40 else 0
        if moved > 14: return dict(t, no='runs uphill for a stretch')
        if steep > 46: return dict(t, no='a cliff in it')
        fall = round(-float(grid[(end - T.FROM) // T.STEP, T.SIDE // T.STEP] + meta['mid']) / 100)
        if fall < 10: return dict(t, no='too flat')
        at = lambda q: float(wide[min(n - 1, max(0, int(q + r['top'])))]); mid = round(float(np.median(wide)))
        meta['width'] = np.round(T.thin(np.array([[q, at(q)] for q in np.linspace(0, end, max(3, end // 40 + 1))]), 2)).astype(int).tolist() + [[end + 90, 62]]
        if not t['kind'] and mid > 48 and t['level'] in ('black', 'double'): t = dict(t, kind='bowl')
        T.save(name, note, meta, grid)
        return dict(t, long=end, fall=fall, top=round(meta['top']), wide=mid, way=np.round(way, 1), high=high)
    except (AssertionError, ValueError, IndexError) as e: return dict(t, no='could not be measured: ' + (str(e) or type(e).__name__))

def follow(ways):
    """From the end of each trail, the nearest one that goes on down, and how many metres down it you come in."""
    near, foot = {}, {}
    for a, (way, high) in ways.items():
        near[a] = []
        for b, (there, other) in ways.items():
            if a == b or np.abs(there[::20] - way[-1]).max(1).min() > 120: continue
            far = np.hypot(*(there - way[-1]).T); i = int(far.argmin()); rise = other[i] - high[-1]
            if far[i] < 70 and -30 < rise < 6 and len(there) - 1 - i >= 60: near[a].append((float(far[i]), b, i))
        near[a].sort()
    def bottom(a, seen=()):
        if a in foot: return foot[a][0]
        best = (ways[a][1][-1], None)
        for far, b, i in near[a]:
            if b in seen: continue
            low = bottom(b, (*seen, a))
            if low < ways[a][1][-1] - 8: best = (low, [b, i]); break
        foot[a] = best; return best[0]
    for a in ways: bottom(a)
    return {a: w for a, (_, w) in foot.items() if w}

def height_lines(dem, box, area, step):
    from contourpy import contour_generator
    with rasterio.open(dem) as f:
        w, h = int(area[2] - area[0]) // 16, int(area[3] - area[1]) // 16; z = f.read(1, window=from_bounds(area[0], area[3] - h * 16, area[0] + w * 16, area[3], transform=f.transform), out_shape=(h, w), resampling=Resampling.average).astype(float)
    z[z < 1] = z[z > 1].min(); z = gaussian_filter(z, 2.5); g = contour_generator(np.arange(w) * 16. + 8, np.arange(h) * 16. + 8, z); out = []
    for level in range(int(z.min() // step + 1) * step, int(z.max()) + 1, step):
        for p in g.lines(level):
            if len(p) < 30: continue
            shut = np.hypot(*(p[0] - p[-1])) < 1; q = np.round(T.thin(p[:-1] if shut else p, 12)).astype(int)
            out.append([level, 'M%d %dl' % tuple(q[0]) + ' '.join('%d %d' % tuple(a) for a in np.diff(q, axis=0)) + ('z' if shut else '')])
    return out

def build(rid):
    o = json.load(open(os.path.join(HERE, 'resorts.json')))[rid]; os.makedirs(CACHE, exist_ok=True); os.makedirs(os.path.join(PUBLIC, 'maps'), exist_ok=True)
    a, b, c, d = o['box']; crs = (26900 if o['ground'].startswith('usgs') else 32600) + int((a + 180) // 6) + 1
    q = transform_bounds(4326, crs, a, b, c, d); box = (int(q[0]) - 300, int(q[1]) - 300, int(q[2]) + 300, int(q[3]) + 300)
    src, what = o['ground'].split(':'); hr = '/vsicurl/https://canelevation-dem.s3.ca-central-1.amazonaws.com/hrdem-mosaic-1m/%s-mosaic-1m-%s.tif'
    SAY('fetching ground'); dem = sheet(rid + '-ground', box, crs, [u for p in what.split(',') for u in usgs(p, box)] if src == 'usgs' else [hr % (w, 'dtm') for w in what.split(',')])
    trees = canopy(rid, box, crs)
    SAY('reading trails'); found, links, lifts = book(rid, o, box, crs, dem)
    for f in os.listdir(os.path.join(PUBLIC, 'land')):
        if f.startswith(o['prefix']): os.remove(os.path.join(PUBLIC, 'land', f))
    credit = 'USGS 3D Elevation Program (public domain)' if src == 'usgs' else 'HRDEM Mosaic, Natural Resources Canada, Open Government Licence - Canada'
    note = f"real ground at {o['name']}, {o['place']}, 1 unit = 1 metre, measured along the trail.\n   Heights are centimetres from `mid`, which is centimetres from the start. `width` is the open snow between the trees.\n   Ground: {credit}. Trail line: (c) OpenStreetMap contributors, ODbL. Trees: (c) Meta and World Resources Institute, CC BY 4.0."
    SAY(f'measuring {len(found)} trails')
    with Pool(initializer=ready, initargs=(o, dem, trees, note)) as pool: done = pool.map(piece, found, 1)
    pickle.dump((o, src, credit, box, crs, dem, done, links, lifts), open(os.path.join(CACHE, rid + '.pickle'), 'wb')); finish(rid, {})

def finish(rid, drop):
    """Joins the trails that are left, and writes the list and the map. `drop` says why others were taken out: they stay on the map as thin lines."""
    o, src, credit, box, crs, dem, done, links, lifts = pickle.load(open(os.path.join(CACHE, rid + '.pickle'), 'rb'))
    done = [dict(t, no=drop[t['id']]) if t['id'] in drop else t for t in done]
    for i in drop:
        if os.path.exists(f := os.path.join(PUBLIC, 'land', i + '.js')): os.remove(f)
    good = [t for t in done if 'no' not in t]; out = [t for t in done if 'no' in t]; links = links + [np.array(t['line']) for t in out]
    p = np.vstack([np.array(t['line']) for t in good] + [l[2] for l in lifts]); area = [int(p[:, 0].min()) - 250, int(p[:, 1].min()) - 250, int(p[:, 0].max()) + 250, int(p[:, 1].max()) + 250]
    area = [max(area[0], box[0]), max(area[1], box[1]), min(area[2], box[2]), min(area[3], box[3])]
    down = lambda l: ' '.join('%d,%d' % (e - area[0], area[3] - n) for e, n in T.thin(np.array(l), 4)); order = list(o['sides'])
    good.sort(key=lambda t: (order.index(t['side']), t['title'].lower()))
    joins = follow({t['id']: (t['way'], t['high']) for t in good})
    data = dict(id=rid, prefix=o['prefix'], name=o['name'], place=o['place'], ground=src, at=[*area[:2], crs], sides={s: o.get('foot', {}).get(s, s) for s in order if s != '-'}, size=[area[2] - area[0], area[3] - area[1]],
        trails=[[t['id'], '', t['title'], t['level'], t['long'], t['fall'], t['top'], '', t['side'], t['kind'], t['wide'], *([t['size']] if t['size'] else [])] for t in good], joins=joins, skip={})
    json.dump(data, open(os.path.join(HERE, 'resorts', rid + '.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
    js = lambda v: json.dumps(v, ensure_ascii=False, separators=(',', ':'))
    with open(os.path.join(PUBLIC, 'maps', rid + '.js'), 'w') as f:
        f.write(f"/* Made by tools/resort.py: the trail map of {o['name']}. Trails and lifts: (c) OpenStreetMap contributors, ODbL. Ground: {credit}. All in metres right and down. */\n"
            'export const LINES=' + js({t['id']: down(t['line']) for t in good}) + ';\nexport const CONTOURS=' + js(height_lines(dem, box, area, 40)) + ';\nexport const LINKS=' + js([down(l) for l in links if reach(np.array(l)) > 40])
            + ';\nexport const LIFTS=' + js([[n, k, *(int(v) for v in (l[0][0] - area[0], area[3] - l[0][1], l[1][0] - area[0], area[3] - l[1][1]))] for n, k, l in lifts]) + ';\n')
    json.dump({t['title']: t['no'] for t in out}, open(os.path.join(CACHE, rid + '-left-out.json'), 'w'), ensure_ascii=False, indent=0)
    why = {}
    for t in out: why[t['no']] = why.get(t['no'], 0) + 1
    print(json.dumps(dict(trails=len(good), km=round(sum(t['long'] for t in good) / 1000, 1), parks=[t['title'] for t in good if t['kind'] == 'park'], lifts=len(lifts), left_out=why)))

if __name__ == '__main__': finish(sys.argv[1], json.loads(sys.argv[3])) if len(sys.argv) > 3 else build(sys.argv[1])
