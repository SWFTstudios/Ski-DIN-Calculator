"""Grows what pokes out of a winter hillside and photographs it, in Blender: python wild.py <kind> <out.png>
kind: 0 to 2 bare aspens with their white bark, 3 and 4 a bush without leaves, 5 and 6 a tuft of dry grass. No scans needed, only `pip install bpy`."""
import bpy, sys, math, os, random
import numpy as np
kind, out = int(sys.argv[1]), os.path.abspath(sys.argv[2]); R = random.Random(11 + kind * 17); tree, bush, grass = kind < 3, kind in (3, 4), kind > 4; HIGH = 8.4 if tree else 1.3 if bush else .72
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; V, F, G = [], [], [] # G: which faces are twigs
norm = lambda v: v / (np.linalg.norm(v) or 1); up = np.array([0, 0, 1.])
def tube(pts, rad, sides):
    at = len(V); prev = None
    for i, p in enumerate(pts):
        way = norm(pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]); s = norm(np.cross(way, prev if prev is not None else [.31, .95, .02])); t = np.cross(way, s); prev = t * -1 if prev is None else prev
        for k in range(sides): a = 2 * math.pi * k / sides; V.append(tuple(p + (s * math.cos(a) + t * math.sin(a)) * rad[i]))
    for i in range(len(pts) - 1):
        for k in range(sides): F.append((at + i * sides + k, at + i * sides + (k + 1) % sides, at + (i + 1) * sides + (k + 1) % sides, at + (i + 1) * sides + k)); G.append(int(tree and rad[0] < .014))
def limb(p, way, long, r, deep):
    """One branch that wanders and splits until it is a twig."""
    n = max(4, int(long / (.16 if tree else .05))); pts, q, d = [p], p, way
    for i in range(n): d = norm(d + np.array([R.gauss(0, 1) for _ in range(3)]) * (.022 if deep == 0 and tree else .13) + up * (.05 if deep else .05 if tree else .02)); q = q + d * long / n; pts.append(q)
    end = .3 if deep == 0 else .25; tube(pts, [r * (1 - (1 - end) * i / n) for i in range(n + 1)], 10 if deep == 0 else 6 if deep == 1 else 4)
    if deep > (3 if tree else 2): return
    kids = [R.randint(17, 21), R.randint(6, 9), R.randint(4, 6), 3][deep] if tree else [6, 5, 4][deep]; first = .36 if tree and deep == 0 else .2
    for k in range(kids):
        u = first + (1 - first) * (k + R.random()) / kids; i = min(n - 1, int(u * n)); a = R.random() * 7 if deep else k * 2.4 + R.random(); c = norm(pts[i + 1] - pts[i]); s = norm(np.cross(c, [.2, .9, .1])); t = np.cross(c, s); lean = R.uniform(.65, 1.05) if tree else R.uniform(.35, .8)
        limb(pts[i], norm(c * math.cos(lean) + (s * math.cos(a) + t * math.sin(a)) * math.sin(lean)), long * ((.23 + .08 * R.random()) * (1.25 - .75 * u) if tree and deep == 0 else R.uniform(.38, .62)), max(.0035 if tree else .0016, r * (.36 if deep == 0 else .55) * (1.15 - .5 * u)), deep + 1)
def blade(p, a, long, lean, w):
    seeds = R.random() < .16; long *= 1.12 if seeds else 1; lean *= .6 if seeds else 1
    d = np.array([math.cos(a), math.sin(a), 0]); s = np.array([-d[1], d[0], 0]); n = 8; at = len(V); q = p; t = lean * .3
    for i in range(n + 1):
        u = i / n; k = max(w * (1 - u ** 2.2), .0013 if seeds else .0004); V.extend([tuple(q - s * k), tuple(q + s * k)]); q = q + (d * math.sin(t) + up * math.cos(t)) * long / n; t += lean * 1.5 / n * (.4 + 1.6 * u)
        if i: b = at + i * 2; F.append((b - 2, b - 1, b + 1, b)); G.append(0)
    if seeds: # a head of seeds
        for _ in range(14): o = q - (d * math.sin(t) + up * math.cos(t)) * R.uniform(0, .07); e = o + np.array([R.gauss(0, .008), R.gauss(0, .008), R.uniform(.004, .016)]); tube([o, (o + e) / 2, e], [.0006, .0022, .0004], 4)
if tree:
    lean = np.array([R.gauss(0, .05), R.gauss(0, .05), 1]); limb(np.array([0, 0, -.2]), norm(lean), 7.35, .115, 0)
elif bush:
    for k in range(11): a = k * 2.4 + R.random(); t = R.uniform(.1, .75); limb(np.array([math.cos(a) * .06, math.sin(a) * .06, -.05]), norm(np.array([math.cos(a) * math.sin(t), math.sin(a) * math.sin(t), math.cos(t)])), R.uniform(.5, .82), .009, 0)
else:
    for k in range(230): a = R.random() * 7; r = .11 * R.random() ** .6; blade(np.array([math.cos(a) * r, math.sin(a) * r, -.04]), a + R.gauss(0, .5), R.uniform(.28, .68), R.uniform(.25, 1.15), R.uniform(.0012, .0030))
