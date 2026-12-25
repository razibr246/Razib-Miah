"""Opening (and closing) shot of the film: over the Bay of Bengal towards the Himalaya, light runs down the rivers,
the country lifts out of the land around it and its 64 lights come on.
MAP=<work folder of map_bake.py> blender -b --factory-startup -P tools/atlas/film_map.py -- OUT open|close FRAMES [--only a,b] [--size WxH]"""
import bpy, sys, os, json, math, time
import numpy as np
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE)); MAP = os.environ['MAP']
av = sys.argv[sys.argv.index('--') + 1:]; only = None; size = (1920, 1080)
if '--only' in av: i = av.index('--only'); only = [int(x) for x in av[i + 1].split(',')]; del av[i:i + 2]
if '--size' in av: i = av.index('--size'); size = tuple(map(int, av[i + 1].split('x'))); del av[i:i + 2]
out, kind, n = av[0], av[1], int(av[2])
NEAR = (87.8, 20.4, 92.9, 26.8); WIDE = (83.0, 16.8, 98.0, 30.0)          # as in map_data.py
SITES = json.load(open(f'{ROOT}/data/atlas.json'))['sites']; LINES = json.load(open(f'{MAP}/map_lines.json'))
K = 3.2; KX = K * math.cos(math.radians(23.75)); world = lambda lon, lat: ((lon - 90.35) * KX, (lat - 23.75) * K)
tall = lambda m: .42 * (np.maximum(m, 0) / 900) ** .64                      # metres to scene height: hills are exaggerated so they can be seen
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; col = sc.collection
sm = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(min(1, max(0, (v - a) / (b - a))))


class M:
    """A material and short names for wiring it."""
    def __init__(s, name):
        s.m = bpy.data.materials.new(name); s.m.use_nodes = True; s.t = s.m.node_tree; s.t.nodes.clear()
    def n(s, kind, **kw):
        x = s.t.nodes.new('ShaderNode' + kind); [setattr(x, k, v) for k, v in kw.items()]; return x
    def l(s, a, b): s.t.links.new(a, b)
    def put(s, sock, v):
        if isinstance(v, (int, float)): sock.default_value = v
        elif isinstance(v, tuple): sock.default_value = (*v[:3], 1)
        else: s.l(v, sock)
    def math(s, op, *a):
        x = s.n('Math', operation=op); [s.put(x.inputs[i], v) for i, v in enumerate(a)]; return x.outputs[0]
    def step(s, a, b, v):
        x = s.n('MapRange', interpolation_type='SMOOTHSTEP'); s.put(x.inputs[0], v); s.put(x.inputs[1], a); s.put(x.inputs[2], b); return x.outputs[0]
    def mix(s, a, b, f, blend='MIX'):
        x = s.n('Mix', data_type='RGBA', blend_type=blend); s.put(x.inputs[0], f); s.put(x.inputs[6], a); s.put(x.inputs[7], b); return x.outputs[2]
    def tex(s, file, data=False):
        x = s.n('TexImage', extension='EXTEND'); x.image = bpy.data.images.load(f'{MAP}/{file}', check_existing=True)
        if data: x.image.colorspace_settings.name = 'Non-Color'
        x.interpolation = 'Cubic'; s.l(s.n('TexCoord').outputs['UV'], x.inputs[0]); return x
    def val(s, v=0.): x = s.n('Value'); x.outputs[0].default_value = v; return x.outputs[0]
    def noise(s, scale, detail=4, w=None):
        x = s.n('TexNoise', noise_dimensions='4D' if w is not None else '3D'); x.inputs['Scale'].default_value = scale; x.inputs['Detail'].default_value = detail; s.l(s.n('NewGeometry').outputs['Position'], x.inputs['Vector'])
        if w is not None: s.l(w, x.inputs['W'])
        return x.outputs[0]
    def bump(s, h, dist, strength=1., on=None):
        x = s.n('Bump'); x.inputs['Distance'].default_value = dist; s.put(x.inputs['Strength'], strength); s.l(h, x.inputs['Height'])
        if on: s.l(on, x.inputs['Normal'])
        return x.outputs[0]
    def done(s, shader): s.l(shader, s.n('OutputMaterial').inputs[0]); return s.m


