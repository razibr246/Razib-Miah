"""Renders the landmarks in full scenery for the film and the district cards. Same models, land and trees as the web page.
blender -b --factory-startup -P tools/atlas/film.py -- OUT <slug[:frames]> ... [--still] [--size 1920x1080] [--samples 24] [--only a,b,c]
A slug with frames renders a moving shot into OUT/<slug>/0000.jpg...; --still renders one picture, OUT/<slug>.jpg.
SKIES must point to a folder with the three Poly Haven skies (see SKY)."""
import bpy, sys, os, json, math, random, time
import numpy as np
from mathutils import Vector, Matrix, Euler
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
MATS = json.load(open(f'{ROOT}/assets/atlas/materials.json'))
ATLAS = {s['slug']: s for s in json.load(open(f'{ROOT}/data/atlas.json'))['sites']}
SKIES = os.environ.get('SKIES', '')
rad = math.radians
# file, where its sun is (0..1 across), brightness of sky, sun colour and strength, sun height, exposure, lit windows
SKY = {
    'day':    ('sunflowers_puresky', .600, 1.5, (1, .92, .78), 5.2, 40, -.12, 0),
    'golden': ('evening_road_01_puresky', .597, .72, (1, .74, .46), 7.6, 17, .0, .5),
    'dusk':   ('belfast_sunset_puresky', .605, .30, (1, .55, .34), 1.7, 9, .1, 2.6),
    'night':  ('kloppenheim_06_puresky', .612, .035, (.62, .74, 1), .35, 38, .55, 6.0)}


def lin(h):
    h = h.lstrip('#')
    return tuple(((int(h[i:i + 2], 16) / 255 + .055) / 1.055) ** 2.4 if int(h[i:i + 2], 16) > 10 else int(h[i:i + 2], 16) / 3294.6 for i in (0, 2, 4))


def smooth(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def fbm(x, y):
    return np.sin(x * 1.7 + y * .6) * .5 + np.sin(x * .9 - y * 1.9 + 1.3) * .3 + np.sin(x * 3.1 + y * 2.7 + 4) * .2


def ground(s, x, z):
    """The same land as ground() in js/atlas/phenomena.js; z points towards the visitor (= minus Blender's y)."""
    e = s['env']; Rb = s['Rb']; lo, hi = s['lo'], s['hi']
    r = np.hypot(x - s['cx'], z - s['cz']); h = np.zeros_like(r)
    if e.get('hill'): h = h - e['hill'] * smooth(Rb * .98, Rb * 2.7, r)
    if e.get('hills'): h = h + e['hills'] * smooth(Rb * 1.5 + 30, Rb * 3 + 170, r) * (.62 + .5 * fbm(x / 110, z / 110)) * (smooth(e['water'][1] + 4, e['water'][1] + 190, np.abs(x)) if (e.get('water') or [0])[0] == 'lake' else 1)
    h = h + fbm(x / 23, z / 23) * .35 * smooth(Rb * 1.1, Rb * 1.6, r)
    w = e.get('water')
    if w:
        d = None
        if w[0] == 'front': d = smooth(0, 7, z + w[1]) * (1 - smooth(Rb * 1.4 + 40, Rb * 1.4 + 62, z + w[1])) * (1 - smooth(Rb * 1.7 + 10, Rb * 1.7 + 34, np.abs(x)))
        if w[0] == 'back': d = smooth(0, 6, -z - w[1]) * (1 - smooth(48, 58, -z - w[1]))
        if w[0] == 'moat': d = smooth(w[1], w[1] + 7, r + fbm(x / 40, z / 40) * 5) * (1 - smooth(w[2] - 14, w[2], r))
        if w[0] == 'lake': d = 1 - smooth(w[1] - 6, w[1] + 9, np.abs(x) + fbm(z / 30, np.full_like(z, 2.)) * 9 * smooth(8, 40, np.abs(z)))
        if d is not None: h = np.minimum(h, h + (-4.2 - h) * d)
        else: h = -9 + 12 * smooth(520, 700, np.abs(z))
    if e.get('sunk'): h = np.where((np.abs(x) < 34) & (np.abs(z) < 23), -3.6, h)
    return h


def vnoise(x, y):
    """The same soft noise as ns() in js/atlas/life.js, near enough."""
    i, j = np.floor(x), np.floor(y); f, g = x - i, y - j; f, g = f * f * (3 - 2 * f), g * g * (3 - 2 * g); h = lambda a, b: np.modf(np.abs(np.sin(a * 127.1 + b * 311.7)) * 43758.5453)[0]
    return (h(i, j) * (1 - f) + h(i + 1, j) * f) * (1 - g) + (h(i, j + 1) * (1 - f) + h(i + 1, j + 1) * f) * g


def cover(s):
    """What has happened to the ground, as in coverMap and SOIL in js/atlas/life.js: the footpath from the front of the building, wear
    along the walls, and paddy fields (or forest, in the hills) further out. Leaves two pictures for soil() and the path for the walkers."""
    e = s['env']; w = (e.get('water') or [0])[0]; hills = e.get('hills', 0); n, half = 1536, 420.; cell = 2 * half / n; x0, z0 = s['cx'] - half, s['cz'] - half
    c = (np.arange(n) + .5) * cell; X, Z = np.meshgrid(c + x0, c + z0); W, T = np.zeros((n, n), 'f'), np.zeros((n, n), 'f'); s['road'] = []; rn = np.random.default_rng(3)
    for ob, v in s['parts']:                   # stamp out everything that lies on the ground
        ob.data.calc_loop_triangles(); q = np.empty(len(ob.data.loop_triangles) * 3, 'i'); ob.data.loop_triangles.foreach_get('vertices', q); a = v[q.reshape(-1, 3)]; a = a[a[:, :, 2].min(1) < .55]
        if not len(a): continue
        k = np.minimum(60000, np.linalg.norm(np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0]), axis=1) / 2 / cell ** 2 * 7 + 3).astype(int); a = np.repeat(a, k, 0); u = rn.random((len(a), 2)); u = np.where(u.sum(1, keepdims=True) > 1, 1 - u, u)
        q = a[:, 0] + (a[:, 1] - a[:, 0]) * u[:, :1] + (a[:, 2] - a[:, 0]) * u[:, 1:]; i, j = ((q[:, 0] - x0) / cell).astype(int), ((-q[:, 1] - z0) / cell).astype(int); ok = (i >= 0) & (j >= 0) & (i < n) & (j < n); W[j[ok], i[ok]] = 1
    if w not in ('river', 'lake') and not e.get('town'):
        mid, span = int((s['cx'] - x0) / cell), math.ceil(s['Rb'] / cell); B = W[:, mid - span:mid + span]; rows = np.nonzero(B.sum(1) * cell > 1.7)[0]
        if len(rows):
            f = rows[-1]; i = np.nonzero(B[max(0, f - math.ceil(1.2 / cell)):f + 1])[1]; px = x0 + (i.mean() + mid - span + .5) * cell; wide = min(2.1, max(.9, (s['hi'][0] - s['lo'][0]) * .06))
            for j in range(f - 1, n):
                go = (j - f) * cell; k = float(smooth(3, 45, go)); x = px + k * (math.sin(go * .055) * 3.4 + math.sin(go * .021 + 1) * 6); z = c[j] + z0
                if go > 2 and float(ground(s, np.array(x), np.array(z))) < (-.45 if w else -1e3): break
                if go > 1: s['road'].append((x, z))
                T[j] = 1 - smooth(wide * .7, wide * 1.5 + cell * .5, np.abs(X[j] - x))
    s['trod'] = lambda x, z: T[min(n - 1, max(0, int((z - z0) / cell))), min(n - 1, max(0, int((x - x0) / cell)))]
    r = 2
    for _ in range(2): W = sum(np.roll(W, k, 0) for k in range(-r, r + 1)) / (2 * r + 1); W = sum(np.roll(W, k, 1) for k in range(-r, r + 1)) / (2 * r + 1)
    kind = -1 if hills > 12 else 0 if e.get('town') or e.get('hill') or hills or w == 'river' else 1; r0 = s['R'] * (1.9 if kind < 0 else 3.1) + (16 if kind < 0 else 34); s['farm'] = kind == 1
    n1, n2, n4 = vnoise(X * .045, Z * .045), vnoise(X * .21, Z * .21), vnoise(X * 1.3, Z * 1.3); out = smooth(r0, r0 + 14, np.hypot(X - s['cx'], Z - s['cz']) + 18 * (n1 - .5))
    worn = np.maximum(smooth(.34, .62, T + (n2 - .5) * .35 + (n4 - .5) * .25), .8 * smooth(.30, .95, W + (n2 - .5) * .6 + (n4 - .5) * .3))
    h2 = lambda a, b: np.modf(np.abs(np.sin(a * 127.1 + b * 311.7)) * 43758.5453)[0]; u, v = .94 * X - .34 * Z, .34 * X + .94 * Z; q = 3 * vnoise(u * .03, v * .03), 3 * vnoise(u * .03 + 7, v * .03 + 7); u, v = u + q[0], v + q[1]
    row = np.floor(v / 27); u = u + h2(row, 3.) * 31; wd = 34 + 22 * h2(row, 9.); cx = np.floor(u / wd); fx, fy = u - cx * wd, v - row * 27; edge = np.minimum(np.minimum(fx, wd - fx), np.minimum(fy, 27 - fy)); k = h2(cx + .5, row + .5)[..., None]
    P = np.where(k < .34, (.11, .25, .04), np.where(k < .62, (.23, .30, .06), np.where(k < .86, (.46, .31, .08), (.17, .13, .08)))) * (.86 + .28 * vnoise(X * .35, Z * .35))[..., None]
    for name, a in (('cover', (worn, out * smooth(.5, 1.3, edge) * (kind == 1), out * (.65 + .35 * n1) * (.6 + .8 * n2) * (kind == -1), W)), ('paddy', (P[..., 0], P[..., 1], P[..., 2], np.ones_like(W)))):
        im = bpy.data.images.new(name, n, n, alpha=True, float_buffer=True, is_data=True); im.pixels.foreach_set(np.stack(a, -1)[::-1].astype('f').ravel()); im.update(); im.pack()
    s['rect'] = (x0, -(z0 + 2 * half), 2 * half); RECT[:] = s['rect']


