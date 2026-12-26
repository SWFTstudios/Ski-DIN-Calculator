"""Cuts a small repeating patch out of each scan the game uses and writes them all to public/fabrics.webp: heights in the top row, shades in the
row under it, in the order of SCANNED in public/stuff.js. Colour is left out, since the rider's own colours go on top."""
import json, os, re, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
from multiprocessing import Pool
here = os.path.dirname(os.path.abspath(__file__)); N = 256
def load(scan, kind): return np.asarray(Image.open(os.path.join(here, 'scans', f'{scan}_{kind}_2k.jpg')).convert('L'), np.float32) / 255
def ripstop(h, metres, square=.005):
    """Our own grid of thicker threads, laid over the scan: no free scan of ripstop was found."""
    n = round(metres / square); y, x = np.mgrid[0:h.shape[0], 0:h.shape[1]]; o = np.zeros_like(h)
    for t, size in ((x, h.shape[1]), (y, h.shape[0])):
        d = np.abs((t / size * n) % 1 - .5) * square * 1000; o = np.maximum(o, np.clip(1.35 - d / .32, 0, 1))   # millimetres from the thread
    return np.clip(h * (1 - .35 * o) + .5 * o, 0, 1)
def flat(a, s): return a - gaussian_filter(a, s, mode='wrap')
def cut(maps, w, rng):
    """Finds a square whose opposite edges match best, then fades the join over a narrow strip."""
    b = max(6, w // 12); H, W = maps[0].shape; r = rng.integers; best = (9e9,); var = [m.var() for m in maps]
    for _ in range(1500):
        wx, wy = int(w * rng.uniform(.92, 1.08)), int(w * rng.uniform(.92, 1.08)); x, y = r(0, W - wx - b), r(0, H - wy - b)
        e = sum((np.mean((m[y:y + wy:3, x:x + b:2] - m[y:y + wy:3, x + wx:x + wx + b:2]) ** 2) + np.mean((m[y:y + b:2, x:x + wx:3] - m[y + wy:y + wy + b:2, x:x + wx:3]) ** 2)) / v for m, v in zip(maps, var))
        if e < best[0]: best = (e, x, y, wx, wy)
    _, x, y, wx, wy = best; out = []
    for m in maps:
        a = m[y:y + wy + b, x:x + wx + b].copy(); t = np.linspace(0, 1, b); t = t * t * (3 - 2 * t)
        a[:, :b] = a[:, wx:wx + b] * (1 - t) + a[:, :b] * t; a = a[:, :wx]
        a[:b] = a[wy:wy + b] * (1 - t)[:, None] + a[:b] * t[:, None]; a = a[:wy]
        big = np.pad(a, 8, mode='wrap'); f = (N / a.shape[0], N / a.shape[1]); im = Image.fromarray(big)
        out.append(np.asarray(im.resize((N, N), Image.LANCZOS, box=(8, 8, 8 + a.shape[1], 8 + a.shape[0]))))
    return out
def flat_cut(job):
    f, c = job; name, size, vary = f['game']; h, d = load(f['scan'], 'disp'), load(f['scan'], 'diff'); w = round(size / f['metres'] * h.shape[1]); norm = lambda a: (a - a.mean()) / a.std()
    if name == 'ripstop': h = ripstop(h, f['metres']); d = ripstop(d, f['metres']) * .3 + d * .7
    soft = w / (22 if name in ('leather', 'suede') else 4)   # smooth cloths are blotchy: keep only their fine grain
    h, d = cut([flat(h, soft), flat(d, w / 4)], w, np.random.default_rng(c))
    return np.vstack([np.clip(.5 + .17 * norm(h), 0, 1), np.clip(.86 + vary * norm(d), .35, 1)])
def main():
    F = {f['game'][0]: f for f in json.load(open(os.path.join(here, 'fabrics.json')))['fabrics'] if 'game' in f}
    order = re.findall(r"'(\w+)'", re.search(r'SCANNED = \[(.*?)\]', open(os.path.join(here, '../../public/stuff.js')).read())[1])
    with Pool(4) as p: sheet = np.hstack(p.map(flat_cut, [(F[k], c) for c, k in enumerate(order)], 1))
    f = os.path.join(here, '../../public/fabrics.webp'); Image.fromarray((sheet * 255).astype(np.uint8)).convert('RGB').save(f, quality=52, method=6); print(sheet.shape, os.path.getsize(f), 'bytes')
if __name__ == '__main__': main()
