"""Makes the real ground under the game's real runs, one file each:

    public/freeway.js     Freeway, Peak 8, Breckenridge, Colorado
    public/payday.js      PayDay, Park City, Utah, from the top of its lift to town
    public/dreammaker.js  Dream Maker and the superpipe, Bear Mountain, Killington, Vermont
    public/superstar.js   Superstar, Killington, Vermont
    public/ruka.js        four runs at Ruka, Kuusamo, Finland: the FIS slope, Vuosseli, Ruka Park and Ahonlaita

Ground: USGS 3D Elevation Program, 1 metre lidar models. Public domain.
Ruka: ArcticDEM Mosaics version 4.1, 2 metres, CC BY 4.0. DEMs provided by the Polar Geospatial Center under NSF-OPP awards
1043681, 1559691, 1542736, 1810976, and 2129685. Porter, Claire, et al., 2023, https://doi.org/10.7910/DVN/3VDC4W. Its heights
are above the ellipsoid, about 17 m more than above the sea. Only differences in height are used.
Trail lines: (c) OpenStreetMap contributors, ODbL. Freeway is way 127129007; the others came by way of Overture Maps, release 2026-12-16.0.

    pip install rasterio numpy scipy
    python3 tools/terrain.py payday      (or several names, or none for all of them; `ruka` makes its four)

Freeway is nearly straight, so its map is only turned until the trail runs along s. The other trails wind too much for that.
They are measured along the trail instead: s is metres down the middle of it and x is metres square to it. Length, drop and
side slope stay true. Only the turns are drawn gentler than they are, never more than about 20 degrees off straight.
"""
import base64, json, os, sys
import numpy as np, rasterio
from rasterio.merge import merge
from rasterio.vrt import WarpedVRT
from scipy.ndimage import gaussian_filter, map_coordinates

URL = '/vsicurl/https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/1m/Projects/CO_Central_Western_2016/TIFF/USGS_one_meter_%s_CO_Central_Western_2016.tif'
BOX = (407500, 4369500, 408800, 4371000)  # metres, UTM zone 13N
# The trail as mapped, in the same metres, then on to the foot of the hill where it joins Park Lane.
LINE = np.array([[407820, 4369895], [407836, 4369914], [407928, 4370031], [407989, 4370106], [408031, 4370157], [408040, 4370169], [408097, 4370243], [408133, 4370410], [408167, 4370502], [408200, 4370580], [408230, 4370660]], float)
# The mapped line clips one wall of the upper halfpipe by up to 8 m, so here it follows the floor of the pipe: metres along, metres across.
PIPE = [[0, 0], [60, -14], [125, -32], [150, -35], [180, -41], [210, -43], [245, -44], [290, -47]]
TOP, STEP, FROM, TO, LEFT, RIGHT = 8, 4, -64, 1040, 104, -168  # s starts 8 m below the ridge; x is positive to the left

def freeway():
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

