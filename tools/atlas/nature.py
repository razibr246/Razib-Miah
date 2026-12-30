"""Shared scenery: trees, grass flowers, water lilies, birds, a country boat. Exported once as assets/atlas/models/nature.glb, one mesh per item and material.
blender -b --factory-startup -P tools/atlas/nature.py"""
import bpy, sys, os, random
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, HERE)
sys.dont_write_bytecode = True
from kit import *


def leaf_blade(k, base, tip, w, tint, droop=0.0, seg=1, mat='leaf'):
    b, t = Vector(base), Vector(tip)
    d = t - b
    side = d.cross(Vector((0, 0, 1)))
    side = (side.normalized() if side.length > 1e-4 else Vector((1, 0, 0))) * w / 2
    m = b.lerp(t, .45) + Vector((0, 0, droop))
    k.add(mat, [b, m - side, t, m + side], [(0, 1, 2, 3)], smooth=True, tint=tint)


def palm(k, h, rg, fronds=17, kind='coco'):
    lean = rg.uniform(.5, 1.5) if kind == 'coco' else .15
    n = 9
    pts = [Vector((lean * (i / n) ** 2, 0, h * i / n)) for i in range(n + 1)]
    r0, r1 = (.24, .13) if kind == 'coco' else (.13, .08)
    vs, fs, uv = [], [], []
    for i, p in enumerate(pts):
        r = r0 + (r1 - r0) * i / n + (.12 if i == 0 else 0)
        vs += [p + Vector((r * cos(tau * j / 7), r * sin(tau * j / 7), 0)) for j in range(7)]
    for i in range(n):
        for j in range(7):
            q = (j + 1) % 7
            fs.append((i * 7 + j, i * 7 + q, (i + 1) * 7 + q, (i + 1) * 7 + j))
            uv.append([(j / 7, i), ((j + 1) / 7, i), ((j + 1) / 7, i + 1), (j / 7, i + 1)])
    k.add('bark', vs, fs, uv, True, tint='#c2b59f' if kind == 'coco' else '#d9d4c4')
    top = pts[-1]
    L = 4.3 if kind == 'coco' else 2.3
    for i in range(fronds):
        a = i * 2.4 + rg.uniform(-.2, .2)
        up = 1.15 - 1.75 * i / fronds + rg.uniform(-.1, .1)
        d = Vector((cos(a), sin(a), 0))
        c = '#%02x%02x%02x' % ((74 + i * 2, 108 + rg.randint(-10, 12), 38) if i < fronds * .75 else (128, 116, 52))
        prev = top
        ln = L * rg.uniform(.85, 1.1)
        m = 9
        spine = []
        for j in range(1, m + 1):
            t = j / m
            spine.append(top + d * ln * (t * cos(up * .6) + .1 * t) + Vector((0, 0, ln * (sin(up * .8) * t - .75 * t * t))))
        for j, p in enumerate(spine):
            q = spine[j - 1] if j else top
            k.beam(('leaf', '#8f9a4a'), q, p, .05 * (1 - j / m) + .012)
            fwd = (p - q).normalized()
            s = fwd.cross(Vector((0, 0, 1))).normalized()
            for sub in (.0, .5):
                o = q.lerp(p, sub)
                t = (j + sub) / m
                w = ln * .24 * sin(pi * min(1, .15 + t * .85)) + .12
                for e in (-1, 1):
                    leaf_blade(k, o, o + (s * e * .86 + fwd * .55) * w + Vector((0, 0, -.38 * w)), .17, c, .06)
    if kind == 'coco':
        for i in range(6):
            a = tau * i / 6
            k.dome(('leaf', '#6e7d2e'), top.x + .26 * cos(a), .26 * sin(a), top.z - .42, .15, 'hemi', 6, finial=None)


def card(k, c0, p, out, s, col, rg):
    """One see-through leafy twig, growing outwards from the crown."""
    up = (out + Vector((rg.uniform(-.7, .7), rg.uniform(-.7, .7), rg.uniform(-.2, .6)))).normalized()
    side = up.cross(Vector((rg.gauss(0, 1), rg.gauss(0, 1), rg.gauss(0, 1)))).normalized()
    a, b = p - up * s * .35, p + up * s * .65
    m = side * s * .5
    u = rg.choice((0, .5))
    k.add('sprig', [a - m, a + m, b + m, b - m], [(0, 1, 2, 3)], [[(u, 0), (u + .5, 0), (u + .5, 1), (u, 1)]], True, tint=col)


