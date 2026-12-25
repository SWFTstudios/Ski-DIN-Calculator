"""Makes the real ground under the game's real runs, one small file each, which the game loads when you pick that run:

    public/land/freeway.js     Freeway, Peak 8, Breckenridge, Colorado
    public/land/payday.js      PayDay, Park City, Utah, from the top of its lift to town
    public/land/dreammaker.js  Dream Maker and the superpipe, Bear Mountain, Killington, Vermont
    public/land/superstar.js   Superstar, Killington, Vermont
    public/land/ruka*.js       every slope at Ruka, Kuusamo, Finland
    public/ruka.js             Ruka's trail map: name, number, colour, length, drop and line of each slope, and the lifts
    public/contours.js         height lines for that map
    public/land/trem*.js       every trail at Tremblant, Quebec
    public/tremblant.js        the same list for Tremblant, and tremblantmap.js its height lines, lifts and links
    public/joins.js            where each trail runs into the next one, all the way to the foot of the mountain
    src/lands.js               the list of ground files the Worker serves

After `ruka` or `tremblant`, run `node tools/features.mjs ruka` or `node tools/features.mjs tremblant` to set out the jumps, rails and powder again.

Ground: USGS 3D Elevation Program, 1 metre lidar models. Public domain.
Ruka: ArcticDEM Mosaics version 4.1, 2 metres, CC BY 4.0. DEMs provided by the Polar Geospatial Center under NSF-OPP awards
1043681, 1559691, 1542736, 1810976, and 2129685. Porter, Claire, et al., 2023, https://doi.org/10.7910/DVN/3VDC4W. Its heights
are above the ellipsoid, about 17 m more than above the sea. Only differences in height are used.
Tremblant: High Resolution Digital Elevation Model Mosaic, 1 metre lidar, Natural Resources Canada, Open Government Licence - Canada.
Its surface model still has the trees in it, so there the open width of each trail is measured too.
Trail lines: (c) OpenStreetMap contributors, ODbL. Tremblant's are in tools/tremblant.json. Freeway is way 127129007; the others came by way of Overture Maps, release 2026-12-16.0.

After `ruka` or `tremblant`, also run `python3 tools/terrain.py joins`, and last `node tools/joins.mjs`, which rides every way down.

    pip install rasterio numpy scipy contourpy
    python3 tools/terrain.py payday      (or several names, or none for all of them; `ruka` makes all of its slopes)

Freeway is nearly straight, so its map is only turned until the trail runs along s. The other trails wind too much for that.
They are measured along the trail instead: s is metres down the middle of it and x is metres square to it. Length, drop and
side slope stay true. Only the turns are drawn gentler than they are, never more than about 20 degrees off straight.
"""
import glob, json, os, sys, tempfile
import numpy as np, rasterio
from rasterio.merge import merge
from rasterio.vrt import WarpedVRT
from scipy.ndimage import gaussian_filter, map_coordinates, median_filter

URL = '/vsicurl/https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/1m/Projects/CO_Central_Western_2016/TIFF/USGS_one_meter_%s_CO_Central_Western_2016.tif'
BOX = (407500, 4369500, 408800, 4371000)  # metres, UTM zone 13N
# The trail as mapped, in the same metres, then on to the foot of the hill where it joins Park Lane.
LINE = np.array([[407820, 4369895], [407836, 4369914], [407928, 4370031], [407989, 4370106], [408031, 4370157], [408040, 4370169], [408097, 4370243], [408133, 4370410], [408167, 4370502], [408200, 4370580], [408230, 4370660]], float)
# The mapped line clips one wall of the upper halfpipe by up to 8 m, so here it follows the floor of the pipe: metres along, metres across.
PIPE = [[0, 0], [60, -14], [125, -32], [150, -35], [180, -41], [210, -43], [245, -44], [290, -47]]
PUBLIC = os.path.join(os.path.dirname(__file__), '..', 'public')
SIGNS = [chr(c) for c in range(35, 127) if chr(c) != '\\']  # 91 characters that need no escaping in a string

