#!/usr/bin/env python3
"""The land around and between the mountains: real peaks and valleys on a 32 metre grid, so you can ride or walk out of a resort, up what you see and down the other side.

    python3 tools/wild.py [region]     writes public/land/wild<region>.js. Run tools/roam.py first. Then: node tools/pack.mjs

A region can hold several resorts. They share the one piece of land, so each is where it really is from the others.
Inside a resort's own survey (tools/roam.py) the grid takes its heights, and around it the two are brought together, so there is no step at the edge.
Ground: Terrain Tiles on AWS, and HRDEM Mosaic (Natural Resources Canada, OGL - Canada) round Tremblant. Trees: Meta and World Resources Institute, CC BY 4.0. Peak names: Overture Maps base theme (OpenStreetMap, ODbL)."""
import json, math, os, subprocess, sys
import numpy as np, rasterio
from rasterio.warp import transform, transform_bounds
from rasterio.windows import Window
from scipy.ndimage import distance_transform_edt, gaussian_filter, map_coordinates, maximum_filter
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, os.path.join(HERE, 'ranges')]
import resort as R, terrain as T
from make import tiles
STEP, UNIT = 32, 2
# Resorts, and how far the land goes on around them in metres. Summit County has a box of its own, out to the big peaks: Quandary, Grays and Torreys.
REGIONS = {'summit': (['copper', 'breckenridge', 'keystone'], (393984, 4359488, 431520, 4390016)), 'aspen': (['buttermilk'], 7000), 'bigbear': (['bigbear'], 6000), 'mammoth': (['mammoth'], 7000),
           'parkcity': (['parkcity'], 5000), 'tremblant': (['tremblant'], 5000), 'ruka': (['ruka'], 5000)}

