"""Grows snowy mountain firs in Blender from Poly Haven's scanned fir twigs (CC0) and photographs them: python firs.py <kind> <out.png>
kind: 0 to 2 a fir with some snow, 3 to 5 the narrow spruces of the north, buried in clumped snow, 6 one bough from above, for the solid trees near you (rich.js).
Needs `pip install bpy` and the pictures from fetch.py. make.py runs this for every kind."""
import bpy, sys, math, os, random
import numpy as np
here = os.path.dirname(os.path.abspath(__file__)); kind, out = int(sys.argv[1]), sys.argv[2]; laden, bough = kind // 3 == 1, kind == 6
R = random.Random([7, 21, 40][kind % 3]); HIGH = 8.4
# Where three twigs lie in the scan, as shares of the picture from the top left: left, top, right, bottom. The stem is at the foot.
TWIGS = [(.300, .390, .665, .795), (.640, .040, .950, .380), (.625, .445, .970, .840)]
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
P, F, UV, MI = [], [], [], []
def quad(pts, uvs, m):
    n = len(P); P.extend(pts); F.append((n, n + 1, n + 2, n + 3)); UV.extend(uvs); MI.append(m)
def norm(v): return v / (np.linalg.norm(v) or 1)
def twig(at, way, up, size):
    """One twig: three bent strips, so it is not flat."""
    l, t, r, b = R.choice(TWIGS); side = norm(np.cross(way, up)); up = np.cross(side, way); w = size * (r - l) / (b - t) / 2; last = None
    for i in range(3):
        u = i / 2; c = at + way * size * u - up * size * .16 * u * u; row = (c - side * w - up * w * .28, c + side * w - up * w * .28, c); v = 1 - (b + (t - b) * u)
        if last:
            m = (l + r) / 2
            quad([last[0], last[2], row[2], row[0]], [(l, last[3]), (m, last[3]), (m, v), (l, v)], 0); quad([last[2], last[1], row[1], row[2]], [(m, last[3]), (r, last[3]), (r, v), (m, v)], 0)
        last = (*row, v)
def stick(a, b, r0, r1, m=1):
    way = norm(b - a); s = norm(np.cross(way, [.3, .2, 1.])); t = np.cross(way, s); n = 6
    for k in range(n):
        q = [2 * math.pi * j / n for j in (k, k + 1)]; quad([a + (s * math.cos(q[0]) + t * math.sin(q[0])) * r0, a + (s * math.cos(q[1]) + t * math.sin(q[1])) * r0, b + (s * math.cos(q[1]) + t * math.sin(q[1])) * r1, b + (s * math.cos(q[0]) + t * math.sin(q[0])) * r1], [(k / n, 0), ((k + 1) / n, 0), ((k + 1) / n, 1), (k / n, 1)], m)
lumps, boughs = [], []
def branch(foot, a, long, rise, sag, snow):
    """One bough: a stem that hangs, twigs to both sides, and snow lying along it."""
    boughs.append((foot, a, long, rise, sag)); c, s = math.cos(a), math.sin(a); out_ = np.array([c, s, 0.]); up = np.array([0, 0, 1.]); at = lambda u: foot + out_ * long * u + up * long * (rise * u - sag * u * u + .12 * u ** 4); n = max(4, round(long / .085)); prev = at(0)
    for i in range(1, n + 1):
        u = i / n; p = at(u); stick(prev, p, .012 * (1.2 - u), .012 * (1.2 - u - 1 / n)); way = norm(p - prev); prev = p
        if u < .12 and long > .6: continue
        size = (.20 + .34 * long * (1 - u) ** .8 * min(1, u * 3)) * R.uniform(.8, 1.15)
        for k in (-1, 1):
            q = k * R.uniform(.75, 1.05); side = np.array([-s, c, 0]); d = norm(way * math.cos(q) + side * math.sin(q) + up * R.uniform(-.12, .06)); reach = size * .5
            twig(p, d, up, min(.42, size)); 
            if size > .3 and not bough: twig(p + side * k * size * .3, norm(d - up * R.uniform(.5, 1.)), side, min(.34, size * .8))   # these hang
            if size > .34: twig(p + d * reach * .8, norm(d + way * .35 * R.random()), up, min(.36, size * .7))
        if laden:  # a pillow lies along the whole bough and rolls over its end, thin in places, so the needles below show dark
            r = snow * (.55 + .75 * math.sin(math.pi * min(1, u * .62 + .2))) * R.uniform(.72, 1.22)
            if R.random() < .86: lumps.append((p + up * r * .45 + side * R.uniform(-.5, .5) * r, r, a, way))
        elif R.random() < snow and u > .15: lumps.append((p + up * .02 + side * R.uniform(-.5, .5) * size * .7, R.uniform(.05, .105) * .95 * (1.3 - .5 * u), a, None))
    twig(prev, norm(at(1) - at(.93)), up, .3)