def broad(k, h, R, rg, tint=(120, 158, 62), clumps=30, per=11, flat=.72, size=1.7, fork=.30, skirt=.55, lite=False):
    """A broadleaf tree. Boughs leave a short trunk and carry separate masses of leaves, so the outline is uneven and
    light falls between them; `skirt` says how far the lowest masses hang down beside the trunk."""
    trunk = h * fork
    r = h * .027
    lean = Vector((rg.uniform(-.45, .45), rg.uniform(-.45, .45), 0))
    pts = [Vector((0, 0, -.2))] + [lean * (i / 5) ** 1.5 + Vector((rg.uniform(-.07, .07), rg.uniform(-.07, .07), trunk * i / 5)) for i in range(1, 6)]
    rs = [r * 2.3, r * 1.45, r * 1.2, r * 1.05, r * .95, r * .9]
    for i in range(5):
        limb(k, pts[i], pts[i + 1], rs[i], rs[i + 1], 9)
    for i in range(0 if lite else 5):        # roots that grip the ground
        a = tau * i / 5 + rg.uniform(-.3, .3)
        limb(k, (0, 0, trunk * .16), (cos(a) * r * 4.2, sin(a) * r * 4.2, -.12), r * .8, r * .25, 5)
    mid = trunk + (h - trunk) * .46
    c0 = Vector((lean.x, lean.y, mid))
    ph = [rg.uniform(0, tau) for _ in range(3)]
    cs = []
    for i in range(clumps):
        z = 1 - 2 * (i + .5) / clumps
        a = i * 2.39996
        q = math.sqrt(1 - z * z)
        lobe = .80 + .16 * sin(2 * a + ph[0]) + .12 * sin(3 * a + ph[1] + 2 * z)      # no crown is a perfect ball
        rr = rg.uniform(.62, 1.0) * lobe
        cs.append(c0 + Vector((R * q * cos(a) * rr, R * q * sin(a) * rr, (h - mid) * z * rr * (1 if z > 0 else skirt) * flat * 1.25)))
    for c in cs[::99 if lite else 3]:
        m = pts[-1].lerp(c, .5) + Vector((0, 0, .05 * h))
        limb(k, pts[-1], m, r * .55, r * .3, 6); limb(k, m, c, r * .3, r * .1, 5)
    for c in cs:
        cr = R * rg.uniform(.26, .42); tone = rg.uniform(.86, 1.12)
        for i in range(per):
            u = Vector((rg.gauss(0, 1), rg.gauss(0, 1), rg.gauss(.15, .8))).normalized()
            p = c + u * cr * rg.uniform(.5, 1)
            out = (p - c0).normalized()
            depth = min(1, ((p - c0).length / (R * 1.05))) ** 1.3
            g = (.46 + .54 * depth) * (.84 + .22 * max(-.8, u.z)) * tone * rg.uniform(.85, 1.15)
            warm = rg.uniform(-.06, .12)     # no two sprays are quite the same green
            col = '#%02x%02x%02x' % tuple(int(max(6, min(255, v * g * w))) for v, w in zip(tint, (1 + warm, 1, 1 - warm)))
            card(k, c0, p, (u * .7 + out * .5 + Vector((0, 0, -.10))).normalized(), size * rg.uniform(.8, 1.25), col, rg)
    k.heart = c0; k.masses = cs


def bamboo(k, rg):
    """A bamboo clump: tall canes that lean out and nod at the tip, thick with narrow leaves."""
    for i in range(22):
        a = rg.uniform(0, tau); r = .15 + rg.uniform(0, .85); H = rg.uniform(6.5, 10.5); d = Vector((cos(a), sin(a), 0)); o = d * r; bend = rg.uniform(1.2, 3.4)
        c = rg.choice(('#8d9a4c', '#7c9146', '#a69a52', '#6f8a3e')); n = 7
        P = [o + d * bend * (j / n) ** 2.4 + Vector((0, 0, H * (j / n) * (1 - .16 * (j / n) ** 3))) for j in range(n + 1)]
        for j in range(n): k.beam(('leaf', c), P[j], P[j + 1], .085 * (1 - .75 * j / n))
        for j in range(26):
            t = rg.uniform(.30, 1.0); q = t * n; b = P[min(n - 1, int(q))].lerp(P[min(n - 1, int(q)) + 1], q - min(n - 1, int(q))); e = rg.uniform(0, tau); s = Vector((cos(e), sin(e), .15)); tip = b + s * rg.uniform(.35, .95)
            for m in range(5):
                f = e + rg.uniform(-.9, .9); g = shade(rg.choice(('#8aa84a', '#7a9c40', '#9db258')), rg.uniform(.7, 1.1) * (.7 + .3 * t))
                q0 = b.lerp(tip, .35 + .16 * m); leaf_blade(k, q0, q0 + Vector((cos(f), sin(f), -rg.uniform(.35, .9))) * rg.uniform(.38, .62), .085, g, .03)


def banana(k, rg):
    """Banana plants, a few together, as beside every village house."""
    for i in range(4):
        a = i * 1.7 + rg.uniform(-.3, .3); o = Vector((cos(a), sin(a), 0)) * (.15 + .75 * (i > 0)); H = rg.uniform(1.7, 2.8)
        for j in range(4): limb2(k, shade('#8f9458', .8 + .08 * j), o + Vector((0, 0, H * j / 4 - .05)), o + Vector((0, 0, H * (j + 1) / 4)), .15 - .022 * j, .15 - .022 * (j + 1), 8)
        top = o + Vector((0, 0, H))
        for m in range(8):
            f = m * 2.4 + i + rg.uniform(-.2, .2); up = 1.35 - m * .16; L = rg.uniform(1.7, 2.5); d = Vector((cos(f), sin(f), 0)); s = Vector((-d.y, d.x, 0)); n = 8
            sp = [top + d * L * (t * cos(up * .75)) + Vector((0, 0, L * (sin(up * .9) * t - .62 * t * t))) for t in [j / n for j in range(n + 1)]]
            c = shade('#86ab42' if m < 6 else '#a3a24c', rg.uniform(.82, 1.12))
            for j in range(n): k.beam(('leaf', '#b9c27a'), sp[j], sp[j + 1], .05 * (1 - j / n) + .012)
            for j in range(1, n):
                w0, w1 = (.36 * sin(pi * min(1, .12 + .9 * x / n)) ** .6 for x in (j, j + 1)); gap = rg.uniform(0, .10)      # wind tears the blade along its ribs
                for e in (-1, 1):
                    p, q = sp[j], sp[j + 1]; k.add('leaf', [p, p + s * e * w0 + Vector((0, 0, -.10 - .1 * j / n)), q + s * e * w1 * (1 - gap) + Vector((0, 0, -.12 - gap)), q], [(0, 1, 2, 3)], None, True, tint=shade(c, 1 if e > 0 else .92))


