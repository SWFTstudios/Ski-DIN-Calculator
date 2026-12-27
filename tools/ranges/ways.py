"""Which way each trail runs, so the mountains behind it stand where they should: python3 tools/ranges/ways.py
Writes public/vista.js: degrees from north, clockwise, from the first metre of a trail to the last."""
import json, os, re, glob, math
P = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'); out = {}
def way(line, up):
    a, *_, b = [tuple(map(float, p.split(','))) for p in line.split(' ')]; return round(math.degrees(math.atan2(b[0] - a[0], (b[1] - a[1]) * up))) % 360
for f in sorted(glob.glob(P + '/public/maps/*.js')):
    for k, l in json.loads(re.search(r'export const LINES=(.*);\n', open(f).read())[1]).items(): out[k] = way(l, -1)
for t in json.load(open(P + '/tools/tremblant.json'))['trails']: out[t[0]] = way(t[6], 1)
for f in glob.glob(P + '/public/land/*roam.js'):
    e, n = json.loads(re.search(r'"down":(\[[^]]*\])', open(f).read())[1]); out[os.path.basename(f)[:-3]] = round(math.degrees(math.atan2(e, n))) % 360
open(P + '/public/vista.js', 'w').write('// Made by tools/ranges/ways.py: which way each trail runs, in degrees from north, clockwise.\nexport const WAYS=' + json.dumps(out, separators=(',', ':')) + ';\n'
    + "// The mountains whose real surroundings are in ranges/, and which of them a run that stands by itself is on.\nexport const VISTAS=" + json.dumps(sorted(json.load(open(P + '/tools/ranges/ranges.json')))) + ", ALSO={freeway:'breckenridge',payday:'parkcity'};\n"
    + "// {id, way} for a run on `mountain`, or null where the mountains are made up.\nexport const vistaOf=(run,mountain)=>{const id=mountain||ALSO[run];return VISTAS.includes(id)?{id,way:WAYS[run]??0}:null;};\n")
T = json.load(open(P + '/tools/tremblant.json'))['trails']
for side in ('South', 'North', 'Soleil', 'Edge'): print(side, [out[t[0]] for t in T if t[4] == side][:12])