def pack(grid):
    """Each height as its difference from what its neighbours suggest: one character when small, else '~' and three. Compresses to a third of plain numbers."""
    z = np.zeros((grid.shape[0] + 1, grid.shape[1] + 1), int); z[1:, 1:] = grid
    out = []
    for d in (z[1:, 1:] - z[:-1, 1:] - z[1:, :-1] + z[:-1, :-1]).ravel().tolist():
        u = d * 2 if d >= 0 else -d * 2 - 1
        out.append(SIGNS[u] if u < 90 else '~' + SIGNS[u // 8100] + SIGNS[u // 90 % 90] + SIGNS[u % 90])
    return ''.join(out)

DRY = False  # joins() measures every trail again without writing it
WAYS = {}    # each trail measured so far: where it goes, and how high it is, every metre

def save(name, note, meta, grid):
    if DRY: return
    os.makedirs(os.path.join(PUBLIC, 'land'), exist_ok=True); out = os.path.join(PUBLIC, 'land', name + '.js')
    open(out, 'w').write('/* Made by tools/terrain.py: ' + note + ' */\nexport default ' + json.dumps(meta, separators=(',', ':'))[:-1] + ',\n"heights":"' + pack(grid) + '"};\n')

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
    grid = np.round((z[::STEP, ::STEP] - top) * 100).astype(int)
    centre = gaussian_filter(c, 16, mode='nearest')[::STEP * 2]
    meta = dict(step=STEP, s0=FROM, x0=RIGHT, rows=grid.shape[0], cols=grid.shape[1], top=round(float(top), 1),
                line=[round(float(n), 1) for n in centre], lineStep=STEP * 2)
    save('freeway', 'real ground, 1 unit = 1 metre. Heights are centimetres from the start.\n   Ground: USGS 3D Elevation Program (public domain). Trail line: (c) OpenStreetMap contributors, ODbL.', meta, grid)
    print(grid.shape, 'start at', top, 'm; drop to the finish', round(top - float(end[int(790 - FROM), 0]), 1), 'm')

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
# These four have been tuned by hand. The rest take their line from SLOPES below.
RUKA = {
    # Slope 4, then the flat run-out beside the Talvijarvi lift.
    'rukafis': dict(tiles=ARCTIC, zone=32635, blur=(8, 5), top=6, finish=640, floor=[[0, 0], [380, 0], [430, -3], [640, 0]], line=[
        [596993, 7340080], [596966, 7340150], [596938, 7340183], [596902, 7340213], [596872, 7340231], [596843, 7340245], [596792, 7340265], [596749, 7340279], [596667, 7340300], [596647, 7340308],
        [596635, 7340318], [596610, 7340349], [596597, 7340372], [596583, 7340407], [596579, 7340424], [596576, 7340456], [596574, 7340511], [596565, 7340536], [596550, 7340556], [596499, 7340612]]),
    # Slope 24, top to bottom beside the Vuosseli Express.
    'rukavuosseli': dict(tiles=ARCTIC, zone=32635, blur=(8, 5), top=6, finish=950, floor=[[0, 0], [950, 0]], line=[
        [597035, 7340002], [597056, 7340016], [597096, 7340044], [597150, 7340073], [597225, 7340111], [597283, 7340141], [597348, 7340177], [597384, 7340196], [597473, 7340235], [597498, 7340244],
        [597537, 7340258], [597633, 7340300], [597742, 7340355], [597813, 7340395], [597861, 7340415]]),
    # Slope 14, Ruka Park Iso Linja, from the top of the Saarua Express.
    'rukapark': dict(tiles=ARCTIC, zone=32635, blur=(8, 5), top=4, finish=618, floor=[[0, 0], [618, 0]], line=[
        [597103, 7340427], [597118, 7340399], [597145, 7340379], [597176, 7340370], [597216, 7340380], [597237, 7340390], [597253, 7340402], [597283, 7340434], [597328, 7340510], [597353, 7340553],
        [597401, 7340624], [597460, 7340682], [597513, 7340727], [597524, 7340739]]),
    # Slope 27, the longest run at Ruka.
    'rukalong': dict(tiles=ARCTIC, zone=32635, blur=(8, 5), top=6, finish=1180, floor=[[0, 0], [1180, 0]], line=[
        [597035, 7340002], [597065, 7339971], [597104, 7339950], [597136, 7339939], [597182, 7339928], [597239, 7339921], [597289, 7339921], [597340, 7339926], [597364, 7339932], [597400, 7339951],
        [597425, 7339962], [597455, 7339971], [597517, 7339984], [597573, 7339990], [597635, 7340001], [597674, 7340010], [597701, 7340016], [597735, 7340029], [597772, 7340052], [597795, 7340072],
        [597843, 7340125], [597883, 7340179], [597953, 7340238], [597977, 7340274], [597983, 7340304], [597983, 7340331], [597970, 7340353], [597932, 7340382]]),
}
# Every slope on the map: number, name, colour, and its line as metres east of 596000 and north of 7339000.
# Colours are the map's: green, blue, red, black, free (never groomed) and park.
SLOPES = {
    'ruka1': ('1', 'Eturinne Ykkönen', 'red', '994,1080 984,1081 969,1080 953,1076 933,1070 902,1066 880,1067 858,1069 829,1077 815,1083 801,1090 772,1115 735,1154 726,1163 714,1180 703,1197 695,1218 692,1230 687,1237 681,1241 672,1245 664,1248 654,1249 642,1250 636,1250 631,1251 625,1254 620,1256 613,1261 606,1268 601,1274 598,1282 596,1288 593,1307'),
    'ruka2': ('2', 'Eturinne Kakkonen', 'red', '972,1012 950,1014 926,1017 887,1021 823,1028 805,1032 793,1037 785,1042 777,1048 748,1075 738,1082 729,1086 708,1093 684,1100 646,1114 634,1122 625,1129 617,1137 595,1171 577,1188 572,1193 574,1200'),
    'ruka3': ('3', 'Freestyle moguls', 'black', '926,1017 867,975 860,972 851,972 839,974 651,1004'),
    'rukafis': ('4', 'FIS slope', 'black', '994,1080 967,1151 939,1184 902,1213 900,1216 873,1232 844,1245 793,1266 750,1280 668,1300 657,1305 648,1309 641,1314 635,1318 627,1327 611,1349 597,1372 589,1391 584,1408 579,1425 577,1457 575,1512 573,1522 566,1536 559,1546 551,1557 499,1612'),
    'ruka4b': ('4b', 'Lumihauta', 'red', '994,1080 967,1151 939,1184 902,1213 893,1208 887,1201 883,1193 881,1185 879,1155 877,1145 874,1139 868,1132 859,1126 849,1121 838,1118 821,1114 802,1111 792,1111 782,1113 772,1115 735,1154 726,1163 714,1180 703,1197 695,1218 692,1230 687,1237 681,1241 672,1245 664,1248 654,1249 642,1250 636,1250 631,1251 625,1254 620,1256 613,1261 606,1268 601,1274 598,1282 596,1288 593,1307'),
    'ruka5': ('5', 'Kuru', 'blue', '1150,1418 1149,1424 1145,1430 1140,1433 1136,1434 1123,1433 1104,1430 1095,1429 1078,1425 1065,1420 929,1368 878,1351 775,1316 762,1310 752,1304 741,1296 718,1273 710,1266 705,1263 697,1260 654,1249 592,1242 582,1242 574,1241 535,1234 527,1234 518,1236'),
    'rukalake': ('', 'Talvijärvi', 'blue', '571,1293 583,1306 590,1316 591,1322 586,1333 557,1374 549,1388 544,1400 536,1443 531,1455 526,1466 522,1475 514,1484 500,1495 485,1505 464,1520 453,1529 437,1546 420,1567 367,1633 349,1657 342,1664 335,1669 329,1673 321,1676 315,1677 310,1676 304,1674'),
    'ruka7': ('7', 'Easy way to the village', 'blue', '1015,1042 1024,1045 1039,1049 1043,1051 1046,1055 1049,1060 1050,1066 1049,1091 1048,1098 1046,1105 1042,1119 1036,1133 1035,1141 1036,1149 1038,1158 1039,1166 1038,1171 1036,1175 1031,1181 1022,1190 1021,1193 1020,1196 1022,1201 1027,1202 1031,1202 1047,1196 1069,1190 1092,1184 1099,1183 1105,1183 1113,1184 1115,1185 1118,1190 1118,1195 1115,1205 1107,1222 1101,1231 1070,1268 1011,1324 977,1354 971,1360 966,1362 962,1364 950,1367 940,1368 929,1368 878,1351 775,1316 762,1310 752,1304 741,1296 718,1273 710,1266 705,1263 697,1260 654,1249 592,1242 582,1242 574,1241 535,1234 527,1234 518,1236'),
    'ruka8': ('8', 'Kelo', 'black', '1033,936 1025,927 1008,906 998,881 984,835 983,823 981,811 978,791 972,762 967,747 959,736 950,731 934,729 919,729 901,730 837,727 756,720 735,720 716,722 697,726 681,733 671,741 657,754 649,762'),
    'ruka8b': ('8b', 'Masto to Kelo', 'black', '1130,517 1126,518 1113,521 1102,525 1091,532 1077,543 1061,557 1050,569 1045,577 1040,584 1028,609 1022,615 1016,619 1005,623 988,627 959,630 937,636 919,643 895,657 873,677 857,698 850,713 837,727 756,720 735,720 716,722 697,726 681,733 671,741 657,754 649,762'),
    'ruka9': ('9', 'Kelo ungroomed', 'free', '972,1012 935,997 912,984 880,958 848,931 818,894 804,865 797,852 791,846 785,845 776,848 766,854 748,854 725,853 718,852 710,848 701,842 694,836 687,824 683,812 677,781 672,770 665,759 657,754'),
    'ruka10': ('10', 'Pessari', 'red', '924,1674 922,1706 921,1712 926,1746 924,1796 930,1853 938,1893 957,1942 973,1980 985,2029 994,2060 1008,2096 1047,2156 1072,2217 1079,2265 1092,2314 1106,2334 1117,2340 1124,2336'),
    'ruka11a': ('11a', 'Pessarin jyrkkä', 'black', '924,1674 952,1700 993,1744 1041,1798 1075,1850 1107,1908 1115,1919 1134,1945 1169,1983 1199,2021 1213,2061 1217,2095 1212,2175 1200,2242 1191,2278 1178,2313 1166,2325 1150,2333 1124,2336'),
    'ruka11b': ('11b', 'Pessari to Saarua', 'black', '924,1674 952,1700 993,1744 1041,1798 1075,1850 1107,1908 1128,1907 1150,1904 1173,1897 1230,1873 1272,1866 1314,1861 1359,1859 1371,1862 1396,1863 1416,1859'),
    'ruka12': ('12', 'Saarua west', 'red', '943,1648 952,1642 961,1639 970,1638 1043,1643 1088,1651 1174,1680 1222,1700 1270,1724 1319,1756 1369,1793 1408,1812 1436,1823 1443,1828'),
    'ruka13': ('13', 'Saarua', 'red', '1101,1446 1098,1450 1098,1464 1097,1470 1096,1480 1094,1490 1082,1528 1081,1537 1082,1546 1083,1557 1087,1565 1094,1573 1102,1577 1170,1597 1203,1609 1234,1623 1289,1651 1344,1687 1404,1737 1437,1769 1450,1788 1456,1795 1466,1801 1476,1804 1484,1805'),
    'rukapark': ('14', 'Ruka Park', 'park', '1176,1370 1187,1372 1217,1380 1237,1391 1253,1402 1284,1434 1328,1511 1353,1554 1402,1624 1460,1683 1514,1727 1525,1740 1531,1754 1532,1764 1530,1774'),
    'ruka15': ('15', 'Ruka Park small line', 'park', '1239,1349 1260,1349 1274,1349 1291,1356 1309,1368 1330,1400 1346,1446 1368,1520 1391,1556 1449,1616 1486,1636 1523,1653 1542,1668 1554,1690 1558,1720'),
    'ruka16': ('16', 'The way to Saarua', 'blue', '1123,1433 1119,1431 1116,1428 1114,1423 1114,1412 1116,1406 1119,1399 1135,1385 1176,1370 1239,1349 1296,1334 1359,1323 1392,1321 1421,1323 1466,1339 1475,1344 1485,1351 1532,1435 1571,1520 1580,1547 1583,1596 1571,1657 1558,1720 1544,1755 1530,1774 1525,1780 1520,1784 1513,1786 1508,1786 1502,1784'),
    'ruka18': ('18', 'Gondolirinne', 'blue', '1571,1520 1587,1537 1609,1546 1640,1552 1668,1561 1701,1575 1729,1599 1747,1609 1770,1616 1787,1618'),
    'ruka20': ('20', 'Perherinne', 'green', '1598,1436 1614,1437 1628,1444 1648,1462 1675,1480 1696,1493 1713,1511 1727,1526 1744,1538 1773,1548 1793,1549'),
    'ruka21': ('21', 'Mini Ruka', 'green', '1584,1404 1599,1401 1616,1406 1651,1422 1698,1443 1747,1462 1788,1480 1828,1500'),
    'ruka23': ('23', 'Ruka Park Junior', 'park', '1513,1277 1540,1286 1575,1303 1623,1332 1682,1362 1735,1387 1786,1414 1829,1443 1858,1462'),
    'rukavuosseli': ('24', 'Vuosseli', 'red', '1035,1003 1056,1016 1097,1044 1151,1074 1226,1112 1284,1141 1348,1177 1385,1196 1474,1236 1498,1245 1537,1259 1633,1301 1742,1356 1814,1396 1862,1415 1884,1421 1896,1422 1906,1421 1914,1417'),
    'rukafree': ('', 'Vuosseli FreeRide', 'free', '1050,1046 1056,1058 1061,1076 1067,1089 1077,1103 1091,1118 1110,1133 1135,1147 1172,1163 1219,1180 1268,1188 1312,1193 1367,1195 1385,1196 1474,1236 1498,1245 1537,1259 1633,1301 1742,1356 1814,1396 1862,1415 1884,1421 1896,1422 1906,1421 1914,1417'),
    'ruka25': ('25', 'Vuosseli blue', 'blue', '1035,1003 1126,1009 1167,1014 1225,1014 1294,1019 1336,1029 1376,1049 1439,1096 1494,1140 1548,1175 1597,1203 1612,1211 1631,1222 1694,1259 1755,1290 1812,1311 1886,1335 1909,1346 1923,1358 1930,1369 1932,1383 1923,1400'),
    'ruka26': ('26', 'Rudolf', 'blue', '1518,984 1529,993 1538,1002 1545,1014 1560,1034 1574,1043 1584,1047 1592,1047 1605,1040 1616,1036 1630,1036 1673,1045 1693,1053 1703,1062 1715,1076 1721,1093 1726,1117 1736,1133 1751,1143 1764,1147 1779,1148 1789,1147 1799,1148 1807,1158 1811,1169 1825,1192 1846,1217 1859,1229 1874,1235 1894,1239 1908,1241 1922,1239 1940,1239 1955,1241'),
    'rukalong': ('27', 'Ahonlaita', 'blue', '1035,1003 1065,971 1104,950 1137,940 1183,928 1239,921 1290,922 1341,926 1364,933 1385,941 1401,951 1425,962 1456,971 1518,984 1573,990 1635,1001 1674,1010 1701,1016 1736,1030 1773,1052 1796,1073 1843,1125 1883,1179 1953,1238 1955,1241 1978,1275 1983,1305 1984,1331 1975,1345 1971,1353 1932,1383'),
    'ruka30': ('30', 'Mastonkierros', 'blue', '1183,928 1223,913 1246,899 1278,871 1316,832 1326,823 1338,814 1345,810 1351,807 1360,804 1367,804 1377,805 1385,806 1404,809 1421,814 1430,817 1439,821 1499,859 1549,889 1573,906 1599,925 1621,944 1632,957 1648,980 1660,991 1670,999 1684,1007 1701,1016'),
    'ruka31': ('31', 'Välirinne I', 'blue', '1475,823 1478,828 1484,833 1491,838 1498,841 1511,845 1528,849 1544,853 1560,854 1579,855 1600,853 1628,850 1705,839 1713,838 1747,833 1765,829 1781,823 1827,800 1880,780 1886,776 1890,772 1894,767 1895,760 1892,741'),
    'ruka32': ('32', 'Välirinne II', 'blue', '1475,823 1477,812 1479,807 1482,803 1489,797 1498,792 1563,767 1594,756 1631,748 1740,726 1782,714 1806,706 1820,704 1832,703 1843,703 1855,705 1864,707 1870,710 1877,715 1886,723 1892,741'),
    'ruka33': ('33', 'Masto II', 'red', '1188,469 1192,462 1194,459 1199,455 1204,452 1216,449 1226,447 1238,448 1247,448 1259,451 1281,458 1358,495 1367,499 1436,531 1467,543 1506,562 1534,570 1564,574 1588,577 1622,579 1649,578 1666,577 1688,573 1749,563 1796,557 1837,555 1847,555 1861,552 1871,549 1877,545 1882,541 1887,535 1890,528 1891,521'),
    'ruka34': ('34', 'Masto Fun Slope', 'park', '1358,495 1373,498 1390,498 1412,496 1436,493 1468,487 1478,486 1486,487 1510,498 1514,500 1524,499 1529,499 1535,501 1547,509 1557,513 1564,515 1571,515 1585,511 1600,509 1610,510 1622,515 1642,529 1655,533 1663,533 1686,533 1706,535 1729,541 1749,546 1791,552 1837,555'),
    'ruka35': ('35', 'Masto I', 'red', '1204,452 1227,441 1236,435 1243,429 1268,409 1275,405 1283,402 1310,395 1357,386 1403,381 1442,379 1495,383 1589,398 1651,411 1682,415 1723,420 1778,426 1810,433 1843,444 1862,459 1879,479 1881,485 1890,508'),
    'ruka36': ('36', 'The way from Masto', 'blue', '1187,476 1188,493 1187,498 1184,502 1181,505 1177,508 1172,510 1156,513 1130,517 1126,518 1113,521 1102,525 1091,532 1077,543 1061,557 1050,569 1047,582 1047,594 1048,604 1050,614 1053,625 1058,637 1067,648 1079,659 1091,668 1121,688 1160,711 1194,731 1230,751 1248,762 1264,769 1354,800 1377,805'),
    'ruka37': ('37', 'Tykkylaakso', 'blue', '1187,476 1188,469 1193,454 1196,441 1196,426 1191,396 1191,390 1193,383 1196,377 1199,371 1204,365 1211,360 1220,355 1230,352 1240,350 1271,345 1308,337 1340,330 1375,320 1420,306 1507,282 1549,265 1579,253 1609,246 1637,243 1666,247 1704,250 1734,262 1756,279 1780,296 1825,346 1855,373 1865,389 1867,396 1878,437 1878,444 1881,485'),
    'ruka38': ('38', 'The way to Masto', 'blue', '1035,1003 1059,967 1064,961 1077,938 1081,928 1082,922 1083,915 1074,892 1067,872 1069,851 1074,835 1085,818 1099,801 1128,777 1170,749 1194,731 1237,707 1259,695 1288,679 1333,658 1389,634 1432,613 1457,603 1486,596 1541,588 1622,579'),
    'ruka39': ('39', 'Mastonaitio', 'green', '1890,215 1895,219 1900,226 1901,235 1899,247 1895,261 1893,284 1892,319 1890,353 1886,376 1884,383 1881,395 1879,420 1878,444'),
}
LIFTS = [["Village-2-Valley Maisemagondoli", "gondola", 517, 1235, 1781, 1603], ["Pessari", "t-bar", 1123, 2335, 919, 1658], ["Kelo", "t-bar", 648, 761, 1033, 935], ["Village Express", "chair_lift", 592, 1194, 993, 1058], ["", "t-bar", 625, 1663, 845, 1576], ["Talvijärvi", "t-bar", 304, 1674, 581, 1278], ["", "t-bar", 644, 1905, 768, 1833], ["Masto I", "t-bar", 1851, 503, 1218, 410], ["Masto Express", "chair_lift", 1861, 519, 1199, 477], ["Saarua III", "chair_lift", 1413, 1849, 943, 1647], ["Saarua Express", "chair_lift", 1487, 1771, 1121, 1452], ["Saarua Ankkuri", "t-bar", 1492, 1767, 1087, 1413], ["Vuosseli Express", "chair_lift", 1895, 1387, 1017, 982], ["Kulmahissi", "t-bar", 1967, 1341, 954, 943], ["Vuosseli Ankkuri", "t-bar", 1861, 1477, 1485, 1278]]
START = {'rukalake': 34, 'tremsensationhaut': 46}  # metres down the line where a dip beside the start would hold a rider
SIDE, AFTER, BEND = 104, 270, .36  # metres mapped either side and past the finish, and the steepest sideways slope the drawn trail may take

def along(line, floor, round_=0):
    """The middle of the trail every metre, smooth enough to ski, with its heading. Runs on straight past both ends."""
    out = 600
    p = np.vstack((line[0] + (line[0] - line[2]) / np.linalg.norm(line[0] - line[2]) * out, line, line[-1] + (line[-1] - line[-2]) / np.linalg.norm(line[-1] - line[-2]) * out))
    def even(q):
        d = np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))]; s = np.arange(0, d[-1]); return np.column_stack([np.interp(s, d, q[:, i]) for i in (0, 1)])
    def turn(q): t = np.gradient(q, axis=0); return t / np.hypot(*t.T)[:, None]
    q = even(gaussian_filter(even(p), (24, 0), mode='nearest'))
    # A trail as wide as this one cannot turn tighter than its own half width, so ease only the corners that do.
    for _ in range(400 if round_ else 0):
        t = turn(q); tight = np.abs(np.gradient(np.unwrap(np.arctan2(t[:, 1], t[:, 0])))) > 1 / round_
        if not tight.any(): break
        k = np.clip(gaussian_filter(tight.astype(float), 8) * 3, 0, 1)[:, None]; q = even(q + (gaussian_filter(q, (7, 0), mode='nearest') - q) * k)
    zero = int(np.argmin(np.hypot(*(q - line[0]).T))); s = np.arange(len(q)) - zero; t = turn(q)
    shift = gaussian_filter(np.interp(s, *np.array(floor, float).T), 14)
    q = even(q + np.column_stack((-t[:, 1], t[:, 0])) * shift[:, None])
    zero = int(np.argmin(np.hypot(*(q - line[0]).T))); return q, turn(q), zero