RECT = [0, 0, 1]


class N:
    """Short names for building a node material."""
    def __init__(s, name):
        s.m = bpy.data.materials.new(name); s.m.use_nodes = True; s.t = s.m.node_tree; s.t.nodes.clear()
    def n(s, kind, **kw):
        x = s.t.nodes.new('ShaderNode' + kind)
        for k, v in kw.items(): setattr(x, k, v)
        return x
    def l(s, a, b): s.t.links.new(a, b)
    def math(s, op, a, b=None, c=None):
        x = s.n('Math', operation=op)
        for i, v in enumerate((a, b, c)):
            if v is None: continue
            if isinstance(v, (int, float)): x.inputs[i].default_value = v
            else: s.l(v, x.inputs[i])
        return x.outputs[0]
    def mul(s, a, b, blend='MULTIPLY', f=1.):
        x = s.n('Mix', data_type='RGBA', blend_type=blend)
        for i, v in ((0, f), (6, a), (7, b)):
            if isinstance(v, (int, float)): x.inputs[i].default_value = v
            elif isinstance(v, tuple): x.inputs[i].default_value = (*v[:3], 1)
            else: s.l(v, x.inputs[i])
        return x.outputs[2]
    def tex(s, name, kind='col', scale=None, vec=None):
        x = s.n('TexImage'); x.image = bpy.data.images.load(f'{ROOT}/assets/atlas/tex/{name}{"_" + kind if kind else ""}.webp', check_existing=True)
        if kind == 'nor': x.image.colorspace_settings.name = 'Non-Color'
        if vec is None: vec = s.n('TexCoord').outputs['UV']
        if scale:
            m = s.n('Mapping'); m.inputs['Scale'].default_value = (scale,) * 3; s.l(vec, m.inputs[0]); vec = m.outputs[0]
        s.l(vec, x.inputs[0]); return x


RIG = {}


def shared(name, v=0.):
    """One number that many materials read; it lives in a tiny node group."""
    if name not in RIG:
        g = bpy.data.node_groups.new(name, 'ShaderNodeTree'); g.interface.new_socket('v', in_out='OUTPUT', socket_type='NodeSocketFloat')
        a = g.nodes.new('ShaderNodeValue'); o = g.nodes.new('NodeGroupOutput'); g.links.new(a.outputs[0], o.inputs[0]); RIG[name] = (g, a)
        a.outputs[0].default_value = v
    return RIG[name][0]


def setv(name, v): shared(name); RIG[name][1].outputs[0].default_value = v


def use(b, name):
    x = b.t.nodes.new('ShaderNodeGroup'); x.node_tree = shared(name); return x.outputs[0]


# how much each material shows its years, as in js/atlas/phenomena.js
AGE = dict(aged=1, oldbrick=.9, brick=.75, stone=.75, tile=.8, redbrick=.5, terra=.5, paving=.6, plaster=.5, concrete=.5, tin=.45, wood=.4, paint=.2, marble=.14)


def weather(b, c, K):
    """Rain streaks down the walls, damp near the ground and moss on ledges: WEATHER in js/atlas/phenomena.js."""
    g = b.n('NewGeometry'); q = b.n('SeparateXYZ'); b.l(g.outputs['Position'], q.inputs[0]); nz = b.n('SeparateXYZ'); b.l(g.outputs['Normal'], nz.inputs[0])
    def noise(sx, sz, d=1):
        m = b.n('Mapping'); m.inputs['Scale'].default_value = (sx, sx, sz); b.l(g.outputs['Position'], m.inputs[0]); x = b.n('TexNoise'); x.inputs['Scale'].default_value = 1; x.inputs['Detail'].default_value = d; b.l(m.outputs[0], x.inputs['Vector']); return x.outputs[0]
    def ramp(v, a, z, lo=0., hi=1.):
        r = b.n('MapRange', interpolation_type='SMOOTHSTEP'); r.inputs[1].default_value, r.inputs[2].default_value, r.inputs[3].default_value, r.inputs[4].default_value = a, z, lo, hi; b.l(v, r.inputs[0]); return r.outputs[0]
    big = ramp(noise(.42, .5, 3), .25, .75); up = ramp(b.math('ABSOLUTE', nz.outputs[2]), .25, .7, 1., 0.)
    drip = b.math('MULTIPLY', ramp(b.math('MULTIPLY', noise(2.7, .16), noise(.8, .11)), .20, .46), up)
    damp = b.math('MINIMUM', b.math('MULTIPLY', b.math('MULTIPLY', b.math('EXPONENT', b.math('MULTIPLY', b.math('MAXIMUM', q.outputs[2], 0), -.85)), up), b.math('ADD', b.math('MULTIPLY', big, .75), .45)), 1)
    moss = b.math('MULTIPLY', ramp(big, .52, .78), ramp(nz.outputs[2], .45, .9))
    v = b.n('CombineXYZ'); k = b.math('ADD', b.math('MULTIPLY', big, .36 * K), 1 - .20 * K); [b.l(k, i) for i in v.inputs]; c = b.mul(c, v.outputs[0]); bw = b.n('RGBToBW'); b.l(c, bw.inputs[0]); grey = b.mul(bw.outputs[0], (1.16, .98, .80)); c = b.mul(c, grey, 'MIX', b.math('MULTIPLY', b.math('ADD', big, .5), .30 * K))
    c = b.mul(c, b.mul(c, (.50, .47, .41)), 'MIX', b.math('MULTIPLY', drip, .62 * K)); c = b.mul(c, b.mul(c, (.44, .46, .35)), 'MIX', b.math('MULTIPLY', damp, .72 * K)); return b.mul(c, (.085, .105, .036), 'MIX', b.math('MULTIPLY', moss, .42 * K))


