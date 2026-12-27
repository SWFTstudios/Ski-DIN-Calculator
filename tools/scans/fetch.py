"""Downloads what scans.json names, and the fir twigs, into scans/ (about 60 MB, not kept in the repo). Plain Python, no key needed."""
import json, os, sys, urllib.request as U
from concurrent.futures import ThreadPoolExecutor
here = os.path.dirname(os.path.abspath(__file__)); out = os.path.join(here, 'scans'); os.makedirs(out, exist_ok=True); o = json.load(open(os.path.join(here, 'scans.json')))
jobs = [f'Textures/jpg/1k/{s["scan"]}/{s["scan"]}_{k}_1k.jpg' for s in o['surfaces'] for k in ('diff', 'nor_gl', 'rough')] + [f'HDRIs/hdr/1k/{r}_1k.hdr' for r in o['rooms']]
jobs += [f'Models/png/1k/fir_tree_01/fir_tree_01_{k}_1k.png' for k in ('twig_diff', 'twig_alpha', 'bark_diff')]
def get(path):
    f = os.path.join(out, path.split('/')[-1])
    if os.path.exists(f): return
    try: d = U.urlopen(U.Request('https://dl.polyhaven.org/file/ph-assets/' + path, headers={'User-Agent': 'scan-fetch/1.0'}), timeout=90).read()
    except Exception as e: return f'{path}: {e}'
    open(f + '.part', 'wb').write(d); os.replace(f + '.part', f)
bad = [r for r in ThreadPoolExecutor(6).map(get, jobs) if r]; print('\n'.join(bad) or 'all here'); sys.exit(bool(bad))
