"""Makes the pictures public/scans.js loads, out of the scans fetch.py brings: python make.py [surfaces] [rooms] [firs] [wild]
  scans.webp    colour of each surface as a share of its own average, so the game can paint it any colour. Middle grey is the average.
  relief.webp   the same surfaces in grey, side by side: tilt sideways, tilt up, roughness.
  rooms.webp    real rooms, all the way round, from 45 degrees below to 45 above, for what you see through a window.
  firs.webp     six firs (firs.py), and bough.webp one bough. Those two take about a minute and need `pip install bpy`.
  aspens.webp   three bare aspens, and grass.webp two bushes and two tufts of dry grass (wild.py, no scans in them)."""
import json, os, subprocess, sys, tempfile, numpy as np
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__)); o = json.load(open(os.path.join(here, 'scans.json'))); N = 512
src = lambda f: os.path.join(here, 'scans', f); pub = lambda f: os.path.join(here, '../../public', f); want = sys.argv[1:] or ['surfaces', 'rooms', 'firs', 'spruces', 'wild']
def save(a, f, q, **k): im = a if isinstance(a, Image.Image) else Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)); im.save(pub(f), quality=q, method=6, **k); print(f, im.size, os.path.getsize(pub(f)) // 1024, 'KB')
def surfaces():
    colour, relief = [], []
    for s in o['surfaces']:
        a = np.asarray(Image.open(src(f'{s["scan"]}_diff_1k.jpg')).convert('RGB').resize((N, N), Image.LANCZOS), np.float32) / 255; lin = a ** 2.2
        big = np.asarray(Image.fromarray((a * 255).astype(np.uint8)).resize((4, 4), Image.BOX).resize((N, N), Image.BICUBIC), np.float32) / 255  # large stains would show the repeat
        lin = lin / np.maximum(.02, (big ** 2.2) ** .6); lin /= lin.mean((0, 1)); colour.append(np.clip((lin * .5) ** (1 / 2.2), 0, 1) * 255 if s['kind'] != 'trod' else np.full_like(a, 186.))
        n = np.asarray(Image.open(src(f'{s["scan"]}_nor_gl_1k.jpg')).convert('RGB').resize((N, N), Image.LANCZOS), np.float32); r = np.asarray(Image.open(src(f'{s["scan"]}_rough_1k.jpg')).convert('L').resize((N, N), Image.LANCZOS), np.float32)
        relief.append(np.hstack([n[..., 0], n[..., 1], r]))
    save(np.vstack(colour), 'scans.webp', 62); save(Image.fromarray(np.clip(np.vstack(relief), 0, 255).astype(np.uint8)).convert('RGB'), 'relief.webp', 58)
def rooms():
    import bpy; rows = []
    for r in o['rooms']:
        i = bpy.data.images.load(src(r + '_1k.hdr')); i.colorspace_settings.name = 'Non-Color'; a = np.empty(i.size[0] * i.size[1] * 4, np.float32); i.pixels.foreach_get(a); a = a.reshape(i.size[1], i.size[0], 4)[::-1, :, :3]; a = a[128:384]
        g = a.mean((0, 1)); a = a * (g.mean() / g) ** .55 * [1.10, .98, .80]   # lamps of every colour, brought to the same warm white
        a = a * .42 / np.median(a.mean(2)); a = a * (1 + a / 16) / (1 + a); rows.append(np.clip(a, 0, 1) ** (1 / 2.2) * 255)
    save(np.vstack(rows), 'rooms.webp', 64)
def firs():
    with tempfile.TemporaryDirectory() as t:
        run = lambda k: subprocess.run([sys.executable, os.path.join(here, 'firs.py'), str(k), os.path.join(t, f'{k}.png')], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        from concurrent.futures import ThreadPoolExecutor; list(ThreadPoolExecutor(3).map(run, range(7)))
        def cut(k, size):  # behind the needles the picture stays dark green, so no bright rim shows round them from far away
            a = np.asarray(Image.open(os.path.join(t, f'{k}.png')).convert('RGBA').resize(size, Image.LANCZOS)).astype(np.float32); m = a[..., 3:] / 255; a[..., :3] = a[..., :3] * np.minimum(1, m * 2) + np.array([20, 34, 30]) * (1 - np.minimum(1, m * 2)); a[..., 3] = np.clip(a[..., 3] * 1.25, 0, 255); return a
        save(np.hstack([cut(k, (320, 640)) for k in range(6)]), 'firs.webp', 60, alpha_quality=70, exact=True); save(cut(6, (320, 320)), 'bough.webp', 66, alpha_quality=80, exact=True)
def spruces():  # the solid ones: the snow of kinds 3 to 5 with few faces, one after the other in a file
    with tempfile.TemporaryDirectory() as t:
        from concurrent.futures import ThreadPoolExecutor; f = lambda k: os.path.join(t, f'{k}.bin')
        list(ThreadPoolExecutor(3).map(lambda k: subprocess.run([sys.executable, os.path.join(here, 'firs.py'), str(k), f(k)], check=True, env={**os.environ, 'SOLID': '1'}, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL), (3, 4, 5)))
        open(pub('spruces.bin'), 'wb').write(b''.join(open(f(k), 'rb').read() for k in (3, 4, 5)))
def wild():
    with tempfile.TemporaryDirectory() as t:
        def cut(k, size):  # a twig is thinner than a dot, so its share of the dot counts for more; behind it lies its own colour, so no rim shows
            f = os.path.join(t, f'{k}.png'); subprocess.run([sys.executable, os.path.join(here, 'wild.py'), str(k), f], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            a = np.asarray(Image.open(f).convert('RGBA'), np.float32); m = a[..., 3:] / 255; mean = (a[..., :3] * m).sum((0, 1)) / m.sum(); big = np.dstack([a[..., :3] * m, a[..., 3:]]); small = np.dstack([np.asarray(Image.fromarray(big[..., i]).resize(size, Image.BOX)) for i in range(4)])
            m = small[..., 3:] / 255; small[..., :3] = (small[..., :3] + mean * .02) / (m + .02); small[..., 3] = np.clip(small[..., 3] * (1.5 if k < 3 else 1.3), 0, 255); return small
        from concurrent.futures import ThreadPoolExecutor; all_ = list(ThreadPoolExecutor(4).map(lambda k: cut(k, (320, 640 if k < 3 else 320)), range(7)))
        save(np.hstack(all_[:3]), 'aspens.webp', 60, alpha_quality=70, exact=True); save(np.hstack(all_[3:]), 'grass.webp', 62, alpha_quality=70, exact=True)
for w in want: globals()[w]()