def bari(k, rg):
    """A village homestead: mud-walled houses with tin and thatched roofs round a swept yard, and a straw stack."""
    def house(x, y, w, d, roof, rot):
        with k.at(x, y, 0, rot):
            k.box(('paint', '#8f7355'), 0, 0, 0, w + 1.5, d + 1.5, .45)
            k.box(('paint', '#b79a74'), 0, 0, .45, w, d, 2.3)
            k.box(('paint', '#3a2a1e'), 0, -d / 2 - .02, .45, .95, .08, 1.9)
            for e in (-1, 1): k.box(('paint', '#463527'), e * w * .32, -d / 2 - .02, 1.35, .75, .08, .8)
            for e in (-1, -.35, .35, 1): k.box(('wood', '#7c6448'), e * (w / 2 + .3), -d / 2 - 1.0, .45, .11, .11, 1.95)
            k.hip(roof, 0, 0, 2.55, w + .5, d + .9, 1.7 if roof[0] == 'tin' else 2.1, over=.75)
    house(0, 3.4, 7.4, 4, ('tin', '#a9adab'), 0); house(-6.2, -1.6, 5.4, 3.6, ('thatch', '#a88f5c'), 1.45); house(6.4, -1.2, 5, 3.4, ('tin', '#a2735a'), -1.6)
    k.lathe(('thatch', '#c9a558'), [(1.35, 0), (1.6, .9), (1.45, 1.9), (.75, 2.9), (.12, 3.5), (0, 3.55)], 3.2, -5.6, 0, 14, ribs=11, amp=.05)
    k.beam(('wood', '#6d5438'), (3.2, -5.6, 3.3), (3.2, -5.6, 4.1), .07)


def limb(k, p, q, a, b, n=7):
    p, q = Vector(p), Vector(q)
    d = (q - p).normalized()
    s = d.cross(Vector((0, 1, 0))).normalized()
    t = s.cross(d)
    vs = [o + (s * cos(tau * j / n) + t * sin(tau * j / n)) * r for o, r in ((p, a), (q, b)) for j in range(n)]
    L = (q - p).length
    k.add('bark', vs, [(j, (j + 1) % n, n + (j + 1) % n, n + j) for j in range(n)], [[(j / n, 0), ((j + 1) / n, 0), ((j + 1) / n, L), (j / n, L)] for j in range(n)], True, tint='#a08f7a')


def boat(k):
    """Nouka: the high-ended wooden boat of the delta, with a bamboo hood and its boatman."""
    m, n = 20, 8
    vs, fs = [], []
    for i in range(m + 1):
        t = 2 * i / m - 1
        w = 1.05 * (1 - abs(t) ** 2.4) + .03
        z = .55 + .95 * abs(t) ** 2.6
        for j in range(n + 1):
            a = pi * j / n
            vs.append((t * 5.4, -w * cos(a), z - (.75 * (1 - abs(t) ** 3) + .12) * sin(a)))
    for i in range(m):
        for j in range(n):
            a = i * (n + 1) + j
            fs.append((a, a + n + 1, a + n + 2, a + 1))
    k.add('wood', vs, fs, smooth=True, tint='#5a4030')
    k.add('wood', [(x, y * .93, z + .02) for x, y, z in vs], [tuple(reversed(f)) for f in fs], smooth=True, tint='#7d5c42')
    k.box(('wood', '#a5835c'), 0, 0, .42, 7, 1.7, .05)
    vs, fs = [], []
    for i in range(7):                       # hood
        for j in range(11):
            a = pi * j / 10
            vs.append((-1.6 + 3.2 * i / 6, -.98 * cos(a), .55 + 1.15 * sin(a) + .06 * abs(i - 3) / 3))
    for i in range(6):
        for j in range(10):
            a = i * 11 + j
            fs += [(a, a + 11, a + 12, a + 1), (a + 1, a + 12, a + 11, a)]
    k.add('wood', vs, fs, smooth=True, tint='#c9a56a')
    for x in (-2.6, 2.6):                    # ribs across the open ends
        k.box(('wood', '#6d4f38'), x, 0, .47, .12, 1.6, .07)
    boatman(k)


SKIN = '#7a4e33'


def boatman(k):
    """Stands at the stern in a checked lungi, a vest and a red gamcha, both hands on the oar."""
    x = 3.6
    for e in (-1, 1):
        limb2(k, SKIN, (x + e * .13, .1 * e, .46), (x + e * .1, .08 * e, .86), .045, .06)
    k.lathe(('paint', '#355f86'), [(.25, .72), (.24, .9), (.2, 1.2), (.17, 1.38)], x, 0, 0, 12, ribs=9, amp=.10)
    for z in (.82, 1.0, 1.18):
        k.lathe(('paint', '#c9d3d6'), [(.252 - (z - .8) * .13, z), (.250 - (z - .8) * .13, z + .03)], x, 0, 0, 12, ribs=9, amp=.10)
    hip, neck = Vector((x, 0, 1.34)), Vector((x + .16, .05, 1.92))
    limb2(k, '#ece6d6', hip, hip.lerp(neck, .55), .165, .20); limb2(k, '#ece6d6', hip.lerp(neck, .55), neck, .20, .10)
    limb2(k, SKIN, neck, neck + Vector((.03, 0, .12)), .055, .05)
    k.lathe(('paint', SKIN), [(0, 0), (.07, .03), (.098, .11), (.095, .19), (.06, .26), (0, .28)], neck.x + .04, neck.y, neck.z + .07, 12)
    k.lathe(('paint', '#1a1310'), [(.103, .17), (.098, .23), (.06, .275), (0, .29)], neck.x + .03, neck.y, neck.z + .07, 12)
    k.lathe(('paint', '#b23a2e'), [(.108, .145), (.114, .17), (.108, .20)], neck.x + .035, neck.y, neck.z + .07, 12)
    grip = Vector((3.92, .52, 1.62))
    for e, g in ((1, grip), (-1, grip + Vector((-.05, -.18, .2)))):
        sh = neck + Vector((-.02, .19 * e, -.09)); el = sh.lerp(g, .5) + Vector((.05, .08 * e, -.14))
        limb2(k, '#ece6d6', sh, sh.lerp(el, .5), .06, .055); limb2(k, SKIN, sh.lerp(el, .45), el, .045, .04); limb2(k, SKIN, el, g, .038, .03)
        k.lathe(('paint', SKIN), [(0, -.045), (.04, -.02), (.045, .02), (0, .05)], g.x, g.y, g.z, 7)