def land_mat(nm, buildup):
    d = MATS.get(nm, {'rough': .8}); b = N('m_' + nm); p = b.n('BsdfPrincipled')
    p.inputs['Roughness'].default_value = d.get('rough', .8); p.inputs['Metallic'].default_value = d.get('metal', 0)
    c = b.n('VertexColor').outputs[0]
    if d.get('color'): c = b.mul(c, lin(d['color']))
    if d.get('tex'):
        c = b.mul(c, b.tex(d['tex']).outputs[0]); nm_ = b.n('NormalMap'); nm_.inputs['Strength'].default_value = d.get('normal', 1)
        b.l(b.tex(d['tex'], 'nor').outputs[0], nm_.inputs['Color']); b.l(nm_.outputs[0], p.inputs['Normal'])
    if AGE.get(nm) and not isinstance(c, tuple): c = weather(b, c, AGE[nm])
    if d.get('flag'):
        uv = b.n('SeparateXYZ'); b.l(b.n('TexCoord').outputs['UV'], uv.inputs[0])
        dx = b.math('MULTIPLY', b.math('SUBTRACT', uv.outputs[0], .45), 10); dy = b.math('MULTIPLY', b.math('SUBTRACT', uv.outputs[1], .5), 6)
        disc = b.math('LESS_THAN', b.math('SQRT', b.math('ADD', b.math('MULTIPLY', dx, dx), b.math('MULTIPLY', dy, dy))), 2)
        c = b.mul(lin('#006a4e'), lin('#f42a41'), 'MIX', disc)
    b.l(c, p.inputs['Base Color']) if not isinstance(c, tuple) else None
    geo = b.n('NewGeometry'); sep = b.n('SeparateXYZ'); b.l(geo.outputs['Position'], sep.inputs[0])
    def cell(k):
        v = b.n('VectorMath', operation='SCALE'); v.inputs['Scale'].default_value = k; b.l(geo.outputs['Position'], v.inputs[0])
        f = b.n('VectorMath', operation='FLOOR'); b.l(v.outputs[0], f.inputs[0]); w = b.n('TexWhiteNoise', noise_dimensions='3D'); b.l(f.outputs[0], w.inputs[0]); return w.outputs[0]
    glow = None
    if d.get('window'):
        glow = b.math('MULTIPLY', b.math('ADD', b.math('MULTIPLY', cell(.33), 1.0), .25), use(b, 'night'))
    last = p.outputs[0]
    if glow is not None:
        e = b.n('Emission'); e.inputs[0].default_value = (1, .50, .17, 1); b.l(glow, e.inputs[1]); a = b.n('AddShader'); b.l(last, a.inputs[0]); b.l(e.outputs[0], a.inputs[1]); last = a.outputs[0]
    if buildup:                                # everything above a rising line is hidden; the line itself glows
        band = use(b, 'band')
        ed = b.math('SUBTRACT', b.math('SUBTRACT', sep.outputs[2], use(b, 'rise')), b.math('MULTIPLY', band, b.math('SUBTRACT', b.math('MULTIPLY', cell(2.3), .9), .2)))
        hot = b.math('EXPONENT', b.math('DIVIDE', b.math('MULTIPLY', b.math('ABSOLUTE', b.math('ADD', ed, b.math('MULTIPLY', band, .12))), -5), band))
        e = b.n('Emission'); e.inputs[0].default_value = (1, .30, .05, 1); b.l(b.math('MULTIPLY', hot, 5), e.inputs[1])
        a = b.n('AddShader'); b.l(last, a.inputs[0]); b.l(e.outputs[0], a.inputs[1])
        mx = b.n('MixShader'); b.l(b.math('GREATER_THAN', ed, b.math('MULTIPLY', band, .45)), mx.inputs[0]); b.l(a.outputs[0], mx.inputs[1]); b.l(b.n('BsdfTransparent').outputs[0], mx.inputs[2]); last = mx.outputs[0]
    b.l(last, b.n('OutputMaterial').inputs[0]); return b.m


def gust(b, pos):
    """Strength of the wind at a place: broad gusts that travel over the land. The same idea as WIND in js/atlas/life.js."""
    q = b.n('SeparateXYZ'); b.l(pos, q.inputs[0]); t = use(b, 'time')
    a = b.math('ADD', b.math('MULTIPLY', q.outputs[0], .8), b.math('MULTIPLY', q.outputs[1], -.6)); c = b.math('ADD', b.math('MULTIPLY', q.outputs[0], -.6), b.math('MULTIPLY', q.outputs[1], -.8))
    ph = b.math('ADD', b.math('SUBTRACT', b.math('MULTIPLY', a, .075), b.math('MULTIPLY', t, 1.05)), b.math('MULTIPLY', b.math('SINE', b.math('ADD', b.math('MULTIPLY', c, .045), b.math('MULTIPLY', t, .13))), 1.6))
    w = b.math('ADD', b.math('MULTIPLY', b.math('SINE', ph), .5), .5); return b.math('ADD', b.math('MULTIPLY', b.math('MULTIPLY', w, w), .78), .22)


def shake(b, pos, scale, speed, amount):
    """A soft push in a changing direction; amount may be a socket."""
    x = b.n('TexNoise', noise_dimensions='4D'); x.inputs['Scale'].default_value = scale; x.inputs['Detail'].default_value = 1; b.l(pos, x.inputs['Vector']); b.l(b.math('MULTIPLY', use(b, 'time'), speed), x.inputs['W'])
    v = b.n('VectorMath', operation='SUBTRACT'); b.l(x.outputs['Color'], v.inputs[0]); v.inputs[1].default_value = (.5, .5, .5)
    k = b.n('VectorMath', operation='SCALE'); b.l(v.outputs[0], k.inputs[0]); b.l(amount, k.inputs['Scale']) if not isinstance(amount, (int, float)) else setattr(k.inputs['Scale'], 'default_value', amount); return k.outputs[0]


def blow(b, parts, reach):
    """Adds the pushes together and moves the surface by them."""
    v = parts[0]
    for q in parts[1:]: a = b.n('VectorMath', operation='ADD'); b.l(v, a.inputs[0]); b.l(q, a.inputs[1]); v = a.outputs[0]
    d = b.n('VectorDisplacement', space='WORLD'); d.inputs['Midlevel'].default_value = 0; d.inputs['Scale'].default_value = 1; b.l(v, d.inputs['Vector'])
    b.l(d.outputs[0], next(x for x in b.t.nodes if x.type == 'OUTPUT_MATERIAL').inputs['Displacement']); b.m.displacement_method = 'DISPLACEMENT'; b.m.max_vertex_displacement = reach


def lean(b, amount):
    c = b.n('CombineXYZ'); b.l(b.math('MULTIPLY', amount, .8), c.inputs[0]); b.l(b.math('MULTIPLY', amount, -.6), c.inputs[1]); return c.outputs[0]


def plant_mat(nm):
    b = N('p_' + nm); p = b.n('BsdfPrincipled'); p.inputs['Roughness'].default_value = .8; p.inputs['Specular IOR Level'].default_value = .2
    c = b.n('VertexColor').outputs[0]; out = p.outputs[0]
    if nm in ('bark', 'wood', 'tin'): c = b.mul(c, b.tex(nm).outputs[0])
    if nm in ('sprig', 'leaf'): c = b.mul(c, b.mul((.82, .92, .74), (1.20, 1.10, 1.08), 'MIX', b.n('ObjectInfo').outputs['Random']))      # no two trees the same green
    if nm in ('sprig', 'leaf', 'petal'):
        t = b.n('BsdfTranslucent')
        if nm == 'sprig':                      # the back of a card is lit like its front, so crowns do not go black
            g = b.n('NewGeometry'); fl = b.n('VectorMath', operation='SCALE'); b.l(g.outputs['Normal'], fl.inputs[0]); b.l(b.math('SUBTRACT', 1, b.math('MULTIPLY', g.outputs['Backfacing'], 2)), fl.inputs['Scale']); b.l(fl.outputs[0], p.inputs['Normal']); b.l(fl.outputs[0], t.inputs['Normal'])
        if nm == 'sprig': im = b.tex('sprig', ''); c = b.mul(c, im.outputs[0])
        c = b.mul(c, (2.1, 2.2, 1.7)); b.l(b.mul(c, (1.0, 1.1, .45)), t.inputs[0]); mx = b.n('MixShader'); mx.inputs[0].default_value = .42; b.l(out, mx.inputs[1]); b.l(t.outputs[0], mx.inputs[2]); out = mx.outputs[0]
        if nm == 'sprig':
            m2 = b.n('MixShader'); b.l(b.math('GREATER_THAN', im.outputs[1], .45), m2.inputs[0]); b.l(b.n('BsdfTransparent').outputs[0], m2.inputs[1]); b.l(out, m2.inputs[2]); out = m2.outputs[0]
    b.l(c, p.inputs['Base Color']); b.l(out, b.n('OutputMaterial').inputs[0])
    if nm in ('sprig', 'leaf'):
        pos = b.n('NewGeometry').outputs['Position']; ob = b.n('ObjectInfo').outputs['Location']; G = gust(b, ob); tc = b.n('TexCoord'); q = b.n('SeparateXYZ'); b.l(tc.outputs['Object'], q.inputs[0]); up = b.math('MAXIMUM', b.math('SUBTRACT', q.outputs[2], 1), 0)
        push = [lean(b, b.math('MULTIPLY', b.math('MULTIPLY', up, up), b.math('MULTIPLY', G, .0021)))]
        if nm == 'sprig':                      # twigs rock slowly; the leaves at their tips tremble faster
            uv = b.n('SeparateXYZ'); b.l(tc.outputs['UV'], uv.inputs[0]); tip = b.math('MULTIPLY', uv.outputs[1], uv.outputs[1])
            push += [shake(b, pos, .42, .55, b.math('MULTIPLY', G, .42)), shake(b, pos, 1.9, 2.1, b.math('MULTIPLY', b.math('MULTIPLY', G, tip), .34))]
        else:
            rr = b.math('ADD', b.math('MULTIPLY', q.outputs[0], q.outputs[0]), b.math('MULTIPLY', q.outputs[1], q.outputs[1])); push += [shake(b, pos, .30, .75, b.math('MULTIPLY', b.math('MULTIPLY', rr, G), .075))]
        blow(b, push, 1.2)
    return b.m