def resort(rid):
    """Where a resort's survey lies on the earth, and its heights."""
    pre = {'tremblant': 'trem', 'ruka': 'ruka'}.get(rid) or json.load(open(f'{HERE}/resorts/{rid}.json'))['prefix']
    d = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', f"""
      import {{survey}} from '{HERE}/../public/course.js';const d=(await import('{HERE}/../public/land/{pre}roam.js')).default, f=survey(d), H=[];
      for(let i=0;i<d.rows;i++)for(let j=0;j<d.cols;j++)H.push(Math.round(f.at(i*d.step,0,d.x0+j*d.step)*100));console.log(JSON.stringify({{H,rows:d.rows,cols:d.cols,step:d.step,top:d.top,map:d.map}}))"""], text=True))
    if rid == 'ruka': at = [596000, 7339000, 32635]
    elif rid == 'tremblant': at = [*[float(v) for v in T.mountain()[1][:2]], 32618]
    else: at = json.load(open(f'{HERE}/resorts/{rid}.json'))['at']
    o, down = d['map']['origin'], d['map']['down']
    # Tremblant's survey stops 1.3 km short of the side of its map, and what is there is only the last heights drawn out.
    return dict(run=pre + 'roam', e=at[0] + o[0], n=at[1] + o[1], down=[round(v) for v in down], crs=at[2], length=(d['rows'] - 1) * d['step'], side=(d['cols'] - 1) * d['step'] / 2, x0=-2240 if rid == 'tremblant' else -(d['cols'] - 1) * d['step'] / 2, step=d['step'], top=d['top'], H=np.array(d['H'], float).reshape(d['rows'], d['cols']) / 100 + d['top'])

def ground(e, n, crs):
    z = tiled(e, n, crs)
    if crs != 32618: return z
    # The world's tiles are poor in Quebec, tens of metres out. Canada has measured it from the air.
    from rasterio.vrt import WarpedVRT
    with WarpedVRT(rasterio.open(T.HRDEM % 'dtm'), crs=crs, resampling=rasterio.enums.Resampling.average) as v:
        b = (e.min() - STEP / 2, n.min() - STEP / 2, e.max() + STEP / 2, n.max() + STEP / 2); w = rasterio.windows.from_bounds(*b, transform=v.transform); g = v.read(1, window=w, out_shape=e.shape, masked=True, boundless=False, resampling=rasterio.enums.Resampling.average)[::-1]
        ok = ~np.ma.getmaskarray(g) & (np.ma.filled(g, -1e4) > 0); print('lidar covers %.0f%%' % (100 * ok.mean())); return np.where(ok, np.ma.filled(g, 0), z)

def tiled(e, n, crs):
    lon, lat = transform(f'EPSG:{crs}', 'EPSG:4326', e.ravel(), n.ravel()); lon, lat = np.array(lon), np.array(lat); a, b = lon.mean(), lat.mean(); reach = math.hypot(np.ptp(e), np.ptp(n)) / 2 + 600
    g, m, x, y = tiles(13, b, a, reach); N = 2 ** 13 * 256
    px = (lon - a) / 360 * N + x; merc = lambda v: (1 - np.arcsinh(np.tan(np.radians(v))) / math.pi) / 2 * N
    return map_coordinates(gaussian_filter(g, .6), [merc(lat) - merc(b) + y - .5, px - .5], order=1, mode='nearest').reshape(e.shape)

def cover(e, n, crs, name):
    """How much of the ground is under trees taller than two metres, 0 to 1. The survey is far finer than this, so it is counted up in squares of 24 or so metres on the way in."""
    keep = os.path.join(R.CACHE, f'wild-{name}.npz')
    box = transform_bounds(f'EPSG:{crs}', 3857, e.min() - 100, n.min() - 100, e.max() + 100, n.max() + 100); Q = 26; out = np.zeros(e.shape); seen = np.zeros(e.shape, bool)
    if os.path.exists(keep): return np.load(keep)['c']
    a, b, c, d = transform_bounds(3857, 4326, *box); X, Y = (np.array(v).reshape(e.shape) for v in transform(f'EPSG:{crs}', 'EPSG:3857', e.ravel(), n.ravel()))
    for q in sorted({R.quadkey(x, y) for x in np.linspace(a, c, 5) for y in np.linspace(b, d, 5)}):
        with rasterio.open('/vsicurl/https://dataforgood-fb-data.s3.amazonaws.com/forests/v1/alsgedi_global_v6_float/chm/%s.tif' % q) as f:
            t = f.transform; x0, x1 = max(0, int((box[0] - t.c) / t.a)), min(f.width, int((box[2] - t.c) / t.a)); y0, y1 = max(0, int((t.f - box[3]) / -t.e)), min(f.height, int((t.f - box[1]) / -t.e))
            if x1 - x0 < Q or y1 - y0 < Q: continue
            w = (x1 - x0) // Q; rows = []
            for y in range(y0, y1 - Q + 1, Q * 16):
                h = min(16, (y1 - y) // Q); s = f.read(1, window=Window(x0, y, w * Q, h * Q)); rows.append((s > 2).reshape(h, Q, w, Q).mean((1, 3)))
            g = np.concatenate(rows); i, j = (t.f + t.e * y0 - Y) / (-t.e * Q) - .5, (X - t.c - t.a * x0) / (t.a * Q) - .5; on = (i > -1) & (j > -1) & (i < len(g)) & (j < w) & ~seen
            out[on] = map_coordinates(g, [i[on], j[on]], order=1, mode='nearest'); seen |= on; print(name, 'trees', q, g.shape, flush=True)
    np.savez_compressed(keep, c=out); return out

RING, WIDE = 512, 58000
LINE = {'summit': (3480, 0), 'aspen': (3480, 0), 'bigbear': (3050, 1650), 'mammoth': (3080, 2050), 'parkcity': (3050, 1500), 'tremblant': (1000, 0), 'ruka': (430, 0)} # how high the forest reaches, and how low the snow

def ring(name, box, crs):
    """The ranges beyond the land you can reach, out to the horizon. They are only ever seen from afar, so a height every half a kilometre does."""
    m = STEP * 16; a, b = (box[0] + box[2]) / 2, (box[1] + box[3]) / 2; e0, n0 = box[0] - RING * math.ceil((box[0] - a + WIDE) / RING), box[1] - RING * math.ceil((box[1] - b + WIDE) / RING); size = 2 * WIDE // RING + 2
    n, e = np.mgrid[0:size, 0:size] * float(RING); e += e0; n += n0; lon, lat = (np.array(v) for v in transform(f'EPSG:{crs}', 'EPSG:4326', e.ravel(), n.ravel())); (la,), (lb,) = transform(f'EPSG:{crs}', 'EPSG:4326', [a], [b])
    g, px, x, y = tiles(11, lb, la, WIDE * 1.06); N = 2 ** 11 * 256; merc = lambda v: (1 - np.arcsinh(np.tan(np.radians(v))) / math.pi) / 2 * N; at = [merc(lat) - merc(lb) + y - .5, (lon - la) / 360 * N + x - .5]
    soft, high = gaussian_filter(g, RING / px / 3), maximum_filter(g, int(RING / px / 1.5)); h = (.55 * map_coordinates(soft, at, order=1, mode='nearest') + .45 * map_coordinates(gaussian_filter(high, 1.5), at, order=1, mode='nearest')).reshape(size, size)
    line, snow = LINE[name]; gy, gx = np.gradient(h, RING); wood = np.clip((line - h) / 160, 0, 1) * np.clip((h - snow) / 200, .15 if snow else 1, 1) * (.72 if name != 'ruka' else .5); z = np.round(h / 2).astype(int); c = np.round(wood * 8).astype(int)
    return dict(step=RING, e0=e0, n0=n0, rows=size, cols=size, unit=.5, low=int(z.min()) * 2, heights=T.pack(z - z.min()), trees=''.join(T.SIGNS[i * 9 + j] for i, j in c.reshape(-1, 2).tolist()))

def peaks(box, crs, h, e0, n0):
    import pyarrow.compute as pc, pyarrow.dataset as ds, pyarrow.fs as fs, shapely
    a, b, c, d = transform_bounds(f'EPSG:{crs}', 4326, *box); f = pc.field
    t = ds.dataset(R.RELEASE + 'land', filesystem=fs.S3FileSystem(anonymous=True, region='us-west-2'), format='parquet').to_table(columns=['class', 'names', 'elevation', 'geometry'],
        filter=(f('class').isin(['peak', 'volcano'])) & (f('bbox', 'xmin') > a) & (f('bbox', 'xmax') < c) & (f('bbox', 'ymin') > b) & (f('bbox', 'ymax') < d)).to_pylist()
    out = []
    for r in t:
        if not r['names']: continue
        p = shapely.from_wkb(r['geometry']).centroid; (x,), (y,) = transform('EPSG:4326', f'EPSG:{crs}', [p.x], [p.y]); i, j = round((y - n0) / STEP), round((x - e0) / STEP)
        if not (12 < i < h.shape[0] - 12 and 12 < j < h.shape[1] - 12): continue
        w = h[i - 4:i + 5, j - 4:j + 5]; k = np.unravel_index(w.argmax(), w.shape); i, j = i + k[0] - 4, j + k[1] - 4; top = float(h[i, j]); el = r['elevation']
        out.append([r['names']['primary'], round(el if el and abs(el - top) < 45 else top), round(e0 + j * STEP), round(n0 + i * STEP)])
    out.sort(key=lambda p: -p[1]); kept = []
    for p in out: # two names for one top: the first wins
        if all(math.hypot(p[2] - q[2], p[3] - q[3]) > 130 for q in kept): kept.append(p)
    return kept

def make(name):
    ids, box = REGIONS[name]; all_ = [resort(i) for i in ids]; crs = all_[0]['crs']
    def place(r, s, x): return r['e'] + s * r['down'][0] - x * r['down'][1], r['n'] + s * r['down'][1] + x * r['down'][0]
    if isinstance(box, int):
        c = [place(r, s, x) for r in all_ for s in (0, r['length']) for x in (-r['side'], r['side'])]; m = box
        box = [STEP * math.floor((min(p[0] for p in c) - m) / STEP), STEP * math.floor((min(p[1] for p in c) - m) / STEP), STEP * math.ceil((max(p[0] for p in c) + m) / STEP), STEP * math.ceil((max(p[1] for p in c) + m) / STEP)]
    e0, n0 = box[:2]; cols, rows = (box[2] - e0) // STEP + 1, (box[3] - n0) // STEP + 1; n, e = np.mgrid[0:rows, 0:cols] * float(STEP); e += e0; n += n0
    h = ground(e, n, crs); own = np.zeros(h.shape, bool); gap = np.zeros(h.shape)
    for r in all_:
        u, v = e - r['e'], n - r['n']; s, x = u * r['down'][0] + v * r['down'][1], v * r['down'][0] - u * r['down'][1]; on = (s >= 0) & (s <= r['length']) & (x <= r['side']) & (x >= r['x0'])
        # The mean of the fine ground round each point, since a point stands for its whole square.
        fine = map_coordinates(gaussian_filter(r['H'], 1.2), [s[on] / r['step'], (x[on] + r['side']) / r['step']], order=1, mode='nearest'); gap[on] = fine - h[on]; own |= on; print(name, r['run'], 'survey minus tiles: mean %.1f, spread %.1f m' % (gap[on].mean(), gap[on].std()))
    far, at = distance_transform_edt(~own, return_indices=True); near = gap[at[0], at[1]]; soft = gaussian_filter(near, 4); k = np.clip(far / 6, 0, 1); h += np.where(own, gap, (near * (1 - k) + soft * k) * np.exp(-far * STEP / 500))
    c = np.clip(np.round(cover(e, n, crs, name) * 8), 0, 8).astype(int); 
    if cols % 2: c = np.pad(c, ((0, 0), (0, 1)))
    trees = ''.join(T.SIGNS[a * 9 + b] for a, b in c.reshape(-1, 2).tolist()); z = np.round(h * UNIT).astype(int); base = int(z.min())
    out = dict(name=name, step=STEP, e0=e0, n0=n0, rows=rows, cols=cols, unit=UNIT, low=base / UNIT, snow=LINE[name][1], ring=ring(name, box, crs), peaks=peaks(box, crs, h, e0, n0), resorts=[{k: r[k] for k in ('run', 'e', 'n', 'down', 'top', 'length', 'x0', 'side')} for r in all_])
    path = os.path.join(HERE, '../public/land', f'wild{name}.js'); open(path, 'w').write('/* Made by tools/wild.py. Ground: Terrain Tiles on AWS. Trees: Meta and World Resources Institute, CC BY 4.0. Peak names: OpenStreetMap contributors, ODbL. */\nexport default ' + json.dumps(out, separators=(',', ':'), ensure_ascii=False)[:-1] + ',\n"heights":"' + T.pack(z - base) + '",\n"trees":"' + trees + '"};\n')
    import gzip; b = open(path, 'rb').read(); print(name, rows, 'x', cols, 'low %d high %d' % (h.min(), h.max()), 'peaks', len(out['peaks']), 'wooded %.2f' % (c.mean() / 8), 'bytes', len(b), 'gz', len(gzip.compress(b)), flush=True)

if __name__ == '__main__':
    for name in sys.argv[1:] or REGIONS: make(name)