def limb2(k, tint, p, q, a, b, n=8):
    p, q = Vector(p), Vector(q); d = (q - p).normalized(); s = d.cross(Vector((.01, 1, .02))).normalized(); t = s.cross(d)
    vs = [o + (s * cos(tau * j / n) + t * sin(tau * j / n)) * r for o, r in ((p, a), (q, b)) for j in range(n)]
    k.add('paint', vs, [(j, (j + 1) % n, n + (j + 1) % n, n + j) for j in range(n)], None, True, tint=tint)


def villager(k, cloth, top, woman=False, load=None):
    """Someone on the way somewhere. The sari or lungi reaches the ankles, so a gentle sway is all the walk needs. Faces +x."""
    for e in (-1, 1):
        limb2(k, SKIN, (.03 + e * .05, .07 * e, 0), (0, .07 * e, .3), .032, .05); limb2(k, SKIN, (0 + e * .05, .07 * e, .02), (.14 + e * .05, .08 * e, .02), .035, .03, 6)
    k.lathe(('paint', cloth), [(.17 if not woman else .24, .10), (.18 if not woman else .22, .45), (.165, .80), (.155, 1.0)], 0, 0, 0, 14, ribs=8, amp=.09)
    hip, neck = Vector((0, 0, .95)), Vector((.03, 0, 1.43))
    limb2(k, top, hip, hip.lerp(neck, .6), .15, .175, 12); limb2(k, top, hip.lerp(neck, .6), neck, .175, .075, 12); limb2(k, SKIN, neck, neck + Vector((.01, 0, .09)), .05, .048)
    k.lathe(('paint', SKIN), [(0, 0), (.062, .03), (.085, .10), (.083, .17), (.05, .23), (0, .245)], .055, 0, 1.49, 12)
    if woman: k.lathe(('paint', cloth), [(.17, -.16), (.115, .02), (.104, .12), (.098, .19), (.06, .255), (0, .27)], .025, 0, 1.49, 12)      # the end of the sari over her hair
    else: k.lathe(('paint', '#17100d'), [(.09, .12), (.088, .19), (.055, .24), (0, .255)], .04, 0, 1.495, 12)
    for e in (-1, 1):
        sh = Vector((.02, .175 * e, 1.36)); el = sh + (Vector((.05, .07 * e, -.27)) if not (load and e > 0) else Vector((.08, .12, .12))); ha = el + (Vector((.12 * e, .0, -.24)) if not (load and e > 0) else Vector((-.02, -.13, .28)))
        limb2(k, top, sh, sh.lerp(el, .6), .058, .05); limb2(k, SKIN, sh.lerp(el, .55), el, .042, .036); limb2(k, SKIN, el, ha, .034, .028)
    if load: k.lathe(('paint', load), [(0, 0), (.13, .02), (.20, .09), (.21, .16), (.12, .23), (.10, .28), (.13, .31)], .04, 0, 1.75, 14)       # a water pot on the head


def cow(k, coat='#a77f58'):
    """A small country cow with her head down, grazing. Faces +x."""
    R = [(-.78, .93, .03, .05), (-.72, .95, .17, .20), (-.55, .96, .235, .27), (-.25, .90, .27, .30), (.10, .89, .265, .295), (.40, .95, .22, .27), (.58, .98, .16, .21), (.74, .84, .105, .145), (.92, .58, .085, .115), (1.02, .40, .085, .10), (1.12, .26, .075, .085), (1.20, .12, .055, .055), (1.215, .08, .02, .02)]
    loft(k, R, lambda t, up: coat if up > -.5 else shade(coat, 1.22), 12)
    for x, y in ((-.60, .15), (-.52, -.15), (.42, .13), (.52, -.13)): limb2(k, shade(coat, .92), (x, y, .72), (x + .02, y, .38), .085, .05); limb2(k, shade(coat, .8), (x + .02, y, .38), (x, y, .06), .045, .035); limb2(k, '#2a1f18', (x, y, .07), (x + .01, y, 0), .042, .05)
    for e in (-1, 1): limb2(k, '#d8cdb4', (.97, .06 * e, .52), (.90, .17 * e, .66), .022, .006, 6); limb2(k, shade(coat, .85), (.95, .08 * e, .47), (.92, .24 * e, .45), .03, .045, 6)
    limb2(k, shade(coat, .9), (-.76, 0, 1.0), (-.86, .02, .55), .022, .014, 6); limb2(k, '#2c2019', (-.86, .02, .56), (-.86, .03, .36), .02, .035, 6)


def oar(k):
    """Pivots at its own origin, where the hands hold it."""
    k.beam(('wood', '#b08d5e'), (-.22, -.55, .62), (.62, 1.5, -1.75), .055)
    a, b = Vector((.56, 1.36, -1.58)), Vector((.80, 1.96, -2.28)); s = Vector((.93, -.37, 0)) * .13
    k.add('wood', [a - s * .3, a + s * .3, b + s, b - s], [(0, 1, 2, 3), (3, 2, 1, 0)], tint='#8d6b45')


# ---------------------------------------------------------------- birds. Beak towards +x, wings along y.
def tinted(k, vs, fs, cols, smooth=True):
    """Like Kit.add, with a colour for every face, so one smooth body can carry a pattern."""
    k.add('feather', vs, fs, None, smooth, tint='#ffffff')
    k.buf['feather']['c'][-len(fs):] = [hexc(c) for c in cols]


def loft(k, rings, col, n=10):
    """Body from rings of (x, z, half width, half height); col(t, up) gives the plumage, t running tail to beak."""
    vs, fs, cs = [], [], []
    for x, z, w, h in rings:
        vs += [(x, w * cos(tau * j / n), z + h * sin(tau * j / n)) for j in range(n)]
    m = len(rings)
    for i in range(m - 1):
        for j in range(n):
            q = (j + 1) % n
            fs.append((i * n + j, i * n + q, (i + 1) * n + q, (i + 1) * n + j)); cs.append(col((i + .5) / (m - 1), sin(tau * (j + .5) / n)))
    fs = [tuple(reversed(f)) for f in fs]
    tinted(k, vs, fs, cs)