def soil(b, pos):
    def noise(s, d=3):
        x = b.n('TexNoise'); x.inputs['Scale'].default_value = s; x.inputs['Detail'].default_value = d; b.l(pos, x.inputs['Vector']); return x.outputs[0]
    A = b.mul(b.mul(b.tex('grass', 'col', .21, pos).outputs[0], b.tex('grass', 'col', .037, pos).outputs[0], 'MIX', .45), (.66, .90, .46))
    B = b.mul(b.tex('grass2', 'col', .17, pos).outputs[0], (1.35, 2.9, 3.0))   # this picture is much darker than the first, hence the lift
    r = b.n('MapRange'); r.inputs[1].default_value = .50; r.inputs[2].default_value = .80; b.l(noise(.06, 5), r.inputs[0])
    c = b.mul(A, B, 'MIX', r.outputs[0]); r2 = b.n('MapRange'); r2.inputs[3].default_value = .62; r2.inputs[4].default_value = 1.1; b.l(noise(.014), r2.inputs[0])
    cc = b.n('CombineXYZ'); [b.l(r2.outputs[0], cc.inputs[i]) for i in range(3)]; c = b.mul(c, cc.outputs[0])
    at = b.n('Mapping'); at.inputs['Location'].default_value = (-RECT[0] / RECT[2], -RECT[1] / RECT[2], 0); at.inputs['Scale'].default_value = (1 / RECT[2],) * 3; b.l(pos, at.inputs[0])
    def pic(name): x = b.n('TexImage', extension='MIRROR'); x.image = bpy.data.images[name]; b.l(at.outputs[0], x.inputs[0]); return x.outputs[0]
    k = b.n('SeparateColor'); b.l(pic('cover'), k.inputs[0]); worn, field, wood = k.outputs; bw = b.n('RGBToBW'); b.l(A, bw.inputs[0]); q = b.math('ADD', b.math('MULTIPLY', bw.outputs[0], 1.9), .45)
    v = b.n('VectorMath', operation='SCALE'); b.l(pic('paddy'), v.inputs[0]); b.l(q, v.inputs['Scale']); c = b.mul(c, v.outputs[0], 'MIX', field); c = b.mul(c, b.mul(c, (.34, .52, .42)), 'MIX', wood)
    c = b.mul(c, b.mul(b.tex('mud', 'col', .13, pos).outputs[0], (2.6, 2.0, 1.55)), 'MIX', worn)      # trodden earth
    z = b.n('SeparateXYZ'); b.l(pos, z.inputs[0]); m = b.n('MapRange'); m.inputs[1].default_value = -.3; m.inputs[2].default_value = -1.0; b.l(z.outputs[2], m.inputs[0])
    return b.mul(c, b.mul(b.tex('mud', 'col', .13, pos).outputs[0], (.8, .72, .6)), 'MIX', m.outputs[0]), noise


def grass_mat():
    b = N('land'); p = b.n('BsdfPrincipled'); p.inputs['Roughness'].default_value = .95; p.inputs['Specular IOR Level'].default_value = .15
    pos = b.n('NewGeometry').outputs['Position']; c, noise = soil(b, pos)
    b.l(c, p.inputs['Base Color']); bp = b.n('Bump'); bp.inputs['Strength'].default_value = .5; bp.inputs['Distance'].default_value = .15; b.l(noise(3.5, 6), bp.inputs['Height']); b.l(bp.outputs[0], p.inputs['Normal'])
    b.l(p.outputs[0], b.n('OutputMaterial').inputs[0]); return b.m


def blade_mat():
    """Blades take the colour of the soil they stand on, darker at the root and paler at the tip."""
    b = N('blades'); p = b.n('BsdfPrincipled'); p.inputs['Roughness'].default_value = .75; p.inputs['Specular IOR Level'].default_value = .25
    pos = b.n('NewGeometry').outputs['Position']; c, _ = soil(b, pos); k = b.n('SeparateColor'); b.l(b.n('VertexColor').outputs[0], k.inputs[0]); t, rnd, kind = k.outputs
    G = gust(b, pos); c = b.mul(b.mul(c, (.95, .95, .92)), b.mul(c, b.mul((1.75, 1.95, 1.30), (2.5, 2.2, 1.25), 'MIX', rnd)), 'MIX', t)
    fl = b.mul((.95, .95, .92), (1., .72, .06), 'MIX', b.math('GREATER_THAN', rnd, .5)); c = b.mul(c, fl, 'MIX', b.math('GREATER_THAN', kind, .5))
    b.l(c, p.inputs['Base Color']); tr = b.n('BsdfTranslucent'); b.l(b.mul(c, (1.2, 1.3, .6)), tr.inputs[0]); mx = b.n('MixShader'); mx.inputs[0].default_value = .30; b.l(p.outputs[0], mx.inputs[1]); b.l(tr.outputs[0], mx.inputs[2]); b.l(mx.outputs[0], b.n('OutputMaterial').inputs[0])
    tt = b.math('MULTIPLY', t, t); blow(b, [lean(b, b.math('MULTIPLY', tt, b.math('MULTIPLY', G, .22))), shake(b, pos, 1.6, 2.6, b.math('MULTIPLY', tt, .12))], .5); return b.m


def meadow(s, col, eyes, g_, wet, rg):
    """Grass wherever the moving camera looks, spread so that it is equally dense on screen near and far."""
    from mathutils.bvhtree import BVHTree
    np.random.seed(rg.randrange(1 << 30)); n = 95000; e = np.random.randint(0, len(eyes), n); E = np.array(eyes)[e]; f = np.array([s['focus'].x, s['focus'].y])
    to = f - E[:, :2]; D = np.hypot(to[:, 0], to[:, 1]); a = np.arctan2(to[:, 1], to[:, 0]) + np.random.uniform(-.56, .56, n); d = 1.6 * (D * 1.75 / 1.6) ** (np.random.random(n) ** .72)
    x, y = E[:, 0] + np.cos(a) * d, E[:, 1] + np.sin(a) * d; h = ground(s, x, -y); ok = (h > wet + .25) & (np.array([s['trod'](a_, -b_) for a_, b_ in zip(x, y)]) < .2)
    vs, fs, o = [], [], 0                      # keep off paving, floors and steps
    for ob, v in s['parts']:
        q = np.array([[k for k in p.vertices[:3]] for p in ob.data.polygons], 'i'); q4 = [tuple(p.vertices) for p in ob.data.polygons]; low = v[q][:, :, 2].min(1) < .6
        vs += v.tolist(); fs += [tuple(k + o for k in q4[i]) for i in np.nonzero(low)[0]]; o += len(v)
    if fs:
        tree = BVHTree.FromPolygons(vs, fs)
        for i in np.nonzero(ok & (np.hypot(x - s['cx'], y + s['cz']) < s['Rb'] * 1.6))[0]:
            if tree.ray_cast((x[i], y[i], .62), (0, 0, -1), .7)[0] or tree.ray_cast((x[i], y[i], -.05), (0, 0, 1), .7)[0]: ok[i] = False
    x, y, h, d = x[ok], y[ok], h[ok], d[ok]; n = len(x)
    if not n: return
    B = 5; wild = np.clip((fbm(x / 9 + 2, y / 9) + .75) / 1.3, 0, 1); H = (.16 + .36 * wild) * np.random.uniform(.65, 1.3, n)
    H, x, y, h, d = (np.repeat(q, B) for q in (H, x, y, h, d)); m = n * B; a = np.random.random(m) * 6.283; r = .03 + np.random.random(m) * .16 * (1 + d * .012); L = np.random.uniform(.12, .55, m); H = H * np.random.uniform(.6, 1.1, m); w = .006 * (1 + d * .075); rn = np.repeat(np.random.random(n), B)
    P = np.empty((m, 5, 3), 'f'); T = np.empty((m, 5, 4), 'f'); dx, dy = np.cos(a), np.sin(a)
    for j, (t, sd) in enumerate(((0, -1), (0, 1), (.5, -.85), (.5, .85), (1, 0))):
        k = L * H * t * t; P[:, j] = np.stack([x + dx * (r + k) - dy * w * sd, y + dy * (r + k) + dx * w * sd, h - .03 + H * (t - .22 * L * t * t)], 1); T[:, j] = np.stack([np.full(m, t), rn, np.zeros(m), np.ones(m)], 1)
    base = np.arange(m)[:, None] * 5; tri = np.concatenate([base + np.array(q) for q in ((0, 1, 3), (0, 3, 2), (2, 3, 4))], 1).reshape(-1)
    me = bpy.data.meshes.new('blades'); me.vertices.add(m * 5); me.vertices.foreach_set('co', P.ravel()); me.loops.add(len(tri)); me.loops.foreach_set('vertex_index', tri.astype('i')); me.polygons.add(m * 3); me.polygons.foreach_set('loop_start', np.arange(m * 3, dtype='i') * 3); me.update()
    me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', T.ravel())
    up = np.empty((m, 5, 3), 'f'); up[:] = np.stack([dx * .3, dy * .3, np.full(m, .95)], 1)[:, None]; me.polygons.foreach_set('use_smooth', np.ones(m * 3, 'b')); me.normals_split_custom_set_from_vertices(up.reshape(-1, 3).tolist())   # lit like the field, not blade by blade
    me.materials.append(blade_mat()); ob = bpy.data.objects.new('blades', me); ob.visible_shadow = False; col.objects.link(ob)


