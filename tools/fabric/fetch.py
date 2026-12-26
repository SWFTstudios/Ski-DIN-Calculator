"""Downloads the cloth scans named in fabrics.json into scans/ (about 200 MB, not kept in the repo). Plain Python, no key needed."""
import json, os, sys, urllib.request as U
from concurrent.futures import ThreadPoolExecutor
here = os.path.dirname(os.path.abspath(__file__)); out = os.path.join(here, 'scans'); os.makedirs(out, exist_ok=True)
MAPS = ['diff', 'rough', 'disp']
def get(job):
    (scan, as_), kind = job; f = os.path.join(out, f'{scan}_{kind}_2k.jpg')
    if not os.path.exists(f):
        q = U.Request(f'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/{scan}/{scan}_{as_ if kind == 'diff' else kind}_2k.jpg', headers={'User-Agent': 'fabric-fetch/1.0'})
        try: d = U.urlopen(q, timeout=90).read()
        except Exception as e: return f'{scan} {kind}: {e}'
        open(f + '.part', 'wb').write(d); os.replace(f + '.part', f)
bad = [r for r in ThreadPoolExecutor(6).map(get, [((f['scan'], f.get('color', 'diff')), k) for f in json.load(open(os.path.join(here, 'fabrics.json')))['fabrics'] for k in MAPS]) if r]
print('\n'.join(bad) or 'all here'); sys.exit(bool(bad))