def eyes(k, x, z, w, r, iris='#d9b23c'):
    for e in (-1, 1):
        for c, q, d in ((iris, r, 0), ('#0b0807', r * .62, r * .35)):
            ring = [(x + q * cos(tau * j / 7), e * (w + d), z + q * sin(tau * j / 7)) for j in range(7)]
            tinted(k, ring, [tuple(range(7)) if e < 0 else tuple(reversed(range(7)))], [c], False)


def wings(k, span, chord, w0, z0, cover, flight, tip, fingers=0, sweep=.12, bar=None):
    """Two open wings: rounded coverts in front, flight feathers behind, and separate finger feathers at the tip."""
    st = [0, .12, .26, .42, .58, .74, .88, 1.0]
    for e in (-1, 1):
        for side in (1, -1):                 # the upper and the under face
            vs, fs, cs = [], [], []
            for u in st:
                L = chord * (1 - .10 * u - (.62 if not fingers else .34) * u ** 3.2); lead = .42 * chord + sweep * chord * sin(pi * min(1, u * 1.35)) - sweep * 2.4 * chord * max(0, u - .55)
                for c in (0, .16, .42, .72, 1):
                    notch = .06 * chord * (1 if round(u * 24) % 2 else 0) * (c == 1)
                    vs.append((lead - L * c + notch, e * (w0 + span * u), z0 + .10 * chord * sin(pi * min(1, c * 1.1 + .08)) * (1 - u * .7) + side * .004))
            for i in range(len(st) - 1):
                for c in range(4):
                    a = i * 5 + c; f = (a, a + 1, a + 6, a + 5); fs.append(f if (e * side) < 0 else tuple(reversed(f)))
                    t = cover if c < 2 else flight
                    if st[i] > .7: t = tip if c > 0 else cover
                    if bar and c == 2 and .2 < st[i] < .72: t = bar
                    cs.append(t if side > 0 else shade(t, .86))
            tinted(k, vs, fs, cs)
        for f in range(fingers):
            a = -.10 + f * .17; o = Vector((.30 * chord - f * chord * .17, e * (w0 + span * (.985 - f * .012)), z0 + .01)); d = Vector((-sin(a), e * cos(a), .10)); L = span * (.30 - .035 * f); s = Vector((cos(a), e * sin(a), 0)) * chord * .075
            q = [o - s, o + s, o + d * L * .7 + s * .9, o + d * L, o + d * L * .7 - s * .8]
            tinted(k, q + q, [(0, 1, 2, 3, 4), (9, 8, 7, 6, 5)], [tip, tip], False)


def shade(c, f): return '#%02x%02x%02x' % tuple(int(min(255, int(c[i:i + 2], 16) * f)) for i in (1, 3, 5))


def tail(k, x, z, L, w, col, fork=0., tipc=None, tilt=0., n=6):
    for i in range(n):
        a = (i / (n - 1) - .5) * 2; ln = L * (1 + fork * abs(a) - (.0 if fork else .10 * abs(a)))
        d = Vector((-cos(a * w), sin(a * w), tilt)); s = Vector((0, 1, 0)) * L * .10; o = Vector((x, a * L * .10, z + .002 * i))
        q = [o - s * .6, o + s * .6, o + d * ln + s, o + d * ln * 1.03, o + d * ln - s]
        c = tipc if tipc and abs(a) > .7 else col
        tinted(k, q + q, [(0, 1, 2, 3, 4), (9, 8, 7, 6, 5)], [c, shade(c, .8)], False)


def legs(k, x, z, h, col, back=False, r=.007, y=.035, toe=.05):
    for e in (-1, 1):
        p = Vector((x, e * y, z)); q = p + (Vector((-h, 0, -.04)) if back else Vector((.0, 0, -h)))
        limbf(k, col, p, q, r, r * .8)
        if not back:
            for a in (-.5, 0, .5, pi): limbf(k, col, q, q + Vector((cos(a), sin(a), 0)) * toe, r * .8, r * .4, 4)


def limbf(k, tint, p, q, a, b, n=5):
    p, q = Vector(p), Vector(q); d = (q - p).normalized(); s = d.cross(Vector((.01, 1, .02))).normalized(); t = s.cross(d)
    vs = [o + (s * cos(tau * j / n) + t * sin(tau * j / n)) * r for o, r in ((p, a), (q, b)) for j in range(n)]
    tinted(k, vs, [(j, (j + 1) % n, n + (j + 1) % n, n + j) for j in range(n)], [tint] * n)


WH, YB = '#f6f4ec', '#e2a92e'


def egret(k):
    """Great white egret in flight: neck folded back, black legs trailing."""
    loft(k, [(-.34, .0, .012, .012), (-.24, .0, .05, .045), (-.08, .0, .085, .08), (.10, .0, .085, .085), (.22, .02, .06, .075), (.29, .05, .042, .055), (.33, .085, .036, .040), (.40, .085, .034, .032), (.44, .08, .018, .017)], lambda t, u: WH if t < .97 else YB, 10)
    loft(k, [(.21, -.045, .028, .03), (.29, -.03, .036, .045), (.34, .03, .03, .03)], lambda t, u: WH, 8)      # the folded neck
    loft(k, [(.43, .08, .017, .016), (.52, .076, .009, .009), (.60, .072, .002, .002)], lambda t, u: YB, 7)
    eyes(k, .405, .092, .031, .007, '#efe07a'); tail(k, -.26, 0, .14, .30, WH); legs(k, -.22, -.01, .42, '#1c1a18', True)
    wings(k, .74, .30, .06, .03, WH, '#fbfaf5', '#f3f0e6')