def water_mat(river, dim=0.):
    b = N('water'); p = b.n('BsdfPrincipled'); p.inputs['Base Color'].default_value = (.012, .040, .040, 1) if not river else (.05, .065, .05, 1); p.inputs['Roughness'].default_value = .06; p.inputs['IOR'].default_value = 1.33
    pos = b.n('NewGeometry').outputs['Position']; hs = []
    for sc, st in ((.32, 1.), (1.3, .35), (4.5, .10)):
        x = b.n('TexNoise', noise_dimensions='4D'); x.inputs['Scale'].default_value = sc * (.5 if river else 1); x.inputs['Detail'].default_value = 2; b.l(pos, x.inputs['Vector']); b.l(b.math('MULTIPLY', use(b, 'time'), .35 + sc * .25), x.inputs['W']); hs.append(b.math('MULTIPLY', x.outputs[0], st))
    bp = b.n('Bump'); bp.inputs['Strength'].default_value = .55 if river else .30; bp.inputs['Distance'].default_value = .30 if river else .12; b.l(b.math('ADD', b.math('ADD', hs[0], hs[1]), hs[2]), bp.inputs['Height']); b.l(bp.outputs[0], p.inputs['Normal'])
    out = p.outputs[0]
    if dim:                                    # a river behind the building mirrors the bright sunset sky; tone it down to match the sky we see
        k = b.n('BsdfDiffuse'); k.inputs[0].default_value = (.03, .035, .03, 1); mx = b.n('MixShader'); mx.inputs[0].default_value = dim; b.l(out, mx.inputs[1]); b.l(k.outputs[0], mx.inputs[2]); out = mx.outputs[0]
    b.l(out, b.n('OutputMaterial').inputs[0]); return b.m


def load(path):
    old = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=path); return [o for o in bpy.data.objects if o not in old and o.type == 'MESH']


def bake(o):
    o.data.transform(o.matrix_world); o.parent = None; o.matrix_world = Matrix()