USGS = '/vsicurl/https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/1m/Projects/'
UTAH = [USGS + 'UT_Central_QL1_B1_2018/TIFF/USGS_one_meter_x45y%d_UT_Central_QL1_B1_2018.tif' % y for y in (450, 451)]  # UTM zone 12N
VERMONT = [USGS + 'VT_Statewide_A23/TIFF/USGS_1M_18_x%dy%d_VT_Statewide_A23.tif' % (x, y) for x in (67, 68) for y in (483, 484)]  # UTM zone 18N
# line: the mapped trail in metres (east, north), top to bottom. top: metres down it where the run starts. finish: metres from there.
# floor: metres to move the middle, as [s, x], where the mapped line is not in the middle of the open trail. x is positive to the left.
TRAILS = {
    'payday': dict(place='PayDay, Park City, Utah', tiles=UTAH, top=14, finish=1822, floor=[[480, 0], [560, -6], [700, -10], [880, 0], [1060, 4], [1300, 8], [1500, 6], [1640, 0]], line=[
        [457014, 4498360], [457030, 4498364], [457067, 4498415], [457084, 4498442], [457103, 4498469], [457120, 4498493], [457132, 4498530], [457152, 4498563], [457181, 4498608], [457213, 4498659],
        [457244, 4498697], [457259, 4498754], [457265, 4498811], [457265, 4498848], [457264, 4498897], [457265, 4498959], [457265, 4499005], [457264, 4499049], [457259, 4499080], [457241, 4499112],
        [457223, 4499143], [457197, 4499183], [457174, 4499221], [457145, 4499286], [457134, 4499311], [457136, 4499381], [457137, 4499428], [457135, 4499471], [457125, 4499520], [457110, 4499576],
        [457095, 4499637], [457082, 4499684], [457059, 4499762], [457052, 4499816], [457020, 4499863], [457003, 4499897], [456992, 4499936], [457000, 4499978], [457011, 4500012], [457020, 4500048],
        [457025, 4500074], [457027, 4500105]]),
    'dreammaker': dict(place='Dream Maker and the superpipe, Killington, Vermont', tiles=VERMONT, top=14, finish=1690, floor=[[1380, 0], [1500, -3]], line=[
        [677589, 4830704], [677609, 4830721], [677628, 4830730], [677651, 4830734], [677683, 4830730], [677728, 4830723], [677763, 4830714], [677793, 4830699], [677827, 4830680], [677852, 4830664],
        [677874, 4830657], [677899, 4830656], [677924, 4830661], [677943, 4830657], [677966, 4830644], [677984, 4830642], [678013, 4830651], [678052, 4830661], [678086, 4830663], [678115, 4830666],
        [678141, 4830675], [678170, 4830692], [678188, 4830707], [678205, 4830732], [678223, 4830757], [678241, 4830767], [678272, 4830773], [678313, 4830779], [678354, 4830782], [678379, 4830788],
        [678406, 4830786], [678431, 4830778], [678452, 4830762], [678473, 4830737], [678493, 4830712], [678520, 4830691], [678553, 4830675], [678588, 4830653], [678617, 4830627], [678646, 4830599],
        [678683, 4830586], [678711, 4830582], [678727, 4830574], [678744, 4830555], [678758, 4830531], [678781, 4830506], [678804, 4830479], [678821, 4830451], [678832, 4830424], [678836, 4830396],
        [678834, 4830372], [678837, 4830343], [678842, 4830309], [678849, 4830264], [678855, 4830224], [678857, 4830197], [678858, 4830173], [678850, 4830147]]),
    'superstar': dict(place='Superstar, Killington, Vermont', tiles=VERMONT, top=8, finish=940, floor=[[0, -6], [500, -9], [620, -16], [740, -26], [860, -26], [940, -22]], line=[
        [677323, 4830675], [677327, 4830718], [677328, 4830760], [677332, 4830810], [677337, 4830862], [677344, 4830930], [677347, 4830997], [677352, 4831068], [677358, 4831139], [677364, 4831202],
        [677367, 4831253], [677368, 4831274], [677366, 4831346], [677347, 4831424], [677328, 4831496], [677311, 4831539], [677287, 4831590], [677261, 4831633]]),
}
ARCTIC = ['/vsicurl/https://pgc-opendata-dems.s3.us-west-2.amazonaws.com/arcticdem/mosaics/v4.1/2m/33_66/33_66_2_1_2m_v4.1_dem.tif']
# UTM zone 35N. Lines by way of Overture Maps, release 2026-12-16.0. The blur is wider: this survey is made from satellite pictures.
RUKA = {
    # Slope 4, then the flat run-out beside the Talvijarvi lift.
    'fis': dict(tiles=ARCTIC, zone=32635, blur=(8, 5), top=6, finish=640, floor=[[0, 0], [380, 0], [430, -3], [640, 0]], line=[
        [596993, 7340080], [596966, 7340150], [596938, 7340183], [596902, 7340213], [596872, 7340231], [596843, 7340245], [596792, 7340265], [596749, 7340279], [596667, 7340300], [596647, 7340308],
        [596635, 7340318], [596610, 7340349], [596597, 7340372], [596583, 7340407], [596579, 7340424], [596576, 7340456], [596574, 7340511], [596565, 7340536], [596550, 7340556], [596499, 7340612]]),
    # Slope 24, top to bottom beside the Vuosseli Express.
    'vuosseli': dict(tiles=ARCTIC, zone=32635, blur=(8, 5), top=6, finish=950, floor=[[0, 0], [950, 0]], line=[
        [597035, 7340002], [597056, 7340016], [597096, 7340044], [597150, 7340073], [597225, 7340111], [597283, 7340141], [597348, 7340177], [597384, 7340196], [597473, 7340235], [597498, 7340244],
        [597537, 7340258], [597633, 7340300], [597742, 7340355], [597813, 7340395], [597861, 7340415]]),
    # Slope 14, Ruka Park Iso Linja, from the top of the Saarua Express.
    'park': dict(tiles=ARCTIC, zone=32635, blur=(8, 5), top=4, finish=618, floor=[[0, 0], [618, 0]], line=[
        [597103, 7340427], [597118, 7340399], [597145, 7340379], [597176, 7340370], [597216, 7340380], [597237, 7340390], [597253, 7340402], [597283, 7340434], [597328, 7340510], [597353, 7340553],
        [597401, 7340624], [597460, 7340682], [597513, 7340727], [597524, 7340739]]),
    # Slope 27, the longest run at Ruka.
    'ahonlaita': dict(tiles=ARCTIC, zone=32635, blur=(8, 5), top=6, finish=1180, floor=[[0, 0], [1180, 0]], line=[
        [597035, 7340002], [597065, 7339971], [597104, 7339950], [597136, 7339939], [597182, 7339928], [597239, 7339921], [597289, 7339921], [597340, 7339926], [597364, 7339932], [597400, 7339951],
        [597425, 7339962], [597455, 7339971], [597517, 7339984], [597573, 7339990], [597635, 7340001], [597674, 7340010], [597701, 7340016], [597735, 7340029], [597772, 7340052], [597795, 7340072],
        [597843, 7340125], [597883, 7340179], [597953, 7340238], [597977, 7340274], [597983, 7340304], [597983, 7340331], [597970, 7340353], [597932, 7340382]]),
}
SIDE, AFTER, BEND = 104, 270, .36  # metres mapped either side and past the finish, and the steepest sideways slope the drawn trail may take

