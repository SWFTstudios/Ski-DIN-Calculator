"""Makes the pictures public/scans.js loads, out of the scans fetch.py brings: python make.py [surfaces] [rooms] [firs]
  scans.webp    colour of each surface as a share of its own average, so the game can paint it any colour. Middle grey is the average.
  relief.webp   the same surfaces in grey, side by side: tilt sideways, tilt up, roughness.
  rooms.webp    real rooms, all the way round, from 45 degrees below to 45 above, for what you see through a window.
  firs.webp     six firs (firs.py), and bough.webp one bough. Those two take about a minute and need `pip install bpy`."""
import json, os, subprocess, sys, tempfile, numpy as np
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__)); o = json.load(open(os.path.join(here, 'scans.json'))); N = 512
src = lambda f: os.path.join(here, 'scans', f); pub = lambda f: os.path.join(here, '../../public', f); want = sys.argv[1:] or ['surfaces', 'rooms', 'firs']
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
        for k in range(7): run(k)
        def cut(k, size):  # behind the needles the picture stays dark green, so no bright rim shows round them from far away
            a = np.asarray(Image.open(os.path.join(t, f'{k}.png')).convert('RGBA').resize(size, Image.LANCZOS)).astype(np.float32); m = a[..., 3:] / 255; a[..., :3] = a[..., :3] * np.minimum(1, m * 2) + np.array([20, 34, 30]) * (1 - np.minimum(1, m * 2)); a[..., 3] = np.clip(a[..., 3] * 1.25, 0, 255); return a
        save(np.hstack([cut(k, (320, 640)) for k in range(6)]), 'firs.webp', 60, alpha_quality=70, exact=True); save(cut(6, (320, 320)), 'bough.webp', 66, alpha_quality=80, exact=True)
for w in want: globals()[w]()