def make(slug, mood=None, buildup=True):
    bpy.ops.wm.read_factory_settings(use_empty=True); RIG.clear()
    sc = bpy.context.scene; col = sc.collection; s = dict(ATLAS[slug]); lo, hi, e = s['lo'], s['hi'], s['env']; f = e.get('focus')
    s['cx'] = (lo[0] + hi[0]) / 2; s['cz'] = -(lo[1] + hi[1]) / 2; s['Rb'] = max(12, math.hypot(hi[0] - lo[0], hi[1] - lo[1]) / 2)
    tall = hi[2] - max(0, lo[2]); s['R'] = f[3] if f else max(9, (hi[0] - lo[0]) * .56, tall * .95, (hi[1] - lo[1]) * .5)
    s['focus'] = Vector(f[:3]) if f else Vector((s['cx'], -s['cz'], tall * .42))
    w = e.get('water'); river = bool(w and w[0] == 'river')
    if river: s['Rb'] = 40; s['R'] = max(46, tall * 1.75)   # a bridge is seen from close by, running away across the water
    tod = e.get('tod', .5); s['mood'] = mood or ('day' if tod < .5 else 'golden' if tod < .75 else 'dusk' if tod < .85 else 'night')
    s['parts'] = []
    for o in load(f'{ROOT}/assets/atlas/models/{slug}.glb'):
        bake(o); nm = o.data.materials[0].name.split('.')[0][2:]; o.data.materials[0] = land_mat(nm, buildup)
        v = np.empty(len(o.data.vertices) * 3, 'f'); o.data.vertices.foreach_get('co', v); s['parts'].append((o, v.reshape(-1, 3).copy()))
    cover(s)
    # land
    n = 300; S = max(700, s['R'] * 13); t = np.linspace(-1, 1, n); q = S * (.16 * t + .84 * t ** 3); X, Z = np.meshgrid(q + s['cx'], q + s['cz']); H = ground(s, X, Z) - .02
    me = bpy.data.meshes.new('land'); i = np.arange((n - 1) * (n - 1)); a = i // (n - 1) * n + i % (n - 1); F = np.stack([a, a + n, a + n + 1, a + 1], 1)
    me.from_pydata(np.stack([X, -Z, H], -1).reshape(-1, 3).tolist(), [], F.tolist()); me.shade_smooth(); me.materials.append(grass_mat()); col.objects.link(bpy.data.objects.new('land', me))
    level = 0 if river else -.75
    # scenery
    kinds = {}; pm = {}
    for o in load(f'{ROOT}/assets/atlas/models/nature.glb'):
        bake(o); item, m = o.name.split('__'); m = m.split('.')[0]; pm.setdefault(m, plant_mat(m)); o.data.materials.clear(); o.data.materials.append(pm[m]); kinds.setdefault(item, []).append(o.data); bpy.data.objects.remove(o)
    s['kinds'] = kinds
    rg = random.Random(slug); s['sway'] = []; s['boats'] = []; s['birds'] = []
    def put(k, x, z, sc_, near=0, r=None):
        """near: 2 for a full crown close by, 1 for a lighter one that still moves, 0 for the distance, where nobody sees the wind."""
        r = rg.random() * 6.283 if r is None else r; y = float(ground(s, np.array(x), np.array(z))) - .1
        for d in (kinds.get(k + '2') if near == 2 else None) or (kinds[k] if near else [still(d) for d in kinds[k]]):
            o = bpy.data.objects.new(k, d); o.location = (x, -z, y); o.scale = (sc_,) * 3; o.rotation_euler = (0, 0, r); col.objects.link(o)
            if near and k not in ('bush', 'banana'): s['sway'].append((o, r))
    dry = -.45 if w else -1e3; Rb, R = s['Rb'], s['R']; inside = lambda x, z, m: lo[0] - m < x < hi[0] + m and lo[1] - m < -z < hi[1] + m
    g = lambda x, z: float(ground(s, np.array(x), np.array(z)))
    mv = MOVES[list(ATLAS).index(slug) % 4]; A = rad(e.get('az', 24)); eyes = [(q[0], R * q[2] * WIDE.get(slug, 1)) for q in (mv(u, A) for u in (0, .33, .66, 1))]
    calm = {}
    def still(d):
        if d.name not in calm:
            c = d.copy(); m = d.materials[0].copy(); m.displacement_method = 'BUMP'; o = next(x for x in m.node_tree.nodes if x.type == 'OUTPUT_MATERIAL').inputs['Displacement']
            for l in list(o.links): m.node_tree.links.remove(l)
            c.materials[0] = m; calm[d.name] = c
        return calm[d.name]
    def blocks(x, z):                          # would a crown here stand between the moving camera and the building?
        for a, D in eyes:
            dx, dy = x - s['focus'].x, -z - s['focus'].y; deep = dx * math.sin(a) - dy * math.cos(a); side = abs(dx * math.cos(a) + dy * math.sin(a))
            if deep > 0 and side < Rb * max(0, 1 - deep / D) + 7: return True
        return False
    town, hills = e.get('town'), e.get('hills', 0); clear = lambda x, z, m: not inside(x, z, m) and g(x, z) > dry and s['trod'](x, z) < .05
    i = tries = 0; want = int(e.get('trees', 80) * 2.1); slope = math.tan(A)
    while i < want and tries < want * 40:
        tries += 1; a = rg.random() * 6.283; d = Rb * (.75 + 2.7 * rg.random() ** 1.4) + 6 * rg.random(); x = s['cx'] + math.cos(a) * d; z = s['cz'] + math.sin(a) * d * .9
        aside = abs(x - s['cx'] - (z - s['cz']) * slope) > R * 1.4 + 6 and z - s['cz'] < R * 1.15      # to the left and right they frame the view
        if (z - s['cz'] > -Rb * .1 and not aside and d < R * 3.4 + 14) or not clear(x, z, 5.5) or blocks(x, z): continue
        q = float(fbm(np.array(x / 31 + 3), np.array(z / 31))) + rg.random() * .7
        k = 'coco' if q > .78 else 'areca' if q > .6 else 'bamboo' if q > .48 and not town else 'mango' if q > .24 else 'tree' if q > -.05 else 'raintree' if q > -.38 else 'krishna' if rg.random() < .35 else 'mango'
        sc_ = .8 + rg.random() * .45 if k in ('areca', 'coco') else .62 + rg.random() ** 1.5 * .85          # many young trees, a few old giants
        wide = inside(x, z, dict(tree=5.4, mango=5.4, raintree=8.8, krishna=5.8, coco=4.6, bamboo=4.4).get(k, 0) * sc_ + 1.5); put('areca' if wide else k, x, z, sc_, 2 if d < Rb * 1.25 + 14 else 1); i += 1   # wide crowns must not grow over the roof
        if not wide and k != 'coco' and rg.random() < .62:
            for _ in range(2):                 # shrubs fill the shade below
                a = rg.random() * 6.283; q = 1.4 + rg.random() * 2.6; u, v = x + math.cos(a) * q, z + math.sin(a) * q
                if clear(u, v, 1.5): put('banana' if not town and rg.random() < .12 else 'bush', u, v, .55 + rg.random() * .8, 1)
    if not river:
        for _ in range(36):
            x = s['cx'] + rg.choice((-1, 1)) * ((hi[0] - lo[0]) / 2 + 1.5 + rg.random() * Rb * .8); z = s['cz'] + (rg.random() - .85) * Rb * 1.2
            if clear(x, z, 1): put('bush', x, z, .5 + rg.random() * .8, 1)
        yards = []; homes = 0 if town or e.get('hill') else 2 if hills > 20 else 5      # village homesteads among their own bamboo, bananas and palms
        for _ in range(90):
            if len(yards) >= homes: break
            a = math.pi * (1.08 + .84 * rg.random()); d = R * 3.3 + 34 + rg.random() * (50 + R); x = s['cx'] + math.cos(a) * d; z = s['cz'] + math.sin(a) * d
            if g(x, z) < max(dry, -1) or any(math.hypot(p - x, q - z) < 40 for p, q in yards): continue
            yards.append((x, z)); put('bari', x, z, 1, 0, math.atan2(s['cx'] - x, s['cz'] - z) + (rg.random() - .5) * .7)
            for j in range(13):
                b = rg.random() * 6.283; q = 10.5 + rg.random() * 7; u, v = x + math.cos(b) * q, z + math.sin(b) * q
                if g(u, v) > dry and math.cos(b - a) > -.75: put(('bamboo', 'banana', 'coco', 'mango', 'banana', 'areca')[j % 6], u, v, .8 + rg.random() * .4, 1)
        far = min(1700, 900 + hills * 20) if hills > 12 else 620 * min(2.4, max(1, R / 26)); i = 0
        for _ in range(int(far) * 6):
            if i >= far: break
            a = rg.random() * 6.283; d = (R * (3 if math.sin(a) > .25 else 1.9) + 20 if hills > 12 else R * 3.6 + 45) + rg.random() ** .8 * (210 + R * 2.4); x = s['cx'] + math.cos(a) * d; z = s['cz'] + math.sin(a) * d
            if g(x, z) < dry or blocks(x, z) or any(math.hypot(p - x, q - z) < 14 for p, q in yards) or (not hills and float(fbm(np.array(x / 47 + 2), np.array(z / 47))) + (d - R * 3.6 - 45) / 420 < .12 + rg.random() * .2): continue      # groves, with open fields between them
            put('coco' if rg.random() < .13 else 'treef', x, z, (.6 if hills else .75) + rg.random() ** 1.4 * .85); i += 1
    if w:
        me = bpy.data.meshes.new('water'); W = max(1400, R * 26) / 2; me.from_pydata([(-W, -W, level), (W, -W, level), (W, W, level), (-W, W, level)], [], [(0, 1, 2, 3)]); me.materials.append(water_mat(river, .5 if w[0] == 'back' and s['mood'] in ('golden', 'dusk') else 0)); col.objects.link(bpy.data.objects.new('water', me))
        for k in range(6 if river else 3):
            b = bpy.data.objects.new('boat', None); col.objects.link(b)
            for d in kinds['boat']: o = bpy.data.objects.new('b', d); o.parent = b; col.objects.link(o)
            for d in kinds['oar']: o = bpy.data.objects.new('oar', d); o.parent = b; o.location = (3.92, .52, 1.62); col.objects.link(o); s.setdefault('oars', []).append(o)
            span = 200 if river else Rb * 1.1; w1 = w[1] if len(w) > 1 else 0; off = {'front': -w1 + 12 + k * 9, 'back': -w1 - 12 - k * 12, 'lake': 14 + k * 16, 'moat': 0}.get(w[0], 40 + k * 30)
            s['boats'].append((b, k, w, span, off, level))
    small_life(s, kinds, col, put, g, level, w, river, rg)
    if not river:
        ey = []
        for u in (0, .25, .5, .75, 1):
            q = mv(u, A); az_, el_, D = q[0], max(q[1], 0) + rad(e.get('el', 0)) * .8, R * q[2] * WIDE.get(slug, 1); ey.append((s['focus'].x + math.sin(az_) * math.cos(el_) * D, s['focus'].y - math.cos(az_) * math.cos(el_) * D, 0))
        meadow(s, col, ey, g, level if w else -1e3, rg)
    # sky and sun: the sky is turned so its own sun matches the lamp
    file, u, sky, sc_col, power, el, ev, lit = SKY[s['mood']]; az = rad(-146 if rg.random() < .6 else -30); el = rad(el)
    sd = Vector((math.cos(az) * math.cos(el), math.sin(az) * math.cos(el), math.sin(el)))
    W = bpy.data.worlds.new('w'); sc.world = W; W.use_nodes = True; nt = W.node_tree; bg = next(x for x in nt.nodes if x.type == 'BACKGROUND')
    env = nt.nodes.new('ShaderNodeTexEnvironment'); env.image = bpy.data.images.load(f'{SKIES}/{file}_4k.hdr'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value = (0, 0, (.5 - u) * 2 * math.pi - (rad(136) if s['mood'] in ('golden', 'dusk') else az))   # at sunset the glow sits just out of frame, behind the building
    tc = nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(tc.outputs['Generated'], mp.inputs[0]); nt.links.new(mp.outputs[0], env.inputs[0]); dk = nt.nodes.new('ShaderNodeMix'); dk.data_type = 'RGBA'; dk.blend_type = 'DARKEN'; dk.inputs[0].default_value = 1; dk.inputs[7].default_value = (*(3 * [1e6 if s['mood'] == 'dusk' else 6]), 1); nt.links.new(env.outputs[0], dk.inputs[6]); last = dk.outputs[2]   # the sky's own sun is one blinding dot; the lamp stands for it. Not at dusk: there the whole glow is that bright, and capping it turns it grey
    if s['mood'] in ('night', 'golden'):
        mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; mx.inputs[7].default_value = (.42, .62, 1.25, 1) if s['mood'] == 'night' else (1.16, 1.0, .82, 1); nt.links.new(last, mx.inputs[6]); last = mx.outputs[2]
    nt.links.new(last, bg.inputs[0]); bg.inputs[1].default_value = sky
    lp = nt.nodes.new('ShaderNodeLightPath'); mr = nt.nodes.new('ShaderNodeMapRange')   # the sky we see is darker than the sky that lights the scene, as a camera exposed for the glow would show it
    mr.inputs[3].default_value = sky; mr.inputs[4].default_value = sky * {'golden': .42, 'dusk': .34, 'day': .75}.get(s['mood'], 1); nt.links.new(lp.outputs['Is Camera Ray'], mr.inputs[0]); nt.links.new(mr.outputs[0], bg.inputs[1])
    L = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); L.data.energy = power; L.data.color = sc_col; L.data.angle = .012; L.rotation_euler = sd.to_track_quat('Z', 'Y').to_euler(); col.objects.link(L)
    if lit > 1 and not river:
        for k in (-1, 0, 1):
            p = bpy.data.objects.new('flood', bpy.data.lights.new('flood', 'POINT')); p.data.energy = min(R, hi[0] - lo[0]) ** 2 * (4 if s['mood'] == 'night' else 1.6); p.data.color = (1, .60, .28); p.data.shadow_soft_size = .4
            p.location = (s['focus'].x + k * (hi[0] - lo[0]) * .34, (s['focus'].y - R * .42) if f else lo[1] - 2.5, 1.6); col.objects.link(p)
    setv('night', lit); setv('time', 0); setv('rise', 1e4); setv('band', max(.9, tall * .13))
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); cam.data.lens = 35; cam.data.clip_end = 6000; cam.data.clip_start = .3; col.objects.link(cam); sc.camera = cam; s['cam'] = cam; s['level'] = level; s['tall'] = tall
    r = sc.render; r.engine = 'BLENDER_EEVEE'; sc.eevee.use_raytracing = bool(w); sc.eevee.use_shadows = True; sc.eevee.shadow_resolution_scale = .4   # full size is five times slower and looks the same
    sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = ev
    r.image_settings.file_format = 'JPEG'; r.image_settings.quality = 94; r.use_persistent_data = True
    return s