me = bpy.data.meshes.new('m'); me.from_pydata(V, [], F); me.shade_smooth(); shade = me.attributes.new('twig', 'FLOAT', 'FACE'); shade.data.foreach_set('value', np.array(G, np.float32)); o = bpy.data.objects.new('m', me); sc.collection.objects.link(o)
m = bpy.data.materials.new('m'); me.materials.append(m)
if not m.node_tree: m.use_nodes = True
n, l = m.node_tree.nodes, m.node_tree.links; n.clear(); end = n.new('ShaderNodeOutputMaterial'); c = n.new('ShaderNodeTexCoord')
def noise(scale, stretch=(1, 1, 1)): q = n.new('ShaderNodeMapping'); q.inputs['Scale'].default_value = stretch; l.new(c.outputs['Object'], q.inputs[0]); z = n.new('ShaderNodeTexNoise'); z.inputs['Scale'].default_value = scale; z.inputs['Detail'].default_value = 6; l.new(q.outputs[0], z.inputs['Vector']); return z.outputs[0]
def ramp(f, *stops):
    r = n.new('ShaderNodeValToRGB'); e = r.color_ramp.elements
    while len(e) < len(stops): e.new(.5)
    for k, (p, col) in zip(e, stops): k.position = p; k.color = (*col, 1)
    l.new(f, r.inputs[0]); return r.outputs[0]
if tree: col = ramp(noise(4.5, (1, 1, 2.6)), (.33, (.030, .026, .022)), (.40, (.30, .29, .24)), (.5, (.56, .55, .46)), (.7, (.70, .69, .60))); t = n.new('ShaderNodeAttribute'); t.attribute_name = 'twig'; mx = n.new('ShaderNodeMixRGB'); l.new(t.outputs['Fac'], mx.inputs[0]); l.new(col, mx.inputs[1]); mx.inputs[2].default_value = (.17, .13, .105, 1); col = mx.outputs[0]
elif bush: col = ramp(noise(9), (.3, (.07, .035, .025)), (.7, (.24, .12, .075)))
else: col = ramp(noise(16, (1, 1, .3)), (.3, (.23, .14, .06)), (.5, (.52, .37, .18)), (.72, (.78, .63, .38)))
b = n.new('ShaderNodeBsdfDiffuse'); l.new(col, b.inputs[0]); s = n.new('ShaderNodeBsdfDiffuse'); s.inputs[0].default_value = (.9, .93, .97, 1)
g = n.new('ShaderNodeNewGeometry'); x = n.new('ShaderNodeSeparateXYZ'); l.new(g.outputs['Normal'], x.inputs[0]); add = n.new('ShaderNodeMath'); add.operation = 'MULTIPLY'; l.new(x.outputs[2], add.inputs[0]); l.new(noise(6 if tree else 20), add.inputs[1]); r = n.new('ShaderNodeMapRange'); l.new(add.outputs[0], r.inputs[0]); r.inputs[1].default_value = .30 if not grass else .62; r.inputs[2].default_value = .42 if not grass else .8 # snow on whatever faces up
mix = n.new('ShaderNodeMixShader'); l.new(r.outputs[0], mix.inputs[0]); l.new(b.outputs[0], mix.inputs[1]); l.new(s.outputs[0], mix.inputs[2]); l.new(mix.outputs[0], end.inputs[0])
w = bpy.data.worlds.new('sky'); sc.world = w
if not w.node_tree: w.use_nodes = True
q = w.node_tree.nodes; q.clear(); bg = q.new('ShaderNodeBackground'); e = q.new('ShaderNodeOutputWorld'); w.node_tree.links.new(bg.outputs[0], e.inputs[0]); bg.inputs[0].default_value = (.68, .79, 1, 1); bg.inputs[1].default_value = 1.05
L = bpy.data.lights.new('sun', 'SUN'); L.energy = 3; L.angle = .05; L.color = (1, .95, .87); q = bpy.data.objects.new('sun', L); sc.collection.objects.link(q); q.rotation_euler = (math.radians(50), 0, math.radians(-46))
bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, -.02)); p = bpy.context.object; p.is_holdout = True; p.visible_camera = True; pm = bpy.data.materials.new('p'); p.data.materials.append(pm)
cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; q = bpy.data.objects.new('c', cam); sc.collection.objects.link(q); sc.camera = q; r = sc.render; cam.ortho_scale = HIGH; q.location = (0, -30, HIGH / 2); q.rotation_euler = (math.pi / 2, 0, 0); r.resolution_x, r.resolution_y = (640, 1280) if tree else (640, 640)
r.engine = 'CYCLES'; r.film_transparent = True; r.filepath = out; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'; sc.cycles.samples = int(os.environ.get('SAMPLES', 24)); sc.cycles.use_denoising = False; sc.cycles.max_bounces = 4; sc.view_settings.view_transform = 'Standard'; bpy.ops.render.render(write_still=True); print(len(F), 'faces')