def egret_s(k):
    """The same bird wading, neck in its long S."""
    loft(k, [(-.30, .50, .012, .012), (-.20, .54, .05, .045), (-.04, .585, .085, .085), (.10, .625, .078, .085), (.17, .665, .045, .055)], lambda t, u: WH, 10)
    neck = [(.15, .66), (.215, .72), (.215, .80), (.165, .87), (.145, .94), (.175, 1.005), (.225, 1.035)]
    for (a, b), (c, d) in zip(neck, neck[1:]): limbf(k, WH, (a, 0, b), (c, 0, d), .030, .027, 8)
    loft(k, [(.19, 1.03, .024, .024), (.235, 1.045, .032, .030), (.29, 1.04, .017, .017)], lambda t, u: WH, 8)
    loft(k, [(.28, 1.04, .016, .015), (.37, 1.03, .008, .008), (.43, 1.024, .002, .002)], lambda t, u: YB, 7)
    eyes(k, .255, 1.05, .029, .007, '#efe07a')
    for e in (-1, 1): folded(k, e, .12, .60, .46, .080, .15, WH, '#fbfaf5', '#efece2', -.20)
    legs(k, -.01, .53, .53, '#1c1a18', False, .009, .035, .08)


def folded(k, e, x, z, L, w, h, cover, flight, tip, drop=-.12):
    """A closed wing lying along the body."""
    vs, fs, cs = [], [], []
    for i in range(7):
        t = i / 6
        for c in range(4):
            q = c / 3; hh = h * sin(pi * min(1, .22 + t * .8)) ** .8
            vs.append((x - L * t, e * (w * (1 - .55 * t * t) + .012 * sin(pi * q)), z + drop * t * L * 1.2 + hh * (.5 - q)))
    for i in range(6):
        for c in range(3):
            a = i * 4 + c; f = (a, a + 1, a + 5, a + 4); fs.append(f if e > 0 else tuple(reversed(f))); cs.append(tip if i > 3 else cover if c < 2 else flight)
    tinted(k, vs, fs, cs)


def kite(k):
    """Black kite, the chil of every Bangladeshi sky: long fingered wings and a forked tail."""
    B, D, P = '#5d432d', '#33241a', '#8a6a48'
    loft(k, [(-.24, .0, .02, .018), (-.14, .0, .055, .05), (.02, .0, .075, .07), (.16, .005, .06, .058), (.23, .015, .042, .042), (.28, .015, .034, .033), (.315, .008, .012, .014)], lambda t, u: P if t > .78 else D if u > .3 else B, 10)
    loft(k, [(.305, .010, .014, .016), (.335, .000, .007, .010), (.345, -.018, .002, .003)], lambda t, u: '#2a2622', 7)
    eyes(k, .285, .022, .030, .007); tail(k, -.18, 0, .30, .34, '#6a4c33', .26, D)
    wings(k, .66, .30, .05, .02, B, D, '#241a13', 5, .16, P)


def crow(k):
    """House crow: glossy black with a grey neck."""
    K_, G = '#17171b', '#6f6a69'
    c = lambda t, u: G if .60 < t < .82 else K_
    loft(k, [(-.17, .0, .018, .016), (-.10, .0, .045, .042), (.02, .0, .058, .056), (.10, .008, .048, .048), (.15, .018, .036, .038), (.19, .02, .032, .032), (.22, .015, .015, .017)], c, 10)
    loft(k, [(.212, .015, .014, .016), (.25, .010, .009, .011), (.285, .000, .002, .002)], lambda t, u: '#0d0d0f', 7)
    eyes(k, .195, .026, .029, .005, '#3a2a1c'); tail(k, -.13, 0, .17, .26, K_)
    wings(k, .37, .19, .04, .012, '#1d1d24', K_, '#0f0f12', 5, .12)


def dove(k):
    """Blue rock pigeon in the air, two dark bars across each wing."""
    A, N, H = '#8d949c', '#3c5a55', '#5b6470'
    loft(k, [(-.14, .0, .016, .014), (-.08, .0, .042, .038), (.01, .0, .056, .054), (.08, .004, .048, .048), (.125, .014, .030, .032), (.155, .02, .025, .025), (.18, .015, .011, .012)], lambda t, u: H if t > .82 else N if t > .62 else A, 10)
    loft(k, [(.175, .014, .010, .010), (.205, .008, .002, .003)], lambda t, u: '#3a3632', 6)
    eyes(k, .160, .025, .022, .0045, '#d9622b'); tail(k, -.10, 0, .12, .30, A, 0, '#2f343a')
    wings(k, .29, .15, .036, .012, '#a3a9b0', '#7b828a', '#4d535b', 0, .10, '#2c3036')


def dove_s(k):
    A, N, H = '#8d949c', '#3c5a55', '#5b6470'
    loft(k, [(-.13, .085, .014, .012), (-.07, .10, .040, .036), (.01, .125, .055, .054), (.065, .155, .045, .052), (.085, .195, .028, .030), (.092, .225, .025, .024), (.105, .24, .010, .012)], lambda t, u: H if t > .80 else N if t > .55 else A, 10)
    loft(k, [(.105, .228, .009, .009), (.140, .220, .002, .003)], lambda t, u: '#3a3632', 6)
    eyes(k, .102, .235, .020, .0045, '#d9622b'); tail(k, -.09, .088, .11, .10, A, 0, '#2f343a', -.15)
    for e in (-1, 1): folded(k, e, .055, .135, .20, .053, .075, '#a3a9b0', '#7b828a', '#3a4047')
    legs(k, .01, .08, .08, '#b0483e', False, .006, .022, .028)


