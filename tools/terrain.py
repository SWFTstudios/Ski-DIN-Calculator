"""Makes public/freeway.js: the real ground under the Freeway trail on Peak 8, Breckenridge, Colorado.

Ground: USGS 3D Elevation Program, 1 metre lidar model, project CO_Central_Western_2016. Public domain.
Trail line: OpenStreetMap way 127129007 ("Freeway Terrain Park & Pipe"), (c) OpenStreetMap contributors, ODbL.

    pip install rasterio numpy scipy
    python3 tools/terrain.py

Nothing is stretched. The map is only turned so that the trail runs along s, and heights stay in true metres.
"""
import base64, json, os
import numpy as np, rasterio
from rasterio.merge import merge
from scipy.ndimage import gaussian_filter, map_coordinates

URL = '/vsicurl/https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/1m/Projects/CO_Central_Western_2016/TIFF/USGS_one_meter_%s_CO_Central_Western_2016.tif'
BOX = (407500, 4369500, 408800, 4371000)  # metres, UTM zone 13N
# The trail as mapped, in the same metres, then on to the foot of the hill where it joins Park Lane.
LINE = np.array([[407820, 4369895], [407836, 4369914], [407928, 4370031], [407989, 4370106], [408031, 4370157], [408040, 4370169], [408097, 4370243], [408133, 4370410], [408167, 4370502], [408200, 4370580], [408230, 4370660]], float)
# The mapped line clips one wall of the upper halfpipe by up to 8 m, so here it follows the floor of the pipe: metres along, metres across.
PIPE = [[0, 0], [60, -14], [125, -32], [150, -35], [180, -41], [210, -43], [245, -44], [290, -47]]
TOP, STEP, FROM, TO, LEFT, RIGHT = 8, 4, -64, 1040, 104, -168  # s starts 8 m below the ridge; x is positive to the left

def main():
    tiles = [rasterio.open(URL % t) for t in ('x40y437', 'x40y438')]
    dem, _ = merge(tiles, bounds=BOX); dem = dem[0].astype(float); assert dem.min() > 2900
    a, b = LINE[0], LINE[8]; u = (b - a) / np.linalg.norm(b - a); v = np.array([-u[1], u[0]])
    s, x = np.arange(FROM, TO + 1.), np.arange(RIGHT, LEFT + 1.); S, X = np.meshgrid(s + TOP, x, indexing='ij')
    E, N = a[0] + S * u[0] + X * v[0], a[1] + S * u[1] + X * v[1]
    z = map_coordinates(dem, [BOX[3] - .5 - N, E - BOX[0] - .5], order=1, mode='nearest')
    # A groomed snowpack fills ditches and road cuts but keeps the big shapes, such as the halfpipe walls.
    z = gaussian_filter(z, (5, 3))
    # Below the trail are roads and buildings. The game's own flat finish area starts there.
    k = np.clip((s - 762) / 60, 0, 1); k = (k * k * (3 - 2 * k))[:, None]
    q = (LINE - a) @ np.column_stack((u, v)); q = np.vstack((PIPE, q[q[:, 0] > 330])); c = np.interp(s + TOP, q[:, 0], q[:, 1])
    end = z[int(790 - FROM), int(round(c[int(790 - FROM)])) - RIGHT] - .004 * (s - 790)[:, None]
    z = z * (1 - k) + end * k
    top = z[-FROM, int(round(c[-FROM])) - RIGHT]
    grid = np.round((z[::STEP, ::STEP] - top) * 100).astype('<i2')
    centre = gaussian_filter(c, 16, mode='nearest')[::STEP * 2]
    meta = dict(step=STEP, s0=FROM, x0=RIGHT, rows=grid.shape[0], cols=grid.shape[1], top=round(float(top), 1),
                line=[round(float(n), 1) for n in centre], lineStep=STEP * 2)
    out = os.path.join(os.path.dirname(__file__), '..', 'public', 'freeway.js')
    open(out, 'w').write('/* Made by tools/terrain.py: real ground, 1 unit = 1 metre. Heights are centimetres from the start, as 16-bit numbers.\n'
        '   Ground: USGS 3D Elevation Program (public domain). Trail line: (c) OpenStreetMap contributors, ODbL. */\n'
        'export default ' + json.dumps(meta)[:-1] + ',\n"heights":"' + base64.b64encode(grid.tobytes()).decode() + '"};\n')
    print(grid.shape, 'start at', top, 'm; drop to the finish', round(top - float(end[int(790 - FROM), 0]), 1), 'm;', os.path.getsize(out) // 1024, 'KB')

main()
