"""Builds the fabric pack: one Blender file with a ready material for every cloth in fabrics.json, plus the sample sheet.
Every material uses the scan at its true size and needs no unwrapping: drop it on any gear and change the Dye colour. Needs bpy (5.1), numpy, pillow.
Run fetch.py first, then: python pack.py <folder to write to>. In Blender, add that folder under Preferences > File Paths > Asset Libraries."""
import bpy, json, math, os, sys, tempfile, numpy as np
from PIL import Image
import tiles
here = os.path.dirname(os.path.abspath(__file__)); out = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else 'out'); os.makedirs(out, exist_ok=True)
J = json.load(open(os.path.join(here, 'fabrics.json'))); FAB = J['fabrics']; tmp = tempfile.mkdtemp(); CAT = '6f0c0f6e-2f5f-4a56-9f0e-5b0b6e0a51ee'
bpy.ops.wm.read_factory_settings(use_empty=True); D = bpy.data; S = bpy.context.scene
lin = lambda h: tuple(((c / 255) / 12.92 if c / 255 <= .04045 else ((c / 255 + .055) / 1.055) ** 2.4) for c in bytes.fromhex(h[1:])) + (1,)

def picture(f, kind):
    src = os.path.join(here, 'scans', f"{f['scan']}_{kind}_2k.jpg"); a = Image.open(src); name = f"{f['name']} {({'diff': 'color', 'disp': 'height', 'rough': 'roughness'})[kind]}"
    if kind != 'diff': a = a.convert('L')
    if kind == 'disp' and f['name'] == 'Ripstop': a = Image.fromarray((tiles.ripstop(np.asarray(a, np.float32) / 255, f['metres']) * 255).astype(np.uint8))
    if kind == 'rough': a = a.resize((a.width // 2, a.height // 2), Image.LANCZOS)
    p = os.path.join(tmp, name.replace(' ', '-').lower() + '.jpg'); a.save(p, quality=90, subsampling=0); im = D.images.load(p); im.name = name
    if kind != 'diff': im.colorspace_settings.name = 'Non-Color'
    im.pack(); im.filepath = '//' + os.path.basename(p); shade = float(np.asarray(a.convert('L'), np.float32).mean() / 255); return im, shade, a.height / a.width

def material(f):
    m = D.materials.new(f['name']); m.use_nodes = True; T = m.node_tree; n, l = T.nodes, T.links; n.clear()
    def add(kind, x, y, label=None, **k):
        o = n.new(kind); o.location = x, y
        if label: o.label = o.name = label
        for a, v in k.items(): setattr(o, a, v)
        return o
    at = add('ShaderNodeTexCoord', -1300, 0); size = add('ShaderNodeMapping', -1100, 0, 'True size'); l.new(at.outputs['Object'], size.inputs[0])
    img = {}
    for y, kind in ((300, 'diff'), (0, 'rough'), (-300, 'disp')):
        i = add('ShaderNodeTexImage', -850, y, projection='BOX', projection_blend=.25); i.image, shade, tall = picture(f, kind); l.new(size.outputs[0], i.inputs[0]); img[kind] = i
        if kind == 'diff': grey = shade
    size.inputs['Scale'].default_value = (1 / f['metres'], 1 / f['metres'] / tall, 1 / f['metres'])
    # Dye: the scan's light and dark, evened out, times a colour of your own. Turn "Scan color" up to 1 for the cloth as it was scanned.
    dye = add('ShaderNodeRGB', -850, 620, 'Dye'); dye.outputs[0].default_value = lin(f['dye'])
    bw = add('ShaderNodeRGBToBW', -580, 420); l.new(img['diff'].outputs[0], bw.inputs[0]); even = add('ShaderNodeMath', -420, 420, operation='DIVIDE'); l.new(bw.outputs[0], even.inputs[0]); even.inputs[1].default_value = max(.02, grey ** 2.2)
    mul = add('ShaderNodeVectorMath', -250, 520, operation='SCALE'); l.new(dye.outputs[0], mul.inputs[0]); l.new(even.outputs[0], mul.inputs['Scale'])
    keep = add('ShaderNodeMix', -60, 420, 'Scan color', data_type='RGBA'); keep.inputs[0].default_value = 0; l.new(mul.outputs[0], keep.inputs[6]); l.new(img['diff'].outputs[0], keep.inputs[7])
    bump = add('ShaderNodeBump', -400, -300, 'Weave depth'); bump.inputs['Strength'].default_value = 1; bump.inputs['Distance'].default_value = f['bump_mm'] / 1000; l.new(img['disp'].outputs[0], bump.inputs['Height'])
    b = add('ShaderNodeBsdfPrincipled', 180, 200); l.new(keep.outputs[2], b.inputs['Base Color']); l.new(img['rough'].outputs[0], b.inputs['Roughness']); l.new(bump.outputs[0], b.inputs['Normal'])
    b.inputs['Sheen Weight'].default_value = f['sheen'] * .5; b.inputs['Sheen Roughness'].default_value = .45
    o = add('ShaderNodeOutputMaterial', 480, 200); l.new(b.outputs[0], o.inputs[0]); m.diffuse_color = lin(f['dye'])
    m.asset_mark(); a = m.asset_data; a.catalog_id = CAT; a.author = 'Scan: Poly Haven'; a.license = 'CC0 1.0'; a.description = f"For {f['for']}. Scan: polyhaven.com/a/{f['scan']}"
    for t in f['for'].split(', '): a.tags.new(t)
    return m
mats = [material(f) for f in FAB]; print(len(mats), 'materials', flush=True)

# ---------- the samples: a round of cloth hung over a ball, worked out rather than simulated, and shared by every fabric
R, REACH, A, B = .046, .098, 240, 110; v = []
for j in range(B + 1):
    for i in range(A):
        s, a = j / B * REACH, i / A * math.tau; lip = R * 1.45; k = max(0, s - lip); f = min(1, k / .03) ** 1.4   # past the ball's side it falls, and the slack gathers into folds
        r, z = (R * math.sin(s / R), R * math.cos(s / R)) if s < lip else (R * math.sin(1.45) + k * .16, R * math.cos(1.45) - k * .98)
        r += f * (.0085 * math.sin(a * 9 + .7 * math.sin(a * 2)) + .003 * math.sin(a * 5 + 1.3)); z += f * .002 * math.sin(a * 9 + 1); v.append((r * math.sin(a), r * math.cos(a), z))
q = [(j * A + i, (j + 1) * A + i, (j + 1) * A + (i + 1) % A, j * A + (i + 1) % A) for j in range(1, B) for i in range(A)] + [(0, A + i, A + (i + 1) % A) for i in range(A)]
draped = D.meshes.new('Draped sample'); draped.from_pydata(v, [], q); draped.validate()
for p in draped.polygons: p.use_smooth = True

COLS = 6; ROWS = math.ceil(len(mats) / COLS); GX, GY = .14, .172
for i, m in enumerate(mats):
    me = draped.copy(); me.materials.append(m); o = D.objects.new('Sample ' + m.name, me); o.location = ((i % COLS - (COLS - 1) / 2) * GX, -(i // COLS - (ROWS - 1) / 2) * GY, .045); o.rotation_euler.z = i * 1.1
    s = o.modifiers.new('smooth', 'SUBSURF'); s.levels = 0; s.render_levels = 1; t = o.modifiers.new('thick', 'SOLIDIFY'); t.thickness = .0012 if m.name != 'Sherpa' else .003
    S.collection.objects.link(o)
bpy.ops.mesh.primitive_plane_add(size=6); floor = bpy.context.object; floor.name = 'Table'; g = D.materials.new('Table'); g.use_nodes = True; g.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.62, .64, .66, 1); floor.data.materials.append(g)
def lamp(name, at, size, power, colour=(1, 1, 1)):
    a = D.lights.new(name, 'AREA'); a.size = size; a.energy = power; a.color = colour; o = D.objects.new(name, a); o.location = at; o.rotation_euler = (-__import__('mathutils').Vector(at)).to_track_quat('-Z', 'Y').to_euler(); S.collection.objects.link(o)
lamp('Sun side', (-1.1, .9, .8), .5, 34, (1, .95, .88)); lamp('Sky side', (1.3, -.6, 1.2), 1.4, 16, (.85, .92, 1))
S.world = D.worlds.new('World'); S.world.use_nodes = True; S.world.node_tree.nodes['Background'].inputs[0].default_value = (.7, .8, 1, 1); S.world.node_tree.nodes['Background'].inputs[1].default_value = .55
cam = D.cameras.new('Camera'); cam.type = 'ORTHO'; co = D.objects.new('Camera', cam); co.location = (0, -1.2, 1.9 + .035); co.rotation_euler = (math.atan2(1.2, 1.9), 0, 0); S.collection.objects.link(co); S.camera = co
S.render.engine = 'CYCLES'; S.cycles.samples = int(os.environ.get('SAMPLES', 48)); S.cycles.use_denoising = True; S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'
tilt = math.cos(co.rotation_euler.x); cam.ortho_scale = COLS * GX; S.render.resolution_x = 2400; S.render.resolution_y = round(2400 * ROWS * GY * tilt / (COLS * GX))
S.render.filepath = os.path.join(out, 'samples.png'); bpy.ops.render.render(write_still=True); print('rendered', flush=True)

im = Image.open(S.render.filepath).convert('RGB'); sheet = im.copy(); w, h = im.width / COLS, im.height / ROWS
for i, m in enumerate(mats):  # the asset browser shows each cloth's own sample
    x, y = i % COLS * w, i // COLS * h; s = min(w, h); a = np.asarray(im.crop((int(x + (w - s) / 2), int(y), int(x + (w + s) / 2), int(y + s))).resize((256, 256), Image.LANCZOS).convert('RGBA'), np.float32)[::-1] / 255
    p = m.preview_ensure(); p.image_size = (256, 256); p.image_pixels_float.foreach_set(a.ravel())
from PIL import ImageDraw, ImageFont
font = ImageFont.load_default(30); pen = ImageDraw.Draw(sheet)
for i, m in enumerate(mats): pen.text(((i % COLS + .5) * w, (i // COLS + .95) * h), m.name, fill='#17181a', font=font, anchor='mm')
sheet.save(os.path.join(out, 'samples.jpg'), quality=90); os.remove(S.render.filepath)
open(os.path.join(out, 'blender_assets.cats.txt'), 'w').write(f'VERSION 1\n\n{CAT}:Gear fabrics:Gear fabrics\n')
open(os.path.join(out, 'SOURCES.md'), 'w').write(f"# Where the fabrics come from\n\nEvery scan is from {J['source']}.\nLicense: https://creativecommons.org/publicdomain/zero/1.0/ and https://polyhaven.com/license\n\n| Fabric | For | Scan | Real width |\n|---|---|---|---|\n" + ''.join(f"| {f['name']} | {f['for']} | https://polyhaven.com/a/{f['scan']} | {f['metres'] * 100:.0f} cm |\n" for f in FAB) + '\nThe ripstop grid is our own, drawn over the Terlenka scan.\n')
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out, 'steez-fabric-pack.blend'), compress=True); print(os.path.getsize(os.path.join(out, 'steez-fabric-pack.blend')) >> 20, 'MB')