def doel(k):
    """Oriental magpie-robin, the national bird, tail cocked."""
    K_, W_ = '#15171d', '#eceae4'
    loft(k, [(-.075, .085, .010, .010), (-.04, .085, .026, .024), (.005, .092, .036, .036), (.045, .112, .031, .035), (.066, .140, .024, .024), (.082, .156, .020, .019), (.098, .157, .008, .009)], lambda t, u: W_ if u < -.25 and t < .55 else K_, 10)
    loft(k, [(.095, .157, .007, .007), (.128, .154, .001, .002)], lambda t, u: '#111111', 6)
    eyes(k, .084, .163, .017, .004, '#2b1a12'); tail(k, -.055, .09, .125, .10, K_, 0, W_, .85)
    for e in (-1, 1): folded(k, e, .035, .10, .115, .036, .045, K_, W_, K_)
    legs(k, .0, .062, .062, '#1c1a1a', False, .004, .015, .022)


def duck(k):
    """Village duck riding the water."""
    B, G, W_ = '#8b7a63', '#1f5a41', '#efece2'
    loft(k, [(-.24, .10, .012, .012), (-.18, .07, .060, .045), (-.05, .045, .100, .075), (.08, .045, .092, .078), (.15, .085, .055, .070), (.165, .15, .034, .036), (.175, .205, .038, .036), (.215, .222, .034, .034), (.245, .21, .016, .018)], lambda t, u: G if t > .66 else W_ if t > .57 else '#5b4a3a' if u > .5 else B, 12)
    loft(k, [(.24, .208, .017, .014), (.285, .196, .018, .007), (.31, .194, .010, .004)], lambda t, u: '#d99a2b', 8)
    eyes(k, .222, .232, .030, .006, '#1b1512'); tail(k, -.19, .085, .09, .28, W_, 0, None, .45)
    for e in (-1, 1): folded(k, e, .09, .085, .28, .098, .10, B, '#cfc6b4', '#4a3d31', .10)


def butterfly(k):
    """A common tiger: orange, veined and edged in black, with white spots."""
    limbf(k, '#1a1410', (-.10, 0, 0), (.09, 0, .005), .010, .012, 6)
    for e in (-1, 1): limbf(k, '#1a1410', (.09, e * .006, .008), (.17, e * .05, .03), .002, .002, 4)
    fore = [(.06, .012), (.15, .16), (.155, .27), (.10, .31), (.02, .25), (-.01, .10)]
    hind = [(.0, .012), (.0, .16), (-.06, .24), (-.14, .20), (-.17, .10), (-.09, .012)]
    for e in (-1, 1):
        for pts, col, z in ((fore, '#e07a1c', 0), (hind, '#eb9a35', -.002)):
            cx, cy = sum(p[0] for p in pts) / 6, sum(p[1] for p in pts) / 6
            for q, c, dz in ((1, '#2a1a10', 0), (.84, col, .006)):
                v = [(cx + (x - cx) * q, e * (cy + (y - cy) * q)) for x, y in pts]
                for sgn in (1, -1):
                    f = tuple(range(6)) if e * sgn < 0 else tuple(reversed(range(6))); tinted(k, [(x, y, z + sgn * (dz + .001)) for x, y in v], [f], [c], False)
            for i in range(1, 5):
                x, y = pts[i]; x, y = cx + (x - cx) * .91, cy + (y - cy) * .91; r = .009
                for sgn in (1, -1): tinted(k, [(x + r * cos(tau * j / 5), e * y + r * sin(tau * j / 5), z + sgn * .009) for j in range(5)], [tuple(range(5)) if sgn > 0 else tuple(reversed(range(5)))], ['#f7f0dc'], False)


# ---------------------------------------------------------------- small plants
def shapla(k, rg):
    """Water lily, the national flower: notched floating leaves, open blooms and a bud."""
    for i in range(9):
        a = i * 2.4; d = .25 + .34 * math.sqrt(i); r = rg.uniform(.20, .34); x, y = d * cos(a), d * sin(a); q = rg.uniform(0, tau); n = 16
        ring = [(x + r * cos(q + .16 + (tau - .32) * j / n), y + r * sin(q + .16 + (tau - .32) * j / n), .012 + .012 * (j % 2) + .002 * i) for j in range(n + 1)]
        g = rg.uniform(.82, 1.12); k.add('petal', [(x, y, .006 + .002 * i)] + ring, [(0, j + 1, j + 2) for j in range(n)], None, True, tint=shade('#5f8a3c' if i % 4 else '#7d7a3c', g))
    for x, y, h, op in ((.12, .05, .16, 1.0), (-.55, .42, .13, .8), (.62, -.38, .17, .25)):
        k.beam(('petal', '#6d6a3a'), (x, y, -.2), (x, y, h - .02), .014)
        for ringi, (n, L, up) in enumerate(((9, .17, .35), (8, .15, .75), (7, .11, 1.15))):
            for j in range(n):
                a = tau * (j + .5 * ringi) / n; el = up + (1 - op) * (1.35 - up); d = Vector((cos(a) * cos(el), sin(a) * cos(el), sin(el))); s = Vector((-sin(a), cos(a), 0)) * L * .17; o = Vector((x, y, h))
                k.add('petal', [o, o + d * L * .5 - s, o + d * L, o + d * L * .5 + s, o + d * L * .5 - Vector((0, 0, .012))], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], None, True, tint=('#f7eff0', '#fbf6f4', '#fff9ee')[ringi])
        if op > .5: k.dome(('petal', '#e8b52e'), x, y, h + .01, .032, 'hemi', 8, finial=None)