HAZE = (.10, .105, .15); air = []


def haze(b, shader, reach):
    """Air: far things fade to a dusk colour, so the edge of the data is never seen. It thins as the camera climbs."""
    v = b.val(reach); air.append((v, reach)); d = b.n('CameraData').outputs['View Distance']; f = b.math('SUBTRACT', 1, b.math('EXPONENT', b.math('MULTIPLY', b.math('POWER', b.math('DIVIDE', d, v), 2.2), -1)))
    e = b.n('Emission'); e.inputs[0].default_value = (*HAZE, 1); mx = b.n('MixShader'); b.l(f, mx.inputs[0]); b.l(shader, mx.inputs[1]); b.l(e.outputs[0], mx.inputs[2]); return mx.outputs[0]


def sheet(name, box, Z, keep, mat):
    """A grid of heights as one mesh with its picture laid over it."""
    h, w = Z.shape; X = (np.linspace(box[0], box[2], w) - 90.35) * KX; Y = (np.linspace(box[3], box[1], h) - 23.75) * K
    v = np.stack([np.broadcast_to(X, (h, w)), np.broadcast_to(Y[:, None], (h, w)), Z], -1).astype('f').reshape(-1, 3)
    i = np.arange(h * w).reshape(h, w); q = np.stack([i[1:, :-1], i[1:, 1:], i[:-1, 1:], i[:-1, :-1]], -1).reshape(-1, 4)
    if keep is not None: q = q[keep.ravel()[q].any(1)]
    me = bpy.data.meshes.new(name); me.vertices.add(len(v)); me.vertices.foreach_set('co', v.ravel()); me.loops.add(q.size); me.loops.foreach_set('vertex_index', q.ravel().astype('i')); me.polygons.add(len(q)); me.polygons.foreach_set('loop_start', np.arange(0, q.size, 4, dtype='i'))
    me.update(calc_edges=True); me.shade_smooth(); uv = me.uv_layers.new(name='UV'); r, c = np.divmod(q.ravel(), w); uv.data.foreach_set('uv', np.stack([(c + .5) / w, 1 - (r + .5) / h], 1).astype('f').ravel())
    me.materials.append(mat); o = bpy.data.objects.new(name, me); col.objects.link(o); return o


time_, lit, flow = [], [], []                                             # sockets the animation drives

# the country: satellite colour, rivers that catch the light, everything outside the coast cut away
b = M('country'); im = b.tex('map_near.png'); riv = b.tex('map_river.png', True).outputs[0]; pos = b.n('SeparateXYZ'); b.l(b.n('NewGeometry').outputs['Position'], pos.inputs[0]); p = b.n('BsdfPrincipled')
t_ = b.val(); time_.append(t_); L_ = b.val(1); lit.append(L_); F_ = b.val(-20); flow.append(F_); wet = b.step(.2, .7, riv)
c = b.mix(im.outputs[0], (1.12, 1.06, .92), 1, 'MULTIPLY'); g = b.n('RGBToBW'); b.l(c, g.inputs[0]); b.l(b.mix(b.mix(g.outputs[0], (.16, .17, .18), 1, 'MULTIPLY'), c, L_), p.inputs['Base Color'])
b.l(b.math('SUBTRACT', .92, b.math('MULTIPLY', wet, .74)), p.inputs['Roughness']); p.inputs['Specular IOR Level'].default_value = .45
b.l(b.bump(b.noise(9, 3, t_), .012, wet, b.bump(g.outputs[0], .035, .55)), p.inputs['Normal'])
wave = b.math('SUBTRACT', b.math('ADD', pos.outputs[1], b.math('MULTIPLY', b.noise(.35, 2), 2.2)), F_)   # runs from north to south
front = b.math('EXPONENT', b.math('MULTIPLY', b.math('POWER', b.math('DIVIDE', wave, 1.15), 2), -1)); after = b.step(0, 2, wave)
e = b.n('Emission'); b.l(b.mix((.10, .62, .70), (1, .55, .16), front), e.inputs[0]); b.l(b.math('MULTIPLY', wet, b.math('ADD', b.math('MULTIPLY', front, 2.4), b.math('MULTIPLY', after, .10))), e.inputs[1])
a = b.n('AddShader'); b.l(p.outputs[0], a.inputs[0]); b.l(e.outputs[0], a.inputs[1]); cut = b.n('MixShader'); b.l(b.math('GREATER_THAN', im.outputs[1], .5), cut.inputs[0]); b.l(b.n('BsdfTransparent').outputs[0], cut.inputs[1]); b.l(haze(b, a.outputs[0], 95), cut.inputs[2])
country = b.done(cut.outputs[0])
H = np.load(f'{MAP}/map_h.npy'); soft = np.load(f'{MAP}/map_soft.npy'); sy, sx = soft.shape[0] / H.shape[0], soft.shape[1] / H.shape[1]
on = soft[(np.arange(H.shape[0]) * sy).astype(int)][:, (np.arange(H.shape[1]) * sx).astype(int)] > .02
root = bpy.data.objects.new('country', None); col.objects.link(root); o = sheet('country', NEAR, tall(H), on, country); o.parent = root
at = lambda lon, lat: float(tall(H[min(H.shape[0] - 1, max(0, int((NEAR[3] - lat) / (NEAR[3] - NEAR[1]) * H.shape[0]))), min(H.shape[1] - 1, max(0, int((lon - NEAR[0]) / (NEAR[2] - NEAR[0]) * H.shape[1])))]))