# wings: body half-width, wrist, where the tail begins, resting lift, shoulder and wrist swing; beats per second; size
BIRDS = {'egret': (.06, .34, -.18, .12, .62, .55, 2.2, 1.), 'kite': (.05, .32, -.185, .16, .42, .34, 1.8, 1.05), 'crow': (.04, .17, -.118, .10, .66, .5, 3.9, 1.1), 'dove': (.036, .14, -.092, .16, .85, .6, 5.4, 1.15)}


def small_life(s, kinds, col, put, g, level, w, river, rg):
    """Birds in the air and on foot, lilies in the shallows, kash on the bank."""
    size = min(2.5, max(1.15, s['R'] / 20)); F, R = s['focus'], s['R']; s['size'] = size
    for kind, n in (('egret', 7), ('kite', 2), ('crow', 10), ('dove', 9)):
        for i in range(n):
            o = bpy.data.objects.new(kind, kinds[kind][0].copy()); c = np.empty(len(o.data.vertices) * 3, 'f'); o.data.vertices.foreach_get('co', c); o.scale = (size * BIRDS[kind][7],) * 3; col.objects.link(o)
            s['birds'].append((o, c.reshape(-1, 3).copy(), kind, i, [rg.random() for _ in range(4)]))
    def spots(n, lo, hi, reach, near=0):
        out = []
        for _ in range(n * 300):
            if len(out) >= n: break
            if near and out and rg.random() < near: x, z = out[-1][0] + rg.uniform(-4.5, 4.5), out[-1][1] + rg.uniform(-4.5, 4.5)
            else: a = rg.random() * 6.283; d = R * reach * math.sqrt(rg.random()); x, z = F.x + math.cos(a) * d, -F.y + math.sin(a) * d
            if lo < g(x, z) < hi and all(math.hypot(x - p[0], z - p[1]) > 1.3 for p in out): out.append((x, z))
        return out
    def place(kind, x, z, y, k, turn=None):
        for d in kinds[kind]: o = bpy.data.objects.new(kind, d); o.location = (x, -z, y); o.scale = (k,) * 3; o.rotation_euler = (0, 0, rg.random() * 6.283 if turn is None else turn); col.objects.link(o)
        return o
    def figure(kind):                          # one body, moved as a whole
        b = bpy.data.objects.new(kind, None); col.objects.link(b)
        for d in kinds[kind]: o = bpy.data.objects.new(kind, d); o.parent = b; col.objects.link(o)
        return b
    L = s['road']; at = np.concatenate([[0], np.cumsum([math.dist(p, q) for p, q in zip(L, L[1:])])]) if len(L) > 1 else [0]
    if at[-1] > 9:                             # villagers on the footpath, each at their own pace
        end = min(at[-1], R * 1.6); s['walkers'] = (np.array(L), at, end, [(figure(k), v, a * end * 2 + i, .45 if i % 2 else -.45, i) for i, (k, v, a) in enumerate((('man', .82, .55), ('woman', .70, .30), ('woman2', .66, .36), ('man2', .9, .85))[:2 if end < 25 else 4])])
    if not river and not s['env'].get('town'):
        herd = []; a_ = rad(s['env'].get('az', 24))
        for _ in range(400):
            if len(herd) >= 5: break
            sd = rg.choice((-1, 1)); x, z = (herd[0][0] + rg.uniform(-7.5, 7.5), herd[0][1] + rg.uniform(-5.5, 5.5)) if herd else (F.x + sd * R * rg.uniform(1., 1.45), -F.y + R * rg.uniform(.05, .65))
            if g(x, z) < (-.45 if w else -1e3) or s['trod'](x, z) > .1 or (s['lo'][0] - 3 < x < s['hi'][0] + 3 and z < -s['lo'][1] + 3) or any(math.hypot(x - p, z - q) < 2.2 for p, q in herd): continue
            b = figure('cow2' if len(herd) % 3 == 1 else 'cow'); herd.append((x, z)); r = rg.random() * 6.283; b.location = (x, -z, g(x, z) - .02); b.scale = (rg.uniform(.92, 1.12),) * 3; s.setdefault('cows', []).append((b, r, rg.random() * 9))
    if w and not river:
        for x, z in spots(44, -2.9, -1.15, 2.2, .82): place('shapla', x, z, level + .02, rg.uniform(1.1, 2.0))
        for x, z in spots(30, -.55, -.08, 2.4, .75): place('kash', x, z, g(x, z) - .06, rg.uniform(.75, 1.15))
        for i, (x, z) in enumerate(spots(5, -1.0, -.35, 1.9, .5)): s['walk'] = s.get('walk', []) + [(place('egret_s', x, z, max(g(x, z), level - .2), min(1.7, size)), i)]
        h = spots(1, -4.3, -2.2, 1.7)
        if h: s['ducks'] = [(place('duck', *h[0], level, 1.4), i, h[0]) for i in range(7)]


def beat(c, kind, ph, k):
    """Bends a bird's wings at the shoulder, then at the wrist a moment later."""
    w0, el, back, up, a, b = BIRDS[kind][:6]; v = c.copy(); d = np.where(c[:, 0] > back, np.maximum(0, np.abs(c[:, 1]) - w0), 0); a1 = up + k * a * math.sin(ph); a2 = -up * .9 + k * b * math.sin(ph - 1.2); i, o = np.minimum(d, el), np.maximum(0, d - el); m = d > 0
    v[:, 2] += np.where(m, math.sin(a1) * i + math.sin(a1 + a2) * o, 0) - k * .045 * math.sin(ph); v[:, 1] = np.where(m, np.sign(c[:, 1]) * (w0 + math.cos(a1) * i + math.cos(a1 + a2) * o), c[:, 1]); v[:, 0] -= o * k * .16 * max(0, math.cos(ph)); return v


def path(s, kind, i, q, t):
    """Where a bird is at a moment (x, y, z)."""
    F, R, z = s['focus'], s['R'], s['size']; S_, C_ = math.sin, math.cos
    if kind == 'egret':
        r = R * 1.6; w = (4.6 + R * .05) / r; k = (i + 1) // 2; sd = 1 if i % 2 else -1; a = .55 + (t - k * .42 * z) * w; p = r + sd * k * 1.35 * z; return F.x + C_(a) * p, F.y + R * .3 + S_(a) * p * .8, F.z + R * .50 + S_(t * .7 + i * 2) * .25
    if kind == 'kite':
        a = -t * (.24 + i * .03) + i * 2.6; r = R * (.40 + i * .1); return F.x + R * (.5 - i * .95) + C_(a) * r, F.y + R * .5 + S_(a) * r, F.z + R * (.66 + i * .08) + S_(t * .2 + i * 2) * R * .03
    if kind == 'crow':
        u = t - q[3] * 2.4; w = .9 + u * .16; r = R * 1.2; return F.x + C_(w) * r + S_(u * .6 * (.7 + q[2] * .6) + q[0] * 6) * 3 * z, F.y + R * .3 + S_(w * 1.31 + .6) * r * .7 + C_(u * .5 + q[1] * 6) * 3 * z, F.z + R * .30 + S_(u * .45 + q[1] * 6) * 1.6 * z
    u = t * .55 + 2.2 - q[3] * .16; r = R * .92 + (i % 4) * .8 * z; return F.x + C_(u) * r, F.y + S_(u) * r * .85, F.z + R * .30 + (i % 3) * .7 * z + S_(u * 3 + i) * .5


def hs(p): return np.modf(np.abs(np.sin(np.floor(p) @ np.array([12.9898, 78.233, 37.719])) * 43758.5453))[0]