def along(line, floor):
    """The middle of the trail every metre, smooth enough to ski, with its heading. Runs on straight past both ends."""
    out = 600
    p = np.vstack((line[0] + (line[0] - line[2]) / np.linalg.norm(line[0] - line[2]) * out, line, line[-1] + (line[-1] - line[-2]) / np.linalg.norm(line[-1] - line[-2]) * out))
    def even(q):
        d = np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))]; s = np.arange(0, d[-1]); return np.column_stack([np.interp(s, d, q[:, i]) for i in (0, 1)])
    def turn(q): t = np.gradient(q, axis=0); return t / np.hypot(*t.T)[:, None]
    q = even(gaussian_filter(even(p), (24, 0), mode='nearest'))
    zero = int(np.argmin(np.hypot(*(q - line[0]).T))); s = np.arange(len(q)) - zero; t = turn(q)
    shift = gaussian_filter(np.interp(s, *np.array(floor, float).T), 14)
    q = even(q + np.column_stack((-t[:, 1], t[:, 0])) * shift[:, None])
    zero = int(np.argmin(np.hypot(*(q - line[0]).T))); return q, turn(q), zero

def measure(name, o):
    q, t, zero = along(np.array(o['line'], float), o['floor']); zero += o['top']; end = o['finish']
    s, x = np.arange(FROM, end + AFTER + 1), np.arange(-SIDE, SIDE + 1.); p, d = q[s + zero], t[s + zero]
    E, N = p[:, :1] - d[:, 1:] * x, p[:, 1:] + d[:, :1] * x
    box = (np.floor(E.min()) - 5, np.floor(N.min()) - 5, np.ceil(E.max()) + 5, np.ceil(N.max()) + 5)
    src = [rasterio.open(u) for u in o['tiles']]
    if 'zone' in o: src = [WarpedVRT(d, crs=o['zone'], resampling=rasterio.enums.Resampling.bilinear) for d in src]
    dem, _ = merge(src, bounds=box, res=o.get('res', 1)); dem = dem[0].astype(float); assert dem.min() > 0, 'a hole in the survey'
    z = gaussian_filter(map_coordinates(dem, [box[3] - .5 - N, E - box[0] - .5], order=1, mode='nearest'), o.get('blur', (5, 3)))
    k = np.clip((s - end + 8) / 60, 0, 1); k = (k * k * (3 - 2 * k))[:, None]
    z = z * (1 - k) + (z[end + 20 - FROM, SIDE] - .004 * (s - end - 20))[:, None] * k
    # 16 bits hold 655 metres in centimetres, so heights are counted from halfway down, not from the start.
    top = z[-FROM, SIDE]; cm = np.round((z[::STEP, ::STEP] - top) * 100); mid = int((cm.max() + cm.min()) / 2)
    assert np.abs(cm - mid).max() < 32767, 'too tall for 16 bits'; grid = (cm - mid).astype('<i2')
    way = np.unwrap(np.arctan2(d[:, 1], d[:, 0])); ride = (s >= 0) & (s <= end); middle = (way[ride].max() + way[ride].min()) / 2
    line = np.cumsum(BEND * np.tanh((way - middle) / BEND)); line = gaussian_filter(line - line[-FROM], 6, mode='nearest')
    meta = dict(step=STEP, s0=FROM, x0=-SIDE, rows=grid.shape[0], cols=grid.shape[1], top=round(float(top), 1), mid=mid, along=True, line=[round(float(n), 1) for n in line[::STEP * 2]], lineStep=STEP * 2)
    tight = 1 / np.abs(np.gradient(way[ride])).max()
    print(name, grid.shape, 'start at', round(float(top), 1), 'm; drop', round(float(top - z[end - FROM, SIDE]), 1), 'm; turns through', round(float(np.degrees(np.ptp(way[ride])))), 'degrees; tightest radius', round(float(tight)), 'm;', len(grid.tobytes()) * 4 // 3072, 'KB')
    return meta, base64.b64encode(grid.tobytes()).decode()

def trail(name):
    o = TRAILS[name]; meta, heights = measure(name, o)
    out = os.path.join(os.path.dirname(__file__), '..', 'public', name + '.js')
    open(out, 'w').write('/* Made by tools/terrain.py: real ground at ' + o['place'] + ', 1 unit = 1 metre, measured along the trail.\n   Heights are 16-bit centimetres from `mid`, which is centimetres from the start.\n'
        '   Ground: USGS 3D Elevation Program (public domain). Trail line: (c) OpenStreetMap contributors, ODbL. */\n'
        'export default ' + json.dumps(meta)[:-1] + ',\n"heights":"' + heights + '"};\n')

def ruka():
    out = os.path.join(os.path.dirname(__file__), '..', 'public', 'ruka.js')
    with open(out, 'w') as f:
        f.write('/* Made by tools/terrain.py: real ground at Ruka, Kuusamo, Finland, 1 unit = 1 metre, measured along each trail.\n   Heights are 16-bit centimetres from `mid`, which is centimetres from the start.\n'
            '   Ground: ArcticDEM version 4.1 (CC BY 4.0). DEMs provided by the Polar Geospatial Center under NSF-OPP awards 1043681, 1559691,\n   1542736, 1810976, and 2129685. Trail lines: (c) OpenStreetMap contributors, ODbL. */\n')
        for name, o in RUKA.items(): meta, heights = measure(name, o); f.write('export const ' + name + '=' + json.dumps(meta)[:-1] + ',\n"heights":"' + heights + '"};\n')

if __name__ == '__main__':
    for name in sys.argv[1:] or ['freeway', *TRAILS, 'ruka']:
        {'freeway': freeway, 'ruka': ruka}.get(name, lambda: trail(name))()