# its cut edge: a wall of earth and a fine gold rim
b = M('earth'); p = b.n('BsdfPrincipled'); pos = b.n('SeparateXYZ'); b.l(b.n('TexCoord').outputs['Object'], pos.inputs[0]); s_ = b.math('ADD', b.math('MULTIPLY', pos.outputs[2], 26), b.math('MULTIPLY', b.noise(2.5, 5), 3)); band = b.n('TexWhiteNoise', noise_dimensions='1D'); b.l(b.math('FLOOR', s_), band.inputs['W'])
b.l(b.mix((.05, .032, .020), (.19, .115, .06), band.outputs[0]), p.inputs['Base Color']); p.inputs['Roughness'].default_value = .9; earth = b.done(haze(b, p.outputs[0], 95))
b = M('gold'); G_ = b.val(0); e = b.n('Emission'); e.inputs[0].default_value = (1, .56, .17, 1); b.l(G_, e.inputs[1]); p = b.n('BsdfPrincipled'); p.inputs['Base Color'].default_value = (.9, .55, .2, 1); p.inputs['Metallic'].default_value = 1; p.inputs['Roughness'].default_value = .3; a = b.n('AddShader'); b.l(e.outputs[0], a.inputs[0]); b.l(p.outputs[0], a.inputs[1]); mx = b.n('MixShader'); b.l(b.math('GREATER_THAN', G_, .02), mx.inputs[0]); b.l(b.n('BsdfTransparent').outputs[0], mx.inputs[1]); b.l(a.outputs[0], mx.inputs[2]); gold = b.done(mx.outputs[0])
b = M('border'); B_ = b.val(0); e = b.n('Emission'); e.inputs[0].default_value = (1, .70, .34, 1); b.l(B_, e.inputs[1]); mx = b.n('MixShader'); b.l(b.math('MINIMUM', B_, .8), mx.inputs[0]); b.l(b.n('BsdfTransparent').outputs[0], mx.inputs[1]); b.l(e.outputs[0], mx.inputs[2]); border = b.done(mx.outputs[0]); border.surface_render_method = 'BLENDED'