if bough:
    [branch(np.array([x, 0, z]), math.pi / 2 + x * 1.6, l, 0, .05, .0) for x, z, l in ((0, 0, 1.), (.02, .03, .97), (-.05, -.05, .8), (.05, -.05, .8))]
else:
    thin = [.50, .36, .62][kind % 3] if laden else R.uniform(.92, 1.08); y = .28
    stick(np.array([0, 0, -.3]), np.array([0, 0, HIGH - .3]), .13, .012)
    while y < HIGH - .35:
        t = y / HIGH; reach = (1.95 * thin * (1 - t) ** .82 + .10) * R.uniform(.86, 1.1); n = round(10 - 4 * t) if not laden else round(8 - 3.4 * t); off = R.random() * 7
        for k in range(n):
            branch(np.array([0, 0, y + R.uniform(-.13, .13)]), off + (k + R.uniform(-.25, .25)) / n * 2 * math.pi, reach * R.uniform(.72, 1.1) * (R.uniform(.55, 1.4) if laden else 1), (.02 + .55 * t if not laden else -.10 + .15 * t) + R.uniform(-.08, .08),
                   (.46 + R.uniform(-.1, .14)) * (1 - .6 * t) if not laden else .95 + R.uniform(-.2, .35), .42 if not laden else (.15 - .06 * t) * R.uniform(.55, 1.4))
        y += .215 * (1 - .45 * t) * (1.55 if laden else 1)
    if laden:  # the top is one stick of snow, a little crooked
        lean = R.uniform(-.10, .10)
        for k in range(26): u = k / 25; lumps.append((np.array([lean * u * u + R.uniform(-.03, .03), R.uniform(-.03, .03), HIGH - 1.75 + 1.62 * u]), R.uniform(.055, .10) * (1.15 - .5 * u), R.random() * 6, None))
    for k in range(0 if laden else 5): twig(np.array([0, 0, HIGH - .55 + k * .07]), norm(np.array([R.uniform(-.3, .3), R.uniform(-.3, .3), 1.])), np.array([0, 1., 0]), .42)
me = bpy.data.meshes.new('fir'); me.from_pydata([tuple(map(float, p)) for p in P], [], F); lay = me.uv_layers.new(); lay.data.foreach_set('uv', np.array(UV, np.float32).ravel()); me.polygons.foreach_set('material_index', MI); o = bpy.data.objects.new('fir', me); sc.collection.objects.link(o)
if lumps:  # clumps of snow on the boughs, longer along them than across
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=1); ball = bpy.context.object; bv = np.array([v.co[:] for v in ball.data.vertices]); bf = [tuple(f.vertices) for f in ball.data.polygons]; bpy.data.objects.remove(ball); V, G = [], []
    for p, r, a, way in lumps:
        c, s = math.cos(a), math.sin(a); q = bv * (1 + .22 * np.sin(bv[:, :1] * 5 + r * 90) * np.cos(bv[:, 1:2] * 4 + r * 50)) * ([r * 1.9, r * .95, r * .42] if not laden else [r * 1.35, r * 1.1, r * .85]); n = len(V)
        if way is not None: q[:, 2] += q[:, 0] * way[2] / max(.3, math.hypot(way[0], way[1]))
        V.extend((np.c_[q[:, 0] * c - q[:, 1] * s, q[:, 0] * s + q[:, 1] * c, q[:, 2]] + p).tolist()); G.extend(tuple(i + n for i in f) for f in bf)
    ms = bpy.data.meshes.new('snow'); ms.from_pydata(V, [], G); ms.shade_smooth(); so = bpy.data.objects.new('snow', ms); sc.collection.objects.link(so)
    if laden:  # melted into one lumpy coat
        k = so.modifiers.new('one', 'REMESH'); k.mode = 'VOXEL'; k.voxel_size = .022; k.use_smooth_shade = True; k = so.modifiers.new('soft', 'SMOOTH'); k.factor = .5; k.iterations = 5
        tx = bpy.data.textures.new('lumps', 'CLOUDS'); tx.noise_scale = .16; k = so.modifiers.new('rough', 'DISPLACE'); k.texture = tx; k.strength = .10; k.mid_level = .5; k.texture_coords = 'GLOBAL'