def kash(k, rg):
    """Kash: the tall silver-plumed grass of autumn riverbanks."""
    for i in range(46):
        a = rg.uniform(0, tau); r = rg.uniform(0, .35); L = rg.uniform(.9, 1.7); o = Vector((r * cos(a), r * sin(a), 0)); d = Vector((cos(a + rg.uniform(-.5, .5)), sin(a + rg.uniform(-.5, .5)), 0)); s = Vector((-d.y, d.x, 0)) * .013
        p = [o, o + d * L * .16 + Vector((0, 0, L * .55)), o + d * L * .42 + Vector((0, 0, L * .82)), o + d * L * .74 + Vector((0, 0, L * .78))]
        c = shade('#7f9148', rg.uniform(.75, 1.15))
        k.add('leaf', [p[0] - s, p[0] + s, p[1] - s, p[1] + s, p[2] - s * .7, p[2] + s * .7, p[3]], [(0, 1, 3, 2), (2, 3, 5, 4), (4, 5, 6)], None, True, tint=c)
    for i in range(11):
        a = rg.uniform(0, tau); r = rg.uniform(0, .3); H = rg.uniform(1.7, 2.5); o = Vector((r * cos(a), r * sin(a), 0)); d = Vector((cos(a), sin(a), 0)) * rg.uniform(.05, .22); top = o + d * H * .5 + Vector((0, 0, H)); base = o + d * H * .28 + Vector((0, 0, H * .74))
        k.beam(('leaf', '#a9a062'), o, base, .012)
        for j in range(34):
            t = j / 34; p = base.lerp(top, t) + d * t * t * .25; q = rg.uniform(0, tau); w = .17 * sin(pi * min(1, .18 + t * .82)) + .03
            e = p + Vector((cos(q) * w * .55, sin(q) * w * .55, w * .95)) + d * w * .8; s = Vector((-sin(q), cos(q), 0)) * .017
            k.add('petal', [p, p.lerp(e, .5) - s, e, p.lerp(e, .5) + s], [(0, 1, 2, 3)], None, True, tint=shade('#efe9dc', rg.uniform(.86, 1.05)))


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    rg = random.Random(5)
    items = {
        'coco': lambda k: palm(k, 11.5, rg), 'areca': lambda k: palm(k, 10, rg, 11, 'areca'),
        'tree': lambda k: broad(k, 10.5, 4.4, rg), 'raintree': lambda k: broad(k, 11.5, 7.2, rg, (112, 150, 60), 46, 15, .5, 1.7, .32, .35),
        'krishna': lambda k: broad(k, 8, 4.8, rg, (255, 84, 44), 28, 13, .55), 'bush': lambda k: bush(k, rg),
        'mango': lambda k: broad(k, 8.6, 4.5, rg, (92, 136, 56), 34, 12, .80, 1.6, .20, .75),
        # fuller crowns with smaller leaves, for the trees that stand close by
        'tree2': lambda k: broad(k, 10.5, 4.4, rg, (120, 158, 62), 50, 17, .78, 1.25), 'raintree2': lambda k: broad(k, 11.5, 7.2, rg, (112, 150, 60), 74, 20, .5, 1.3, .32, .35),
        'krishna2': lambda k: broad(k, 8, 4.8, rg, (255, 84, 44), 44, 17, .55, 1.15), 'mango2': lambda k: broad(k, 8.6, 4.5, rg, (92, 136, 56), 54, 17, .80, 1.2, .20, .75),
        # a light version for the hundreds on the horizon
        'treef': lambda k: broad(k, 10.5, 5, rg, (108, 146, 60), 14, 6, .8, 3.4, .16, .9, True),
        'bamboo': lambda k: bamboo(k, rg), 'banana': lambda k: banana(k, rg), 'bari': lambda k: bari(k, rg),
        'man': lambda k: villager(k, '#3d6b8c', '#e9e2d2'), 'man2': lambda k: villager(k, '#6d7a45', '#a9553f'), 'woman': lambda k: villager(k, '#b8322f', '#c98a2b', True), 'woman2': lambda k: villager(k, '#2f7d6b', '#e0b04a', True, '#9a5a3a'),
        'cow': cow, 'cow2': lambda k: cow(k, '#d9cbb4'),
        'boat': boat, 'oar': oar, 'shapla': lambda k: shapla(k, rg), 'kash': lambda k: kash(k, rg),
        'egret': egret, 'egret_s': egret_s, 'kite': kite, 'crow': crow, 'dove': dove, 'dove_s': dove_s, 'doel': doel, 'duck': duck, 'butterfly': butterfly}
    for nm, f in items.items():
        k = Kit(1)
        f(k)
        for o in k.finish(rays=20 if nm in ('boat', 'dove_s', 'duck', 'bari', 'man', 'man2', 'woman', 'woman2', 'cow', 'cow2') else 1)[0]:
            mat = o.name.split('.')[0]
            o.name = o.data.name = f'{nm}__{mat}'
            o.data.materials.clear()
            o.data.materials.append(bpy.data.materials.get('x_' + mat) or bpy.data.materials.new('x_' + mat))
            if mat == 'sprig':               # shade the crown as one soft ball, not as hundreds of flat cards
                ms = getattr(k, 'masses', None)      # and a little as the mass of leaves it belongs to
                def nrm(p):
                    n = (p - k.heart).normalized()
                    return (n * .55 + (p - min(ms, key=lambda c: (c - p).length_squared)).normalized() * .45).normalized() if ms else n
                o.data.normals_split_custom_set_from_vertices([nrm(v.co) for v in o.data.vertices])
            print(nm, mat, len(o.data.polygons))
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(filepath=f'{ROOT}/assets/atlas/models/nature.glb', export_format='GLB', export_yup=True, export_vertex_color='ACTIVE',
                              export_all_vertex_colors=False, export_image_format='NONE', export_animations=False, export_draco_mesh_compression_enable=True,
                              export_draco_mesh_compression_level=7, export_draco_position_quantization=14, export_draco_normal_quantization=8, export_draco_texcoord_quantization=10, export_draco_color_quantization=8)


def bush(k, rg):
    k.heart = Vector((0, 0, .3))
    for i in range(120):
        u = Vector((rg.gauss(0, 1), rg.gauss(0, 1), abs(rg.gauss(0, .8)))).normalized()
        p = Vector((u.x * .80, u.y * .80, .16 + u.z * .74)) * rg.uniform(.45, 1)
        g = (.56 + .46 * min(1, p.z)) * rg.uniform(.82, 1.15)
        card(k, k.heart, p, u, rg.uniform(.36, .58), '#%02x%02x%02x' % tuple(int(min(255, v * g)) for v in (132, 170, 74)), rg)


main()