def line(pts, r, mat, lift):
    c = bpy.data.curves.new('l', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 1; s = c.splines.new('POLY'); s.points.add(len(pts) - 1)
    for i, (x, y) in enumerate(pts): s.points[i].co = (*world(x, y), at(x, y) + lift, 1)
    c.materials.append(mat); o = bpy.data.objects.new('line', c); o.parent = root; col.objects.link(o)


def fine(pts, step=.03):                       # extra points, so lines and walls follow the hills
    o = []
    for (x, y), (X, Y) in zip(pts, pts[1:]): k = max(1, int(math.hypot(X - x, Y - y) / step)); o += [(x + (X - x) * i / k, y + (Y - y) * i / k) for i in range(k)]
    return o + [tuple(pts[-1])]


for ring in LINES['edge']:
    q = fine(ring); k = len(q); v = [(*world(*z), at(*z)) for z in q] + [(*world(*z), -.9) for z in q]
    me = bpy.data.meshes.new('wall'); me.from_pydata(v, [], [(i, i + 1, k + i + 1, k + i) for i in range(k - 1)]); me.materials.append(earth); o = bpy.data.objects.new('wall', me); o.parent = root; col.objects.link(o); line(q, .012, gold, .004)
for l in LINES['borders']: line(fine(l), .0075, border, .012)

# the land around, dim, with the sea of the bay
b = M('around'); im = b.tex('map_wide.png').outputs[0]; bay = b.tex('map_bay.png', True).outputs[0]; p = b.n('BsdfPrincipled'); t_ = b.val(); time_.append(t_); D_ = b.val(1)
g = b.n('RGBToBW'); b.l(im, g.inputs[0]); b.l(b.mix(b.mix(im, (0, 0, 0), 1, 'MIX'), b.mix(g.outputs[0], im, b.math('ADD', .55, b.math('MULTIPLY', bay, .45))), D_), p.inputs['Base Color']); b.l(b.math('SUBTRACT', .95, b.math('MULTIPLY', bay, .80)), p.inputs['Roughness'])
b.l(b.bump(b.noise(3.2, 7, t_), .05, b.math('MULTIPLY', bay, .55), b.bump(g.outputs[0], .04, .6)), p.inputs['Normal']); around = b.done(haze(b, p.outputs[0], 52))
def gaussian(a, k=(.06, .24, .40, .24, .06)):
    for _ in range(2): a = sum(w_ * np.roll(a, i - 2, 0) for i, w_ in enumerate(k)); a = sum(w_ * np.roll(a, i - 2, 1) for i, w_ in enumerate(k))
    return np.maximum(a, 0)


Hw = np.load(f'{MAP}/map_wide_h.npy'); Zw = tall(gaussian(Hw)); hh, ww = Hw.shape; lon = np.linspace(WIDE[0], WIDE[2], ww); lat = np.linspace(WIDE[3], WIDE[1], hh); yi = ((NEAR[3] - lat) / (NEAR[3] - NEAR[1]) * soft.shape[0]).astype(int); xi = ((lon - NEAR[0]) / (NEAR[2] - NEAR[0]) * soft.shape[1]).astype(int)
ok = (yi[:, None] >= 0) & (yi[:, None] < soft.shape[0]) & (xi[None] >= 0) & (xi[None] < soft.shape[1]); under = np.where(ok, soft[np.clip(yi, 0, soft.shape[0] - 1)][:, np.clip(xi, 0, soft.shape[1] - 1)], 0) > .5
deep = under.copy()
for _ in range(3): deep = deep & np.roll(deep, 1, 0) & np.roll(deep, -1, 0) & np.roll(deep, 1, 1) & np.roll(deep, -1, 1)   # it only dips well inside, where nobody can look
Zw = np.where(deep, -.5, np.where(under, Zw * .6 - .03, Zw - .012)); sheet('around', WIDE, Zw, None, around)

# 64 lights: a spark, a beam and a pool of light on the ground
b = M('spark'); e = b.n('Emission'); e.inputs[0].default_value = (1, .60, .24, 1); e.inputs[1].default_value = 14; spark = b.done(e.outputs[0])
def glow(name, power, fall):
    b = M(name); e = b.n('Emission'); e.inputs[0].default_value = (1, .50, .15, 1); e.inputs[1].default_value = power; mx = b.n('MixShader'); b.l(fall(b), mx.inputs[0]); b.l(b.n('BsdfTransparent').outputs[0], mx.inputs[1]); b.l(e.outputs[0], mx.inputs[2]); m = b.done(mx.outputs[0]); m.surface_render_method = 'BLENDED'; return m
def up(b): s = b.n('SeparateXYZ'); b.l(b.n('TexCoord').outputs['Generated'], s.inputs[0]); return b.math('POWER', b.math('SUBTRACT', 1, s.outputs[2]), 2.4)
def ring(b): s = b.n('VectorMath', operation='LENGTH'); b.l(b.n('TexCoord').outputs['Object'], s.inputs[0]); return b.math('MULTIPLY', b.math('POWER', b.math('MAXIMUM', 0, b.math('SUBTRACT', 1, s.outputs[1])), 2.6), .85)
beam, pool = glow('beam', 4, up), glow('pool', 2.2, ring); N = 10; circ = [(math.cos(i * math.tau / N), math.sin(i * math.tau / N)) for i in range(N)]
bm = bpy.data.meshes.new('beam'); bm.from_pydata([(x * .010, y * .010, z) for z in (0, 1) for x, y in circ], [], [(i, (i + 1) % N, N + (i + 1) % N, N + i) for i in range(N)]); bm.materials.append(beam)
pm = bpy.data.meshes.new('pool'); pm.from_pydata([(-1, -1, 0), (1, -1, 0), (1, 1, 0), (-1, 1, 0)], [], [(0, 1, 2, 3)]); pm.materials.append(pool)
sb = bpy.data.meshes.new('spark'); r = .034; sb.from_pydata([(r, 0, 0), (0, r, 0), (-r, 0, 0), (0, -r, 0), (0, 0, r * 1.5), (0, 0, -r * 1.5)], [], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4), (1, 0, 5), (2, 1, 5), (3, 2, 5), (0, 3, 5)]); sb.materials.append(spark)
pins = []
for s in SITES:
    x, y = world(s['lon'], s['lat']); z = at(s['lon'], s['lat']); T = []
    for nm, me in (('spark', sb), ('beam', bm), ('pool', pm)): o = bpy.data.objects.new(nm, me); o.location = (x, y, z + .02); o.parent = root; col.objects.link(o); T.append(o); o.visible_shadow = False
    pins.append((T, y, z))