if laden and os.environ.get('SOLID'):  # the same tree as a light solid shape, for the ones you ride right past: see solid() in make.py
    from mathutils.bvhtree import BVHTree; from mathutils import Vector
    dg = bpy.context.evaluated_depsgraph_get(); full = bpy.data.meshes.new_from_object(so.evaluated_get(dg)); full.calc_loop_triangles(); fv = [v.co.copy() for v in full.vertices]; fn = [v.normal.copy() for v in full.vertices]; tree = BVHTree.FromPolygons(fv, [tuple(t.vertices) for t in full.loop_triangles])
    from mathutils.kdtree import KDTree; kd = KDTree(len(fv)); [kd.insert(v, i) for i, v in enumerate(fv)]; kd.balance()
    k = so.modifiers.new('few', 'DECIMATE'); k.ratio = 7000 / len(full.loop_triangles); dg = bpy.context.evaluated_depsgraph_get(); lo = bpy.data.meshes.new_from_object(so.evaluated_get(dg)); lo.calc_loop_triangles()
    rows, idx = [], [i for t in lo.loop_triangles for i in t.vertices]; dirs = [Vector((math.cos(q) * math.sqrt(1 - h * h), math.sin(q) * math.sqrt(1 - h * h), h)) for h, q in ((1 - (2 * i + 1) / 90, i * 2.39996) for i in range(90))]
    for v in lo.vertices:  # how much of the sky each point sees, which is what makes the clumps read as round
        near = kd.find_n(v.co, 5); m = sum((fn[i] for _, i, _ in near), Vector()).normalized(); got = all_ = 0.
        for d in dirs:
            w = d.dot(m) * (1 if d.z > 0 else .45)
            if w > 0: all_ += w; got += w * (tree.ray_cast(v.co + m * .03, d, 1.2)[0] is None)
        rows.append((v.co.x, v.co.z, -v.co.y, m.x, m.z, -m.y, .10 + .68 * min(1, got / max(all_, .01)) ** 1.5, -9, -9))
    for foot, a, long, rise, sag in boughs:  # dark needles that show under the snow and past its edge
        c, s = math.cos(a), math.sin(a); wide = long * .42 + .13; last = None
        for i in range(4):
            u = i / 3; p = foot + np.array([c * long * u, s * long * u, long * (rise * u - sag * u * u + .12 * u ** 4) - .03]) if i < 3 else foot + np.array([c, s, 0]) * long * 1.12 + np.array([0, 0, long * 1.12 * (rise - sag * 1.02 + .12) - .03]); row = []
            for e in (-1, 0, 1): x, y, z = p + np.array([-s, c, 0]) * wide * e - np.array([0, 0, wide * .45 * abs(e)]); row.append(len(rows)); rows.append((x, z, -y, c * .7, .6, -s * .7, .08 + .08 * u, .5 + .5 * e, u))
            if last:
                for e in (0, 1): idx += [last[e], row[e], last[e + 1], last[e + 1], row[e], row[e + 1]]
            last = row
    v = np.array(rows, np.float64); q = np.zeros(len(v), [('p', '<i2', 3), ('n', 'i1', 3), ('d', 'u1'), ('t', 'u1', 2)]); q['p'] = np.round(v[:, :3] * 1000); q['n'] = np.round(v[:, 3:6] * 127); q['d'] = np.round(v[:, 6] * 255); q['t'] = np.where(v[:, 7:] < 0, 255, np.round(v[:, 7:].clip(0, 1) * 254)); print(len(v), 'points', len(idx) // 3, 'faces')
    open(out, 'wb').write(np.array([len(v), len(idx)], '<u4').tobytes() + q.tobytes() + np.array(idx, '<u2').tobytes()); sys.exit()
T = os.path.join(here, 'scans', 'fir_tree_01_'); img = lambda n, data=False: (lambda i: (setattr(i.colorspace_settings, 'name', 'Non-Color') if data else None, i)[1])(bpy.data.images.load(T + n))
def material(name):
    m = bpy.data.materials.new(name)
    if not m.node_tree: m.use_nodes = True
    n = m.node_tree.nodes; n.clear(); return m, n, m.node_tree.links, n.new('ShaderNodeOutputMaterial')
white = (.90, .93, .97, 1)
def needles():
    m, n, l, end = material('twig'); d = n.new('ShaderNodeTexImage'); d.image = img('twig_diff_1k.png'); a = n.new('ShaderNodeTexImage'); a.image = img('twig_alpha_1k.png', True)
    hue = n.new('ShaderNodeHueSaturation'); hue.inputs['Hue'].default_value = .525; hue.inputs['Saturation'].default_value = .72; hue.inputs['Value'].default_value = .85; l.new(d.outputs[0], hue.inputs['Color'])
    green = n.new('ShaderNodeBsdfDiffuse'); l.new(hue.outputs[0], green.inputs[0]); snow = n.new('ShaderNodeBsdfDiffuse'); snow.inputs[0].default_value = white
    # Snow lies in patches on whatever faces up.
    c = n.new('ShaderNodeTexCoord'); z = n.new('ShaderNodeTexNoise'); z.inputs['Scale'].default_value = 5 if not bough else 9; z.inputs['Detail'].default_value = 5; l.new(c.outputs['Object'], z.inputs['Vector']); r = n.new('ShaderNodeMapRange'); r.interpolation_type = 'SMOOTHSTEP'
    lim = .56 if laden else .56 if not bough else .5; r.inputs[1].default_value = lim - .03; r.inputs[2].default_value = lim + .05; l.new(z.outputs[0], r.inputs[0]); mix = n.new('ShaderNodeMixShader'); l.new(r.outputs[0], mix.inputs[0]); l.new(green.outputs[0], mix.inputs[1]); l.new(snow.outputs[0], mix.inputs[2])
    t = n.new('ShaderNodeBsdfTransparent'); cut = n.new('ShaderNodeMixShader'); l.new(a.outputs[0], cut.inputs[0]); l.new(t.outputs[0], cut.inputs[1]); l.new(mix.outputs[0], cut.inputs[2]); l.new(cut.outputs[0], end.inputs[0]); return m
def bark():
    m, n, l, end = material('bark'); d = n.new('ShaderNodeTexImage'); d.image = img('bark_diff_1k.png'); b = n.new('ShaderNodeBsdfDiffuse'); l.new(d.outputs[0], b.inputs[0]); l.new(b.outputs[0], end.inputs[0]); return m
me.materials.append(needles()); me.materials.append(bark())
if lumps:
    m, n, l, end = material('snow'); b = n.new('ShaderNodeBsdfDiffuse'); b.inputs[0].default_value = white; l.new(b.outputs[0], end.inputs[0]); ms.materials.append(m)
w = bpy.data.worlds.new('sky'); sc.world = w
if not w.node_tree: w.use_nodes = True
n = w.node_tree.nodes; n.clear(); bg = n.new('ShaderNodeBackground'); e = n.new('ShaderNodeOutputWorld'); w.node_tree.links.new(bg.outputs[0], e.inputs[0]); bg.inputs[0].default_value = (1, 1, 1, 1) if bough else (.60, .73, 1, 1); bg.inputs[1].default_value = 1.05 if bough else .56 if laden else .95
if not bough: L = bpy.data.lights.new('sun', 'SUN'); L.energy = 1.75 if laden else 2.6; L.angle = .06; L.color = (1, .95, .87); q = bpy.data.objects.new('sun', L); sc.collection.objects.link(q); q.rotation_euler = (math.radians(50), 0, math.radians(-46))
cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; q = bpy.data.objects.new('c', cam); sc.collection.objects.link(q); sc.camera = q; r = sc.render
if bough: cam.ortho_scale = 1.12; q.location = (0, .55, 5); r.resolution_x = r.resolution_y = 512
else: cam.ortho_scale = HIGH; q.location = (0, -30, HIGH / 2); q.rotation_euler = (math.pi / 2, 0, 0); r.resolution_x, r.resolution_y = 768, 1536
r.engine = 'CYCLES'; r.film_transparent = True; r.filepath = out; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'; sc.cycles.samples = int(os.environ.get('SAMPLES', 24)); sc.cycles.use_denoising = False; sc.cycles.max_bounces = 4; sc.cycles.transparent_max_bounces = 32; sc.view_settings.view_transform = 'Standard'
bpy.ops.render.render(write_still=True); print(len(F), 'faces')