def survey(o, at):
    E, N = at[..., 0], at[..., 1]; box = (np.floor(E.min()) - 5, np.floor(N.min()) - 5, np.ceil(E.max()) + 5, np.ceil(N.max()) + 5)
    src = [rasterio.open(u) for u in o['tiles']]
    if 'zone' in o: src = [WarpedVRT(d, crs=o['zone'], resampling=rasterio.enums.Resampling.bilinear) for d in src]
    dem, _ = merge(src, bounds=box, res=o.get('res', 1)); dem = dem[0].astype(float); assert dem.min() > 0, 'a hole in the survey'
    return map_coordinates(dem, [box[3] - .5 - N, E - box[0] - .5], order=1, mode='nearest')

def glide(y, least):
    """The nearest profile that always falls by at least `least`, as a groomer leaves a trail: humps shaved, dips filled, the ends where they were."""
    runs = []
    for v in y + least * np.arange(len(y)):
        runs.append([v, 1])
        while len(runs) > 1 and runs[-2][0] < runs[-1][0]: b, m = runs.pop(); a, k = runs[-1]; runs[-1] = [(a * k + b * m) / (k + m), k + m]
    return np.concatenate([np.full(k, v) for v, k in runs]) - least * np.arange(len(y))

def measure(name, o):
    q, t, zero = along(np.array(o['line'], float), o['floor'], o.get('round', 0)); zero += o['top']; end = o['finish']
    if 'round' in o:  # start where the ground first tips downhill, and stop before a bank at the bottom
        zero -= o['top']; end = int(np.argmin(np.hypot(*(q - o['line'][-1]).T)) - zero - 4)
        h = gaussian_filter(survey(o, q[zero:zero + end + 1]), 4); o['top'] = next((i for i in range(START.get(name, 6), min(90, end // 2)) if h[i] - h[i + 14] > 1.1), 6)
        low = max(0, end - 110) + int(h[max(0, end - 110):].argmin()); end = low if h[end] - h[low] > 1 else end
        zero += o['top']; o['finish'] = end = (end - o['top']) // 4 * 4
    s, x = np.arange(FROM, end + AFTER + 1), np.arange(-SIDE, SIDE + 1.); p, d = q[s + zero], t[s + zero]
    z = gaussian_filter(survey(o, np.dstack((p[:, :1] - d[:, 1:] * x, p[:, 1:] + d[:, :1] * x))), o.get('blur', (5, 3)))
    if 'glide' in o:
        mid = gaussian_filter(z[-FROM:end - FROM + 1, SIDE - 5:SIDE + 6].mean(1), 3); move = np.zeros(len(s)); move[-FROM:end - FROM + 1] = glide(mid, o['glide']) - mid
        move[end - FROM + 1:] = move[end - FROM]; move[:-FROM] = move[-FROM]; move = gaussian_filter(move, 5); z += move[:, None]
        # Where a trail is nearly flat, the groomer cuts it level from side to side, or everyone would slide off into the trees.
        slow = 1 - np.clip((-np.gradient(gaussian_filter(z[:, SIDE], 8)) - .08) / .1, 0, 1); r = 7; tilt = gaussian_filter((z[:, SIDE - r:SIDE + r + 1] * np.arange(-r, r + 1)).sum(1) / (np.arange(-r, r + 1) ** 2).sum(), 4)
        z -= (slow * tilt)[:, None] * x * (1 - np.clip((np.abs(x) - r - 1) / 14, 0, 1))
        if np.abs(move).max() > 1.5: print(name, 'groomed by up to', round(float(np.abs(move).max()), 1), 'm at', int(s[np.abs(move).argmax()]))
    if 'calm' in o:  # out in the forest the ground is only scenery: without its small bumps the file is a third the size
        k = np.clip((np.abs(x) - o['calm']) / 16, 0, 1); k = k * k * (3 - 2 * k); z = z * (1 - k) + gaussian_filter(z, (14, 12)) * k
    k = np.clip((s - end + 8) / 60, 0, 1); k = (k * k * (3 - 2 * k))[:, None]
    z = z * (1 - k) + (z[end + 20 - FROM, SIDE] - .004 * (s - end - 20))[:, None] * k
    # Heights are counted from halfway down, not from the start, which keeps the first numbers small.
    top = z[-FROM, SIDE]; cm = np.round((z[::STEP, ::STEP] - top) * 100); mid = int((cm.max() + cm.min()) / 2)
    grid = (cm - mid).astype(int)
    way = np.unwrap(np.arctan2(d[:, 1], d[:, 0])); ride = (s >= 0) & (s <= end); middle = (way[ride].max() + way[ride].min()) / 2
    line = np.cumsum(BEND * np.tanh((way - middle) / BEND)); line = gaussian_filter(line - line[-FROM], 6, mode='nearest')
    WAYS[name] = (p[-FROM:end - FROM + 1], z[-FROM:end - FROM + 1, SIDE])
    meta = dict(step=STEP, s0=FROM, x0=-SIDE, rows=grid.shape[0], cols=grid.shape[1], top=round(float(top), 1), mid=mid, along=True, line=[round(float(n), 1) for n in line[::STEP * 2]], lineStep=STEP * 2)
    tight = 1 / np.abs(np.gradient(way[ride])).max()
    print(name, end, 'm long; from', o['top'], 'm down the line; start at', round(float(top), 1), 'm; drop', round(float(top - z[end - FROM, SIDE]), 1), 'm; turns through', round(float(np.degrees(np.ptp(way[ride])))), 'degrees; tightest radius', round(float(tight)), 'm')
    return meta, grid

def trail(name):
    o = TRAILS[name]; meta, grid = measure(name, o)
    save(name, 'real ground at ' + o['place'] + ', 1 unit = 1 metre, measured along the trail.\n   Heights are centimetres from `mid`, which is centimetres from the start.\n'
        '   Ground: USGS 3D Elevation Program (public domain). Trail line: (c) OpenStreetMap contributors, ODbL.', meta, grid)

def thin(p, near=5):
    """The same line with fewer points, none of them more than `near` metres off."""
    if len(p) < 3: return p
    a, d = p[0], p[-1] - p[0]; off = np.abs(d[0] * (p[:, 1] - a[1]) - d[1] * (p[:, 0] - a[0])) / max(1e-9, np.hypot(*d)); i = int(off.argmax())
    return np.array([p[0], p[-1]]) if off[i] < near else np.vstack((thin(p[:i + 1], near)[:-1], thin(p[i:], near)))

def ruka_trail(name, mapped):
    line = np.array([q.split(',') for q in mapped.split()], float) + (596000, 7339000)
    return line, RUKA.get(name) or dict(tiles=ARCTIC, zone=32635, blur=(8, 5), top=6, finish=0, floor=[[0, 0], [1, 0]], round=24, line=line)

def ruka():
    trails = []
    for name, (no, title, level, mapped) in SLOPES.items():
        line, o = ruka_trail(name, mapped)
        meta, grid = measure(name, o)
        meta['fall'] = round(-float(grid[(o['finish'] - FROM) // STEP, SIDE // STEP] + meta['mid']) / 100)
        save(name, 'real ground at Ruka, Kuusamo, Finland, 1 unit = 1 metre, measured along the trail.\n   Heights are centimetres from `mid`, which is centimetres from the start.\n'
            '   Ground: ArcticDEM version 4.1 (CC BY 4.0). DEMs provided by the Polar Geospatial Center under NSF-OPP awards 1043681, 1559691,\n   1542736, 1810976, and 2129685. Trail line: (c) OpenStreetMap contributors, ODbL.', meta, grid)
        # Heights in this survey are 18 m more than on the resort's signs, which say 492 m at the summit.
        trails.append([name, no, title, level, o['finish'], meta['fall'], round(meta['top'] - 18), ' '.join('%d,%d' % (e - 596000, 7341400 - n) for e, n in thin(line))])
    with open(os.path.join(PUBLIC, 'ruka.js'), 'w') as f:
        f.write('/* Made by tools/terrain.py: the trail map of Ruka, Kuusamo, Finland. Lines: (c) OpenStreetMap contributors, ODbL.\n'
            '   Each slope: run, number, name, colour, metres long, metres down, metres above the sea at the top, and its line in metres right and down. */\n'
            'export const SLOPES=[\n' + ',\n'.join(json.dumps(t, ensure_ascii=False, separators=(',', ':')) for t in trails) + '\n];\n'
            '// Lifts: name, kind, then both ends.\nexport const LIFTS=' + json.dumps([[n, k, a, 2400 - b, c, 2400 - d] for n, k, a, b, c, d in LIFTS], ensure_ascii=False, separators=(',', ':')) + ';\n')

HRDEM = '/vsicurl/https://canelevation-dem.s3.ca-central-1.amazonaws.com/hrdem-mosaic-1m/9_2-mosaic-1m-%s.tif'
AREA = (531300, 5115900, 537200, 5120700)  # metres, UTM zone 18N

def canada(kind):
    """One copy of the whole mountain on this computer: `dtm` is bare ground, `dsm` has the trees on it."""
    out = os.path.join(tempfile.gettempdir(), 'tremblant-' + kind + '.tif')
    if not os.path.exists(out):
        with WarpedVRT(rasterio.open(HRDEM % kind), crs=32618, resampling=rasterio.enums.Resampling.bilinear) as v:
            w, h = AREA[2] - AREA[0], AREA[3] - AREA[1]; z = v.read(1, window=rasterio.windows.from_bounds(*AREA, transform=v.transform), out_shape=(h, w)); assert z.min() > 0
            with rasterio.open(out, 'w', driver='GTiff', width=w, height=h, count=1, dtype='float32', crs=32618, transform=rasterio.transform.from_bounds(*AREA, w, h), compress='deflate') as f: f.write(z, 1)
    return out

def clearing(line, tall):
    """How far the open snow reaches to the left and right of the mapped line, every metre: out to where the trees begin."""
    q, t, zero = along(line, [[0, 0], [1, 0]], 24); long = int(np.argmin(np.hypot(*(q - line[-1]).T))) - zero
    p, d = q[zero:zero + long + 1], t[zero:zero + long + 1]; x = np.arange(-45, 46.)
    trees = gaussian_filter((survey(tall, np.dstack((p[:, :1] - d[:, 1:] * x, p[:, 1:] + d[:, :1] * x))) > 3.5).astype(float), (3, 1)) > .5
    left, right = [], []
    for row in trees:
        near = np.abs(x[~row]); mid = 45 if not len(near) else int(np.flatnonzero(~row)[near.argmin()])  # the line may be drawn a little into the trees
        if len(near) and near.min() > 12: mid = 45
        a = mid
        while a < 90 and not row[a + 1]: a += 1
        b = mid
        while b > 0 and not row[b - 1]: b -= 1
        left.append(x[a]); right.append(x[b])
    ease = lambda v: gaussian_filter(median_filter(np.array(v, float), min(61, len(v) // 2 * 2 - 1), mode='nearest'), 14, mode='nearest')
    return ease(left), ease(right)

def tremble(job):
    """One trail at Tremblant. Returns its line in the list."""
    (name, no, title, level, side, kind, mapped), box, ground, tall = job
    line = np.array([q.split(',') for q in mapped.split()], float) + box
    if len(line) < 3: line = np.linspace(line[0], line[-1], 4)
    left, right = clearing(line, dict(tiles=[tall])); n = len(left)
    # Two trails side by side can look like one very wide one. Move the middle of the run at most 10 m to sit in the open snow.
    floor = np.clip((np.minimum(left, 30) + np.maximum(right, -30)) / 2, -10, 10) if kind != 'glade' else np.zeros(n)
    half = np.minimum(left - floor, floor - right); wide = np.full(n, 15.) if kind == 'glade' else np.clip(half * 2, 14, 56)
    o = dict(tiles=[ground], top=6, finish=0, floor=[[i, float(floor[i])] for i in range(0, n, 6)], blur=(12, 3) if name == 'tremdynamite' else (5, 3), round=24, line=line, glide=.055, calm=float(np.percentile(wide, 90)) / 2 + 6); meta, grid = measure(name, o); end = o['finish']
    meta['fall'] = round(-float(grid[(end - FROM) // STEP, SIDE // STEP] + meta['mid']) / 100)
    at = lambda s: float(wide[min(n - 1, max(0, int(s + o['top'])))])
    pts = np.array([[s, at(s)] for s in np.linspace(0, end, max(3, end // 40 + 1))])
    meta['width'] = np.round(thin(pts, 2)).astype(int).tolist() + [[end + 90, 62]]
    save(name, 'real ground at Tremblant, Quebec, Canada, 1 unit = 1 metre, measured along the trail.\n   Heights are centimetres from `mid`, which is centimetres from the start. `width` is the open snow between the trees.\n'
        '   Ground: HRDEM Mosaic, Natural Resources Canada, Open Government Licence - Canada. Trail line: (c) OpenStreetMap contributors, ODbL.', meta, grid)
    return [name, no, title, level, end, meta['fall'], round(meta['top']), ' '.join('%d,%d' % (e - box[0], AREA[3] - n) for e, n in thin(line)), side, kind, round(float(np.median(wide)))]

def tremble_way(job):
    global DRY; DRY = True; tremble(job); return job[0][0], WAYS[job[0][0]]

def mountain():
    """What Tremblant's trails are measured from."""
    book = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tremblant.json'))); box = book['from']
    ground = [canada('dtm')]; tall = os.path.join(tempfile.gettempdir(), 'tremblant-trees.tif')
    with rasterio.open(ground[0]) as g, rasterio.open(canada('dsm')) as d, rasterio.open(tall, 'w', **g.profile) as f: f.write(np.maximum(d.read(1) - g.read(1), 0) + 1, 1)  # one metre up, since the survey treats 0 as a hole
    return book, box, ground, tall

def tremblant():
    from multiprocessing import Pool
    book, box, ground, tall = mountain()
    down = lambda e, n: '%d,%d' % (e - box[0], AREA[3] - n)
    with Pool() as pool: trails = pool.map(tremble, [(t, box, ground[0], tall) for t in book['trails']], 1)
    with open(os.path.join(PUBLIC, 'tremblant.js'), 'w') as f:
        f.write('/* Made by tools/terrain.py: the trails of Tremblant, Quebec, Canada. Lines: (c) OpenStreetMap contributors, ODbL.\n'
            '   Each trail: run, number, name, colour, metres long, metres down, metres above the sea at the top, its line in metres right and down,\n   side of the mountain, kind (glade, mogul, park, or top for several trails in a row) and usual width in metres. */\n'
            'export const TRAILS=[\n' + ',\n'.join(json.dumps(t, ensure_ascii=False, separators=(',', ':')) for t in trails) + '\n];\n')
    lines = heights(dict(tiles=ground), np.arange(AREA[0] + 40, AREA[2] - 40, 16.), np.arange(AREA[3] - 40, AREA[1] + 40, -16.), 40, (box[0], AREA[3]), 12, 0)
    links = [' '.join(down(*(np.array(q.split(','), float) + box)) for q in l.split()) for l in book['links']]; tip = AREA[3] - box[1]
    with open(os.path.join(PUBLIC, 'tremblantmap.js'), 'w') as f:
        f.write('/* Made by tools/terrain.py: the rest of the trail map of Tremblant. Ground: HRDEM Mosaic, Natural Resources Canada, Open Government Licence - Canada.\n   Lifts and links: (c) OpenStreetMap contributors, ODbL. */\n'
            '// Height lines every 40 metres, as [metres above the sea, path].\nexport const CONTOURS=' + json.dumps(lines, separators=(',', ':')) + ';\n// Short ways between trails.\nexport const LINKS=' + json.dumps(links, separators=(',', ':'))
            + ';\n// Lifts: name, kind, then both ends.\nexport const LIFTS=' + json.dumps([[n, k, a, tip - b, c, tip - d] for n, k, a, b, c, d in book['lifts']], ensure_ascii=False, separators=(',', ':')) + ';\n')

def heights(o, e, n, step, corner, near, sea):
    """Height lines as [metres above the sea, path], in metres right and down from `corner`."""
    from contourpy import contour_generator
    z = gaussian_filter(survey(o, np.dstack(np.meshgrid(e, n))), 3) - sea; g = contour_generator(e, n, z); out = []
    for level in range(int(z.min() // step + 1) * step, int(z.max()) + 1, step):
        for p in g.lines(level):
            if len(p) < 30: continue
            shut = np.hypot(*(p[0] - p[-1])) < 1; q = np.round(thin(p[:-1] if shut else p, near)).astype(int) - corner
            out.append([level, 'M%d %dl' % (q[0][0], -q[0][1]) + ' '.join('%d %d' % (a, -b) for a, b in np.diff(q, axis=0)) + ('z' if shut else '')])
    return out

def contours():
    """Height lines every 20 metres for the trail map, from the same survey."""
    out = heights(dict(tiles=ARCTIC, zone=32635), np.arange(596240, 598041, 8.), np.arange(7341460, 7339139, -8.), 20, (596000, 7341400), 6, 18)
    with open(os.path.join(PUBLIC, 'contours.js'), 'w') as f:
        f.write('/* Made by tools/terrain.py: height lines at Ruka every 20 metres, as [metres above the sea, path]. Ground: ArcticDEM version 4.1 (CC BY 4.0), Polar Geospatial Center. */\nexport default ' + json.dumps(out, separators=(',', ':')) + ';\n')

# Where the map leaves out the last flat or open stretch between two trails: the trail that goes on from there.
ONWARD = {'ruka2': 'rukalake', 'ruka5': 'rukalake', 'ruka7': 'rukalake', 'tremmarieclaudeassel': 'tremlowellthomas', 'trembanzai': 'tremlowellthomas', 'tremtunnel': 'tremlowellthomas'}
# Voyageur is the walk through Tremblant's village, below the lifts. The foot of the mountain is where it starts.
VILLAGE = ['tremvoyageur']

def joins():
    """No trail ends half way down. From the end of each, the nearest trail that goes on down, and how many metres down it you come in."""
    global DRY; DRY = True
    from multiprocessing import Pool
    for name, (_, _, _, mapped) in SLOPES.items(): measure(name, ruka_trail(name, mapped)[1])
    book, box, ground, tall = mountain()
    with Pool() as pool: WAYS.update(pool.map(tremble_way, [(t, box, ground[0], tall) for t in book['trails']], 1))
    DRY = False; tops = {t[0] for t in book['trails'] if t[5] == 'top'}; near = {}
    for a, (way, high) in WAYS.items():
        near[a] = []
        for b, (there, other) in WAYS.items():
            if a == b or a[:4] != b[:4] or b in tops or b in VILLAGE or ONWARD.get(a, b) != b: continue
            far = np.hypot(*(there - way[-1]).T); i = int(far.argmin()); rise = other[i] - high[-1]
            if far[i] < (999 if a in ONWARD else 70) and -30 < rise < 6 and len(there) - 1 - i >= 60: near[a].append((float(far[i]), b, i))
        near[a].sort()
    foot = {}
    def bottom(a, seen=()):  # how high the way on from here ends, taking the nearest trail that really goes lower
        if a in foot: return foot[a][0]
        best = (WAYS[a][1][-1], None)
        for far, b, i in near[a]:
            if b in seen: continue
            low = bottom(b, (*seen, a))
            if low < WAYS[a][1][-1] - 8: best = (low, [b, i, round(far)]); break
        foot[a] = best; return best[0]
    for a in WAYS: bottom(a)
    with open(os.path.join(PUBLIC, 'joins.js'), 'w') as f:
        f.write("/* Made by tools/terrain.py: where each trail runs into the next. Trail lines: (c) OpenStreetMap contributors, ODbL.\n   Each trail: the one that goes on from its end, and how many metres down that one you come in. A trail that is not here ends at the foot of the mountain. */\n"
            'export const JOINS={\n' + ',\n'.join('%s:["%s",%d]' % (a, *w[:2]) for a, (_, w) in foot.items() if w) + '\n};\nexport const SKIP={};\n')
    for a, (low, w) in foot.items(): print(a, 'ends at', round(float(WAYS[a][1][-1])), 'm', 'then ' + str(w) if w else 'at the foot')

def lands():
    # Resorts made by tools/resort.py are kept in the clips bucket instead. See tools/pack.mjs.
    away = tuple(o['prefix'] for o in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'resorts.json'))).values())
    names = sorted(n for n in (os.path.basename(p)[:-3] for p in glob.glob(os.path.join(PUBLIC, 'land', '*.js'))) if not n.startswith(away))
    with open(os.path.join(PUBLIC, '..', 'src', 'lands.js'), 'w') as f:
        f.write('// Made by tools/terrain.py: the ground of every run, which the game asks for one at a time.\n' + ''.join(f"import {n} from '../public/land/{n}.js';\n" for n in names) + 'export const LANDS = { ' + ', '.join(names) + ' };\n')

if __name__ == '__main__':
    for name in sys.argv[1:] or ['freeway', *TRAILS, 'ruka', 'tremblant', 'joins']:
        {'freeway': freeway, 'ruka': ruka, 'tremblant': tremblant, 'joins': joins}.get(name, lambda: trail(name))()
        if name == 'ruka': contours()
    lands()