order = sorted(range(64), key=lambda i: pins[i][1]); rank = {i: k for k, i in enumerate(order)}

# thin cloud the camera drops through at the start
clouds = []
for z, sc_, dens in ((2.5, .30, .62), (3.6, .22, .60)):
    b = M('cloud'); t_ = b.val(); time_.append(t_); A_ = b.val(1); lit_ = b.n('Emission'); lit_.inputs[0].default_value = (.62, .47, .42, 1); lit_.inputs[1].default_value = .55; mx = b.n('MixShader'); d = b.n('CameraData').outputs['View Distance']
    f = b.math('MULTIPLY', b.math('MULTIPLY', b.step(dens - .08, dens + .16, b.noise(sc_, 9, t_)), .55), b.math('MULTIPLY', A_, b.math('MULTIPLY', b.step(1.5, 6, d), b.math('SUBTRACT', 1, b.step(22, 42, d))))); b.l(f, mx.inputs[0]); b.l(b.n('BsdfTransparent').outputs[0], mx.inputs[1]); b.l(lit_.outputs[0], mx.inputs[2]); m = b.done(mx.outputs[0]); m.surface_render_method = 'BLENDED'
    me = bpy.data.meshes.new('cloud'); me.from_pydata([(-50, -50, z), (50, -50, z), (50, 50, z), (-50, 50, z)], [], [(0, 1, 2, 3)]); me.materials.append(m); o = bpy.data.objects.new('cloud', me); o.visible_shadow = False; col.objects.link(o); clouds.append((o, A_))