def aim(s, az, el, d, up=0., lens=35, shift=(0, 0)):
    c = s['cam']; t = s['focus'] + Vector((0, 0, up)); p = t + Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el))) * d
    p.z = max(p.z, float(ground(s, np.array(p.x), np.array(-p.y))) + 1.2, s['level'] + 1.1 if s['env'].get('water') else -99)
    c.location = p; c.rotation_euler = (t - p).to_track_quat('-Z', 'Y').to_euler(); c.data.lens = lens; c.data.shift_x, c.data.shift_y = shift


def pose(s, t, k, build=None):
    """Everything that moves, at t seconds; build runs 0..1 while the landmark assembles."""
    setv('time', t)
    for i, (o, r) in enumerate(s['sway']): o.rotation_euler = (.011 * math.sin(t * .9 + r * 5), .011 * math.cos(t * .8 + r * 3), r)
    for b, i, w, span, off, lv in s['boats']:
        if w[0] == 'moat':
            a = 1.2 + i * 1.1 + t * .02 * (-1 if i else 1); q = (w[1] + w[2]) / 2 - 2 + i * 9; b.location = (s['cx'] + math.cos(a) * q, -(s['cz'] + math.sin(a) * q), lv); b.rotation_euler = (0, 0, -a + (1.57 if i else -1.57))
        else:
            sp = (1.0 + i * .2) * (-1 if i % 2 else 1); L = w[1] - 14 if w[0] == 'lake' else span; x = (t * sp + i * L * .83 + L * .4) % (2 * L) - L; b.location = ((0 if w[0] == 'river' else s['cx']) + x, -off, lv + math.sin(t * 1.3 + i) * .05); b.rotation_euler = (math.sin(t + i) * .02, 0, math.pi if sp > 0 else 0)
    for i, o in enumerate(s.get('oars', [])): k = t * 1.75 + i * 2; o.rotation_euler = (math.cos(k) * .13, -math.sin(k) * .10, math.sin(k) * .24)
    for o, c, kind, i, q in s['birds']:
        p, n1, n2 = (Vector(path(s, kind, i, q, t + d)) for d in (0, .12, .5)); d1, d2 = n1 - p, n2 - n1; yaw = math.atan2(d1.y, d1.x); turn = (math.atan2(d2.y, d2.x) - yaw + math.pi) % (2 * math.pi) - math.pi
        wave = math.sin(t * {'egret': .31, 'kite': .37, 'crow': .9, 'dove': 1.4}[kind] + q[0] * 6); k = {'egret': .05 if wave > .86 else 1, 'kite': .9 if wave > .85 else .04, 'crow': .1 if wave > .6 else 1, 'dove': .15 if wave > .8 else 1}[kind]
        o.location = p; o.rotation_mode = 'ZYX'; o.rotation_euler = (max(-.8, min(.8, -turn * 2.2)), -math.atan2(d1.z, math.hypot(d1.x, d1.y)) * .8, yaw)
        o.data.vertices.foreach_set('co', beat(c, kind, t * 6.283 * BIRDS[kind][6] * (.92 + q[1] * .16) + q[2] * 6.283, k).ravel()); o.data.update()
    for o, i in s.get('walk', []): o.rotation_euler[1] = .10 * max(0, math.sin(t * .8 + i * 2)) ** 4
    for o, i, h in s.get('ducks', []):
        u = t - i * 1.9; f = lambda u: (h[0] + math.sin(u * .083) * 5.5 + math.sin(u * .19 + 2) * 1.6, -h[1] - math.cos(u * .067) * 3.2); (x, y), (x2, y2) = f(u), f(u + .2); o.location = (x + (math.sin(i * 5.3) * .5 if i else 0), y, s['level'] + math.sin(t * 2 + i * 1.7) * .015); o.rotation_euler = (0, 0, math.atan2(y2 - y, x2 - x))
    if s.get('walkers'):
        L, at, end, who = s['walkers']
        for b, v, a, off, i in who:
            q = (t * v + a) % (end * 2); back = q > end; d = end * 2 - q if back else q; j = min(len(at) - 1, max(1, int(np.searchsorted(at, d)))); p, n_ = L[j - 1], L[j] - L[j - 1]; l = math.hypot(*n_); f = (d - at[j - 1]) / max(1e-3, l); dx, dz = n_ / l * (-1 if back else 1)
            x, z = p[0] + n_[0] * f - dz * off, p[1] + n_[1] * f + dx * off; k = t * v * 4.1 + i * 2; b.location = (x, -z, float(ground(s, np.array(x), np.array(z))) + .02 + abs(math.sin(k)) * .025); b.rotation_euler = (math.sin(k * 2) * .012, 0, math.atan2(-dz, dx) + math.sin(k) * .05)
            b.scale = (max(1e-3, float(smooth(0, .5, min(q, abs(q - end), end * 2 - q)))),) * 3
    for b, r, k in s.get('cows', []): b.rotation_euler = (0, math.sin(t * .9 + k) * .008, r + math.sin(t * .11 + k) * .22)
    if build is not None:
        lo, hi = min(s['lo'][2], 0) - 1, s['hi'][2] + 1; band = max(.9, (hi - lo) * .13); setv('band', band); done = build >= 1
        rise = 1e4 if done else lo - band + (hi + band * 2.2 - lo) * (1 - (1 - build) ** 1.5); setv('rise', rise)
        for o, c in s['parts']:
            v = c
            if not done:                       # loose pieces hang above the line, then drop into place
                u = smooth(rise - band * .35, rise + band, c[:, 2])
                if not u.any() and s.get('settled_' + o.name): continue
                h = hs(c * .55); u = u * u * band * .55; v = c + np.stack([np.sin(h * 40) * .35, np.cos(h * 31) * .35, 1.1 + h * 1.6], 1) * u[:, None]
            o.data.vertices.foreach_set('co', v.astype('f').ravel()); o.data.update()


MOVES = [lambda u, a: (a - .55 + .50 * u, .10 + .05 * u, 2.45 - .25 * u, 0), lambda u, a: (a + .10 - .16 * u, .02 + .30 * u, 2.2 + .35 * u, 0), lambda u, a: (a + .62 - .46 * u, .22 - .13 * u, 2.6 - .5 * u, 0), lambda u, a: (a - .10 + .14 * u, .05, 2.75 - .85 * u, .0)]


# some landmarks need the camera further back (tall towers) or closer in (small ones)
WIDE = dict(narsingdi=1.16, sirajganj=1.32, satkhira=1.16, sunamganj=1.32, kishoreganj=1.10, thakurgaon=1.22, habiganj=1.10)


def ease(u): return u * u * (3 - 2 * u) * .6 + u * .4


if __name__ == '__main__':
    av = sys.argv[sys.argv.index('--') + 1:]
    def opt(n, d):
        if n in av: i = av.index(n); v = av[i + 1]; del av[i:i + 2]; return type(d)(v)
        return d
    size = opt('--size', '1920x1080'); samples = opt('--samples', 24); only = opt('--only', ''); mood = opt('--mood', '') or None; still = '--still' in av
    av = [a for a in av if a != '--still']; out = av.pop(0); order = list(ATLAS)
    for a in av:
        slug, _, n = a.partition(':'); t0 = time.time(); s = make(slug, mood, not still); sc = bpy.context.scene; r = sc.render; r.resolution_x, r.resolution_y = map(int, size.split('x')); sc.eevee.taa_render_samples = samples
        e = s['env']; A, el, R = rad(e.get('az', 24)), rad(e.get('el', 0)), s['R']; t1 = time.time()
        if still:
            pose(s, 3, 0); aim(s, A, max(el, .12), R * 2.5, 0, 35, (0, -.02)); r.filepath = f'{out}/{slug}.jpg'; bpy.ops.render.render(write_still=True)
            print(f'DONE {slug} set {t1 - t0:.1f}s draw {time.time() - t1:.1f}s', flush=True); continue
        n = int(n); mv = MOVES[order.index(slug) % 4]; os.makedirs(f'{out}/{slug}', exist_ok=True); hero = n >= 80
        for i in ([int(x) for x in only.split(',')] if only else range(n)):
            p = f'{out}/{slug}/{i:04d}.jpg'
            if os.path.exists(p) and not only: continue
            t = i / 24; u = ease(i / max(1, n - 1)); pose(s, t + 3, 0, min(1, (i + 2) / (n * .62)) if hero else (1 if i == 0 else None))
            a_, e_, d_, up = mv(u, A); aim(s, a_, max(e_, 0) + el * .8, R * d_ * WIDE.get(slug, 1), up); r.filepath = p; q = time.time(); bpy.ops.render.render(write_still=True)
            if only: print('DONE frame', i, f'{q - t1:.1f} {time.time() - q:.2f}s', flush=True)
        print(f'DONE {slug} {n}f {time.time() - t0:.0f}s', flush=True)