W = bpy.data.worlds.new('w'); sc.world = W; W.use_nodes = True; nt = W.node_tree; bg = next(x for x in nt.nodes if x.type == 'BACKGROUND'); lp = nt.nodes.new('ShaderNodeLightPath'); tc = nt.nodes.new('ShaderNodeTexCoord'); sp = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Generated'], sp.inputs[0])
rp = nt.nodes.new('ShaderNodeValToRGB'); nt.links.new(sp.outputs[2], rp.inputs[0]); E = rp.color_ramp.elements; E[0].position = 0; E[0].color = (*HAZE, 1); E[1].position = .5; E[1].color = (.012, .022, .055, 1)
for q, c in ((.03, (.34, .22, .19)), (.09, (.20, .15, .19)), (.2, (.05, .06, .12))): x = E.new(q); x.color = (*c, 1)
nt.links.new(rp.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = 1
for az, el, pwr, c, sh in ((-62, 21, 4.6, (1, .70, .42), True), (125, 38, .7, (.36, .62, 1), False)):   # low evening sun from the west rakes across the hills
    a, h_ = math.radians(az), math.radians(el); d = Vector((math.sin(a) * math.cos(h_), math.cos(a) * math.cos(h_), math.sin(h_))); L = bpy.data.objects.new('l', bpy.data.lights.new('l', 'SUN')); L.data.energy = pwr; L.data.color = c; L.data.use_shadow = sh; L.data.angle = .01; L.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); col.objects.link(L)
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); cam.data.clip_end = 500; cam.data.clip_start = .1; col.objects.link(cam); sc.camera = cam
r = sc.render; r.engine = 'BLENDER_EEVEE'; sc.eevee.use_raytracing = False; sc.eevee.taa_render_samples = 10; sc.eevee.shadow_resolution_scale = .3; r.resolution_x, r.resolution_y = size; r.image_settings.file_format = 'JPEG'; r.image_settings.quality = 95; r.use_persistent_data = True
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = .25
mixv = lambda a, b, t: tuple(x + (y - x) * t for x, y in zip(a, b))
os.makedirs(f'{out}/{kind}', exist_ok=True); t0 = time.time()
for f in only or range(n):
    p = f'{out}/{kind}/{f:04d}.jpg'
    if os.path.exists(p) and not only: continue
    u = f / (n - 1); t = f / 24; go = kind == 'open'
    for s in time_: s.default_value = t * .12
    wake = sm(.16, .44, u) if go else 1; rise = sm(.30, .58, u) if go else 1
    for s in lit: s.default_value = .62 + .38 * wake
    flow[0].default_value = 13 - 27 * sm(.06, .58, u) if go else -14
    root.location.z = .42 * rise; G_.default_value = (3.2 * sm(.28, .46, u) - 1.4 * sm(.5, .8, u)) if go else 1.8; B_.default_value = .75 * sm(.48, .66, u) if go else .75; D_.default_value = 1 - .50 * rise
    for o, A in clouds: A.default_value = 1 - sm(.22, .48, u) if go else 0; o.hide_render = A.default_value < .01
    for i, ((s, bm_, pl), y, z) in enumerate(pins):
        k = sm(.46 + rank[i] / 64 * .26, .53 + rank[i] / 64 * .26, u) if go else 1; pop = math.sin(k * math.pi); tw = .85 + .15 * math.sin(t * 2.1 + i * 2.4)
        s.scale = (max(1e-4, k * (1 + .8 * pop)),) * 3; s.location.z = z + .07 + .01 * math.sin(t * 1.6 + i); bm_.scale = (max(1e-4, k), max(1e-4, k), max(1e-4, k * .50 * tw + 1.1 * pop)); pl.scale = (max(1e-4, k * (.30 + .35 * pop) * tw),) * 2 + (1,); pl.location.z = z + .03
    if go:                                     # low over the bay, then up and back until the whole country is in frame
        q = sm(.05, .86, u) * .9 + .1 * u; tgt = mixv((.3, -3.2, .3), (-.1, -.9, 0), sm(0, .7, u)); az = -.20 + .20 * q; el = .15 + .98 * q ** 1.15; d = 8.5 + 25 * q ** 1.25; lens = 30 + 8 * q
    else: tgt = (-.1, -.9, 0); az = .03 + .06 * u; el = 1.13 - .05 * u; d = 33.5 + 3.5 * u; lens = 38   # any further back and the corner of the map shows
    for v, k in air: v.default_value = k * max(1, (d - 8) / 9)
    T = Vector(tgt); cam.location = T + Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el))) * d; cam.rotation_euler = (T - cam.location).to_track_quat('-Z', 'Y').to_euler(); cam.data.lens = lens
    r.filepath = p; bpy.ops.render.render(write_still=True)
print(f'DONE map {kind} {time.time() - t0:.0f}s')
