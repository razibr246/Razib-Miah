"""The 64 landmarks, one function each, modelled by hand from reference photographs.
Sizes are in metres. They follow published dimensions where those are known and the photographs
otherwise, so treat them as careful likenesses rather than surveys."""
from kit import *

SITES = {}


def site(f):
    SITES[f.__name__] = f
    return f


# ------------------------------------------------------------------ shared building types

def curve_top(L, rise):
    """Bengal cornice: highest in the middle, drooping to the corners."""
    return lambda u: rise * (1 - (2 * u / L) ** 2) - rise


def rect_curve(sx, sy, rise):
    def f(x, y):
        a, b = min(1, abs(x) / (sx / 2)), min(1, abs(y) / (sy / 2))
        return -rise * min(a, b) ** 2 if max(a, b) > .98 else 0
    return f


def panels(k, mat, p, q, z, cols, rows, w, h, gx, gz, d=.06, inner=None):
    """Grid of framed recessed panels on a wall face, the usual relief of Mughal mosques."""
    p, q = Vector(p), Vector(q)
    L = (q - p).length
    t = (q - p) / L
    c = (p + q) / 2
    with k.at(c.x, c.y, z, math.degrees(math.atan2(t.y, t.x))):
        for i in range(cols):
            for j in range(rows):
                x, y = (i - (cols - 1) / 2) * gx, j * gz
                b = min(.1, w * .12)
                k.box(mat, x, -d / 2, y, w, d, b, bottom=True)
                k.box(mat, x, -d / 2, y + h - b, w, d, b, bottom=True)
                for s in (-1, 1):
                    k.box(mat, x + s * (w - b) / 2, -d / 2, y + b, b, d, h - 2 * b)
                if inner:
                    k.box(inner, x, -d * .3, y + b, w - 2 * b, d * .6, h - 2 * b)


def mosque3(k, L=16, W=7, H=5.5, wall='plaster', trim=None, dome=None, r=(2.2, 2.7, 2.2), dkind='point', ribs=0, doorw=1.5,
            doorh=2.9, turret=.62, tH=None, tdome=None, crown=True, panel=True, plinth=.7, fin='gold', drum=.9, tkind='onion',
            arch_kind='cusp', mid=1.25, frame=True, small=True, inner=None, court=5):
    """Three-domed Mughal mosque on a low terrace."""
    trim, dome = trim or wall, dome or wall
    k.box('paving', 0, -court / 2, 0, L + 3, W + 2.5 + court, plinth)
    k.sweep(trim, k.ring(0, -court / 2, L + 3, W + 2.5 + court), plinth - .2, k.STRING)
    k.stairs(trim, 0, -court - W / 2 - 1.25, 0, 3.2, plinth, plinth * 1.7)
    with k.at(0, 0, plinth):
        bay = L / 3.15
        F = [dict(u=(i - 1) * bay, w=doorw * (mid if i == 1 else 1), h=doorh * (1.12 if i == 1 else 1), kind=arch_kind, trim=trim, col='#3a2618', fill='void') for i in range(3)]
        side = [dict(u=0, w=doorw * .9, h=doorh * .9, kind=arch_kind, trim=trim)]
        k.shell(wall, 0, 0, 0, L, W, H, .9, [F, side, (), side], roof=wall)
        k.sweep(trim, k.ring(0, 0, L, W), 0, k.PLINTH)
        k.cornice(trim, 0, 0, L, W, H - .5)
        if crown:
            k.crown(trim, 0, 0, L + .3, W + .3, H + .1, w=.55, h=.62)
        if frame:       # raised centre bay
            w2 = doorw * mid + 1.6
            hh = H + .7
            k.wall(wall, (-w2 / 2, -W / 2 - .35), (w2 / 2, -W / 2 - .35), 0, hh, .5, [dict(u=0, w=doorw * mid + .35, h=doorh * 1.12 + .3, kind=arch_kind, fill=None, trim=trim, depth=.36)])
            for s in (-1, 1):
                k.quadgrid(wall, (s * w2 / 2, -W / 2 - (.35 if s > 0 else 0), 0), (0, .35 * s, 0), (0, 0, hh))
                k.turret(wall, s * w2 / 2, -W / 2 - .3, 0, hh + .5, .2, tdome or dome, 8, 5, tkind, fin, trim)
            k.box(wall, 0, -W / 2 + .1, H, w2, .9, .7)
            k.sweep(trim, [(-w2 / 2, -W / 2 - .35), (w2 / 2, -W / 2 - .35)], hh - .3, k.CORNICE, closed=False, s=.7)
        if panel:
            for s in (-1, 1):
                x0, x1 = s * bay - doorw * .5 - .75, s * bay + doorw * .5 + .75
                panels(k, trim, (x0 - .3, -W / 2), (x0 + .3, -W / 2), .8, 1, int((H - 1.6) / 1.05), .6, .9, 1, 1.05, inner=inner)
                panels(k, trim, (x1 - .3, -W / 2), (x1 + .3, -W / 2), .8, 1, int((H - 1.6) / 1.05), .6, .9, 1, 1.05, inner=inner)
                panels(k, trim, (s * bay - doorw * .5, -W / 2), (s * bay + doorw * .5, -W / 2), doorh + .45, 2, 1, doorw * .48, .75, doorw * .55, 1, inner=inner)
            n = int(W / 1.2)
            for sx in (-1, 1):
                a, b = (sx * L / 2, -sx * W / 2), (sx * L / 2, sx * W / 2)
                panels(k, trim, a, b, doorh + .5, n, 1, .8, .8, W / n, 1, inner=inner)
        th = tH or H + .8
        for sx in (-1, 1):
            for sy in (-1, 1):
                k.turret(wall, sx * L / 2, sy * W / 2, 0, th, turret, tdome or dome, 8, 5, tkind, fin, trim)
        if small:
            for x in (-bay * .5, bay * .5):
                k.turret(wall, x, -W / 2, H, .9, .16, tdome or dome, 8, 1, tkind, fin, trim)
        for i, R in enumerate(r):
            x = (i - 1) * bay
            k.cyl(wall, x, 0, H - .1, R * 1.03, drum, 8 if drum > .6 else 24, smooth=False, rot=22.5)
            k.lathe(trim, [(R * 1.02, -.12), (R * 1.1, 0), (R * 1.1, .12), (R * .98, .2)], x, 0, H + drum - .1, 32)
            k.dome(dome, x, 0, H + drum, R, dkind, 36, ribs, .06, fin, lotus=trim, fs=1.1)


def sultanate(k, S=9, H=5.2, wall='brick', trim=None, R=None, dome=None, tur=.8, verandah=0, doors=3, plinth=.5, rise=.6, terra=True, front='S'):
    """Single-domed square mosque with a drooping cornice, 15th to 16th century Bengal style."""
    trim, dome = trim or wall, dome or wall
    R = R or S * .38
    k.box(wall, 0, 0, 0, S + 2.4, S + 2.4 + verandah, plinth)
    with k.at(0, 0, plinth):
        ops = [dict(u=(i - (doors - 1) / 2) * S / (doors + .25), w=1.25 if i != (doors - 1) / 2 else 1.5, h=2.7 if i != (doors - 1) / 2 else 3.1, kind='point', trim=trim) for i in range(doors)]
        one = [ops[len(ops) // 2] | dict(u=0)]
        t = curve_top(S, rise)
        k.shell(wall, 0, 0, 0, S, S, H, 1.1, [ops, one if doors < 3 else ops, one, one if doors < 3 else ops], top=(t, t))
        k.fill(wall, [(-S / 2, -S / 2), (S / 2, -S / 2), (S / 2, S / 2), (-S / 2, S / 2)], [], lambda x, y: (x, y, H - rise * .5 * ((2 * x / S) ** 2 + (2 * y / S) ** 2)))
        for dz in (-.25, -.75):
            k.cornice(trim, 0, 0, S, S, H + dz, s=.45, curve=rect_curve(S, S, rise))
        if terra:
            for a, b in (((-S / 2, -S / 2), (S / 2, -S / 2)), ((S / 2, -S / 2), (S / 2, S / 2)), ((-S / 2, S / 2), (-S / 2, -S / 2))):
                n = max(2, int(S / 2.1))
                panels(k, trim, a, b, 3.35, n, 1, .9, .85, S / n, 1, inner=('terra'))
        for sx in (-1, 1):
            for sy in (-1, 1):
                k.turret(wall, sx * S / 2, sy * S / 2, 0, H + .1, tur, False, 8, 5, trim=trim)
        k.cyl(wall, 0, 0, H - .5, R * 1.04, 1.0, 32, cap=False)
        k.dome(dome, 0, 0, H + .45, R, 'low', 40, finial=None)


def facade(k, L, floors, wall, trim, y=0, h=4.6, bays=9, W=10, win=None, col=None, z=0, kinds=('round', 'round'), corn=1.0, para='bal',
           backs=True, ow=1.25, oh=2.8, sill=(0, .0), pil=True, urn=None, fill='shutter', wcol='#3d5a48', t=.6, center=None):
    """Storeyed palace block with pilasters, cornices and a balustrade, front at y - W/2."""
    for f in range(floors):
        zz = z + f * h
        s = sill[min(f, len(sill) - 1)]
        kd = kinds[min(f, len(kinds) - 1)]
        F = k.row(bays, L, ow, oh, sill=s, kind=kd, fill=fill, col=wcol, trim=trim)
        nb = max(2, int(W / (L / bays)))
        sd = k.row(nb, W, ow, oh, sill=s, kind=kd, fill=fill, col=wcol, trim=trim)
        k.shell(wall, 0, y, zz, L, W, h, t, [F, sd, F if backs else (), sd])
        k.cornice(trim, 0, y, L, W, zz + h - .55, s=corn * (1 if f == floors - 1 else .62))
        if pil:
            for i in range(bays + 1):
                x = -L / 2 + L * i / bays
                x = max(-L / 2 + .28, min(L / 2 - .28, x))
                k.box(trim, x, y - W / 2 - .07, zz + .02, .46, .2, h - .5)
                k.box(trim, x, y - W / 2 - .1, zz, .6, .3, .45)
                k.box(trim, x, y - W / 2 - .1, zz + h - .85, .6, .3, .28, bottom=True)
    top = z + floors * h
    k.box(wall, 0, y, top - .3, L - .2, W - .2, .25)
    if para == 'bal':
        k.parapet(trim, 0, y, L - .3, W - .3, top + .02, urn=urn, post=L / bays)
    elif para == 'wall':
        k.shell(wall, 0, y, top, L, W, .9, .3, back=True)
        k.cornice(trim, 0, y, L, W, top + .75, s=.4)
    return top


def portico(k, x, y, z, w, d, h, n, mat, trim, kind='corinth', r=.36, pedh=2.2, cap=None, face=None, floor=None, pair=False):
    """Row of columns in front of y carrying a beam and a pediment."""
    k.box(floor or mat, x, y - d / 2, z - .02, w + .6, d + .3, .16)
    for i in range(n):
        u = x + (-w / 2 + r + (w - 2 * r) * i / (n - 1))
        for e in ((-.42, .42) if pair else (0,)):
            k.column(mat, u + e, y - d + r + .1, z + .14, h - .14, r, kind, cap=cap or trim)
    k.box(trim, x, y - d / 2, z + h, w + .3, d + .25, .9, bottom=True)
    k.sweep(trim, [(x - w / 2 - .15, y), (x - w / 2 - .15, y - d - .12), (x + w / 2 + .15, y - d - .12), (x + w / 2 + .15, y)], z + h + .5, k.CORNICE, closed=False)
    k.dentils(trim, (x - w / 2, y - d - .12), (x + w / 2, y - d - .12), z + h + .3)
    if pedh:
        k.pediment(trim, x, y - d / 2 + .1, z + h + 1.1, w + .5, pedh, d * .8, face)


# ------------------------------------------------------------------ Dhaka division

@site
def dhaka(k):
    """Jatiya Sangsad Bhaban, Louis Kahn, 1961-82: concrete drums banded with marble, cut by giant
    circles and triangles, standing in its lake."""
    k.grid = 4.5
    C, M = ('concrete', '#c9bda4'), ('marble', '#fffaf0')

    def bands(p, q, z, h, step=3.05, vert=3):
        p, q = Vector(p), Vector(q)
        L = (q - p).length
        d = (q - p) / L
        n = Vector((d.y, -d.x)) * .05
        for i in range(1, int(h / step) + 1):
            k.beam(M, (p.x + n.x, p.y + n.y, z + i * step), (q.x + n.x, q.y + n.y, z + i * step), .14, .26)
        m = max(1, round(L / vert / 1.5))
        for i in range(m + 1):
            c = p + d * (L * i / m) + n
            k.beam(M, (c.x, c.y, z), (c.x, c.y, z + h), .2, .12)

    def cutwall(p, q, h, ops, t=1.6):
        k.wall(C, p, q, 0, h, t, ops, back=True, trim=M)
        # marble lines stop at the openings
        P, Q = Vector(p), Vector(q)
        L = (Q - P).length
        d = (Q - P) / L
        n = Vector((d.y, -d.x)) * .05
        for i in range(1, int(h / 3.05) + 1):
            z = i * 3.05
            free = [(-L / 2, L / 2)]
            for o in ops:
                s, H, w = o.get('sill', 0), o['h'], o['w']
                if s < z < s + H:
                    if o['kind'] == 'circle':
                        half = math.sqrt(max(0, (w / 2) ** 2 - (z - s - w / 2) ** 2))
                    elif o['kind'] == 'tri':
                        half = w / 2 * (1 - (z - s) / H)
                    else:
                        half = w / 2
                    a, b = o['u'] - half, o['u'] + half
                    free = [r for (x0, x1) in free for r in ((x0, min(x1, a)), (max(x0, b), x1)) if r[1] - r[0] > .1]
            for a, b in free:
                A, B = P + d * (a + L / 2) + n, P + d * (b + L / 2) + n
                k.beam(M, (A.x, A.y, z), (B.x, B.y, z), .14, .26)
        for u in (-L / 2, L / 2):
            A = P + d * (u + L / 2) + n
            k.beam(M, (A.x, A.y, 0), (A.x, A.y, h), .24, .14)

    k.cyl(('brick'), 0, 0, -1.2, 78, 1.8, 64, smooth=False)
    k.lathe(('marble', '#efe6d6'), [(78.3, .4), (78.3, .75), (74, .75)], seg=64, smooth=False)
    # assembly hall in the middle
    hall = [(27 * cos(tau * (i + .5) / 16), 27 * sin(tau * (i + .5) / 16)) for i in range(16)]
    k.prism(C, hall, 0, 41)
    for i in range(16):
        bands(hall[i], hall[(i + 1) % 16], 26, 15, vert=4)
    crown = [(23 * cos(tau * (i + .5) / 8), 23 * sin(tau * (i + .5) / 8)) for i in range(8)]
    k.prism(C, crown, 41, 4.2)               # faceted roof light over the chamber
    for i in range(8):
        bands(crown[i], crown[(i + 1) % 8], 41, 4.2, vert=4)
    k.prism(C, [(x * .8, y * .8) for x, y in crown], 45.2, 1.4)
    # eight blocks round it: offices on the diagonals, entrance south, mosque, dining and lounge
    for i in range(8):
        a = i * 45
        with k.at(0, 0, .6, a):
            if i % 2:                        # office wedge, tall triangles and circles
                w, d0, d1, h = 25, 25, 53, 31
                y0, y1 = -d1, -d0
                tri = [dict(u=-6.6, w=5.4, h=18, sill=8, kind='tri'), dict(u=6.6, w=5.4, h=18, sill=8, kind='tri')]
                cir = [dict(u=0, w=10.5, h=10.5, sill=6.5, kind='circle', n=12)]
                cutwall((-w / 2, y1), (-w / 2, y0), h, [dict(u=2, w=9.5, h=9.5, sill=7, kind='circle', n=12), dict(u=-8.6, w=3.2, h=21, kind='flat')])
                cutwall((-w / 2, y0), (w / 2, y0), h, tri)
                cutwall((w / 2, y0), (w / 2, y1), h, [dict(u=-2, w=9.5, h=9.5, sill=7, kind='circle', n=12), dict(u=8.6, w=3.2, h=21, kind='flat')])
                k.box(C, 0, (y0 + y1) / 2, h - 1, w - 3.3, y1 - y0 - 3.3, .8)
                k.box(('dark'), 0, (y0 + y1) / 2 + 1, 0, w - 7, y1 - y0 - 8, h - 2)
            elif i == 0:                     # main entrance: slot flanked by solid blocks
                for s in (-1, 1):
                    k.box(C, s * 10, -40, 0, 11, 24, 33)
                    for p, q in (((s * 10 - 5.5, -52), (s * 10 + 5.5, -52)), ((s * 10 + 5.5, -52), (s * 10 + 5.5, -28)), ((s * 10 - 5.5, -28), (s * 10 - 5.5, -52))):
                        bands(p, q, 0, 33)
                k.wall(C, (-4.5, -47), (4.5, -47), 0, 30, 1.4, [dict(u=0, w=3.4, h=25, kind='flat')], trim=M)
                k.box(C, 0, -38, 27, 9.2, 17, 2)
                k.stairs(('brick'), 0, -52, -1.2, 26, 1.2, 5, 8)
            elif i == 4:
                cutwall((-13, -50), (13, -50), 28, [dict(u=0, w=13, h=13, sill=6, kind='circle', n=14)])
                for s in (-1, 1):
                    p, q = ((-13, -26), (-13, -50)) if s < 0 else ((13, -50), (13, -26))
                    cutwall(p, q, 28, [dict(u=0, w=7, h=16, sill=5, kind='tri')])
                k.box(C, 0, -38, 27, 23, 21, .8)
            else:                            # round-cornered lounge and prayer hall towers
                for s in (-1, 1):
                    k.cyl(C, s * 10, -44, 0, 7.4, 29, 28)
                    for z in range(1, 10):
                        k.lathe(M, [(7.45, -.13), (7.52, -.1), (7.52, .1), (7.45, .13)], s * 10, -44, z * 3.05, 28)
                cutwall((-6, -46), (6, -46), 27, [dict(u=0, w=6.5, h=17, sill=4, kind='tri')])
                k.box(C, 0, -33, 0, 24, 18, 27)
                bands((12, -42), (12, -24), 0, 27)
                bands((-12, -24), (-12, -42), 0, 27)
    # south plaza steps down to the lake
    for i in range(7):
        k.box(('redbrick'), 0, -80 - i * 2.2, -1.2, 60 + i * 5, 2.2, 1.4 - i * .2)
    k.flag(24, -72, .6, 15, 3)


@site
def gazipur(k):
    """Bhawal Rajbari: long white two-storey front with a three-arched porch."""
    W, T = ('plaster', '#f3efe4'), ('plaster', '#fffdf6')
    k.box(('brick'), 0, 0, 0, 54, 15, .8)
    with k.at(0, 0, .8):
        facade(k, 52, 2, W, T, bays=17, W=12, h=5, wcol='#3f5b4a', urn=T)
        with k.at(0, -6):
            k.box(T, 0, -3.4, 0, 15, 6.6, .12)
            k.shell(W, 0, -3.6, 0, 15, 6, 5, .8, [k.row(3, 15, 3.1, 4.1, kind='round', fill=None, trim=T, depth=.8), k.row(1, 6, 3.1, 4.1, fill=None, trim=T), (), k.row(1, 6, 3.1, 4.1, fill=None, trim=T)], back=True)
            k.box(W, 0, -3.6, 4.7, 14.6, 5.6, .3, bottom=True)
            k.cornice(T, 0, -3.6, 15, 6, 4.5)
            for i in range(6):
                for e in (-.38, .38):
                    k.column(T, -6.7 + i * 2.68 + e, -6.0, 5.1, 4.1, .24, 'corinth')
            k.box(T, 0, -3.5, 9.2, 15, 6, .8, bottom=True)
            k.cornice(T, 0, -3.5, 15, 6, 9.6)
            k.pediment(T, 0, -3.4, 10.2, 15.2, 2.8, 5, W)
            k.balustrade(T, (-7.2, -6.45), (7.2, -6.45), 5.0, .9)
        k.stairs(T, 0, -12.8, -.8, 9, .8, 1.6, cheek=T)
    for s in (-1, 1):
        k.at(s * 23, -2, .8).__enter__()
        k.box(W, 0, 0, 10, 6, 6, 1.4)
        k.cornice(T, 0, 0, 6, 6, 11)
        k.dome(('plaster', '#e8e2d2'), 0, 0, 11.6, 2.4, 'low', 28, 16, .05, 'gold')
        k.__exit__()


def townhouse(k, x, L, H, wall, trim, bays, kinds, crest, W=11, cols=True, wcol='#5a3b28'):
    """Panam street house: arcaded ground floor, balconied upper floor, heavy cornice."""
    with k.at(x, 0):
        k.box('brick', 0, -.6, 0, L + .5, W + 1.6, .55)
        with k.at(0, 0, .55):
            for f in range(2):
                F = k.row(bays, L - 1.2, 1.35, 3.3, kind=kinds[f], fill='shutter' if f else 'door', col=wcol, trim=trim)
                k.shell(wall, 0, 0, f * H, L, W, H, .6, [F, k.row(3, W, 1.1, 2.6, sill=.5, kind='seg', fill='shutter', col=wcol), (), k.row(3, W, 1.1, 2.6, sill=.5, kind='seg', fill='shutter', col=wcol)])
                k.cornice(trim, 0, 0, L, W, (f + 1) * H - .6, s=1.15 if f else .8)
                k.dentils(trim, (-L / 2, -W / 2), (L / 2, -W / 2), (f + 1) * H - .82)
                for i in range(bays + 1):
                    u = -L / 2 + .6 + (L - 1.2) * i / bays
                    if cols:
                        for e in ((-.2, .2) if i in (0, bays) else (0,)):
                            k.column(trim, u + e, -W / 2 - .28, f * H, H - .72, .17, 'corinth' if f else 'tuscan', 10)
                        k.box(trim, u, -W / 2 - .25, (f + 1) * H - .74, .8, .55, .2, bottom=True)
                    else:
                        k.box(trim, u, -W / 2 - .1, f * H, .4, .22, H - .6)
                for i in range(bays):
                    u = -(L - 1.2) / 2 + (L - 1.2) * (i + .5) / bays
                    panels(k, trim, (u - .7, -W / 2), (u + .7, -W / 2), f * H + 3.55, 1, 1, 1.35, .42, 1, 1, inner=('terra' if wall[0] == 'redbrick' or wall == 'redbrick' else trim))
                if f:
                    k.box(trim, 0, -W / 2 - .45, H - .1, L - .2, .95, .16, bottom=True)
                    k.balustrade(trim, (-L / 2 + .2, -W / 2 - .8), (L / 2 - .2, -W / 2 - .8), H + .05, .85, post=(L - .4) / bays)
            k.box(wall, 0, 0, 2 * H - .3, L - .2, W - .2, .25)
            k.parapet(trim, 0, 0, L - .1, W - .1, 2 * H + .02, post=(L - .1) / bays)
            if crest:
                pr = [(-2.2, 0), (2.2, 0), (2.0, .7), (1.2, .95), (1.0, 1.5), (.45, 1.7), (0, 2.3), (-.45, 1.7), (-1.0, 1.5), (-1.2, .95), (-2.0, .7)]
                k.fill(trim, pr, [], lambda u, v: (u, -W / 2 - .12, 2 * H + .1 + v))
                k.fill(trim, [(-u, v) for u, v in reversed(pr)], [], lambda u, v: (-u, -W / 2 + .2, 2 * H + .1 + v))
                for a, b in zip(pr[1:], pr[2:] + pr[:1]):
                    k.add(trim, [(a[0], -W / 2 - .12, 2 * H + .1 + a[1]), (b[0], -W / 2 - .12, 2 * H + .1 + b[1]), (b[0], -W / 2 + .2, 2 * H + .1 + b[1]), (a[0], -W / 2 + .2, 2 * H + .1 + a[1])], [(3, 2, 1, 0)])


@site
def narayanganj(k):
    """Panam Nagar: the street of merchants' houses at Sonargaon."""
    R, W = ('redbrick', '#ffe6dc'), ('aged', '#fff6ea')
    T1, T2 = ('terra', '#ffd9c8'), ('plaster', '#efe6d6')
    k.box(('paving', '#d9cfc4'), 0, -10.5, 0, 74, 6, .12)
    townhouse(k, -30, 12.5, 4.9, W, T2, 5, ('round', 'seg'), False)
    townhouse(k, -15.4, 14, 5.3, R, T1, 5, ('cusp', 'round'), True)
    townhouse(k, 1.2, 16, 5.0, W, T2, 7, ('round', 'round'), False)
    townhouse(k, 17.4, 13, 5.2, ('aged', '#e8b79a'), ('plaster', '#d9c3a8'), 5, ('round', 'seg'), True)
    townhouse(k, 31, 11, 4.7, R, ('plaster', '#d8c9b4'), 3, ('round', 'round'), False, cols=False)


@site
def narsingdi(k):
    """Lakshman Saha's house, Danga: grey stucco loggias, pink columns, an ogee-arched porch and bowed ends."""
    W, T, P = ('aged', '#e6dfd0'), ('aged', '#f7f1e2'), ('plaster', '#c98a98')
    k.box('oldbrick', 0, 0, 0, 27, 15, 1.1)
    with k.at(0, 0, 1.1):
        h = 5
        for f in range(2):
            z = f * h
            for s in (-1, 1):                # open loggias either side of the porch
                F = [dict(u=u, w=1.7, h=3.6, kind='cusp' if f == 0 else 'seg', trim=T, fill='door', col='#4f6b66', depth=.9) for u in (-2.2, 0, 2.2)]
                a, b = sorted((s * 2.3, s * 9.3))
                k.wall(W, (a, -5), (b, -5), z, h, 1.6, F)
                for i in range(4):
                    k.column(P, s * 2.7 + s * 2.1 * i, -5.35, z, 4.1, .2, 'tuscan', 12, T)
                k.box(T, (a + b) / 2, -5.3, z + 4.1, 7, .8, .3, bottom=True)
                k.sweep(T, [(a, -5.5), (b, -5.5)], z + 4.4, k.CORNICE, closed=False, s=1.1)
                if f:
                    k.balustrade(T, (a, -5.6), (b, -5.6), z + .05, .9, .3, 2.3)
                # bowed end towers
                o = [(s * 11.3 + 2.7 * cos(tau * (i + .5) / 8), -3.6 + 2.7 * sin(tau * (i + .5) / 8)) for i in range(8)]
                for i in range(8):
                    k.wall(W, o[i], o[(i + 1) % 8], z, h, .4, [dict(u=0, w=1.05, h=2.8, sill=.6, kind='round', fill='shutter', col='#6b6256', trim=T)])
                k.sweep(T, o, z + h - .55, k.CORNICE, s=1.1)
            S = k.row(3, 12, 1.2, 2.8, sill=.4, kind='seg', fill='shutter', col='#5a6a62', trim=T)
            k.shell(W, 0, 1.5, z, 25, 11, h, .6, [(), S, S, S])
            k.cornice(T, 0, 1.5, 25, 11, z + h - .55, s=.8)
        # porch: doors below, tall ogee arch and balcony above
        k.shell(W, 0, -6, 0, 4.6, 2.4, h, .7, [[dict(u=0, w=2.0, h=3.7, kind='cusp', fill='door', col='#3f6e6a', trim=T, tw=.3)]])
        k.shell(W, 0, -6, h, 4.6, 2.4, h + .8, .7, [[dict(u=0, w=2.6, h=4.3, kind='ogee', trim=T, tw=.35)]], roof=W)
        for s in (-1, 1):
            for f in range(2):
                k.column(P, s * 1.95, -7.45, f * h, 4.6, .27, 'corinth', 14, T)
                k.box(T, s * 1.95, -7.4, f * h + 4.6, .9, .9, .4, bottom=True)
        k.box(T, 0, -7.6, h - .1, 4.9, 1.2, .18, bottom=True)
        k.balustrade(T, (-2.3, -8.05), (2.3, -8.05), h + .08, .9, .26, 4.6)
        k.cornice(T, 0, -6, 4.6, 2.4, 2 * h + .3, s=1.2)
        k.box(W, 0, -.5, 2 * h - .3, 24.6, 14 - 2, .25) if False else k.box(W, 0, 1.5, 2 * h - .3, 24.8, 10.8, .25)
        for s in (-1, 1):
            a, b = sorted((s * 2.4, s * 9))
            k.balustrade(T, (a, -5.3), (b, -5.3), 2 * h, .9, .3, 2.2)
            k.prism(W, [(s * 11.3 + 2.6 * cos(tau * (i + .5) / 8), -3.6 + 2.6 * sin(tau * (i + .5) / 8)) for i in range(8)], 2 * h - .1, .9)
            k.finial(T, s * 11.3, -3.6, 2 * h + .8, .5)
            k.finial(T, s * 2.1, -7, 2 * h + .9, .6)
        cr = [(-1.6, 0), (1.6, 0), (1.5, .5), (1.05, .8), (.8, 1.5), (.35, 1.75), (0, 2.1), (-.35, 1.75), (-.8, 1.5), (-1.05, .8), (-1.5, .5)]
        for y, d in ((-7.15, 1), (-6.75, -1)):
            k.fill(T, cr, [], (lambda u, v: (u, -7.15, 2 * h + .9 + v)) if d > 0 else (lambda u, v: (-u, -6.75, 2 * h + .9 + v)))
        for a, b in zip(cr[1:], cr[2:] + cr[:1]):
            k.add(T, [(a[0], -7.15, 2 * h + .9 + a[1]), (b[0], -7.15, 2 * h + .9 + b[1]), (b[0], -6.75, 2 * h + .9 + b[1]), (a[0], -6.75, 2 * h + .9 + a[1])], [(3, 2, 1, 0)])
        k.stairs(('plaster', '#c98a98'), 0, -7.9, -1.1, 4, 1.1, 2.2, cheek=T)


@site
def munshiganj(k):
    """Idrakpur Fort, 1660: the merloned round drum rising inside its river wall."""
    P = ('aged', '#f0cdb8')
    k.grid = 2.6
    R = 16.5
    k.cyl(('stone', '#bfa58f'), 0, 0, 0, R + .5, 1, 72, R + .3, cap=False)
    k.lathe(P, [(R + .25, .9), (R, 2), (R, 4.2), (R - .1, 6.2), (R - .1, 8.4)], seg=96)
    k.lathe(P, [(R, 8.2), (R + .28, 8.4), (R + .28, 8.65), (R, 8.8)], seg=96)
    k.lathe(P, [(R - .2, 8.75), (R - 2, 8.75)], seg=72)
    k.lathe(P, [(R - 2, 8.75), (R - 2, 6.6), (0, 6.6)], seg=72, smooth=False)
    n = 62
    for i in range(n):
        a = tau * i / n
        with k.at((R - .15) * cos(a), (R - .15) * sin(a), 8.7, math.degrees(a) + 90):
            sh = [(-.72, 0), (.72, 0), (.72, .95), (.55, 1.35), (.3, 1.6), (0, 1.75), (-.3, 1.6), (-.55, 1.35), (-.72, .95)]
            hole = [(-.09, .5), (-.09, .95), (.09, .95), (.09, .5)]
            k.fill(P, sh, [hole], lambda u, v: (u, -.3, v))
            k.fill(P, [(-u, v) for u, v in reversed(sh)], [], lambda u, v: (-u, .3, v))
            m = len(sh)
            k.add(P, [(u, -.3, v) for u, v in sh] + [(u, .3, v) for u, v in sh], [(j, m + j, m + (j + 1) % m, (j + 1) % m) for j in range(1, m)])
            k.add('dark', [(-.1, -.2, .5), (.1, -.2, .5), (.1, -.2, .95), (-.1, -.2, .95)], [(0, 1, 2, 3)])
    for z in (3.2, 6.1):                     # shallow blind panels
        for i in range(40):
            a = tau * (i + .5) / 40
            with k.at((R + .02) * cos(a), (R + .02) * sin(a), z, math.degrees(a) + 90):
                panels(k, P, (-.7, 0), (.7, 0), 0, 1, 1, 1.3, 1.5, 1, 1, d=.1)
    # low curtain wall of the outer fort by the water
    pts = [(-38, -23), (-20, -26), (26, -26), (42, -21), (44, 6)]
    for a, b in zip(pts, pts[1:]):
        k.wall(P, a, b, -1.4, 3.6, .9, back=True)
        k.merlons(P, a, b, 2.2, w=1.3, h=1.1, t=.7)
        k.sweep(P, [a, b], 1.9, k.STRING, closed=False)
    for p in pts[1:4]:
        k.cyl(P, p[0], p[1], -1.4, 2.6, 4.2, 20, 2.4)
        for i in range(12):
            a = tau * i / 12
            with k.at(p[0] + 2.35 * cos(a), p[1] + 2.35 * sin(a), 2.7, math.degrees(a) + 90):
                k.merlons(P, (-.55, 0), (.55, 0), 0, w=1.1, h=1, t=.4)
    k.stairs(('brick'), 0, -R + .5, 0, 5, 4.2, 6.5, 22, cheek=P)
    # tiled lodge on top of the drum
    with k.at(0, 3, 6.6):
        k.shell(('plaster', '#efe2cf'), 0, 0, 0, 13, 7, 3.4, .4, [k.row(5, 13, 1.1, 2.3, kind='seg', fill='shutter', col='#35533f')], roof=None)
        k.hip('tile', 0, 0, 3.4, 13, 7, 2.2, 1)


@site
def manikganj(k):
    """Baliati Palace: four Corinthian-fronted blocks in a row behind the pond."""
    W, T, B = ('plaster', '#f5f1e8'), ('plaster', '#fffdf7'), ('aged', '#b67d62')
    BT = ('aged', '#d3a388')
    k.grid = 2.2
    for i, (x, wall, tr) in enumerate(((-39, B, BT), (-13.4, W, T), (13.4, W, T), (39, B, BT))):
        with k.at(x, 0):
            k.box('brick', 0, -1, 0, 25, 17, 1)
            with k.at(0, 0, 1):
                facade(k, 24, 2, wall, tr, bays=9, W=13, h=5.6, ow=1.25, oh=3.2, wcol='#4b3a2c', kinds=('round', 'flat'))
                n = 8 if i in (1, 2) else 6
                w = 15 if i in (1, 2) else 12
                for j in range(n):
                    k.column(tr, -w / 2 + w * j / (n - 1), -8, 0, 10.2, .42, 'corinth', 18)
                k.box(tr, 0, -7.4, 10.2, w + 1.4, 2.3, .9, bottom=True)
                k.sweep(tr, [(-w / 2 - .7, -6.5), (-w / 2 - .7, -8.6), (w / 2 + .7, -8.6), (w / 2 + .7, -6.5)], 10.7, k.CORNICE, closed=False, s=1.2)
                k.box(tr, 0, -7.3, 5.4, w, 1.7, .25, bottom=True)
                k.balustrade(tr, (-w / 2, -8), (w / 2, -8), 5.6, .85)
                if i in (1, 2):
                    k.box(tr, 0, -7.2, 11.4, 5.4, 1.2, 1.5)
                    k.pediment(tr, 0, -7.2, 12.9, 5.4, 1.5, 1.2, wall)
                else:
                    k.pediment(tr, 0, -7.2, 11.5, w * .8, 2, 1.4, wall)
                k.stairs(tr, 0, -9, -1, w * .7, 1, 2, cheek=tr)
    for a, b in (((-54, -20), (-4, -20)), ((4, -20), (54, -20))):
        k.wall(W, a, b, 0, 1.6, .4, back=True)
        k.sweep(T, [a, b], 1.5, k.STRING, closed=False)
    for s in (-1, 1):                        # gate with lions' plinths
        k.box(W, s * 4, -20, 0, 1.5, 1.5, 5)
        k.cornice(T, s * 4, -20, 1.5, 1.5, 4.6, s=.7)
        k.dome(T, s * 4, -20, 5.2, .7, 'onion', 16)
    k.wall(W, (-3.3, -20.4), (3.3, -20.4), 0, 5.6, .8, [dict(u=0, w=3.6, h=4.6, kind='round', fill=None, trim=T)], back=True, top=curve_top(6.6, -.0))


@site
def tangail(k):
    """Atia Mosque, 1609: one great dome over the prayer room, three over the verandah."""
    P, D = ('aged', '#e6a184'), ('aged', '#8a6552')
    L, W, H = 12, 18, 6.2
    k.box('brick', 0, -1, 0, 18, 25, .8)
    with k.at(0, 0, .8):
        F = [dict(u=u, w=1.6, h=3.2, kind='point', trim=P) for u in (-3.6, 0, 3.6)]
        t = curve_top(L, .7)
        t2 = curve_top(W, .7)
        k.shell(('terra', '#ffc9ae'), 0, 0, 0, L, W, H, 1.2, [F, [dict(u=-6.6, w=1.5, h=3, kind='point', trim=P), dict(u=2, w=1.4, h=2.9, kind='point', trim=P)], (), [dict(u=6.6, w=1.5, h=3, kind='point', trim=P), dict(u=-2, w=1.4, h=2.9, kind='point', trim=P)]], top=(t, t2))
        k.box(P, 0, 0, H - .9, L - .3, W - .3, .3)
        for dz, s in ((-.3, .6), (-.95, .4)):
            k.cornice(P, 0, 0, L, W, H + dz, s=s, curve=rect_curve(L, W, .7))
        for sx in (-1, 1):
            for sy in (-1, 1):
                k.turret(('aged', '#dc9b80'), sx * L / 2, sy * W / 2, 0, H + 2.4, 1.05, ('aged', '#a87a64'), 8, 9, 'point', 'gold', ('aged', '#c9886c'), 8)
        k.cyl(P, 0, 2.6, H - .7, 5.1, 2.2, 8, smooth=False, rot=22.5)
        k.lathe(P, [(4.9, 0), (5.2, .15), (5.2, .4), (4.8, .55)], 0, 2.6, H + 1.4, 40)
        k.dome(D, 0, 2.6, H + 1.8, 4.8, 'hemi', 44, finial='gold', lotus=P)
        for x in (-3.7, 0, 3.7):
            k.cyl(P, x, -6.3, H - .7, 1.85, .9, 24, cap=False)
            k.dome(D, x, -6.3, H + .2, 1.75, 'hemi', 28, finial='gold', lotus=P)
        for s in (-1, 1):
            panels(k, P, (s * 1.8 - .5, -W / 2), (s * 1.8 + .5, -W / 2), .7, 1, 5, .8, .85, 1, .95, inner='terra')
    k.wall(P, (-9.5, -14.5), (-1.6, -14.5), 0, 1.3, .5, back=True, top=lambda u: 0)
    k.wall(P, (1.6, -14.5), (9.5, -14.5), 0, 1.3, .5, back=True, top=lambda u: 0)


@site
def kishoreganj(k):
    """Pagla Mosque: three green domes over open arcades, with its tall minaret."""
    W, G, C = ('plaster', '#f7f3ea'), ('paint', '#1f9a63'), ('plaster', '#e8c9a2')
    k.box(('marble', '#e6e2da'), 0, -3, 0, 40, 28, .6)
    with k.at(0, 0, .6):
        for f in range(2):
            F = [dict(u=-13.5 + 4.5 * i, w=3.4, h=3.5 if f else 3.9, sill=.0, kind='cusp', fill='jali' if (f == 0 and i != 3) else 'void', mat='plaster', col='#7a5b45', step=.34, depth=.9, trim=W) for i in range(7)]
            sd = [dict(u=-6 + 4 * i, w=2.9, h=3.5, kind='cusp', trim=W) for i in range(4)]
            k.shell(W, 0, 0, f * 5.4, 34, 18, 5.4, .9, [F, sd, F, sd])
            k.box(C, 0, 0, f * 5.4 + 4.6, 35.4, 19.4, .8, bottom=True)
            for a, b in (((-17.7, -9.7), (17.7, -9.7)), ((17.7, -9.7), (17.7, 9.7)), ((-17.7, 9.7), (-17.7, -9.7))):
                k.merlons(G, a, b, f * 5.4 + 5.4, w=.62, h=.55)
            if f:
                k.balustrade(W, (-16.6, -9.2), (16.6, -9.2), 5.4, .95)
        k.box(W, 0, 0, 10.7, 33, 17, .4)
        # dark stone gateway
        k.wall(('marble', '#4a4d54'), (-4.2, -10.3), (4.2, -10.3), 0, 5.2, 1.2, [dict(u=0, w=3.6, h=4, kind='point', trim=('marble', '#cfcfd2'))])
        k.box(('marble', '#4a4d54'), 0, -9.7, 5.1, 8.4, 1.2, .2)
        k.box(('paint', '#0e4a3a'), 0, -10.4, 5.5, 8.2, .2, 1.4)
        k.box(('paint', '#d9b451'), 0, -10.42, 5.42, 8.5, .15, .08)
        k.box(('paint', '#d9b451'), 0, -10.42, 6.9, 8.5, .15, .08)
        for x, R in ((-11, 3.9), (0, 4.6), (11, 3.9)):
            k.cyl(W, x, 0, 11, R * 1.02, 1.5, 32, cap=False)
            k.lathe(G, [(R, 0), (R * 1.08, .1), (R * 1.08, .3), (R, .4)], x, 0, 12.3, 32)
            k.dome(G, x, 0, 12.6, R, 'tall', 40, 0, finial='gold', lotus=('gold'), fs=.8)
        for sx in (-1, 1):
            k.turret(W, sx * 17, -9, 10.8, 3, .75, G, 8, 2, 'onion', 'gold', C)
        k.minaret(W, 20.5, 6, -.6, 36, 2.3, 8, 5, C, 'onion', G)


@site
def faridpur(k):
    """Mathurapur Deul: a twelve-sided tower of ribbed terracotta, about 21 m high."""
    n, H, R = 12, 21.4, 4.35
    B, T = 'redbrick', ('terra', '#ffd2bd')
    k.box('oldbrick', 0, 0, 0, 13, 13, .5)
    prof = lambda t: R * (1 - .12 * t - .50 * max(0, (t - .55) / .45) ** 2.3)
    rows = 62
    P = []
    for i in range(rows):
        t0, t1 = i / rows, (i + 1) / rows
        r0, r1 = prof(t0), prof(t1)
        z0, z1 = H * t0, H * t1
        e = .16 if i % 2 else 0
        P += [(r0 + e, z0), (r1 + e, z1)]
    # star-shaped plan: every face steps out in the middle
    ring = []
    for i in range(n):
        for f, g in ((.0, 1.0), (.18, 1.0), (.18, 1.055), (.82, 1.055), (.82, 1.0)):
            a0, a1 = tau * (i - .5) / n - pi / 2, tau * (i + .5) / n - pi / 2
            x = cos(a0) * (1 - f) + cos(a1) * f
            y = sin(a0) * (1 - f) + sin(a1) * f
            ring.append((x * g, y * g))
    m = len(ring)
    vs, fs = [], []
    for r, z in P:
        vs += [(x * r, y * r, z + .5) for x, y in ring]
    for j in range(len(P) - 1):
        for i in range(m):
            q = (i + 1) % m
            fs.append((j * m + i, j * m + q, (j + 1) * m + q, (j + 1) * m + i))
    L = [0]
    for (a, b), (c, d) in zip(P, P[1:]):
        L.append(L[-1] + math.hypot(c - a, d - b))
    uv = [[(f[c] % m * .47 + (.47 if c in (1, 2) and f[c] % m == 0 else 0) * 0, L[f[c] // m]) for c in range(4)] for f in fs]
    for i, f in enumerate(fs):
        if f[1] % m == 0:
            uv[i][1] = (m * .47, uv[i][1][1])
            uv[i][2] = (m * .47, uv[i][2][1])
    k.add(('redbrick', '#ffcdb8'), vs, fs, uv)
    k.lathe(B, [(prof(1) + .1, 0), (prof(1) * .8, .5), (prof(1) * .45, .8), (0, .95)], 0, 0, H + .5, 24)
    for z in (.5, 3.9):
        r = R * 1.09
        pts = [(r * cos(tau * (i - .5) / n - pi / 2), r * sin(tau * (i - .5) / n - pi / 2)) for i in range(n)]
        k.sweep(T, pts, z, k.PLINTH if z < 1 else k.CORNICE, s=.6)
    for a in (0, 90, 180, 270):
        with k.at(0, 0, .5, a):
            y = -R * 1.075
            k.wall(T, (-1.15, y), (1.15, y), 0, 3.4, .7, [dict(u=0, w=1.15, h=2.35, kind='point', trim=T)], top=lambda u: 0)
            for s in (-1, 1):
                k.quadgrid(T, (s * 1.15, y if s > 0 else y + .7, 0), (0, .7 * s, 0), (0, 0, 3.4))


def jorbangla(k, L=9, D=4.4, H=3.6, wall='terra', plinth=1.0, roof=None, spire=True, broken=False):
    """Two hut-roofed rooms joined side by side."""
    roof = roof or 'oldbrick'
    k.box('oldbrick', 0, 0, 0, L + 3, 2 * D + 3, plinth)
    k.sweep('terra', k.ring(0, 0, L + 3, 2 * D + 3), plinth - .25, k.STRING)
    k.stairs('oldbrick', 0, -D - 1.5, 0, 2.6, plinth, 1.8)
    with k.at(0, 0, plinth):
        for j, y in enumerate((-D / 2, D / 2)):
            t = curve_top(L, .75)
            F = [dict(u=u, w=1.15, h=2.35, kind='cusp', trim='terra') for u in ((-1.75, 0, 1.75) if j == 0 else (0,))]
            g = lambda u: 1.35 * (1 - abs(2 * u / D) ** 1.9) - .55
            k.shell(wall, 0, y, 0, L, D, H, .8, [F if j == 0 else (), [dict(u=0, w=.95, h=1.9, kind='cusp', trim='terra')] if j else (), F if j else (), ()], top=(t, g))
            k.sweep('terra', k.ring(0, y, L, D), 0, k.PLINTH, s=.6)
            k.chala(roof, 0, y, H + .25, L, D, 1.55, 'do', .85, .42, .24, 20)
            for i in range(3):
                x = (i - 1) * L * .22
                k.finial('gold', x, y, H + 1.7 - .85 * (2 * x / (L + .84)) ** 2, .34)
        for s in (-1, 1):
            for y in (-D, 0, D):
                k.cyl('terra', s * L / 2, y, 0, .3, H - .5, 8, smooth=False)
        if spire:
            k.sikhara(('terra', '#ffe0d0'), 0, 0, H + .9, 1.5, 4.2, 8)


@site
def rajbari(k):
    """Nalia Jor Bangla temple, 1655: twin hut-shaped rooms, one still with its spire."""
    jorbangla(k)
    with k.at(12.5, 2.5, 0, 0):
        jorbangla(k, 7.4, 3.6, 3.2, 'brick', .7, spire=False)


@site
def madaripur(k):
    """Raja Ram temple, Khalia: terracotta hall with three curved hut roofs over the upper floor."""
    T, B = 'terra', ('oldbrick', '#ffe3d6')
    L, W, H = 13.5, 11, 5.4
    k.box(B, 0, 0, 0, L + 2.5, W + 2.5, .7)
    k.stairs(B, 0, -W / 2 - 1.25, 0, 3, .7, 1.3)
    with k.at(0, 0, .7):
        F = [dict(u=u, w=w, h=3.0, kind='cusp', trim=T) for u, w in ((-4.7, 1.3), (-1.75, 1.6), (1.75, 1.6), (4.7, 1.3))]
        S = [dict(u=u, w=1.3, h=2.8, kind='cusp', trim=T) for u in (-3, 0, 3)]
        k.shell(T, 0, 0, 0, L, W, H, 1.1, [F, S, F, S], roof=B)
        k.sweep(T, k.ring(0, 0, L, W), 0, k.PLINTH)
        k.cornice(T, 0, 0, L, W, H - .5)
        for i in range(5):
            x = -L / 2 + L * i / 4
            x = max(-L / 2 + .3, min(L / 2 - .3, x))
            k.cyl(T, x, -W / 2 - .05, 0, .28, H - .6, 8, smooth=False)
        U, V, h = L - 1.6, 6.4, 3.4
        f2 = [dict(u=u, w=1.0, h=2.3, sill=.3, kind='round', trim=T) for u in (-1.5, 0, 1.5)]
        with k.at(0, .3, H - .05):
            t = curve_top(6, -1.0)
            k.shell(B, 0, 0, 0, 6, V, h, .7, [f2, (), f2, ()], top=(lambda u: 1.25 * (1 - (u / 3) ** 2), lambda u: 0))
            k.chala(B, 0, 0, h + 1.25, 6, V, .55, 'do', 1.35, .35, .28, 20)
            for s in (-1, 1):
                k.shell(B, s * 4.35, 0, 0, 2.9, V, h - .5, .7, [[dict(u=0, w=.95, h=2.1, sill=.3, kind='round', trim=T)]] * 4, top=(lambda u: .55 * (1 - (u / 1.45) ** 2), lambda u: 0))
                k.chala(B, s * 4.35, 0, h - .5 + .9, 2.7, V, .8, 'char', .5, .3, .25, 14)
            k.finial('gold', 0, 0, h + 1.75, .4)


@site
def gopalganj(k):
    """Mausoleum of Sheikh Mujibur Rahman, Tungipara: a white perforated drum under a low dome."""
    W, M = ('marble', '#fbf9f4'), ('marble', '#d8d4cc')
    k.box(('paving', '#ff9a86'), 0, -10, 0, 60, 58, .3)
    for i in range(7):
        k.box(M, -24 + 8 * i, -10, .3, .5, 58, .04)
    for i in range(7):
        k.box(M, 0, -36 + 8.6 * i, .3, 60, .5, .04)
    R, H, n = 12.5, 8.6, 96
    with k.at(0, 4, .3):
        k.cyl(M, 0, 0, 0, R + 1, .5, 64, smooth=False)
        k.lathe('dark', [(R - .75, .5), (R - .75, H - .6)], seg=48)
        rows = 18
        dz = (H - 1) / rows
        for j in range(rows + 1):            # block lattice wall
            z = .5 + j * dz
            k.lathe(W, [(R - .3, z), (R, z), (R, z + dz * .42), (R - .3, z + dz * .42), (R - .3, z)], seg=n, smooth=False)
        for i in range(n):
            a = tau * i / n
            if abs(((a + pi / 2 + pi) % tau) - pi) < .19:
                continue
            c, s = cos(a), sin(a)
            d = tau * R / n * .45
            vs = [((R - q) * c - e * d / 2 * s, (R - q) * s + e * d / 2 * c) for q, e in ((.02, -1), (.02, 1), (.28, 1), (.28, -1))]
            k.prism(W, vs, .5, H - .6, top=False)
        k.lathe(W, [(R - .1, H - .1), (R + .35, H), (R + .35, H + .7), (R - .1, H + .8), (9.4, H + .85)], seg=64, smooth=False)
        k.wall(W, (-3, -R - 1.2), (3, -R - 1.2), 0, 6.3, 2.2, [dict(u=0, w=3.4, h=4.6, kind='flat', col='#7a2a20', fill='door', frame='wood')], back=True)
        k.box(W, 0, -R - .2, 6.1, 6, 2, .4, bottom=True)
        for s in (-1, 1):
            k.quadgrid(W, (s * 3, -R - 1.2 if s > 0 else -R + 1, 0), (0, 2.2 * s, 0), (0, 0, 6.4))
        k.cyl(W, 0, 0, H + .3, 9.2, 1.9, 48)
        k.lathe('glass', [(8.6, H + 2.1), (8.4, H + 2.9)], seg=48)
        for i in range(24):
            a = tau * i / 24
            k.beam(W, (8.7 * cos(a), 8.7 * sin(a), H + 2.1), (8.5 * cos(a), 8.5 * sin(a), H + 3), .25)
        k.lathe(W, [(8.9, H + 2.85), (9, H + 3.05), (8.6, H + 3.2), (7.7, H + 4), (6, H + 4.9), (3.6, H + 5.5), (1.6, H + 5.7), (0, H + 5.75)], seg=48)
        for i in range(12):
            a = tau * i / 12
            pts = [(8.65, H + 3.2), (7.75, H + 4.03), (6.05, H + 4.93), (3.6, H + 5.53), (.2, H + 5.8)]
            for p, q in zip(pts, pts[1:]):
                k.beam(M, (p[0] * cos(a), p[0] * sin(a), p[1]), (q[0] * cos(a), q[0] * sin(a), q[1]), .16)
    for s in (-1, 1):
        k.box(('redbrick'), s * 20, 8, .3, 9, 14, 4.2)
        k.box(W, s * 20, 8, 4.5, 10, 15, .5, bottom=True)
        k.wall(('redbrick'), (s * 20 - 4.5, .9), (s * 20 + 4.5, .9), .3, 4.2, .4, [dict(u=u, w=1.6, h=2.6, sill=.6, kind='flat', fill='glass', col='#e8e4da', frame='paint') for u in (-2.4, 0, 2.4)])
    k.flag(-15, -14, .3, 11, 2)


@site
def shariatpur(k):
    """Padma Bridge: road on top, railway inside the steel truss, on splayed concrete piers."""
    k.grid = 9
    S, C = ('paint', '#d9d3bd'), ('concrete', '#cfc8b8')
    span, n, zt, zb, w = 150, 5, 32, 18.5, 11
    L = span * n
    x0 = -L / 2
    bays = 8 * n
    b = L / bays
    for s in (-1, 1):
        y = s * w / 2
        k.box(S, 0, y, zb - .9, L, 1.2, 1.8, bottom=True)
        k.box(S, 0, y, zt - 1, L, 1.2, 1.8, bottom=True)
        for i in range(bays):                # Warren truss
            a, c = x0 + i * b, x0 + (i + .5) * b
            k.beam(S, (a, y, zb), (c, y, zt), .95, 1.1)
            k.beam(S, (c, y, zt), (a + b, y, zb), .95, 1.1)
    for i in range(bays + 1):
        k.beam(S, (x0 + i * b, -w / 2, zb), (x0 + i * b, w / 2, zb), .8)
    k.box(('concrete', '#8b8a86'), 0, 0, zb + .5, L, 6.5, .5, bottom=True)
    for y in (-.85, .85):
        k.box('steel', 0, y, zb + 1, L, .14, .2)
    for i in range(int(L / 3)):
        k.box(('concrete', '#a9a59b'), x0 + 1.5 + i * 3, 0, zb + 1, .4, 2.6, .1)
    k.box(C, 0, 0, zt + .8, L, 22, .9, bottom=True)
    k.box(('concrete', '#55555a'), 0, 0, zt + 1.7, L, 20, .08)
    for y in (-10.8, 10.8, 0):
        k.box(C, 0, y, zt + 1.7, L, .5, 1.05)
    for y in (-5, 5):
        for i in range(int(L / 9)):
            k.box(('paint', '#f4f1e6'), x0 + 4 + i * 9, y, zt + 1.79, 4, .18, .02)
    for i in range(n * 4 + 1):
        x = x0 + i * span / 4
        for s in (-1, 1):
            k.beam('steel', (x, s * 10.9, zt + 1.7), (x, s * 10.9, zt + 11), .22)
            k.beam('steel', (x, s * 10.9, zt + 11), (x, s * 8.6, zt + 11.4), .16)
            k.box(('paint', '#fff3c4'), x, s * 8.4, zt + 11.3, .4, 1.1, .16, bottom=True)
    for i in range(n + 1):                   # piers
        x = x0 + i * span
        k.box(C, x, 0, zb - 3.4, 5.5, 13.5, 2, bottom=True)
        with k.at(x, 0):
            for s in (-1, 1):
                k.add(C, [(-2.4, s * 1.2, 4), (2.4, s * 1.2, 4), (2.4, s * 3.6, 4), (-2.4, s * 3.6, 4), (-2.4, s * 3.8, zb - 3.4), (2.4, s * 3.8, zb - 3.4), (2.4, s * 6.6, zb - 3.4), (-2.4, s * 6.6, zb - 3.4)],
                      [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)] if s > 0 else [(4, 5, 1, 0), (5, 6, 2, 1), (6, 7, 3, 2), (7, 4, 0, 3)])
            hexa = [(8 * cos(tau * j / 6), 8 * sin(tau * j / 6)) for j in range(6)]
            k.prism(C, hexa, -2, 6)
    k.train = True
    for i in range(6):                       # a train in the lower deck
        x = -60 + i * 21
        k.box(('paint', '#1f5b3f' if i else '#b5402c'), x, 0, zb + 1.7, 20, 3, 3.5, bottom=True)
        k.box('glass', x, 0, zb + 3.1, 17.5, 3.06, 1)
        k.box(('paint', '#e9e2cc'), x, 0, zb + 5.2, 19.6, 2.8, .25)


# ------------------------------------------------------------------ Chattogram division

@site
def chattogram(k):
    """Chandanpura Mosque: a crowd of bright onion domes, stacked balconies and stairs."""
    W, G, O = ('plaster', '#efe6d2'), ('paint', '#1f7f6b'), ('paint', '#d9793a')
    Y, U = ('paint', '#e8c25a'), ('paint', '#3a78a8')
    k.box('paving', 0, 0, 0, 28, 24, .4)
    with k.at(0, 0, .4):
        for f in range(2):
            F = k.row(5, 20, 2.4, 3.2, kind='cusp', trim=O if f else G, fill='shutter' if f else 'void', col='#2f6a5a')
            sd = k.row(4, 16, 2.2, 3.1, kind='cusp', trim=O if f else G, fill='shutter', col='#2f6a5a')
            k.shell(W, 0, 0, f * 4.6, 20, 16, 4.6, .7, [F, sd, F, sd])
            k.cornice(O if f else G, 0, 0, 20, 16, f * 4.6 + 4.0, s=1.3)
            k.box(W, 0, 0, f * 4.6 + 4.45, 21.6, 17.6, .16, bottom=True)
        k.crown(G, 0, 0, 21.4, 17.4, 9.25, w=.5, h=.55)
        k.box(W, 0, 0, 9, 19.6, 15.6, .25)

        def tower(x, y, z, r, n, dm, ribs=16):
            for i in range(n):
                q = r * (1 - .13 * i)
                zz = z + i * 3.0
                k.cyl(W, x, y, zz, q * .72, 2.7, 8, smooth=False, rot=22.5)
                for j in range(8):
                    a = tau * j / 8
                    k.cyl((O, U, Y, G)[(i + j) % 4], x + q * .96 * cos(a), y + q * .96 * sin(a), zz, .1, 2.6, 6, cap=False)
                    with k.at(x + q * .74 * cos(a + tau / 16), y + q * .74 * sin(a + tau / 16), zz + .3, math.degrees(a + tau / 16) + 90):
                        k.fill('dark', arch(q * .32, 1.8, 'cusp')[::-1], [], lambda u, v: (u, -.02, v))
                for m, zd in ((G, 0), (O, 2.55)):
                    k.lathe(m, [(q * .7, zd - .12), (q * 1.15, zd - .06), (q * 1.18, zd + .1), (q * .7, zd + .16)], x, y, zz, 16)
                for j in range(16):
                    a = tau * j / 16
                    k.cyl(Y, x + q * 1.1 * cos(a), y + q * 1.1 * sin(a), zz + .1, .035, .65, 4, cap=False)
                k.lathe(O, [(q * 1.07, .72), (q * 1.13, .72), (q * 1.13, .8), (q * 1.07, .8)], x, y, zz, 16)
            q = r * (1 - .13 * n)
            k.dome(dm, x, y, z + n * 3 + .1, q * 1.12, 'onion', 32, ribs, .09, 'gold', fs=1.2, lotus=O)
        tower(4.6, -5.2, 9.2, 3.1, 4, G)
        tower(-7.2, 4.6, 9.2, 2.2, 2, U)
        tower(8, 5, 9.2, 2.2, 3, G)
        k.cyl(W, -4.6, -1.2, 9.2, 3.6, 1.4, 8, smooth=False)
        for j in range(8):
            a = tau * j / 8
            k.cyl(W, -4.6 + 3.5 * cos(a), -1.2 + 3.5 * sin(a), 10.4, .28, 1.2, 8)
        k.lathe(O, [(3.5, 0), (3.9, .1), (3.9, .3), (3.4, .4)], -4.6, -1.2, 11.4, 32)
        k.dome(Y, -4.6, -1.2, 11.7, 3.7, 'onion', 40, 20, .1, 'gold', lotus=G)
        for i, (x, y) in enumerate(((-9.6, -7.6), (9.6, -7.6), (-9.6, 7.6), (0, -7.6), (0, 7.6), (9.8, 0), (-9.8, 0), (-5, -7.7))):
            k.chhatri(W, x, y, 9.2, .95, 1.5, (G, O, U, Y)[i % 4], 6, 'onion', 'gold', 12, O)
        for i in range(24):                  # outside stair
            k.box(W, 10.9 - .0, -7.2 + i * .5, 0, 1.8, .5, .19 * (i + 1))
        k.balustrade(G, (11.8, 4.6), (11.8, 3.0), 4.6, .8)


def buddhist_hall(k, S, posts, roofs, wall, roof, trim, base=2.6):
    """Timber monastery on posts with a tiered Arakanese roof."""
    L, W = S
    for i in range(posts[0]):
        for j in range(posts[1]):
            k.cyl(('wood', '#6b3f26'), -L / 2 + .5 + (L - 1) * i / (posts[0] - 1), -W / 2 + .5 + (W - 1) * j / (posts[1] - 1), 0, .22, base + 3.6, 10)
    k.box(('wood', '#9a6238'), 0, 0, base, L + 1.6, W + 1.6, .3, bottom=True)
    with k.at(0, 0, base + .3):
        l, w = L - 3.4, W - 3.4
        n = int(l / 2.2)
        k.shell(wall, 0, 0, 0, l, w, 3.4, .25, [[dict(u=-l / 2 + l * (i + .5) / n, w=1.1, h=2.3, sill=.05 if i == n // 2 else .5, kind='flat', fill='shutter', col=trim[1], trim=trim, tw=.12) for i in range(n)]] * 2 + [(), k.row(max(2, int(w / 2.4)), w, 1.1, 1.8, sill=.6, kind='flat', fill='shutter', col=trim[1], trim=trim)])
        r = k.ring(0, 0, L + 1.2, W + 1.2)
        for i in range(4):
            if i:
                k.balustrade(('wood', '#a86c3c'), r[i], r[(i + 1) % 4], 0, .9, .3)
            else:
                k.balustrade(('wood', '#a86c3c'), r[0], (-1.6, r[0][1]), 0, .9, .3)
                k.balustrade(('wood', '#a86c3c'), (1.6, r[0][1]), r[1], 0, .9, .3)
        z = 3.3
        for (a, b, h, lift) in roofs:
            k.hip(roof, 0, 0, z, a, b, h, 1.0, under=('wood', '#6b3f26'))
            for p, q in zip(k.ring(0, 0, a + 2, b + 2), k.ring(0, 0, a + 2, b + 2)[1:] + k.ring(0, 0, a + 2, b + 2)[:1]):   # fretted eaves
                c = Vector(p).lerp(Vector(q), .5)
                ln = (Vector(q) - Vector(p)).length
                with k.at(c.x, c.y, z - .28, math.degrees(math.atan2(q[1] - p[1], q[0] - p[0]))):
                    m = int(ln / .5)
                    k.box(trim, 0, 0, .14, ln, .07, .2, bottom=True)
                    for t in range(m):
                        u = -ln / 2 + ln * (t + .5) / m
                        k.add(trim, [(u - .2, -.04, .16), (u, -.04, -.18), (u + .2, -.04, .16), (u - .2, .04, .16), (u, .04, -.18), (u + .2, .04, .16)], [(0, 1, 2), (5, 4, 3)])
                k.beam(('gold'), (p[0] * .99, p[1] * .99, z), (p[0] * 1.05, p[1] * 1.05, z + .9), .12)
            z += h * .62
            na, nb = a * .56, b * .56
            k.box(wall, 0, 0, z - .4, na, nb, lift + .4)
            z += lift
        k.sikhara('gold', 0, 0, z - .4, 1.0, 3.4, 8, 'cone', 'gold', 8)
    k.stairs(('wood', '#8a5630'), 0, -W / 2 - .8, 0, 2.8, base + .3, 4.2, cheek=('plaster', '#f2ead8'))


@site
def coxsbazar(k):
    """Aggmeda Khyang: the great teak monastery on posts, with stacked Arakanese roofs."""
    buddhist_hall(k, (24, 18), (9, 7), ((23, 17, 4.4, 1.5), (14.5, 11, 3.2, 1.3), (8.4, 6.4, 2.4, .9)), ('wood', '#b87848'), ('tin', '#b2573f'), ('paint', '#f0dfb4'))
    with k.at(21, 3):
        buddhist_hall(k, (9, 8), (4, 4), ((8.6, 7.6, 2.6, .9), (4.8, 4.2, 1.9, .7)), ('wood', '#c48a54'), ('tin', '#4e7f6a'), ('paint', '#f0dfb4'), 1.4)
    with k.at(-19, 2):
        stupa(k, 4.4, ('plaster', '#f7f1e2'), small=0)


def stupa(k, R, G='gold', small=8, base=None, z=0):
    """Bell-shaped Theravada stupa: octagonal terraces, bell, rings, lotus and spire."""
    base = base or G
    q = R
    for i in range(3):
        k.cyl(base, 0, 0, z, q * (1 - .13 * i), R * .13, 8, smooth=False, rot=22.5)
        k.lathe(base, [(q * (1 - .13 * i), 0), (q * (1.03 - .13 * i), R * .02), (q * (1 - .13 * i), R * .04)], 0, 0, z + R * .10, 8, False, rot=22.5)
        z += R * .13
    p = [(.74, 0), (.76, .03), (.70, .06), (.70, .10), (.73, .12), (.66, .16), (.64, .20), (.60, .24), (.52, .36), (.45, .50), (.40, .62), (.36, .72), (.33, .78), (.345, .80), (.345, .83), (.31, .86)]
    r = .30
    h = .87
    for i in range(8):
        p += [(r, h), (r + .018, h + .025), (r, h + .05)]
        h += .058
        r *= .885
    p += [(r * 1.0, h), (r * 1.5, h + .05), (r * 1.55, h + .09), (r * 1.0, h + .13), (r * 1.15, h + .2), (r * 1.2, h + .28), (r * .7, h + .46), (r * .35, h + .66), (r * .16, h + .8)]
    k.lathe(G, [(a * R, b * R * 1.28) for a, b in p], 0, 0, z, 48)
    t = z + (h + .8) * R * 1.28
    for i in range(4):                       # parasol
        k.lathe('gold', [(R * (.085 - .018 * i), 0), (R * (.05 - .01 * i), R * .03)], 0, 0, t - R * .12 + i * R * .05, 16)
    k.cyl('gold', 0, 0, t - R * .1, R * .008, R * .3, 6)
    for i in range(small):
        a = tau * (i + .5) / small
        with k.at(R * 1.02 * cos(a), R * 1.02 * sin(a), 0):
            stupa(k, R * .20, G, 0, base)


@site
def rangamati(k):
    """The Hanging Bridge over Kaptai Lake: a slim suspended walkway between two hill banks."""
    S, B = ('paint', '#c8452f'), ('paint', '#2f6fa8')
    L = 74
    for s in (-1, 1):
        x = s * L / 2
        k.box(('concrete', '#c9c2b4'), x, 0, -4, 5, 5.4, 6.2)
        for y in (-1.5, 1.5):
            k.box(S, x, y, 2, .75, .75, 11, .8)
            k.box(('concrete', '#e2dccd'), x, y, 2, 1.3, 1.3, 1)
        for z in (6.2, 9.4, 12.2):
            k.box(S, x, 0, z, .5, 3.4, .5, bottom=True)
        for i in range(3):
            z = (6.6, 9.8)[i] if i < 2 else 0
            if z:
                k.beam(S, (x, -1.4, z), (x, 1.4, z + 2.4), .16)
                k.beam(S, (x, 1.4, z), (x, -1.4, z + 2.4), .16)
        k.box(('concrete', '#c9c2b4'), s * (L / 2 + 15), 0, -1, 7, 6, 3.4)
        k.box(('wood', '#8a6a48'), s * (L / 2 + 7), 0, 1.9, 14, 2.4, .25, bottom=True)
    deck = lambda x: 2.05 - 1.1 * (1 - (2 * x / L) ** 2) * -1 - 1.1 if False else 2.05 - .9 * (1 - (2 * x / L) ** 2)
    cab = lambda x: 12.7 - 9.6 * (1 - (2 * x / L) ** 2)
    n = 74
    for i in range(n):
        x = -L / 2 + L * (i + .5) / n
        k.box(('wood', ('#9a7a55', '#a88862', '#8c6d4b')[i % 3]), x, 0, deck(x), L / n * .92, 2.1, .09, bottom=True)
    m = 48
    for y in (-1.45, 1.45):
        for i in range(m):
            a, b = -L / 2 + L * i / m, -L / 2 + L * (i + 1) / m
            k.beam('steel', (a, y, cab(a)), (b, y, cab(b)), .15)
            k.beam(B, (a, y * .8, deck(a) + 1.05), (b, y * .8, deck(b) + 1.05), .06)
            k.beam(B, (a, y * .8, deck(a) + .55), (b, y * .8, deck(b) + .55), .04)
            k.beam(S, (a, y * .8, deck(a) - .1), (b, y * .8, deck(b) - .1), .14, .2)
            k.beam('steel', (a, y, cab(a)), (a, y * .8, deck(a)), .045)
        for s in (-1, 1):
            k.beam('steel', (s * L / 2, y, 12.7), (s * (L / 2 + 15), y, 2.2), .15)


def buddha(k, H, mat='gold'):
    """Seated Buddha in meditation. The body is one soft solid: rounded bones melted together, then dressed in a robe that
    leaves the right shoulder bare. Units here: about 1.7 from seat to crown; the front is -y, the statue's left is +x."""
    import numpy as np
    import openvdb
    h = .0135; lo = np.array([-.92, -.72, -.06]); n = [int(q / h) for q in (1.84, 1.14, 1.46)]
    X, Y, Z = np.meshgrid(*[lo[i] + h * np.arange(n[i]) for i in range(3)], indexing='ij')
    X, Y, Z = (q.astype('f4') for q in (X, Y, Z))
    st = lambda a, b, v: (lambda q: q * q * (3 - 2 * q))(np.clip((v - a) / (b - a), 0, 1))
    def bone(a, b, r0, r1, sx=1., sy=1.):          # a tapering limb; sx, sy flatten or widen it
        ax, ay, az = a[0] / sx, a[1] / sy, a[2]; dx, dy, dz = b[0] / sx - ax, b[1] / sy - ay, b[2] - az
        px, py, pz = X / sx - ax, Y / sy - ay, Z - az
        u = np.clip((px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz), 0, 1)
        return (np.sqrt((px - u * dx) ** 2 + (py - u * dy) ** 2 + (pz - u * dz) ** 2) - (r0 + (r1 - r0) * u)) * min(sx, sy, 1)
    def egg(c, r):
        q = np.sqrt(((X - c[0]) / r[0]) ** 2 + ((Y - c[1]) / r[1]) ** 2 + ((Z - c[2]) / r[2]) ** 2)
        g = np.sqrt(((X - c[0]) / r[0] ** 2) ** 2 + ((Y - c[1]) / r[1] ** 2) ** 2 + ((Z - c[2]) / r[2] ** 2) ** 2); return q * (q - 1) / np.maximum(g, 1e-4)
    def melt(a, b, w):
        q = np.clip(.5 + .5 * (b - a) / w, 0, 1); return b + (a - b) * q - w * q * (1 - q)
    torso = melt(bone((0, .06, .30), (0, .05, .60), .232, .205, 1.30, .90), egg((0, .035, .86), (.315, .195, .235)), .10)
    torso = melt(torso, bone((-.29, .05, 1.005), (.29, .05, 1.005), .092, .092), .11)
    for e in (-1, 1): torso = melt(torso, bone((e * .05, .06, 1.13), (e * .27, .055, 1.035), .075, .066), .07)
    torso = melt(torso, bone((0, .055, 1.02), (0, .03, 1.32), .098, .092), .06)
    neck = sum(np.exp(-((Z - z) / .007) ** 2) for z in (1.115, 1.150)) * .0045                       # the three soft lines of the neck
    torso = torso + neck
    torso = melt(torso, egg((0, .13, .17), (.36, .27, .19)), .10)
    arms = []
    for e in (-1, 1):
        up = bone((e * .372, .055, .970), (e * .458, .06, .53), .106, .084); fore = bone((e * .452, .05, .52), (e * .165, -.375, .395), .086, .053)
        arms.append(melt(melt(up, fore, .035), egg((e * .085, -.43, .375 if e > 0 else .405), (.115, .082, .036)), .045))
    legs = None
    for e in (-1, 1):
        g = melt(bone((e * .15, .06, .165), (e * .64, -.20, .125), .178, .128), bone((e * .64, -.23, .125), (-e * .10, -.455, .115 if e < 0 else .165), .124, .074), .05)
        legs = g if legs is None else melt(legs, g, .035)
    foot = melt(egg((-.25, -.490, .215), (.155, .055, .050)), egg((-.13, -.485, .21), (.062, .056, .050)), .04)     # the right foot lies on the left shin, sole turned up
    body = melt(torso, legs, .06)
    # the robe: a layer with a rolled edge from the left shoulder to the right hip, falling in folds
    L = ((X - .135) * .80 - (Z - 1.06) * .60) * 1.0 + .10 * (1.06 - Z) * (Z - .45)
    on = st(-.004, .010, L) * st(.30, .36, Z) * (1 - st(1.075, 1.11, Z - .10 * np.abs(X)))
    fan = np.sin((L + .035 * np.sin(Z * 5)) * 2 * pi / (.050 + .03 * np.clip(1 - Z, 0, 1))) * st(.03, .07, L) * (1 - .75 * st(.20, .40, L))
    dress = lambda d, amp: d - on * (.011 + amp * fan) - .010 * np.exp(-((L - .010) / .011) ** 2) * st(.36, .42, Z) * (1 - st(1.07, 1.10, Z))
    body = dress(body, .0042)
    left = arms[1] - .010 * st(.17, .20, np.abs(X)) - .0035 * np.sin((Z + X * .8 - Y * .5) * 2 * pi / .075) * st(.20, .30, X) * st(.30, .42, Z)
    body = melt(body, left, .026); body = melt(body, arms[0], .022)
    drape = np.sin((Z * 1.0 + .16 * np.abs(X) + .10 * Y) * 2 * pi / .052) * (1 - st(.21, .27, Z)) * st(.10, .24, np.abs(X)) * st(-.02, -.12, Y)
    body = body - .0042 * drape
    body = melt(body, foot, .012)
    body = np.maximum(body, .004 - Z)                                                               # sits flat on the lotus
    grid = openvdb.FloatGrid(1.0); grid.copyFromArray(body); grid.transform = openvdb.createLinearTransform(voxelSize=h)
    pts, tri, quad = grid.convertToPolygons(isovalue=0, adaptivity=0)
    s = H / 1.75; place = lambda v: Vector((v[0], v[1], v[2])) * s
    k.add(mat, [place(p + lo) for p in pts.astype(float)], [tuple(int(i) for i in f)[::-1] for f in quad] + [tuple(int(i) for i in f)[::-1] for f in tri], smooth=True)
    buddha_head(k, place, s, mat)
    # fingers: the right hand lies in the left, thumb tips just touching; toes along the upturned foot
    for e, z in ((1, .372), (-1, .412)):
        for i in range(4):
            y = -.492 + .038 * i; far = (.115, .135, .13, .10)[i]
            tube(k, [place((e * (.10 - (far + .10) * u), y - .010 * sin(pi * u), z + .020 * sin(pi * u) + .004)) for u in (0, .2, .4, .6, .8, 1)], [f * s for f in (.020, .0215, .020, .0195, .017, .011)], mat, 10)
        tube(k, [place((e * q[0], q[1], q[2])) for q in ((.13, -.375, .415), (.085, -.385, .446), (.042, -.405, .470), (.008, -.415, .482))], [f * s for f in (.026, .0235, .020, .013)], mat, 10)
    for i in range(5):
        tube(k, [place((-.375 - q * (.060 - .006 * i), -.528 + .022 * i, .222 + .004 * i + .010 * q)) for q in (0, .5, 1)], [f * s * (1.25 - .10 * i) for f in (.0125, .0135, .010)], mat, 9)


def tube(k, pts, rs, mat, n=9, tint=None):
    """A smooth round cord through the points, closed at both ends."""
    vs, fs = [], []; m = len(pts); side = None
    for i, p in enumerate(pts):
        d = (pts[min(m - 1, i + 1)] - pts[max(0, i - 1)]).normalized()
        side = d.cross(Vector((.13, .2, 1)) if side is None else side.cross(d)).normalized(); up = d.cross(side)
        if i in (0, m - 1): vs.append(p + d * rs[i] * (.8 if i else -.8))
        vs += [p + (side * cos(tau * j / n) + up * sin(tau * j / n)) * rs[i] for j in range(n)]
    ring = lambda i: 1 + i * n + (1 if i == m - 1 else 0)                         # the closing point of the last ring comes just before it
    for i in range(m - 1): fs += [(ring(i) + j, ring(i) + (j + 1) % n, ring(i + 1) + (j + 1) % n, ring(i + 1) + j) for j in range(n)]
    fs += [(0, 1 + (j + 1) % n, 1 + j) for j in range(n)] + [(ring(m - 1) - 1, ring(m - 1) + j, ring(m - 1) + (j + 1) % n) for j in range(n)]
    k.add(mat, vs, fs, smooth=True, tint=tint)


def buddha_head(k, place, s, mat):
    """The head, shaped point by point: arched brows, lowered eyes, a fine nose, a quiet smile, long ears, and hair in small curls.
    Across the face x runs -1..1 from side to side and z -1..1 from chin to crown."""
    C, W, D, HH = Vector((0, .01, 1.435)), .186, .200, .254
    g = lambda v, m, w: math.exp(-((v - m) / w) ** 2)
    st = lambda a, b, v: (lambda q: q * q * (3 - 2 * q))(max(0., min(1., (v - a) / (b - a))))
    brow = lambda x: .13 + .135 * max(0, sin(pi * min(1, max(0, (abs(x) - .06) / .74)))) ** .8
    lid = lambda x: -.030 - .036 * max(0, 1 - ((abs(x) - .37) / .215) ** 2)          # the lashes: lowered, curving down in the middle
    mouth = lambda x: -.435 + .32 * x * x                                            # corners lifted a little
    def relief(x, z):
        a = abs(x); h = 0
        h -= .017 * g(a, .36, .22) * g(z, .055, .10)                                  # eye hollows
        h += .0085 * g(z, brow(x), .030) * st(.03, .12, a) * (1 - st(.70, .84, a))      # brows
        q = 1 - ((a - .37) / .235) ** 2 - ((z - .012) / .082) ** 2
        if q > 0: h += .0115 * q ** .8                                            # the ball of the eye under its lid
        if abs(a - .37) < .235: h -= .0055 * g(z, lid(x), .010) * st(0, .06, .235 - abs(a - .37))
        n = 1 - st(.185, .245, -z)
        w = .048 + .045 * st(.12, -.17, z) if z < .12 else .048
        h += (.019 + .035 * st(-.10, .20, .02 - z)) * n * g(x, 0, w * 1.15) if z < .2 else 0      # nose
        h += .019 * g(a, .112, .046) * g(z, -.175, .050)
        lip = st(0, .13, .25 - a); mz = mouth(x)
        h += .0135 * lip * g(z, mz + .040 - .012 * g(x, 0, .045), .033) + .0165 * lip * g(z, mz - .046, .042) * g(x, 0, .22)
        h -= .0085 * st(0, .05, .26 - a) * g(z, mz, .013) + .005 * g(a, .30, .04) * g(z, mouth(.29), .045)
        h -= .004 * g(x, 0, .035) * g(z, -.32, .05) + .006 * g(z, -.56, .05) * g(x, 0, .22)
        h += .012 * g(x, 0, .22) * g(z, -.76, .15) + .008 * g(a, .50, .22) * g(z, -.26, .22)      # chin and cheeks
        h += .006 * g(x, 0, .030) * g(z, .27, .030)                                    # the mark between the brows
        return h
    hairline = lambda x, y: .50 - .10 * x * x - (.62 * st(-.45, .10, y))              # low behind the ears, high over the forehead
    HAIR = '#8a5a2a'; nu, nv = 150, 120; vs, fs, cs = [], [], []; grid = []
    for j in range(nv + 1):
        ph = pi * j / nv; z = -cos(ph); r = sin(ph)
        for i in range(nu):
            q = i / nu * 2 - 1; th = pi * (q * .56 + .44 * q ** 3)                     # more points at the front, where the face is
            x, y = sin(th) * r, -cos(th) * r
            jaw = 1 - .13 * st(-.30, -1., z) if z < -.25 else 1
            px, py, pz = x * W * jaw * (1 + .05 * g(z, .25, .5)), y * D * (1 - .06 * st(.3, 1, -y)), z * HH
            front = st(.05, .45, -y)
            u = Vector((x / W, y / D, z / HH)).normalized(); fx = px / W
            h = relief(fx, z) * front if front > 0 else 0
            if z > hairline(x, y): h += .007
            dirn = Vector((u.x * (1 - .7 * front), u.y - .7 * front, u.z * (1 - .8 * front))).normalized()
            p = C + Vector((px, py, pz)) + dirn * h
            grid.append((fx, y, z, front)); vs.append(place(p))
    for j in range(nv):
        for i in range(nu):
            a, b = j * nu + i, j * nu + (i + 1) % nu
            fs.append((a, b, b + nu, a + nu))
            x, y, z, fr = (sum(grid[c][m] for c in (a, b, b + nu, a + nu)) / 4 for m in range(4)); mz = mouth(x)
            c = '#ffffff'
            if z > hairline(x, y) + .075 and not (abs(x) > .76 and -.55 < y < .36 and z < .46): c = HAIR
            cs.append(hexc(c))
    k.add(mat, vs, fs, None, True, tint='#ffffff'); k.buf[mat]['c'][-len(fs):] = cs
    # brows, lashes and the line of the lips are fine inlaid cords, so they stay smooth from close by
    def skin(x, z, out):
        jaw = 1 - .13 * st(-.30, -1., z) if z < -.25 else 1; q = x / jaw / (1 + .05 * g(z, .25, .5)); y = -math.sqrt(max(0, 1 - z * z - q * q))
        px, py = x * W, y * D * (1 - .06 * st(.3, 1, -y)); u = Vector((x, y, z)).normalized()
        return place(C + Vector((px, py, z * HH)) + Vector((u.x * .3, u.y - .7, u.z * .2)).normalized() * (relief(x, z) + out))
    line = lambda xs, f, r, c, out=.001: tube(k, [skin(x, f(x), out) for x in xs], [r * s * (.3 + .7 * max(0, sin(pi * i / (len(xs) - 1))) ** .6) for i in range(len(xs))], mat, 6, c)
    for e in (-1, 1):
        line([e * (.10 + .68 * i / 18) for i in range(19)], brow, .0052, '#5e3714')
        line([e * (.155 + .43 * i / 16) for i in range(17)], lid, .0056, '#3a200e', .0045)
    line([-.25 + .5 * i / 20 for i in range(21)], mouth, .0036, '#5c3012')
    # curls, wound round the head from the hairline to the crown, and again on the knot above it
    def curls(c0, a, b, c, n, size, keep):
        for i in range(n):
            z = 1 - 2 * (i + .5) / n; r = math.sqrt(1 - z * z); th = i * 2.39996; x, y = sin(th) * r, -cos(th) * r
            if not keep(x, y, z): continue
            nrm = Vector((x / a, y / b, z / c)).normalized(); o = c0 + Vector((x * a, y * b, z * c)); sd = nrm.cross(Vector((.1, .2, 1))).normalized(); up = sd.cross(nrm); m = 7; V = []
            for h, w in ((-.3, 1.0), (.35, .92), (.75, .55)): V += [place(o + (sd * cos(tau * j / m + h * 2) + up * sin(tau * j / m + h * 2)) * size * w + nrm * size * h) for j in range(m)]
            V.append(place(o + nrm * size * 1.02)); F = [(l * m + j, l * m + (j + 1) % m, (l + 1) * m + (j + 1) % m, (l + 1) * m + j) for l in (0, 1) for j in range(m)] + [(2 * m + j, 2 * m + (j + 1) % m, 3 * m) for j in range(m)]
            k.add(mat, V, F, smooth=True, tint=HAIR)
    curls(C, W * 1.045, D * 1.04, HH * 1.03, 760, .0175, lambda x, y, z: z > hairline(x, y) + .005 and not (abs(x) > .80 and -.42 < y < .30 and z < .40))
    top = C + Vector((0, .018, HH * .93))
    curls(top, .098, .098, .092, 150, .0170, lambda x, y, z: z > -.25)
    k.lathe(mat, [(a * s, (b - .02) * s) for a, b in ((.032, top.z + .08), (.046, top.z + .105), (.040, top.z + .14), (.019, top.z + .20), (0, top.z + .265))], 0, top.y * s, 0, 16)
    # ears: a raised rim round a hollow, with the long lobe of a prince who once wore heavy rings
    for e in (-1, 1):
        rim, inner = [], []
        for i in range(25):
            f = tau * i / 24; z = .115 * cos(f) if cos(f) > 0 else .175 * cos(f); w = (.040 if cos(f) > 0 else .040 - .014 * -cos(f)) * sin(f)
            rim.append(place(C + Vector((e * (W * .965 + .008 + .010 * cos(f * .5) + .16 * max(0, w)), .020 + w, -.005 + z))))
        tube(k, rim, [.0105 * s] * 25, mat, 8)
        mid = [place(C + Vector((e * (W * .945 + .004), .020, -.005 + z))) for z in (.10, .05, 0, -.06, -.12, -.165)]
        tube(k, mid, [f * s for f in (.018, .030, .030, .024, .019, .014)], mat, 10, '#d9b27a')
        tube(k, [place(C + Vector((e * (W * .985 + .008), .007 + .012 * j, .055 - .035 * j - .01))) for j in (0, .7, 1.4, 1.9)], [f * s for f in (.006, .008, .008, .006)], mat, 7)


@site
def khagrachhari(k):
    """Shantipur Aranya Kutir, Panchhari: the great seated Buddha on its lotus throne."""
    W, G = ('plaster', '#f6efe0'), 'gold'
    k.box(('paving'), 0, 0, 0, 34, 30, .5)
    k.box(W, 0, 0, .5, 21, 17, 1.6)
    k.cornice(W, 0, 0, 21, 17, 1.6)
    k.box(W, 0, 0, 2.1, 17, 13, 1.3)
    k.cornice(W, 0, 0, 17, 13, 3)
    with k.at(0, 0, 3.4):
        for tier, (r, z, n, c) in enumerate(((6.15, .05, 26, '#e08a94'), (5.85, .55, 26, '#eda9ad'))):      # two rows of petals, opening outwards
            for i in range(n):
                a = tau * (i + tier * .5) / n
                with k.at(r * cos(a), r * sin(a), z, math.degrees(a) + 90):
                    vs, fs = [], []
                    for j in range(7):
                        v = j / 6; w = .82 * max(0, sin(pi * (.16 + .84 * v))) ** .75 * (1 if j < 6 else 0)
                        for q in range(-3, 4): u = q / 3; vs.append((u * w, -.10 - .42 * sin(v * 2.2) + .22 * u * u, 1.15 * v + .10 * abs(u) * (1 - v)))
                    for j in range(6):
                        for q in range(6): f = j * 7 + q; fs.append((f, f + 1, f + 8, f + 7))
                    k.add('paint', vs, fs, smooth=True, tint=c)
        k.lathe(('paint', '#e3b04b'), [(5.6, 0), (5.7, 1.3), (0, 1.35)], seg=40)
        with k.at(0, .6, 1.2):
            buddha(k, 13.2)
    for x, y in ((-14, -12), (14, -12), (-14, 12), (14, 12)):
        with k.at(x, y, .5):
            stupa(k, 1.9, G, 0, W)
    k.stairs(W, 0, -8.5, .5, 6, 1.6, 3, cheek=W)
    for s in (-1, 1):                        # prayer flag masts
        k.cyl('steel', s * 9.5, -13, .5, .08, 9, 8)
        for i in range(6):
            c = ('#2f6fd0', '#f4d03f', '#d33b2f', '#f5f3ec', '#e08a2f')[i % 5]
            k.quadgrid(('paint', c), (s * 9.5, -13, 8.6 - i * 1.2), (0, 1.1, 0), (0, 0, 1))


@site
def bandarban(k):
    """Buddha Dhatu Jadi, the Golden Temple, on its hilltop platform."""
    G, W, R = 'gold', ('plaster', '#f8f0dd'), ('paint', '#a8322a')
    k.cyl(('brick'), 0, 0, -3, 19.5, 3, 48, 18.6)
    k.lathe(W, [(18.9, -.3), (19.1, 0), (18.9, .2), (0, .22)], seg=64, smooth=False)
    n = 40
    for i in range(n):
        a, b = tau * i / n, tau * (i + 1) / n
        if abs(((a + tau / 80 + pi / 2 + pi) % tau) - pi) < .12:
            continue
        k.balustrade(W, (18.4 * cos(a), 18.4 * sin(a)), (18.4 * cos(b), 18.4 * sin(b)), .2, 1, .4)
    with k.at(0, 0, .2):
        # ring gallery with arches holds the shrine under the stupa
        k.cyl(W, 0, 0, 0, 9.4, .7, 40, smooth=False)
        for i in range(20):
            a = tau * i / 20
            k.column(G, 8.7 * cos(a), 8.7 * sin(a), .7, 3.3, .2, 'tuscan', 10)
            with k.at(7.0 * cos(a + tau / 40), 7.0 * sin(a + tau / 40), .7, math.degrees(a + tau / 40) + 90):
                k.wall(R, (-1.12, 0), (1.12, 0), 0, 3.5, .5, [dict(u=0, w=1.2, h=2.6, kind='ogee', trim=G)])
        k.lathe(G, [(6.8, 3.9), (9.6, 3.9), (9.75, 4.05), (9.6, 4.25), (8.4, 4.9), (7.8, 5.0), (7.8, 5.2), (0, 5.25)], seg=40, smooth=False)
        for i in range(40):
            a = tau * i / 40
            k.sikhara(G, 9.3 * cos(a), 9.3 * sin(a), 4.1, .16, .7, 3, 'cone', None, 6)
        for t, m, R0 in ((12, .17, 7.4), (8, .13, 5.9)):
            for i in range(t):
                a = tau * (i + .5) / t
                with k.at(R0 * cos(a), R0 * sin(a), 5.2):
                    stupa(k, 7 * m, G, 0)
        stupa(k, 6.3, G, 0, z=5.2)
    # gate and covered stair up the hill
    for s in (-1, 1):
        k.box(W, s * 2.2, -19, -1.6, 1.1, 1.1, 6)
        k.sikhara(G, s * 2.2, -19, 4.4, .75, 2.2, 6, 'cone')
    k.box(R, 0, -19, 3.4, 5.6, 1.2, .6, bottom=True)
    k.hip(('gold'), 0, -19, 4, 3.4, 1.4, 1.5, .4)
    k.sikhara(G, 0, -19, 5.1, .7, 2.6, 6, 'cone')
    k.stairs(('brick'), 0, -18.8, -6.8, 4, 7, 15, 36, cheek=W)


@site
def feni(k):
    """Chandgazi Bhuiyan Mosque: dark weathered brick, three tight domes and tall finials."""
    A, T = ('aged', '#c98b68'), ('terra', '#e8b79c')
    mosque3(k, 15.2, 6.6, 5.4, A, T, ('aged', '#a8755c'), (2.0, 2.6, 2.0), 'hemi', fin=T, tdome=A, turret=.55, arch_kind='point', inner='terra', court=3)


@site
def noakhali(k):
    """Bajra Shahi Mosque, 1741-42: porcelain-white walls with three domes and a domed gate."""
    W, T, D = ('marble', '#fbfaf5'), ('plaster', '#e4eaee'), ('marble', '#f1f3f2')
    with k.at(0, 6):
        mosque3(k, 16.5, 7.2, 6, W, T, D, (2.1, 2.5, 2.1), 'point', ribs=0, inner=('paint', '#7fb0c4'), fin='gold', court=6)
    with k.at(0, -13.5):
        k.wall(W, (-3.4, -1.6), (3.4, -1.6), 0, 5.6, 3.2, [dict(u=0, w=2.2, h=3.6, kind='cusp', fill=None, trim=T)], back=True)
        for s in (-1, 1):
            k.quadgrid(W, (s * 3.4, -1.6 * s, 0), (0, 3.2 * s, 0), (0, 0, 5.6))
            for y in (-1.6, 1.6):
                k.turret(W, s * 3.4, y, 0, 6.8, .42, D, 8, 6, trim=T)
        k.box(W, 0, 0, 5.4, 6.8, 3.2, .3)
        k.crown(T, 0, 0, 6.9, 3.4, 5.7, w=.5, h=.55)
        k.cornice(T, 0, 0, 6.8, 3.2, 5.0, s=.8)
        for s in (-1, 1):
            panels(k, T, (s * 2.4 - .5, -1.6), (s * 2.4 + .5, -1.6), .7, 1, 4, .9, .9, 1, 1.02, inner=('paint', '#7fb0c4'))
        k.dome(D, 0, 0, 5.7, 1.5, 'point', 28, lotus=T)
    for s in (-1, 1):
        k.wall(W, (min(s * 3.4, s * 14), -13.5), (max(s * 3.4, s * 14), -13.5), 0, 1.9, .4, back=True)
        k.merlons(T, (min(s * 3.4, s * 14), -13.3), (max(s * 3.4, s * 14), -13.3), 1.9, w=.6, h=.5)


@site
def lakshmipur(k):
    """Dalal Bazar zamindar house: a roofless brick mansion the trees are taking back."""
    ruin_house(k, 34, 13, 11, ('oldbrick', '#ffe0cf'), ('aged', '#dcc4a8'), seed=4)


def ruin_house(k, L, W, bays, wall, trim, seed=1, floors=2, h=4.7, cols=6, crest=True):
    """Two-storey house whose upper wall has broken away in places."""
    rg = random.Random(seed)
    k.box('oldbrick', 0, 0, 0, L + 1.6, W + 1.6, .8)
    cuts = [rg.uniform(-2.2, 0) if rg.random() < .5 else 0 for _ in range(13)]

    def top(u):
        t = (u / L + .5) * 12
        i = max(0, min(11, int(t)))
        return cuts[i] + (cuts[i + 1] - cuts[i]) * (t - i)
    with k.at(0, 0, .8):
        F = k.row(bays, L, 1.4, 3.1, kind='round', trim=trim, fill='void')
        F2 = [o | dict(fill=None if rg.random() < .55 else 'void', h=2.7) for o in F]
        S = k.row(max(2, int(W / 3.4)), W, 1.3, 3, kind='seg', trim=trim)
        k.shell(wall, 0, 0, 0, L, W, h, .8, [F, S, F, S])
        k.cornice(trim, 0, 0, L, W, h - .5)
        k.box(('brick'), 0, 0, h - .3, L - .4, W - .4, .3)
        r = k.ring(0, 0, L, W)
        k.wall(wall, r[0], r[1], h, h, .8, F2, trim, True, top)
        k.wall(wall, r[1], r[2], h, h, .8, [o | dict(fill=None, h=2.6) for o in S], trim, True, lambda u: -1.4 - 1.2 * sin(u * 1.7) ** 2)
        k.wall(wall, r[2], r[3], h, h, .8, [o | dict(fill=None) for o in F2[::2]], trim, True, lambda u: -1.1 + .9 * sin(u * .8))
        k.wall(wall, r[3], r[0], h, h, .8, [o | dict(fill=None, h=2.6) for o in S], trim, True, lambda u: -.6 - 1.5 * cos(u * .9) ** 2)
        for i in range(bays + 1):
            x = -L / 2 + L * i / bays
            for f in range(2):
                ht = h - .55 if f == 0 else max(1.5, h - .4 + top(max(-L / 2, min(L / 2, x))))
                k.box(trim, x, -W / 2 - .12, f * h, .5, .26, ht)
        if cols:
            w = L * .42
            for i in range(cols):
                x = -w / 2 + w * i / (cols - 1)
                full = i not in (1, cols - 1)
                k.column(('oldbrick', '#ffd9c4') if i % 3 == 1 else trim, x, -W / 2 - 2.6, 0, h * 1.75 if full else h * (.6 + .5 * rg.random()), .4, 'corinth' if full else 'tuscan')
            k.box(trim, -w * .1, -W / 2 - 2.2, h * 1.75, w * .62, 1.5, .8, bottom=True)
            k.box('oldbrick', 0, -W / 2 - 1.8, -.8, w + 2, 3.8, .82)
            k.stairs('oldbrick', 0, -W / 2 - 3.7, -.8, w * .7, .8, 1.8)
        for i in range(34):                  # fallen brick
            x, y = rg.uniform(-L / 2 - 3, L / 2 + 3), rg.choice((-1, 1)) * rg.uniform(W / 2 + 1.4, W / 2 + 4)
            with k.at(x, y, -.8, rg.uniform(0, 180), rg.uniform(.35, 1.2)):
                k.box('oldbrick', 0, 0, 0, rg.uniform(.5, 1.4), rg.uniform(.4, .9), rg.uniform(.2, .6), .75)
        for i in range(9):                   # interior cross walls you see through the gaps
            x = -L / 2 + L * (i + 1) / 10
            if rg.random() < .6:
                k.box(wall, x, 0, h, .6, W - 1.6, rg.uniform(1.2, 3.8))


@site
def chandpur(k):
    """Hajiganj Boro Mosque: white arcades, domes and a tall blue-striped minaret."""
    W, B, M = ('plaster', '#f8f7f2'), ('paint', '#3c84b8'), ('marble', '#9b8f86')
    k.box(('marble', '#dcd8d0'), 0, -4, 0, 44, 34, .4)
    with k.at(0, 0, .4):
        for f in range(2):
            F = k.row(9, 34, 2.1, 2.9 if f else 3.3, sill=.5 if f else 0, kind='round', fill='glass', col='#2c6b59', trim=W, frame='paint', mull=4)
            sd = k.row(5, 19, 2.1, 2.9 if f else 3.3, sill=.5 if f else 0, kind='round', fill='glass', col='#2c6b59', trim=W, frame='paint', mull=4)
            k.shell(W, 0, 0, f * 4.7, 34, 19, 4.7, .6, [F, sd, F, sd])
            k.cornice(W, 0, 0, 34, 19, f * 4.7 + 4.1, s=1.1)
        k.parapet(W, 0, 0, 34, 19, 9.42, post=3.8)
        k.box(W, 0, 0, 9.2, 33.6, 18.6, .22)
        k.box(M, 0, -10, 0, 7, 3, 9.9)       # patterned porch block
        for f in range(2):
            k.wall(M, (-3.5, -11.55), (3.5, -11.55), f * 4.8, 4.8, .8, [dict(u=0, w=3 if f == 0 else 2.2, h=3.7 if f == 0 else 2.8, sill=0 if f == 0 else .9, kind='cusp', trim=W, fill='void' if f == 0 else 'jali', col='#e8e2d4')])
            k.sweep(W, [(-3.5, -11.55), (3.5, -11.55)], f * 4.8 + 4.3, k.CORNICE, closed=False, s=.8)
        k.crown(W, 0, -10, 7.1, 3.1, 9.9, w=.6, h=.6)
        for x, R in ((-10.5, 2.9), (0, 3.6), (10.5, 2.9)):
            k.cyl(W, x, 1, 9.3, R, 1.3, 8, smooth=False)
            k.lathe(W, [(R, 0), (R * 1.12, .1), (R * 1.12, .28), (R * .98, .38)], x, 1, 10.5, 32)
            k.dome(('marble', '#e9e6df'), x, 1, 10.8, R, 'onion', 40, 20, .07, 'gold', lotus=W)
        for sx in (-1, 1):
            k.chhatri(W, sx * 16, -8.5, 9.4, 1.0, 1.7, W, 6, 'onion', 'gold', 10)
        x, y, r = 13.5, 5.5, 2.1             # the minaret
        k.cyl(W, x, y, 0, r * 1.25, 11, 8, smooth=False, rot=22.5)
        k.cyl(W, x, y, 11, r, 22, 8, r * .86, smooth=False, rot=22.5)
        for i in range(8):
            a = tau * i / 8
            c, s = cos(a), sin(a)
            q0, q1 = r * .945, r * .815
            k.beam(B, (x + q0 * c, y + q0 * s, 11.2), (x + q1 * c, y + q1 * s, 32.8), .75, .14)
        for z, q in ((11, 1.25), (22, 1.2), (33, 1.55)):
            k.lathe(W, [(r * .85, -.9), (r * q, -.1), (r * q, .25), (r * .85, .35)], x, y, z, 16)
        k.balustrade(W, (x - r * 1.05, y - r * 1.05), (x + r * 1.05, y - r * 1.05), 33.2, .9)
        k.balustrade(W, (x + r * 1.05, y - r * 1.05), (x + r * 1.05, y + r * 1.05), 33.2, .9)
        k.balustrade(W, (x - r * 1.05, y + r * 1.05), (x - r * 1.05, y - r * 1.05), 33.2, .9)
        k.chhatri(W, x, y, 33.3, r * .95, 4.2, ('marble', '#e9e6df'), 8, 'onion', 'gold', 16, B)


@site
def cumilla(k):
    """Shalban Vihara, Mainamati: monks' cells round a court with the cross-shaped shrine."""
    B, G = 'oldbrick', ('brick', '#d9e0a0')
    k.grid = 3
    S, D = 92, 9
    n = 19

    def side():
        y = -S / 2
        k.box(B, 0, y, 0, S + 2, 2.4, 2.6)
        k.box(B, 0, y + D, 0, S - 2 * D, 1.2, 1.3)
        for i in range(n + 1):
            x = -S / 2 + D + (S - 2 * D) * i / n
            k.box(B, x, y + D / 2 + .5, 0, 1.1, D - 1, 1.9 - .3 * (i % 3 == 1))
        k.box(B, 0, y + D + 2.7, 0, S - 2 * D - 6, .5, .45)
    for a in range(4):
        with k.at(0, 0, 0, a * 90):
            if a == 0:
                pass
            side()
    # gatehouse with the long stair in the north wall (front here)
    k.box(B, 0, -S / 2 - 3, 0, 22, 7, 3.4)
    for s in (-1, 1):
        k.box(B, s * 7.4, -S / 2 - 7.4, 0, 7, 3, 3.0)
        for z in (.8, 1.7):
            k.sweep('terra', k.ring(s * 7.4, -S / 2 - 7.4, 7, 3), z, k.STRING, s=1.3)
    k.stairs(B, 0, -S / 2 - 6.4, 0, 6, 3.4, 6.5, 18)
    # central cruciform shrine, rising in terraces

    def cross(a, b, z, h, m=B):
        p = [(-b, -a), (b, -a), (b, -b), (a, -b), (a, b), (b, b), (b, a), (-b, a), (-b, b), (-a, b), (-a, -b), (-b, -b)]
        k.prism(m, p, z, h)
        k.sweep('terra', p, z + h - .3, k.STRING, s=1.5)
        k.sweep('terra', p, z + .2, k.PLINTH, s=.6)
    cross(20, 9.5, 0, 1.6)
    cross(17, 7.6, 1.6, 1.7)
    cross(12.5, 5.6, 3.3, 1.9)
    k.box(B, 0, 0, 5.2, 9, 9, 1.8)
    k.box(('brick', '#c8d08a'), 0, 0, 7, 6.4, 6.4, .8, .8)
    k.stairs(B, 0, -12.5, 0, 4.4, 5.2, 11.5, 26)
    for i in range(12):
        a = tau * i / 12
        k.cyl(B, 26 * cos(a) * .9, 26 * sin(a) * .9 + (0 if abs(sin(a)) < .9 else 2 * sin(a)), 0, 1.1, .9, 14)


@site
def brahmanbaria(k):
    """Arifail Mosque, 1662, as it is painted today: white walls drawn in blue, tile niches, dark domes."""
    W, B, D = ('plaster', '#fbfbf7'), ('paint', '#2f52a0'), ('aged', '#5c5954')
    L, w, H = 21, 9, 6.2
    k.box(('marble', '#f2f1ee'), 0, -5, 0, 27, 24, .4)
    with k.at(0, 0, .4):
        F = [dict(u=u, w=1.4 if u else 1.9, h=2.8 if u else 3.6, kind='point', trim=B, tw=.1, td=.04) for u in (-7, 0, 7)]
        k.shell(W, 0, 0, 0, L, w, H, 1.6, [F, [F[0] | dict(u=0)], (), [F[0] | dict(u=0)]], roof=W)
        k.wall(W, (-3.6, -5), (3.6, -5), 0, 7.1, .6, [dict(u=0, w=3.6, h=5.4, kind='cusp', trim=B, tw=.2, td=.06, fill=None, depth=.5)])
        for s in (-1, 1):
            k.quadgrid(W, (s * 3.6, -5 if s > 0 else -4.4, 0), (0, .6 * s, 0), (0, 0, 7.1))
            k.turret(W, s * 3.6, -4.95, 0, 7.6, .24, D, 8, 6, 'onion', 'gold', B)
        k.box(W, 0, -4.4, 6.2, 7.2, 1.1, .9)
        for a, b, z0, z1 in ((-3.3, 3.3, .3, 6.8), (-9.9, -4.1, .3, 5.7), (4.1, 9.9, .3, 5.7)):
            y = -5.04 if a > -4 and b < 4 else -w / 2 - .04
            for z in (z0, z1):
                k.beam(B, (a, y, z), (b, y, z), .1, .1)
            for x in (a, b):
                k.beam(B, (x, y, z0), (x, y, z1), .1, .1)
        cols = [('paint', '#e2a83c'), ('paint', '#c8432f'), ('paint', '#e2a83c')]

        def niche(x, y, z, i, rot=0):        # framed panel with a little coloured arch
            with k.at(x, y, z, rot):
                for q in (-.42, .42):
                    k.beam(B, (q, -.05, 0), (q, -.05, 1.0), .06)
                for q in (0, 1.0):
                    k.beam(B, (-.42, -.05, q), (.42, -.05, q), .06)
                k.fill(cols[i % 3], arch(.42, .6, 'round', 4)[::-1], [], lambda u, v: (u, -.03, v + .18))
        i = 0
        for z in (.55, 1.72, 2.89, 4.06):
            for x in (-9.3, -8.3, -5.6, -4.6, 4.6, 5.6, 8.3, 9.3):
                niche(x, -w / 2, z, i)
                i += 1
            for x in (-2.6, 2.6):
                niche(x, -5, z, i)
                i += 1
            for sx in (-1, 1):
                for y in (-3.6, -2.5, 2.5, 3.6):
                    niche(sx * L / 2, y, z, i, 90 * sx)
                    i += 1
        for x in (-7.5, -6.5, 6.5, 7.5):
            niche(x, -w / 2, 4.06, i)
            i += 1
        k.cornice(W, 0, 0, L, w, H - .5)
        k.crown(W, 0, 0, L + .2, w + .2, H + .1, w=.55, h=.6)
        for sx in (-1, 1):
            for sy in (-1, 1):
                k.turret(W, sx * L / 2, sy * w / 2, 0, 7.6, .8, D, 8, 6, 'onion', 'gold', B)
        for x, R in ((-7, 2.6), (0, 3.2), (7, 2.6)):
            k.cyl(W, x, 0, H - .1, R * 1.03, 1, 8, smooth=False, rot=22.5)
            k.lathe(B, [(R, 0), (R * 1.08, .08), (R, .24)], x, 0, H + .8, 32)
            k.dome(D, x, 0, H + .95, R, 'point', 40, finial='gold', lotus=W)


# ------------------------------------------------------------------ Barishal division

@site
def barishal(k):
    """Baitul Aman (Guthia) Mosque: cream walls, a banded gold dome and one very tall minaret."""
    W, T, B, R = ('plaster', '#f6ead0'), ('marble', '#fffaf0'), ('paint', '#2f5fa0'), ('paint', '#b04a35')
    k.box(('marble', '#e9e2d2'), 0, -6, 0, 62, 46, .7)
    with k.at(0, 0, .7):
        sd = [dict(u=-7.5 + 5 * i, w=2.2, h=4.4, kind='point', trim=T, fill='glass', col='#d9c48c', frame='paint') for i in range(4)]
        F = [dict(u=u, w=2.2, h=4.4, kind='point', trim=T, fill='glass', col='#d9c48c', frame='paint') for u in (-15, -11, 11, 15)] + [dict(u=u, w=2.8, h=5.2, kind='cusp', trim=T) for u in (-4, 0, 4)]
        k.shell(W, 0, 0, 0, 38, 22, 7.6, .9, [F, sd, F, sd], roof=W)
        k.sweep(T, k.ring(0, 0, 38, 22), 0, k.PLINTH)
        k.cornice(T, 0, 0, 38, 22, 6.9, s=1.3)
        k.parapet(T, 0, 0, 38, 22, 7.65, post=3.8)
        # raised porch
        k.wall(W, (-7.5, -13), (7.5, -13), 0, 9.6, 2, [dict(u=0, w=5, h=7.2, kind='point', fill=None, trim=T, tw=.4)] + [dict(u=u, w=1.6, h=4.6, kind='point', trim=T, fill=None) for u in (-5, 5)], back=True)
        k.box(W, 0, -12, 9.4, 15, 2, .3)
        for s in (-1, 1):
            k.quadgrid(W, (s * 7.5, -13 if s > 0 else -11, 0), (0, 2 * s, 0), (0, 0, 9.6))
            k.turret(W, s * 7.5, -12.8, 0, 11, .6, 'gold', 8, 5, trim=T)
        k.sweep(T, [(-7.5, -13), (7.5, -13)], 9, k.CORNICE, closed=False, s=1.2)
        k.merlons(T, (-7.5, -12.9), (7.5, -12.9), 9.7, w=.8, h=.8)
        for i in range(5):
            panels(k, T, (-6.6, -13), (6.6, -13), 7.6, 6, 1, 1.7, 1.1, 2.1, 1, inner=('paint', '#e2c98a'))
        k.cyl(W, 0, 1, 7.6, 6.2, 2.6, 16, smooth=False)
        for i in range(16):
            a = tau * (i + .5) / 16
            with k.at(6.12 * cos(a), 6.12 * sin(a) + 1, 8, math.degrees(a) + 90):
                k.fill('glass', arch(1.1, 1.8, 'round')[::-1], [], lambda u, v: (u, -.03, v))
        k.lathe(T, [(6.1, 0), (6.7, .15), (6.7, .45), (6, .6)], 0, 1, 10, 48)
        k.dome(('paint', '#e9d49a'), 0, 1, 10.5, 6, 'onion', 48, 16, .05, 'gold', lotus='gold', fs=1.3)
        for i in range(16):                  # blue and gold ribs
            a = tau * i / 16
            pr = [(.80, 0), (.985, .30), (1.0, .46), (.88, .80), (.56, 1.10), (.18, 1.33)]
            for (r0, z0), (r1, z1) in zip(pr, pr[1:]):
                k.beam(B if i % 2 else 'gold', (6.05 * r0 * cos(a), 1 + 6.05 * r0 * sin(a), 10.5 + 6 * z0), (6.05 * r1 * cos(a), 1 + 6.05 * r1 * sin(a), 10.5 + 6 * z1), .3, .2)
        for x, y in ((-16.5, -8.5), (16.5, -8.5), (-16.5, 8.5), (16.5, 8.5), (-9, -8.5), (9, -8.5)):
            k.dome(('paint', '#e9d49a'), x, y, 7.9, 1.5, 'onion', 24, 10, .06, 'gold')
        x, y, z = 24, 6, 0
        secs = ((3.0, 9, B), (2.5, 11, R), (2.1, 11, B), (1.75, 10, R), (1.4, 8, B))
        for r, h, c in secs:
            k.cyl(W, x, y, z, r, h, 8, r * .93, smooth=False, rot=22.5)
            for q in (.18, .36, .82):
                k.lathe(c, [(r * .95, 0), (r * 1.07, .1), (r * 1.07, h * .055), (r * .95, h * .055 + .1)], x, y, z + h * q, 8, False, rot=22.5)
            k.lathe(T, [(r * .92, -1.3), (r * 1.55, -.2), (r * 1.55, .15), (r * .9, .2)], x, y, z + h, 16)
            m = 16
            for i in range(m):
                a = tau * i / m
                k.cyl(T, x + r * 1.48 * cos(a), y + r * 1.48 * sin(a), z + h, .06, .95, 5, cap=False)
            k.lathe(T, [(r * 1.43, .95), (r * 1.53, .95), (r * 1.53, 1.07), (r * 1.43, 1.07)], x, y, z + h, 16)
            z += h
        k.chhatri(W, x, y, z, 1.35, 3, 'gold', 8, 'onion', 'gold', 10, T)
        for s in (-1, 1):
            k.wall(W, (min(s * 19, s * 30), -9), (max(s * 19, s * 30), -9), 0, 3, .5, k.row(3, 11, 1.8, 2.2, kind='round', trim=T, fill=None), back=True)
            k.balustrade(T, (min(s * 19, s * 30), -9), (max(s * 19, s * 30), -9), 3, .7)


@site
def bhola(k):
    """Jakob Tower, Char Fasson: a slim waist that flares into a glazed dome head."""
    W, Y = ('plaster', '#f5efe6'), ('paint', '#e8b93a')
    H = 56
    k.box(('paving', '#ffb0a0'), 0, 0, 0, 34, 34, .4)
    k.cyl(('marble'), 0, 0, .4, 9.5, .8, 40, smooth=False)
    rad = lambda t: 6.6 - 3.7 * sin(pi * min(1, t * 1.05) * .62) ** 1.3 + 4.6 * max(0, t - .72) ** 1.35 * 4
    n = 6
    for i in range(n):                       # curved concrete ribs
        a = tau * i / n + pi / 6
        pts = [((rad(j / 40)) , 1.2 + H * .86 * j / 40) for j in range(41)]
        c, s = cos(a), sin(a)
        for (r0, z0), (r1, z1) in zip(pts, pts[1:]):
            w = 1.25
            A = [(r0 * c - e * w * s, r0 * s + e * w * c, z0) for e in (-.5, .5)] + [((r0 - 1.5) * c - e * w * s, (r0 - 1.5) * s + e * w * c, z0) for e in (.5, -.5)]
            B = [(r1 * c - e * w * s, r1 * s + e * w * c, z1) for e in (-.5, .5)] + [((r1 - 1.5) * c - e * w * s, (r1 - 1.5) * s + e * w * c, z1) for e in (.5, -.5)]
            k.add(W, A + B, [(q, (q + 1) % 4, 4 + (q + 1) % 4, 4 + q) for q in range(4)])
    k.cyl('glass', 0, 0, 1.2, 1.9, H * .84, 24, cap=False)
    fl = 17
    for i in range(1, fl):
        t = i / fl
        r = rad(t * .98) - .35
        z = 1.2 + H * .86 * t
        k.cyl(W, 0, 0, z - .15, r, .3, 36, smooth=False)
        k.lathe(Y, [(r, -.18), (r + .08, -.14), (r + .08, .14), (r, .18)], 0, 0, z, 36)
        if i % 1 == 0:
            for j in range(18):
                a = tau * j / 18
                k.cyl('steel', (r - .1) * cos(a), (r - .1) * sin(a), z + .15, .03, 1, 4, cap=False)
            k.lathe('steel', [(r - .15, 1.12), (r - .05, 1.12), (r - .05, 1.2), (r - .15, 1.2)], 0, 0, z, 36)
    z = 1.2 + H * .86
    R = rad(1) + .3
    k.lathe(W, [(R - 2, -1.1), (R, -.4), (R + .5, .1), (R + .5, .5), (R, .6)], 0, 0, z, 48)
    k.lathe('glass', [(R, .6), (R + .35, 2.4), (R + .2, 4.2), (R - .9, 6), (R * .55, 7.6), (0, 8.6)], 0, 0, z, 40)
    for i in range(20):
        a = tau * i / 20
        p = [(R, .6), (R + .38, 2.4), (R + .22, 4.2), (R - .88, 6.03), (R * .55, 7.65), (.2, 8.62)]
        for (r0, z0), (r1, z1) in zip(p, p[1:]):
            k.beam(Y, (r0 * cos(a), r0 * sin(a), z + z0), (r1 * cos(a), r1 * sin(a), z + z1), .16)
    for r0, zz in ((R + .38, 2.4), (R + .24, 4.2), (R - .85, 6.03)):
        k.lathe(W, [(r0 - .05, -.12), (r0 + .1, -.1), (r0 + .1, .1), (r0 - .05, .12)], 0, 0, z + zz, 40)
    k.finial('gold', 0, 0, z + 8.4, 1.3)
    k.cyl('steel', 0, 0, z + 11, .07, 5, 8)


@site
def patuakhali(k):
    """Majidbaria Shahi Mosque, 1465: one grey room under a single dome, with a small verandah."""
    G, T = ('aged', '#e3dbd2'), ('aged', '#cfc4b8')
    k.box(('concrete', '#c8c2b6'), 0, -3, 0, 16, 19, .4)
    with k.at(0, 0, .4):
        F = [dict(u=u, w=w, h=h, kind='point', trim=G) for u, w, h in ((-2.7, 1.1, 2.0), (0, 1.35, 2.5), (2.7, 1.1, 2.0))]
        k.shell(G, 0, 0, 0, 9.6, 9.6, 4.9, 1.4, [F, F, (), F], roof=G)
        k.shell(G, 0, -6.2, 0, 9.6, 2.8, 4.3, .8, [F, [F[1] | dict(w=1, h=2)], (), [F[1] | dict(w=1, h=2)]], roof=G)
        k.cornice(T, 0, 0, 9.6, 9.6, 4.6, s=.6)
        k.cornice(T, 0, -6.2, 9.6, 2.8, 3.95, s=.6)
        for sx in (-1, 1):
            for y, h in ((-7.6, 4.4), (-4.8, 5), (4.8, 5)):
                k.cyl(G, sx * 4.8, y, 0, .6, h, 8, smooth=False)
        k.cyl(('oldbrick', '#ffd9cc'), 0, 0, 4.7, 4.1, 1.5, 8, smooth=False, rot=22.5)
        k.lathe(T, [(4, 0), (4.25, .08), (4.2, .22), (3.8, .3)], 0, 0, 6.1, 32)
        k.dome(('aged', '#dba79b'), 0, 0, 6.2, 3.6, 'low', 40, finial=None)


@site
def barguna(k):
    """Bibi Chini Mosque: one small brick room on a mound, 17th century."""
    B = ('redbrick', '#ffd2bc')
    k.cyl(('brick'), 0, 0, -.4, 9, .5, 40)
    F = [dict(u=u, w=1.35, h=2.5, kind='point', trim='brick') for u in (-3, 0, 3)]
    k.shell(B, 0, 0, 0, 10, 10, 4.7, 1.8, [F, F, (), F], top=(curve_top(10, .15),) * 2)
    k.box('brick', 0, 0, 4.2, 9.8, 9.8, .3)
    for z in (4.15, 4.45):
        k.cornice('brick', 0, 0, 10, 10, z - .05, s=.4)
    for sx in (-1, 1):
        for sy in (-1, 1):
            k.box(B, sx * 5, sy * 5, 0, .5, .5, 4.7)
    k.dome(('oldbrick', '#d9b7a5'), 0, 0, 4.2, 4.1, 'low', 40, finial=None)
    for u in (-3, 0, 3):
        panels(k, 'brick', (u - .9, -5), (u + .9, -5), 3.15, 1, 1, 1.7, .7, 1, 1)


@site
def jhalokati(k):
    """Kirtipasha zamindar house: broken columns and an arcaded front among the trees."""
    ruin_house(k, 38, 14, 11, ('aged', '#c9b193'), ('aged', '#e8d9c0'), seed=11, cols=8)


@site
def pirojpur(k):
    """Momin Mosque, Mathbaria, 1920: carved and joined timber under a two-tier tin roof."""
    W, D = ('wood', '#c07a35'), ('wood', '#7d4a22')
    k.box(('concrete', '#dcd8cf'), 0, 0, 0, 13, 10.5, .7)
    with k.at(0, 0, .7):
        L, w, H = 9.2, 6.2, 3.2
        F = [dict(u=u, w=.95, h=1.4, sill=1.05, kind='flat', fill='shutter', col='#a8662c', trim=D, tw=.09) for u in (-3.6, -2, 2, 3.6)] + [dict(u=0, w=1.2, h=2.3, kind='flat', fill='door', col='#9a5a28', trim=D, tw=.12)]
        S = [dict(u=u, w=.95, h=1.4, sill=1.05, kind='flat', fill='shutter', col='#a8662c', trim=D, tw=.09) for u in (-1.8, 0, 1.8)]
        k.shell(W, 0, 0, 0, L, w, H, .15, [F, S, F, S])
        for a, b in zip(k.ring(0, 0, L, w), k.ring(0, 0, L, w)[1:] + k.ring(0, 0, L, w)[:1]):
            n = 8 if a[1] == b[1] else 5
            for i in range(n + 1):           # framing posts
                c = Vector(a).lerp(Vector(b), i / n)
                k.box(D, c.x, c.y, 0, .14, .14, H)
            for z in (.02, .92, 2.5):
                k.beam(D, (*a, z + .06), (*b, z + .06), .16, .12)
            m = int((Vector(b) - Vector(a)).length / .34)
            for i in range(m):               # carved flower panels at the foot
                p, q = Vector(a).lerp(Vector(b), i / m), Vector(a).lerp(Vector(b), (i + 1) / m)
                nn = Vector((q - p).yx) * Vector((1, -1)) if False else Vector(((q - p).y, -(q - p).x)).normalized() * .05
                for z0, z1 in ((.16, .5), (.5, .86)):
                    k.beam(D, (p.x + nn.x, p.y + nn.y, z0), (q.x + nn.x, q.y + nn.y, z1), .045)
                    k.beam(D, (p.x + nn.x, p.y + nn.y, z1), (q.x + nn.x, q.y + nn.y, z0), .045)
        k.hip(('tin', '#eef1f2'), 0, 0, H - .1, L, w, 1.75, 1.35, ridge=4.4, under=D)
        k.box(D, 0, 0, H + 1.05, 6.6, 1.7, .95)
        k.hip(('tin', '#eef1f2'), 0, 0, H + 1.95, 6.8, 1.7, .55, .6, under=D)
    k.stairs(('concrete', '#dcd8cf'), 0, -5.25, 0, 2, .7, 1)


# ------------------------------------------------------------------ Khulna division

@site
def khulna(k):
    """Khan Jahan Ali (Rupsha) Bridge with its paired stair towers."""
    k.grid = 9
    C, D = ('concrete', '#d3cdc0'), ('concrete', '#5a5a5e')
    L, z = 520, 20
    n = 7
    span = L / n
    for i in range(n):                       # haunched box girders
        for j in range(12):
            a, b = -L / 2 + span * (i + j / 12), -L / 2 + span * (i + (j + 1) / 12)
            h = lambda t: 2.6 + 2.9 * abs(2 * t - 1) ** 2.2
            h0, h1 = h(j / 12), h((j + 1) / 12)
            vs = [(a, -3.4, z - h0), (b, -3.4, z - h1), (b, 3.4, z - h1), (a, 3.4, z - h0), (a, -4.6, z), (b, -4.6, z), (b, 4.6, z), (a, 4.6, z)]
            k.add(C, vs, [(3, 2, 1, 0), (0, 1, 5, 4), (2, 3, 7, 6)])
    k.box(C, 0, 0, z - .1, L, 17, .7, bottom=True)
    k.box(D, 0, 0, z + .6, L, 11.4, .06)
    for y in (-6.1, 6.1, -8.3, 8.3):
        k.box(C, 0, y, z + .6, L, .35, .95)
    for i in range(int(L / 9)):
        k.box(('paint', '#f4f1e6'), -L / 2 + 4 + i * 9, 0, z + .665, 4, .18, .02)
    for y in (-5.4, 5.4):
        k.box(('paint', '#e6b52e'), 0, y, z + .665, L, .14, .02)
    for i in range(n * 3 + 1):
        x = -L / 2 + L * i / (n * 3)
        for s in (-1, 1):
            k.cyl('steel', x, s * 8.3, z + 1.5, .13, 8.5, 8, .08)
            k.beam('steel', (x, s * 8.3, z + 10), (x, s * 5.8, z + 10.7), .1)
            k.box(('paint', '#fff3c4'), x, s * 5.5, z + 10.62, .3, .9, .13, bottom=True)
    for i in range(n + 1):
        x = -L / 2 + span * i
        k.box(C, x, 0, 3.4, 3, 7.2, z - 9)
        k.box(C, x, 0, z - 5.9, 4, 8.6, 1.3, bottom=True)
        k.box(C, x, 0, -2, 11, 13, 5.4)
    for sx in (-1, 1):                       # four public stairs, two at each end
        for sy in (-1, 1):
            x0 = sx * (L / 2 - 12)
            with k.at(x0, sy * 13):
                k.box(C, 0, 0, 0, 4, 5.4, z + 1)
                for lv in range(5):
                    k.wall(C, (2 * sx + .02 * sx, -2.7) if sx > 0 else (2 * sx - .02, 2.7), (2 * sx + .02 * sx, 2.7) if sx > 0 else (2 * sx - .02, -2.7), lv * 4 + .3, 3.6, .4, [dict(u=0, w=3.6, h=2.4, sill=.9, kind='flat')])
                k.box(C, 0, -sy * 1.6, z + .3, 4, 7, .4, bottom=True)
                k.hip(('tin', '#b5523c'), 0, 0, z + 4, 4, 5.4, 1.6, .8)
                for a in (-1.8, 1.8):
                    for b in (-2.4, 2.4):
                        k.cyl(C, a, b, z + 1, .16, 3.1, 8)
    for i, (x, y, c, l) in enumerate(((-90, -2.6, '#2f8a5b', 9), (-30, 2.6, '#c13b30', 5), (40, -2.6, '#e9e4d6', 4.4), (110, 2.6, '#2b62a8', 10), (170, -2.6, '#d8a02c', 6))):
        k.box(('paint', c), x, y, z + 1.1, l, 2.2, 1.6 if l < 7 else 2.4, bottom=True)
        k.box('glass', x, y, z + 1.95 if l < 7 else z + 2.2, l * .94, 2.24, .6)
        for a in (-.32, .32):
            for b in (-1, 1):
                k.box('dark', x + a * l, y + b * .95, z + .66, .8, .3, .75)


@site
def bagerhat(k):
    """Shat Gombuj (Sixty Dome) Mosque, 15th century: 77 low domes in 11 rows of 7."""
    B, D = ('redbrick', '#ffd8c6'), ('oldbrick', '#ffc6ac')
    k.grid = 2.4
    L, W, H = 48.5, 32.5, 6.6
    k.box('brick', 0, 0, 0, L + 4, W + 4, .45)
    with k.at(0, 0, .45):
        F = [dict(u=(i - 5) * 4.3, w=2.9 if i == 5 else 1.75, h=4.2 if i == 5 else 3.0, kind='point', trim='brick') for i in range(11)]
        S = [dict(u=(i - 3) * 4.4, w=2.2 if i == 3 else 1.7, h=3.4 if i == 3 else 2.9, kind='point', trim='brick') for i in range(7)]

        def tf(u):                           # small gable over the middle door, then a slow droop
            return .55 * (1 - abs(2 * u / L)) + max(0, .75 - abs(u) * .24) - .4
        k.shell(B, 0, 0, 0, L, W, H, 1.9, [F, S, (), S], top=(tf, lambda u: -.4 + .25 * (1 - abs(2 * u / W))))
        k.box('brick', 0, 0, H - 1.1, L - .6, W - .6, .35)
        for i in range(5):
            u0, u1 = -L / 2, L / 2
        pts = [(u, -W / 2) for u in (-L / 2, -L / 4, -3, 0, 3, L / 4, L / 2)]
        for dz in (-.35, -.75, -1.6):
            k.sweep('brick', [(p[0], p[1]) for p in pts], H + dz, k.STRING, closed=False, s=1.2, curve=lambda x, y: tf(x))
        for y0, y1, x in ((-W / 2, W / 2, L / 2), (W / 2, -W / 2, -L / 2)):
            k.sweep('brick', [(x, y0), (x, y1)], H - .8, k.STRING, closed=False, s=1.2)
        for i in range(11):
            panels(k, 'terra', ((i - 5) * 4.3 - .9, -W / 2), ((i - 5) * 4.3 + .9, -W / 2), 3.55 if i != 5 else 4.6, 1, 1, 1.6, .85, 1, 1, inner='terra')
        for i in range(11):
            for j in range(7):
                x, y = (i - 5) * 4.05, (j - 3) * 4.05
                if i == 5:                   # hut-shaped vaults down the middle
                    k.chala(D, x, y, H - .55, 3.4, 3.2, 1.35, 'char', .25, .1, .5, 10)
                else:
                    k.dome(D, x, y, H - .85, 1.72, 'hemi', 20, finial=None)
        for sx in (-1, 1):
            for sy in (-1, 1):
                x, y = sx * L / 2, sy * W / 2
                h = H + 2.6 if sy < 0 else H + 1
                k.cyl(B, x, y, 0, 1.95, h, 28, 1.6)
                for z in (.4, 2.8, 5.0, h - .3):
                    k.lathe('brick', [(1.55, 0), (2.0 - .035 * z, .06), (2.0 - .035 * z, .26), (1.5, .32)], x, y, z, 28)
                k.dome(D, x, y, h, 1.6, 'hemi', 24, finial=None)
                if sy < 0:
                    for a in (0, 90, 180, 270):
                        with k.at(x, y, h - 2.3, a):
                            k.fill('dark', arch(.8, 1.5, 'point')[::-1], [], lambda u, v: (u, -1.72, v))
    k.box(('paving', '#ffb9a4'), 0, -W / 2 - 16, 0, 5, 28, .12)


def spire_shrine(k, S, H, wall, roof='oldbrick', trim='terra', spire=1.0, door=1.1, plinth=.6, terra=True, kind='char'):
    """Small square Shiva shrine: carved front, hut roof or spire."""
    k.box('oldbrick', 0, 0, 0, S + 1.2, S + 1.2, plinth)
    with k.at(0, 0, plinth):
        t = curve_top(S, .3 * S / 4)
        d = [dict(u=0, w=door, h=door * 2.1, kind='cusp', trim=trim)]
        k.shell(wall, 0, 0, 0, S, S, H, .8, [d, (), (), ()], top=(t, t))
        k.cornice(trim, 0, 0, S, S, H - .3, s=.5, curve=rect_curve(S, S, .3 * S / 4))
        for sx in (-1, 1):
            for sy in (-1, 1):
                k.cyl(trim, sx * S / 2, sy * S / 2, 0, .22, H - .2, 8, smooth=False)
        if terra:
            for s in (-1, 1):
                panels(k, trim, (s * S * .34 - .3, -S / 2), (s * S * .34 + .3, -S / 2), .3, 1, max(2, int((H - 1) / .75)), .55, .65, 1, .75, inner='terra')
        if kind == 'char':
            k.chala(roof, 0, 0, H + .02, S, S, S * .55 * spire, 'char', .3 * S / 4, .2, .2, 14)
            k.finial('gold', 0, 0, H + S * .55 * spire, .32)
        else:
            k.sikhara(roof, 0, 0, H - .3, S * .56, S * 1.3 * spire, 14, 'curve', 'gold', 8)


@site
def jashore(k):
    """Eleven Shiva Temples, Abhaynagar: a court of ribbed shrines facing the main temple."""
    B = ('redbrick', '#ffc9b4')
    k.box('brick', 0, 0, 0, 38, 36, .25)
    with k.at(0, 12.5, .25):                 # main temple with its great curved roof
        S, H = 8.4, 5.4
        k.box('oldbrick', 0, 0, 0, S + 3, S + 3, .9)
        k.stairs('oldbrick', 0, -S / 2 - 1.5, 0, 3, .9, 1.5)
        with k.at(0, 0, .9):
            t = curve_top(S, 1.1)
            F = [dict(u=u, w=1.3, h=2.6, kind='cusp', trim='terra') for u in (-2, 0, 2)]
            k.shell(B, 0, 0, 0, S, S, H, 1, [F, F, (), F], top=(t, t))
            for dz in (-.3, -.75, -1.2):
                k.cornice('terra', 0, 0, S, S, H + dz, s=.45, curve=rect_curve(S, S, 1.1))
            panels(k, 'terra', (-S / 2, -S / 2), (S / 2, -S / 2), 3.1, 8, 1, .85, .7, S / 8.4, 1, inner='terra')
            for sx in (-1, 1):
                for sy in (-1, 1):
                    k.cyl('terra', sx * S / 2, sy * S / 2, 0, .35, H - 1, 8, smooth=False)
            k.chala(('oldbrick', '#ffc2a8'), 0, 0, H + .05, S, S, 4.2, 'char', 1.1, .35, .3, 20)
            k.finial('gold', 0, 0, H + 4.2, .5)
    for i in range(4):
        for s in (-1, 1):
            with k.at(s * 14.5, -12.5 + 6.6 * i, .25, s * 90 if False else (90 if s < 0 else -90)):
                spire_shrine(k, 3.9, 3.5, B, spire=1.02, kind='sik' if (i + (s > 0)) % 2 else 'char')
    for s in (-1, 1):
        with k.at(s * 5.4, -14.5, .25, 180):
            spire_shrine(k, 3.9, 3.5, B, spire=1.02, kind='sik')


def ratna(k, S, H, wall, trim, doors=3, spires=(('c', 2.0, 5.2),), plinth=1.0, rise=.8, upper=None, roof=None, fin='gold', verandah=True, plw=3, rows=5, arch_w=1.5, arch_h=2.9):
    """Bengal ratna temple: arcaded square hall, curved cornice and one or more spires."""
    k.box('oldbrick', 0, 0, 0, S + plw, S + plw, plinth)
    k.sweep(trim, k.ring(0, 0, S + plw, S + plw), plinth - .25, k.STRING)
    k.stairs('oldbrick', 0, -(S + plw) / 2, 0, 3, plinth, plinth * 1.6)
    with k.at(0, 0, plinth):
        F = [dict(u=(i - (doors - 1) / 2) * (arch_w + .75), w=arch_w, h=arch_h, kind='cusp', trim=trim, fill='void') for i in range(doors)]
        t = curve_top(S, rise)
        k.shell(wall, 0, 0, 0, S, S, H, 1, [F, F, F, F], top=(t, t))
        k.fill('oldbrick', [(-S / 2, -S / 2), (S / 2, -S / 2), (S / 2, S / 2), (-S / 2, S / 2)], [], lambda x, y: (x, y, H - .1 - rise * .5 * ((2 * x / S) ** 2 + (2 * y / S) ** 2)))
        for dz, s in ((-.15, .75), (-.65, .45), (-1.05, .4)):
            k.cornice(trim, 0, 0, S, S, H + dz, s=s, curve=rect_curve(S, S, rise))
        sp = (doors - 1) / 2 * (arch_w + .75) + arch_w / 2 + .45
        for a in range(4):
            with k.at(0, 0, 0, a * 90):
                for s in (-1, 1):
                    w = S / 2 - sp
                    panels(k, trim, (s * (sp + w / 2) - .1, -S / 2), (s * (sp + w / 2) + .1, -S / 2), .5, max(1, int(w / .95)), rows, .82, .82, .95, .95, inner='terra')
                panels(k, trim, (-1, -S / 2), (1, -S / 2), arch_h + .55, int(2 * sp / .95), 1, .82, .75, .95, 1, inner='terra')
                for i in range(doors + 1):   # stout moulded arcade columns
                    u = (i - doors / 2) * (arch_w + .75)
                    k.lathe(trim, [(.36, 0), (.38, .2), (.3, .3), (.33, .5), (.3, .7), (.36, .85), (.3, 1.0), (.3, 1.5), (.36, 1.6), (.36, 1.8)], u, -S / 2 - .02, 0, 8, False)
        for sx in (-1, 1):
            for sy in (-1, 1):
                k.cyl(trim, sx * S / 2, sy * S / 2, 0, .32, H - rise, 8, smooth=False)
        if upper:
            upper(k, H)
        for at, s, h in spires:
            for x, y in ([(0, 0)] if at == 'c' else [(a * at, b * at) for a in (-1, 1) for b in (-1, 1)]):
                z = H - .3 if at == 'c' else H - rise * .75
                bh = s * 1.15
                k.shell(wall, x, y, z, s * 1.7, s * 1.7, bh, .3, [[dict(u=0, w=s * .7, h=bh * .75, kind='cusp', trim=trim, tw=.1)]] * 4)
                k.cornice(trim, x, y, s * 1.7, s * 1.7, z + bh - .2, s=.45)
                k.sikhara(roof or wall, x, y, z + bh, s * .98, h, 9, 'curve', fin)


@site
def jhenaidah(k):
    """Naldanga temple, founded 1656: a carved single-spired shrine with side chapels."""
    ratna(k, 9, 5.2, ('terra', '#ffd6c4'), ('terra', '#ffe9dd'), spires=(('c', 2.1, 5.6),))
    for s in (-1, 1):
        with k.at(s * 11.5, 2):
            spire_shrine(k, 4, 3.6, ('redbrick', '#ffcbb6'), kind='char')


@site
def magura(k):
    """Raja Sitaram Ray's palace-fort, Muhammadpur: what stands of his brick capital."""
    ruin_house(k, 30, 11, 9, ('oldbrick', '#ffd0ba'), ('terra', '#e8b49b'), seed=21, cols=0)
    with k.at(23, -1):                       # stepped dol-mancha
        for i, (s, h) in enumerate(((9, 2.6), (6.4, 2.4), (4, 2.3))):
            z = sum(q for _, q in ((9, 2.6), (6.4, 2.4), (4, 2.3))[:i])
            k.shell('oldbrick', 0, 0, z, s, s, h, .6, [k.row(3 if i < 2 else 1, s, .95, 1.6, kind='cusp', trim='terra')] * 4, roof='oldbrick')
            k.cornice('terra', 0, 0, s, s, z + h - .35, s=.6)
        k.sikhara('oldbrick', 0, 0, 7.2, 1.7, 3.4, 8)


@site
def narail(k):
    """Narail zamindar house: faded yellow walls, crested parapet, empty windows."""
    Y, T = ('aged', '#ecd18a'), ('plaster', '#e9dcb8')
    k.box('oldbrick', 0, 0, 0, 34, 15, .8)
    with k.at(0, 0, .8):
        facade(k, 32, 2, Y, T, bays=11, W=12.5, h=4.9, kinds=('round', 'flat'), fill='void', ow=1.4, oh=2.9, sill=(0, .3))
        portico(k, 0, -6.25, 0, 11, 3.4, 9.1, 6, T, T, 'corinth', .36, 2.4, face=Y)
        for s in (-1, 1):
            k.pediment(T, s * 11.5, -6, 10, 5, 1.6, .7, Y)
        k.stairs(T, 0, -9.8, -.8, 8, .8, 1.6)


@site
def kushtia(k):
    """Shilaidaha Kuthibari, Tagore's house: white walls, red shutters, timber balcony, roof pavilion."""
    W, T, R = ('plaster', '#fbf8f0'), ('plaster', '#ffffff'), ('wood', '#b0502c')
    c = '#a8431f'
    k.box(('plaster', '#d9d2c2'), 0, 0, 0, 25, 19, .6)
    with k.at(0, 0, .6):
        A = k.row(5, 17, 1.2, 2.5, sill=.4, kind='seg', fill='shutter', col=c, trim=T)
        S = k.row(4, 14, 1.2, 2.5, sill=.4, kind='seg', fill='shutter', col=c, trim=T)
        k.shell(W, 0, 0, 0, 17, 14, 4.2, .6, [A, S, A, S])
        k.cornice(T, 0, 0, 17, 14, 3.8, s=.7)
        B = [o | dict(h=2.8, sill=.05) for o in A]
        k.shell(W, 0, 0, 4.2, 17, 14, 4.2, .6, [B, S, A, S], roof=W)
        k.cornice(T, 0, 0, 17, 14, 7.9, s=1.1)
        k.parapet(T, 0, 0, 17, 14, 8.45, h=.85, step=.3)
        # arcaded carriage porch on one side, single-storey verandah terrace round the rest
        P = [dict(u=u, w=2.4, h=3.1, kind='round', fill=None, trim=T) for u in (-3.2, 0, 3.2)]
        k.shell(W, -10.6, -1.5, 0, 4.2, 10, 4.2, .5, [[P[1]], (), [P[1]], P], back=True)
        k.box(W, -10.6, -1.5, 4.0, 4.2, 10, .25, bottom=True)
        k.balustrade(T, (-12.6, 3.4), (-12.6, -6.4), 4.25, .85)
        k.balustrade(T, (-12.6, -6.4), (-8.6, -6.4), 4.25, .85)
        # timber balcony with tin awning on the front
        k.box(R, 1.2, -8.1, 4.0, 11.5, 2.4, .22, bottom=True)
        for i in range(6):
            x = -4.4 + 11.2 * i / 5
            k.box(R, x, -9.15, 4.2, .14, .14, 2.9)
            k.beam(R, (x, -7, 2.9), (x, -9.1, 4.0), .14)
        k.balustrade(T, (-4.5, -9.15), (6.9, -9.15), 4.2, .9, .3)
        k.add(('tin', '#a59b8d'), [(-5, -9.9, 6.9), (7.4, -9.9, 6.9), (7.4, -7, 7.8), (-5, -7, 7.8)], [(0, 1, 2, 3), (3, 2, 1, 0)])
        k.dentils(R, (-5, -9.8), (7.4, -9.8), 6.68, .1, .22, .06, .25)
        # roof room and its pyramid pavilion
        k.shell(W, -1.5, 1.5, 8.4, 7, 6, 3, .4, [k.row(3, 7, 1, 2, kind='seg', fill='shutter', col=c, trim=T)] * 4, roof=W)
        k.cornice(T, -1.5, 1.5, 7, 6, 11, s=.7)
        for x in (-3.4, .4):
            for y in (-.3, 3.3):
                k.cyl(T, x, y, 11.4, .13, 1.5, 8)
        k.hip(('tile', '#d9c9be'), -1.5, 1.5, 12.9, 3.8, 3.6, 2.7, .5, 0)
        k.finial('gold', -1.5, 1.5, 15.5, .36)
        k.stairs(T, 3, -7, -.6, 3, .6, 1.2)
        for i in range(26):                  # spiral stair
            a = i * .42
            with k.at(-7.2, -8.6, .3 + i * .16, math.degrees(a)):
                k.box('steel', .55, 0, 0, 1.1, .3, .05, bottom=True)
                k.cyl('steel', 1.05, 0, 0, .025, .9, 5, cap=False)
        k.cyl('steel', -7.2, -8.6, 0, .09, 5.4, 8)
    r = k.ring(2, -1, 34, 28)
    for i in range(4):
        k.balustrade(T, r[i], (r[(i + 1) % 4]) if i else (-3, r[0][1]), 0, 1.1, .45, 3.4)
    k.balustrade(T, (3, r[0][1]), r[1], 0, 1.1, .45, 3.4)


@site
def chuadanga(k):
    """Gholdari Shahi Mosque: the old brick mosque of Alamdanga."""
    B, T = ('oldbrick', '#ffdccb'), ('brick')
    mosque3(k, 14, 6.4, 4.9, B, T, ('aged', '#c99a7e'), (1.9, 2.2, 1.9), 'hemi', fin=T, tdome=('aged', '#c99a7e'), arch_kind='point', turret=.6, tH=6.2, court=3, inner=None, drum=.5)


@site
def meherpur(k):
    """Mujibnagar Memorial: 23 triangular walls fan out and climb, one for each year from 1948 to 1971."""
    C, R = ('concrete', '#e6e1d6'), ('redbrick', '#ffb39c')
    k.cyl(R, 0, 0, 0, 34, .8, 72, smooth=False)
    k.cyl(('paving', '#ff9c86'), 0, 0, .8, 20, .7, 64, smooth=False)
    k.cyl(('paving', '#ffb9a6'), 0, 0, 1.5, 11, .6, 48, smooth=False)
    k.cyl(('paint', '#c8372c'), 0, -1, 2.1, 5.2, .1, 48)
    n = 23
    for i in range(n):
        a = math.radians(-10 + 200 * i / (n - 1))
        ln = 6.1 + .32 * i * 1.15
        h = 2.9 + .25 * i * 1.25
        r0 = 12.5
        c, s = cos(a), sin(a)
        t = .42
        P = [(r0, 1.5), (r0 + ln, .8), (r0 + ln * .98, 1.5 + h)]
        V = [(r * c - e * t * s, r * s + e * t * c, z) for e in (-1, 1) for r, z in P]
        k.add(C, V, [(0, 1, 2), (5, 4, 3), (1, 4, 5, 2), (0, 2, 5, 3), (0, 3, 4, 1)])
    for i in range(3):
        k.lathe(R, [(34.6 + i * 1.1, 0), (34.6 + i * 1.1, .6 - i * .2), (33.6 + i, .6 - i * .2)], seg=72, smooth=False)
    k.flag(0, 6, 2.1, 13, 2.6)
    for i in range(30):                      # pebble-like studs of the platform rim
        a = tau * i / 30
        k.dome(C, 30 * cos(a), 30 * sin(a), .75, .55, 'low', 12, finial=None)


@site
def satkhira(k):
    """Tetulia Jami Mosque, 1858-59: six domes and twenty minarets beside a tank."""
    Y, T, D = ('plaster', '#e3b04f'), ('plaster', '#f3dca0'), ('aged', '#8c6a4c')
    k.box('paving', 0, -2, 0, 26, 25, 1)
    with k.at(0, 0, 1):
        L, W, H = 17.5, 13.5, 5.6
        F = [dict(u=(i - 3) * 2.35, w=1.6, h=3.0, kind='cusp', trim=T) for i in range(7)]
        k.shell(Y, 0, 0, 0, L, W, H, .9, [F, F[1:6], (), F[1:6]], roof=Y)
        k.cornice(T, 0, 0, L, W, H - .5)
        k.crown(T, 0, 0, L, W, H + .1, w=.6, h=.6)
        for i in range(8):
            u = (i - 3.5) * 2.35
            k.box(T, u, -W / 2 - .08, 0, .35, .2, H - .5)
        for i in range(3):
            for j in range(2):
                x, y = (i - 1) * 5.4, (j - .5) * 5.8
                k.cyl(Y, x, y, H - .1, 2.3, .8, 8, smooth=False)
                k.lathe(T, [(2.25, 0), (2.45, .08), (2.2, .25)], x, y, H + .6, 28)
                k.dome(D, x, y, H + .8, 2.2, 'point', 32, 16, .05, 'gold', lotus=T)

        def mina(x, y, h, r):
            k.turret(Y, x, y, 0, h, r, D, 8, 7, 'onion', 'gold', T, 8)
        for sx in (-1, 1):
            for sy in (-1, 1):
                mina(sx * L / 2, sy * W / 2, 12.5, .72)
                mina(sx * L / 2, sy * W / 6, 8, .36)
        for i in range(1, 7):
            mina((i - 3.5) * 2.35, -W / 2, 7.4 if i not in (3, 4) else 9, .3)
            mina((i - 3.5) * 2.35, W / 2, 7.4, .3)
    k.stairs('paving', 0, -14.5, 0, 9, 1, 2.6)
    for s in (-1, 1):
        k.balustrade(T, (min(s * 5, s * 13), -14.3), (max(s * 5, s * 13), -14.3), 1, .8)


# ------------------------------------------------------------------ Rajshahi division

@site
def rajshahi(k):
    """Puthia Rajbari, 1895: a long Indo-Saracenic front with porticos at the middle and both ends."""
    W, T = ('plaster', '#efe3c8'), ('plaster', '#fff9ea')
    k.box('brick', 0, 0, 0, 66, 17, .9)
    with k.at(0, 0, .9):
        facade(k, 64, 2, W, T, bays=21, W=14, h=5, kinds=('round', 'flat'), ow=1.3, oh=3, wcol='#4a6a5a')
        for x, w, n in ((0, 15, 8), (-25.5, 10, 6), (25.5, 10, 6)):
            with k.at(x, -7):
                k.shell(W, 0, -2.2, 0, w, 4.4, 5, .8, [k.row(3 if n == 8 else 2, w, 2.4, 4, kind='round', fill='void', trim=T), k.row(1, 4.4, 2.2, 4, trim=T), (), k.row(1, 4.4, 2.2, 4, trim=T)], roof=T)
                k.cornice(T, 0, -2.2, w, 4.4, 4.5, s=.9)
                for i in range(n):
                    k.column(T, -w / 2 + .5 + (w - 1) * i / (n - 1), -3.9, 5, 4.4, .27, 'corinth')
                k.balustrade(T, (-w / 2 + .4, -4.2), (w / 2 - .4, -4.2), 5, .85)
                k.box(T, 0, -2.2, 9.4, w, 4.4, .7, bottom=True)
                k.cornice(T, 0, -2.2, w, 4.4, 9.8)
                k.pediment(T, 0, -2.4, 10.4, w * .8, 2.2, 3.6, W)
                k.stairs(T, 0, -4.6, -.9, w * .6, .9, 1.8)


@site
def naogaon(k):
    """Somapura Mahavihara, Paharpur, about 800 CE: a cross-shaped brick mountain in terraces."""
    B, G = ('oldbrick', '#ffd9c8'), ('brick', '#b7c27a')
    k.grid = 3.4

    def plan(R, w, n, st):
        """Cross with n re-entrant steps in every corner."""
        q = [(w, -R)]
        for i in range(n):
            q += [(w + st * i, -R + (R - w - st * n) * (i + 1) / n), (w + st * (i + 1), -R + (R - w - st * n) * (i + 1) / n)]
        q = [(w, -R)]
        x, y = w, -R
        dy = (R - w) / (n + 1)
        for i in range(n):
            y += dy
            q.append((x, y))
            x += dy
            q.append((x, y))
        y += dy
        q.append((x, -w)) if abs(y + w) < 1e-6 else q.append((x, y))
        q.append((R, -w))
        out = []
        for a in range(4):
            c, s = [(1, 0), (0, 1), (-1, 0), (0, -1)][a]
            out += [(px * c - py * s, px * s + py * c) for px, py in q]
        res = []
        for p in out:
            if not res or math.dist(p, res[-1]) > .05:
                res.append(p)
        return res

    def tier(R, w, n, z, h, m=B):
        p = plan(R, w, n, 0)
        k.prism(m, p, z, h)
        k.sweep('terra', p, z + h - .55, k.STRING, s=2.2)
        k.sweep('terra', p, z + h * .45, k.STRING, s=1.5)
        k.sweep('brick', p, z, k.PLINTH, s=1.1)
        for i in range(len(p)):              # band of terracotta plaques
            a, b = p[i], p[(i + 1) % len(p)]
            if math.dist(a, b) > 1.5:
                d = (Vector(b) - Vector(a)).normalized()
                nn = Vector((d.y, -d.x)) * .06
                k.quadgrid('terra', (a[0] + nn.x, a[1] + nn.y, z + h * .58), (b[0] - a[0], b[1] - a[1], 0), (0, 0, h * .24))
    k.prism(('paving', '#ffb9a0'), plan(56, 15, 3, 0), -.05, .25)
    tier(50, 11, 3, 0, 3.6)
    tier(39, 9.5, 3, 3.6, 4.2)
    tier(27, 8, 2, 7.8, 4.4)
    k.box(B, 0, 0, 12.2, 17, 17, 4.6)
    k.box(B, 0, 0, 16.8, 13.5, 13.5, 3, .62)
    k.box(G, 0, 0, 19.6, 8, 8, 1.3, .3)
    for i in range(5):
        k.box(B, 0, 0, 12.2 + i * .9, 18.4 - i * .5, 18.4 - i * .5, .4)
    k.stairs(B, 0, -46, 0, 6, 3.6, 13, 20, cheek='brick')
    k.stairs(B, 0, -34, 3.6, 5, 4.2, 9, 20, cheek='brick')
    k.stairs(B, 0, -22, 7.8, 4.4, 4.4, 8, 20)
    for i in range(16):                      # low cell walls of the great quadrangle
        for s in (-1, 1):
            k.box('oldbrick', s * 86, -60 + i * 8, 0, 7, 1, 1.0)
    for s in (-1, 1):
        k.box('oldbrick', s * 90, 0, 0, 2.2, 130, 1.5)
        k.box('oldbrick', s * 82, 0, 0, 1, 124, .8)
        k.box('oldbrick', 0, s * 66, 0, 182, 2.2, 1.5)
        k.box('oldbrick', 0, s * 58, 0, 164, 1, .8)
        for i in range(21):
            k.box('oldbrick', -80 + i * 8, s * 62, 0, 1, 7, 1.0)


@site
def natore(k):
    """Uttara Ganabhaban (Dighapatia palace) gatehouse: red and white, with its great clock."""
    R, T, Y = ('plaster', '#c4483f'), ('plaster', '#fffaf0'), ('paint', '#ecc85c')
    k.box(('paving'), 0, 0, 0, 40, 14, .3)
    with k.at(0, 0, .3):
        with k.at(0, 0):
            k.wall(R, (-9, -4), (9, -4), 0, 7.6, 8, [dict(u=0, w=5.4, h=6.2, kind='point', fill=None, trim=T, tw=.5, td=.25)] + [dict(u=u, w=1.7, h=3.4, sill=.9, kind='flat', fill='glass', col='#5a88a8', frame='paint', trim=T, mull=3, depth=.45) for u in (-6.4, 6.4)], back=True)
            for s in (-1, 1):
                k.wall(R, (s * 9, -4 * s), (s * 9, 4 * s), 0, 7.6, .6, k.row(2, 8, 1.4, 2.8, sill=1, kind='round', fill='glass', col='#5a88a8', frame='paint', trim=T))
            k.box(R, 0, 0, 7.3, 18, 8, .3)
            k.cornice(T, 0, 0, 18, 8, 7.1, s=1.1)
            for x in (-9, -3.9, 3.9, 9):
                k.box(T, x, -4.15, 0, .9, .6, 7.2)
                k.pediment(T, x, -4.2, 6.3, 1.2, 1.1, .7, R)
            for s in (-1, 1):                # arched yellow hood over the side windows
                k.band(Y, [(s * 6.4 + 1.25 * cos(pi - t * pi / 12), 4.6 + 1.1 * sin(t * pi / 12)) for t in range(13)], lambda d: (lambda u, v: (u, -4 - d, v)), .45, .2)
        with k.at(0, 0, 7.7):                # second stage
            k.shell(R, 0, 0, 0, 15, 6.6, 3.6, .5, [[dict(u=u, w=1.5, h=2.4, sill=.4, kind='point', fill='glass', col='#5a88a8', frame='paint', trim=Y, tw=.3) for u in (-6, 6)] + [dict(u=u, w=1.3, h=1.7, sill=.3, kind='round', fill='glass', col='#5a88a8', frame='paint', trim=T) for u in (-2.2, 0, 2.2)]], roof=R)
            k.balustrade(T, (-4, -3.7), (4, -3.7), 0, .8, .3)
            k.cornice(T, 0, 0, 15, 6.6, 3.2, s=.9)
            for s in (-1, 1):
                k.turret(R, s * 7.5, -3.3, 0, 4.6, .45, T, 8, 3, 'point', 'gold', T)
                k.crown(T, s * 5.8, 0, 3.4, 6.6, 3.8, w=.55, h=.55)
            with k.at(0, 0, 3.7):            # clock stage
                k.shell(R, 0, 0, 0, 8.6, 5.4, 4, .5, roof=R)
                k.cornice(T, 0, 0, 8.6, 5.4, 3.5)
                clock(k, 0, -2.78, 1.95, 1.35)
                for s in (-1, 1):
                    disc(k, s * 2.7, -2.75, 1.95, 1.05, Y, T)
                for x in (-4.3, 4.3):
                    k.finial(Y, x, -2.7, 4.1, .55)
                with k.at(0, 0, 4.1):
                    k.box(T, 0, 0, 0, 5.4, 3.6, 1.1)
                    k.hip('tile', 0, 0, 1.1, 5.4, 3.6, 1.7, .4)
                    k.box(('steel', '#8a4a9a'), 0, 0, 2.75, 1.7, .1, .06)
                    for i in range(9):
                        k.beam(('steel', '#7a3f88'), (-.8 + i * .2, 0, 2.7), (-.8 + i * .2, 0, 3.7), .05)
                    k.cyl('steel', 0, 0, 2.7, .05, 5, 6)
        for s in (-1, 1):                    # flanking arcaded walls
            a, b = sorted((s * 9.2, s * 19.5))
            k.wall(R, (a, -2), (b, -2), 0, 4.6, 3.4, [dict(u=u, w=2, h=3, sill=.6, kind='point', trim=Y, tw=.35, depth=.5) for u in (-2.5, 2.5)], back=True)
            k.box(R, (a + b) / 2, -.3, 4.3, b - a, 3.4, .3)
            k.sweep(T, [(a, -2), (b, -2)], 4.2, k.CORNICE, closed=False)
            k.balustrade(Y, (a, -1.9), (b, -1.9), 4.75, .9, .4)
            for u in (a, b):
                k.box(T, u, -2.1, 0, .7, .5, 4.4)


def disc(k, x, y, z, r, mat, rim, axis='y'):
    """Round plaque facing -Y."""
    n = 32
    pts = [(x + r * cos(tau * i / n), y - .08, z + r * sin(tau * i / n)) for i in range(n)]
    k.add(mat, pts, [tuple(range(n))])
    H = [(r * cos(-tau * i / n), r * sin(-tau * i / n)) for i in range(n)]
    k.band(rim, H, lambda d: (lambda u, v: (x + u, y - .05 - d, z + v)), r * .16, .1, True)


def clock(k, x, y, z, r, face=('paint', '#f6f1e2')):
    disc(k, x, y, z, r, face, ('paint', '#2a2320'))
    ink = ('paint', '#1c1714')
    for i in range(12):
        a = tau * i / 12
        k.beam(ink, (x + r * .74 * sin(a), y - .1, z + r * .74 * cos(a)), (x + r * .92 * sin(a), y - .1, z + r * .92 * cos(a)), r * (.09 if i % 3 == 0 else .05), .03)
    for a, l, w in ((-55, .5, .085), (60, .78, .06)):
        a = math.radians(a)
        k.beam(ink, (x - r * .1 * sin(a), y - .13, z - r * .1 * cos(a)), (x + r * l * sin(a), y - .13, z + r * l * cos(a)), r * w, .03)


@site
def chapainawabganj(k):
    """Choto Sona Mosque, 1493-1519: brick faced in dark stone, 15 domes, a curved cornice."""
    G, T, D = ('stone', '#cfc8bd'), ('stone', '#e2dace'), ('aged', '#a8927f')
    L, W, H = 25, 15.9, 6.3
    k.grid = 1.9
    k.box(('stone', '#d6c9b6'), 0, 0, 0, 40, 30, .25)
    with k.at(0, 0, .25):
        F = [dict(u=(i - 2) * 4.55, w=1.75 if i != 2 else 2.1, h=3.6 if i != 2 else 4.0, kind='cusp', trim=T) for i in range(5)]
        S = [dict(u=(i - 1) * 4.6, w=1.5, h=3.3, kind='cusp', trim=T) for i in range(3)]
        t, t2 = curve_top(L, 1.0), curve_top(W, .55)
        k.shell(G, 0, 0, 0, L, W, H, 1.9, [F, S, (), S], top=(t, t2))
        k.box(D, 0, 0, H - 1.6, L - .4, W - .4, .4)
        cv = lambda x, y: t(x) if abs(abs(y) - W / 2) < .01 else t2(y) - .45 * 0 - (1.0 - .55) * 1 + .45
        for y, sgn in ((-W / 2, 1), (W / 2, -1)):
            for dz in (-.35, -.8):
                k.sweep(T, [(-sgn * L / 2, y), (0, y), (sgn * L / 2, y)], H + dz, k.STRING, closed=False, s=1.5, curve=lambda x, y: t(x))
        for x, sgn in ((L / 2, 1), (-L / 2, -1)):
            for dz in (-.35, -.8):
                k.sweep(T, [(x, -sgn * W / 2), (x, 0), (x, sgn * W / 2)], H + dz, k.STRING, closed=False, s=1.5, curve=lambda x, y: t2(y))
        for z in (4.3,):
            k.cornice(T, 0, 0, L, W, z, prof=k.STRING, s=1.1)
        for i in range(6):                   # framed stone panels between the doors
            u = (i - 2.5) * 4.55
            if abs(u) < L / 2 - 1:
                panels(k, T, (u - .5, -W / 2), (u + .5, -W / 2), .6, 1, 3, 1.1, 1.05, 1, 1.22)
                panels(k, T, (u - .5, -W / 2), (u + .5, -W / 2), 4.55, 1, 1, 1.1, .8, 1, 1)
        for sx in (-1, 1):
            for sy in (-1, 1):
                x, y = sx * L / 2, sy * W / 2
                k.cyl(G, x, y, 0, 1.25, H - .5, 8, smooth=False, rot=22.5)
                for z in (.3, .8, 1.3, 2.6, 3.1, 4.3, 4.8, 5.7):
                    k.lathe(T, [(1.2, -.12), (1.38, -.08), (1.38, .1), (1.2, .14)], x, y, z, 8, False, rot=22.5)
        for i in range(5):
            for j in range(3):
                x, y = (i - 2) * 4.55, (j - 1) * 4.55
                if i == 2:                   # hut-shaped vaults in the middle bay
                    k.chala(D, x, y, H - .55, 4.1, 3.6, 1.75, 'char', .35, .15, .6, 12)
                else:
                    k.dome(D, x, y, H - 1.15, 2.05, 'hemi', 28, finial=None)


@site
def bogura(k):
    """Gokul Medh, Mahasthan: 172 blind cells stepped up into a shrine mound."""
    B, G = ('oldbrick', '#ffd8c2'), ('brick', '#aebb72')
    k.grid = 3
    rings = ((27, 22, 1.6), (22.5, 18, 3.6), (18, 14, 5.8), (13.5, 10, 8))
    k.prism(('brick', '#93a05c'), [(29 * cos(tau * i / 24), 25 * sin(tau * i / 24)) for i in range(24)], 0, .5)
    for lv, (a, b, z) in enumerate(rings):   # terraces of open cells
        for sgn in (-1, 1):
            k.box(B, 0, sgn * b, 0, 2 * a * .82, .9, z)
            k.box(B, sgn * a, 0, 0, .9, 2 * b * .78, z)
            nx = int(2 * a * .82 / 3.1)
            for i in range(nx + 1):
                x = -a * .82 + 2 * a * .82 * i / nx
                k.box(B, x, sgn * (b - 2), 0, .7, 3.6, z - .05)
            ny = int(2 * b * .78 / 3.1)
            for i in range(ny + 1):
                y = -b * .78 + 2 * b * .78 * i / ny
                k.box(B, sgn * (a - 2), y, 0, 3.6, .7, z - .05)
        k.box(('mud' if False else 'brick', '#b8a884'), 0, 0, 0, 2 * (a - 1), 2 * (b - 1) * .98, max(.6, z - 1.3))
    k.prism(B, [(9.5 * cos(tau * (i + .5) / 24), 8.4 * sin(tau * (i + .5) / 24)) for i in range(24)], 0, 10.4)
    k.prism(B, [(8.2 * cos(tau * (i + .5) / 24), 7.2 * sin(tau * (i + .5) / 24)) for i in range(24)], 10.4, 1.5)
    k.shell(B, 0, 0, 11.9, 8, 8, 1.6, .9, [[dict(u=0, w=1.7, h=1.5, kind='flat', fill=None)]], back=True)
    k.cyl('dark', 0, 0, 11.93, 1.1, .02, 24)
    k.stairs(B, 0, -8, 0, 4.2, 10.4, 20, 40, cheek=B)


@site
def joypurhat(k):
    """Baro Shibalaya, Bel Amla: twelve Shiva shrines round one small court."""
    P, T = ('plaster', '#d98b62'), ('plaster', '#f7e4c8')
    k.box('paving', 0, 0, 0, 30, 30, .5)
    with k.at(0, 0, .5):
        spots = [(-10.5 + 5.25 * i, 10.8, 0) for i in range(5)] + [(-10.8, 5 - 5 * i, 90) for i in range(3)] + [(10.8, 5 - 5 * i, -90) for i in range(3)] + [(0, 1, 0)]
        for x, y, r in spots:
            with k.at(x, y, 0, r):
                S, H = 3.9, 4
                k.box('brick', 0, 0, 0, S + .8, S + .8, .5)
                with k.at(0, 0, .5):
                    k.shell(P, 0, 0, 0, S, S, H, .6, [[dict(u=0, w=1.05, h=2.3, kind='cusp', trim=T)]] * 1, roof=P)
                    k.cornice(T, 0, 0, S, S, H - .35, s=.75)
                    for sx in (-1, 1):
                        k.cyl(T, sx * S / 2, -S / 2, 0, .2, H - .3, 8, smooth=False)
                        k.turret(P, sx * S * .42, -S * .42, H, 1.0, .22, T, 8, 2)
                        k.turret(P, sx * S * .42, S * .42, H, 1.0, .22, T, 8, 2)
                        panels(k, T, (sx * 1.3 - .3, -S / 2), (sx * 1.3 + .3, -S / 2), .5, 1, 3, .5, .8, 1, .95)
                    k.sikhara(P, 0, 0, H + .1, 1.75, 5.2, 10, 'curve', 'gold', 8)
        nat = [(-4, -8), (4, -8)]
        for sx in (-1, 1):                   # open hall facing the shrines
            for y in (-4, -7, -10):
                k.column(T, sx * 4.4, y, 0, 3.8, .26, 'tuscan')
                k.column(T, sx * 1.6, y, 0, 3.8, .26, 'tuscan')
        k.box(T, 0, -7, 3.8, 10, 7.4, .5, bottom=True)
        k.cornice(T, 0, -7, 10, 7.4, 3.9, s=.7)


@site
def pabna(k):
    """Hardinge Bridge, 1915: the red steel railway bridge over the Padma."""
    k.grid = 9
    S, C = ('paint', '#a3322b'), ('stone', '#d8cbb8')
    span, n, zb, w = 105, 5, 20, 9.4
    L = span * n
    for j in range(n):
        x0 = -L / 2 + span * j + 1.2
        ln = span - 2.4
        m = 10
        b = ln / m
        hh = lambda i: 0 if i in (0, m) else 9.5 + 6.5 * sin(pi * i / m) ** .8
        for s in (-1, 1):
            y = s * w / 2
            k.box(S, x0 + ln / 2, y, zb - .7, ln, .9, 1.2, bottom=True)
            for i in range(m):
                a, c = x0 + i * b, x0 + (i + 1) * b
                k.beam(S, (a, y, zb + hh(i)), (c, y, zb + hh(i + 1)), .95, 1.05)
                if 0 < i < m - 1 or True:
                    if 0 < i < m // 2:
                        k.beam(S, (a, y, zb + hh(i)), (c, y, zb), .55)
                    elif m // 2 <= i < m - 1:
                        k.beam(S, (a, y, zb), (c, y, zb + hh(i + 1)), .55)
                    if 0 < i < m - 1:        # lighter counter braces
                        k.beam(S, (a, y, zb + (hh(i) if i >= m // 2 else 0)), (c, y, zb + (hh(i + 1) if i < m // 2 else 0)), .26)
            for i in range(1, m):
                k.beam(S, (x0 + i * b, y, zb), (x0 + i * b, y, zb + hh(i)), .6)
                for q in (.25, .5, .75):
                    k.box(S, x0 + i * b, y, zb + hh(i) * q, .9, .9, .14, bottom=True)
        for i in range(m + 1):
            x = x0 + i * b
            k.box(S, x, 0, zb - .8, .7, w, .9, bottom=True)
            if 0 < i < m:
                k.box(S, x, 0, zb + hh(i) - .5, .6, w, .8, bottom=True)
                for s in (-1, 1):
                    k.beam(S, (x, s * w / 2, zb + hh(i) - 2.4), (x, s * w / 4, zb + hh(i) - .4), .3)
                if i < m - 1:
                    k.beam(S, (x, -w / 2, zb + hh(i)), (x + b, w / 2, zb + hh(i + 1)), .26)
                    k.beam(S, (x, w / 2, zb + hh(i)), (x + b, -w / 2, zb + hh(i + 1)), .26)
    k.box(('concrete', '#8a857c'), 0, 0, zb + .1, L, 7.4, .2, bottom=True)
    for y in (-2.9, -1.2, 1.2, 2.9):
        k.box('steel', 0, y, zb + .45, L, .12, .18)
    for i in range(int(L / 1.6)):
        for y in (-2.05, 2.05):
            k.box(('wood', '#7a5c44'), -L / 2 + .8 + i * 1.6, y, zb + .3, .45, 2.7, .16)
    for i in range(n + 1):                   # masonry piers with rounded ends
        x = -L / 2 + span * i
        with k.at(x, 0):
            k.box(C, 0, 0, -2, 5, 10, zb - .6, .9)
            for s in (-1, 1):
                k.cyl(C, 0, s * 5, -2, 2.5, zb - .6, 20, 2.25, cap=True)
            k.box(C, 0, 0, zb - 2.8, 5.6, 15, 1.5, bottom=True)
            k.cyl(C, 0, 0, -3, 7.5, 4.5, 32)
    for i in range(5):
        x = -70 + i * 20.6
        k.box(('paint', '#2c6e4f' if i else '#c98f2c'), x, -2.05, zb + 1.2, 19.6, 3, 3.2, bottom=True)
        k.box('glass', x, -2.05, zb + 2.5, 17, 3.06, .95)
        k.box(('paint', '#e9e2cc'), x, -2.05, zb + 4.4, 19.2, 2.8, .22)


@site
def sirajganj(k):
    """Hatikumrul Navaratna temple: three arcaded storeys of terracotta, its nine spires long fallen."""
    B, T = ('terra', '#ffdcb8'), ('terra', '#ffe6cf')
    S, H = 15.5, 6.3
    k.box('oldbrick', 0, 0, 0, S + 6.5, S + 6.5, 1)
    for a in range(4):
        with k.at(0, 0, 0, a * 90):
            for i in range(22):              # little square vents of the plinth
                k.box('dark', -10.4 + i, -(S + 6.5) / 2 - .01, .45, .32, .06, .32)
    k.stairs('oldbrick', S / 2 - 1, -(S + 6.5) / 2, 0, 3.4, 1, 1.8)

    def storey(z, s, h, n, w, hh, rise):
        t = curve_top(s, rise)
        F = [dict(u=(i - (n - 1) / 2) * (w + .62), w=w, h=hh, kind='cusp', trim=T) for i in range(n)]
        k.shell(B, 0, 0, z, s, s, h, 1.1, [F] * 4, top=(t, t))
        k.fill('oldbrick', [(-s / 2, -s / 2), (s / 2, -s / 2), (s / 2, s / 2), (-s / 2, s / 2)], [], lambda x, y: (x, y, z + h - .1 - rise * .5 * ((2 * x / s) ** 2 + (2 * y / s) ** 2)))
        for dz, q in ((-.1, .8), (-.6, .45), (-1.0, .4)):
            k.cornice(T, 0, 0, s, s, z + h + dz, s=q, curve=rect_curve(s, s, rise))
        for a in range(4):
            with k.at(0, 0, z, a * 90):
                for i in range(n + 1):
                    u = (i - n / 2) * (w + .62)
                    k.lathe(T, [(.3, 0), (.32, .2), (.26, .3), (.3, .5), (.26, .7), (.31, .85), (.26, 1), (.26, hh * .52), (.32, hh * .56), (.32, hh * .62)], u, -s / 2 - .02, 0, 8, False)
                m = int(s / .95)
                panels(k, T, (-s / 2, -s / 2), (s / 2, -s / 2), hh + .5, m, 1, .82, .7, s / m, 1, inner='terra')
                e = n / 2 * (w + .62) + .3
                for sg in (-1, 1):
                    if s / 2 - e > .8:
                        c = sg * (e + s / 2) / 2
                        panels(k, T, (c - .1, -s / 2), (c + .1, -s / 2), .3, max(1, int((s / 2 - e) / .95)), int(hh / .9), .8, .78, .92, .9, inner='terra')
    with k.at(0, 0, 1):
        storey(0, S, H, 7, 1.3, 3.3, .9)
        storey(H - .3, 10, 3.6, 5, 1.0, 2.1, .55)
        storey(H + 3, 5.6, 2.6, 3, .85, 1.6, .3)
        for s, z in ((S / 2 - 1.3, H - 1.2), (4, H + 2.7)):
            for sx in (-1, 1):
                for sy in (-1, 1):           # stumps of the lost spires
                    k.cyl('oldbrick', sx * s, sy * s, z, 1.05 if z < 6 else .7, 2.0 if z < 6 else 1.3, 8, smooth=False)


# ------------------------------------------------------------------ Rangpur division

@site
def rangpur(k):
    """Tajhat Palace: white marble stair, balustraded wings, a dome on an octagonal drum."""
    W, T, M = ('plaster', '#f4f2ee'), ('plaster', '#ffffff'), ('marble', '#f1efec')
    k.box(('stone', '#d8d4cd'), 0, 0, 0, 80, 20, .3)
    with k.at(0, 0, .3):
        for s in (-1, 1):                    # wings
            with k.at(s * 20, 0):
                B = [dict(u=(i - 2.5) * 3.7, w=1.6, h=2.7, sill=0, kind='flat', fill='door' if i % 2 else 'void', col='#d8d6d0', trim=T) for i in range(6)]
                U = [dict(u=(i - 2.5) * 3.7, w=1.7, h=3.0, sill=.45, kind='round', fill='glass', col='#f4f2ee', frame='paint', trim=T, tw=.24) for i in range(6)]
                k.shell(W, 0, 0, 0, 24, 13, 4, .7, [B, (), B, ()])
                k.cornice(T, 0, 0, 24, 13, 3.6, s=.8)
                k.shell(W, 0, 0, 4, 24, 13, 5.2, .7, [U, (), U, ()], roof=W)
                k.cornice(T, 0, 0, 24, 13, 8.6, s=1.2)
                k.dentils(T, (-12, -6.5), (12, -6.5), 8.4)
                k.parapet(T, 0, 0, 24, 13, 9.25, h=1, post=3.7, urn=T)
                for i in range(7):
                    x = (i - 3) * 3.7
                    x = max(-11.7, min(11.7, x))
                    k.box(T, x, -6.6, 0, .55, .3, 3.6)
                    k.column(T, x, -6.62, 4.1, 4.5, .23, 'corinth', 12)
            with k.at(s * 34.5, 0):          # end pavilions with their upper lanterns
                E = [dict(u=0, w=1.9, h=3.1, sill=.4, kind='round', fill='glass', col='#f4f2ee', frame='paint', trim=T, tw=.25)]
                D = [dict(u=0, w=1.8, h=2.8, kind='flat', fill='door', col='#d8d6d0', trim=T)]
                for z, h, o in ((0, 4, D), (4, 5.4, E)):
                    k.shell(W, 0, 0, z, 8.4, 15.5, h, .7, [o, o, o, o])
                    k.cornice(T, 0, 0, 8.4, 15.5, z + h - .5, s=1.1 if z else .8)
                    for a in (-1, 1):
                        for y in (-7.75, 7.75):
                            for q in (4.0, 3.1):
                                k.box(T, a * q, y * 1.004, z, .45, .3, h - .5)
                k.parapet(T, 0, 0, 8.4, 15.5, 9.45, h=1, post=2.8, urn=T)
                k.box(W, 0, 0, 9.3, 8, 15, .2)
                with k.at(0, -3.9, 9.4):
                    o8 = [(3.3 * cos(tau * (i + .5) / 8), 3.3 * sin(tau * (i + .5) / 8)) for i in range(8)]
                    for i in range(8):
                        k.wall(W, o8[i], o8[(i + 1) % 8], 0, 3.6, .4, [dict(u=0, w=.95, h=1.9, sill=.7, kind='flat', fill='glass', col='#f4f2ee', frame='paint', trim=T)])
                    k.sweep(T, o8, 3.1, k.CORNICE)
                    k.prism(W, o8, 3.4, .3)
                    k.pediment(T, 0, -2.9, 3.7, 2.6, .8, .5, W)
                    k.finial(T, 0, 0, 3.7, .5)
        # centre block
        with k.at(0, 0):
            k.shell(W, 0, -.8, 0, 16, 16.6, 4, .7)
            C = [dict(u=u, w=2.1, h=4.1, kind='round', fill='void', trim=T, tw=.3) for u in (-4.9, 0, 4.9)]
            k.shell(W, 0, -.8, 4, 16, 16.6, 6.2, 1, [C, (), C, ()], roof=W)
            k.cornice(T, 0, -.8, 16, 16.6, 9.7, s=1.2)
            for x in (-7.6, -2.75, -2.15, 2.15, 2.75, 7.6):
                k.column(T, x, -9.35, 4.1, 5.5, .3, 'corinth')
            k.pediment(T, 0, -8.8, 10.6, 9, 2.4, 1.6, W)
            k.parapet(T, 0, -.8, 16, 16.6, 10.35, h=1, post=4, urn=T)
            # dome
            k.box(W, 0, -1, 10.3, 7.8, 7.8, 2.2)
            k.cornice(T, 0, -1, 7.8, 7.8, 12.2, s=.8)
            o8 = [(3.3 * cos(tau * (i + .5) / 8), -1 + 3.3 * sin(tau * (i + .5) / 8)) for i in range(8)]
            for i in range(8):
                k.wall(W, o8[i], o8[(i + 1) % 8], 12.7, 4, .4, [dict(u=0, w=1.05, h=2.2, sill=.9, kind='flat', fill='glass', col='#7a4a3a', frame='paint', trim=T)])
                k.box(T, *o8[i], 12.7, .5, .5, 3.6)
            k.sweep(T, o8, 16.3, k.CORNICE, s=1.1)
            k.dome(('plaster', '#e4e2dd'), 0, -1, 16.9, 3.25, 'tall', 48, 16, .06, None)
            k.chhatri(T, 0, -1, 20.4, .75, 1.3, T, 6, 'point', 'gold')
        # the grand stair
        k.stairs(M, 0, -9.1, 0, 13, 4.05, 13.5, 31)
        for s in (-1, 1):
            n = 7
            pts = [(s * (6.6 + 2.4 * (i / n) ** 2.4), -9.1 - 13.6 * i / n, 4.05 * (1 - i / n)) for i in range(n + 1)]
            for p, q in zip(pts, pts[1:]):   # balusters step down the curve
                k.beam(T, (p[0], p[1], p[2] + 1.0), (q[0], q[1], q[2] + 1.0), .34, .2)
                k.beam(T, (p[0], p[1], p[2] + .08), (q[0], q[1], q[2] + .08), .4, .3)
                for j in range(5):
                    t = (j + .5) / 5
                    c = Vector(p).lerp(Vector(q), t)
                    k.lathe(T, [(.05, 0), (.11, .25), (.05, .5), (.07, .8)], c.x, c.y, c.z + .1, 6)
            k.box(T, pts[-1][0], pts[-1][1] - .2, 0, 1, 1, 1.5)
            k.lathe(T, [(.2, 0), (.4, .1), (.2, .3), (.62, .9), (.66, 1.2), (.5, 1.3), (0, 1.35)], pts[-1][0], pts[-1][1] - .2, 1.5, 16)
        with k.at(0, -29):                   # marble fountain
            k.cyl(M, 0, 0, 0, 4.2, .6, 40)
            k.cyl('glass', 0, 0, .6, 3.8, .02, 40)
            k.lathe(M, [(.9, 0), (.4, .3), (.3, 1.4), (1.5, 2), (1.6, 2.15), (.3, 2.1), (.2, 3), (.8, 3.4), (.85, 3.5), (.15, 3.5), (.1, 4.4), (0, 4.6)], 0, 0, .5, 28)


@site
def dinajpur(k):
    """Kantajew Temple, 1704-52: every surface carved terracotta, as it stands without its nine spires."""
    B, T = ('terra', '#ffc8b0'), ('terra', '#ffdccb')
    k.box(('stone', '#a79c90'), 0, 0, 0, 20.5, 20.5, .55)
    k.box(('stone', '#b8ac9e'), 0, 0, .55, 18.6, 18.6, .5)
    k.stairs(('stone', '#b8ac9e'), 0, -10.25, 0, 3.4, .55, 1)

    def storey(z, s, h, n, w, hh, rise, d=1.2):
        t = curve_top(s, rise)
        F = [dict(u=(i - (n - 1) / 2) * (w + .7), w=w, h=hh, kind='cusp', trim=T) for i in range(n)]
        k.shell(B, 0, 0, z, s, s, h, d, [F] * 4, top=(t, t))
        k.fill('oldbrick', [(-s / 2, -s / 2), (s / 2, -s / 2), (s / 2, s / 2), (-s / 2, s / 2)], [], lambda x, y: (x, y, z + h - .1 - rise * .5 * ((2 * x / s) ** 2 + (2 * y / s) ** 2)))
        for dz, q in ((-.05, .85), (-.55, .5), (-.95, .4)):
            k.cornice(T, 0, 0, s, s, z + h + dz, s=q, curve=rect_curve(s, s, rise))
        for a in range(4):
            with k.at(0, 0, z, a * 90):
                m = int(s / .55)             # scalloped crest follows the curve
                for i in range(m):
                    u = -s / 2 + s * (i + .5) / m
                    with k.at(u, -s / 2 - .2, h + .42 + t(u)):
                        k.lathe(T, [(.2, 0), (.24, .12), (.12, .26), (0, .36)], 0, 0, 0, 6)
                for i in range(n + 1):
                    u = (i - n / 2) * (w + .7)
                    k.lathe(T, [(.4, 0), (.42, .25), (.33, .35), (.38, .6), (.32, .75), (.4, .95), (.34, 1.1), (.4, 1.35), (.32, 1.5), (.32, hh * .5), (.4, hh * .55), (.4, hh * .62)], u, -s / 2 - .02, 0, 8, False)
                e = n / 2 * (w + .7) + .35
                for sg in (-1, 1):
                    c = sg * (e + s / 2) / 2
                    cw = s / 2 - e
                    if cw > .8:
                        panels(k, T, (c - .1, -s / 2), (c + .1, -s / 2), .25, max(1, int(cw / .85)), int((h - rise - 1.3) / .85), .72, .74, .82, .85, d=.1, inner='terra')
                m = int(2 * e / .95)
                panels(k, T, (-1, -s / 2), (1, -s / 2), hh + .5, m, max(1, int((h - hh - 1.5) / .9)), .82, .74, .95, .88, d=.1, inner='terra')
        for sx in (-1, 1):
            for sy in (-1, 1):
                k.cyl(T, sx * s / 2, sy * s / 2, z, .34 * (s / 15) ** .5, h - rise, 8, smooth=False)
    with k.at(0, 0, 1.05):
        storey(0, 15.6, 7.6, 3, 1.75, 3.7, 1.0)
        storey(7.1, 9.6, 4.4, 3, 1.1, 2.1, .6)
        storey(11.2, 5.4, 3.1, 3, .7, 1.5, .35)
    k.cyl('steel', 0, 0, 14.9, .04, 3.2, 6)   # temple pennant
    k.add(('paint', '#c22a22'), [(.04, 0, 17.2), (1.3, .08, 17.65), (.04, 0, 18.1)], [(0, 1, 2), (2, 1, 0)])


def many_minarets(k, L, W, H, wall, trim, dome, bays, doorc, seed=3, tall=5.2, plinth=.9, tile=None, domes=3, ribs=8, r=2.1, tr=.42, front_step=True):
    """Northern mosques of the 1800s: a forest of slim turrets over a stuccoed arcade."""
    rg = random.Random(seed)
    k.box('paving', 0, -2, 0, L + 3, W + 7, plinth)
    k.stairs(trim, 0, -W / 2 - 5.5, 0, 3.4, plinth, 1.7, cheek=wall)
    for s in (-1, 1):
        k.balustrade(trim, (min(s * 2.2, s * (L / 2 + 1.3)), -W / 2 - 5.3), (max(s * 2.2, s * (L / 2 + 1.3)), -W / 2 - 5.3), plinth, .95, .42, 3, urn=trim)
    with k.at(0, 0, plinth):
        b = L / bays
        F = [dict(u=(i - (bays - 1) / 2) * b, w=b * .56, h=3.1, kind='cusp', trim=trim, tw=.2, fill='void' if i % 2 == 0 else 'jali', col=doorc, step=.24) for i in range(bays)]
        n = max(2, int(W / b))
        S = [dict(u=(i - (n - 1) / 2) * W / n, w=b * .52, h=3.0, kind='cusp', trim=trim, tw=.2, fill='jali', col=doorc, step=.24) for i in range(n)]
        k.shell(wall, 0, 0, 0, L, W, H, .8, [F, S, (), S], roof=wall)
        k.sweep(trim, k.ring(0, 0, L, W), 0, k.PLINTH)
        k.cornice(trim, 0, 0, L, W, 3.75, s=.55)
        k.cornice(trim, 0, 0, L, W, H - .5, s=1.1)
        m = int(L / .8)
        for p, q, c in (((-L / 2, -W / 2), (L / 2, -W / 2), m), ((L / 2, -W / 2), (L / 2, W / 2), int(W / .8)), ((-L / 2, W / 2), (-L / 2, -W / 2), int(W / .8))):
            panels(k, trim, p, q, 4.2, c, 1, .62, .8, .8, 1, inner=tile or trim)
        k.parapet(trim, 0, 0, L, W, H + .1, h=.8, post=b)
        for i in range(bays + 1):
            for y in ((-W / 2, W / 2) if i in (0, bays) else (-W / 2,)):
                x = -L / 2 + b * i
                e = i in (0, bays)
                h = H + (tall if e else tall * (.42 + .3 * (i % 2)))
                k.turret(wall, x, y, 0, h, tr * (1.25 if e else .8), dome, 8, 9 if e else 7, 'onion', 'gold', trim, ribs)
        for i in range(1, n):
            for sx in (-1, 1):
                k.turret(wall, sx * L / 2, -W / 2 + W * i / n, 0, H + tall * (.5 if i % 2 else .75), tr * .85, dome, 8, 7, 'onion', 'gold', trim, ribs)
        for i in range(bays * 2 + 1):
            k.finial(trim, -L / 2 + b * i / 2, W / 2, H + .8, .3)
        for i in range(domes):
            x = (i - (domes - 1) / 2) * L / domes
            k.cyl(wall, x, 0, H - .1, r * 1.02, 1, 8, smooth=False)
            k.lathe(trim, [(r, 0), (r * 1.1, .08), (r * .98, .28)], x, 0, H + .8, 28)
            k.dome(dome, x, 0, H + 1, r, 'onion', 32, ribs * 2, .05, 'gold', lotus=trim)


@site
def nilphamari(k):
    """Chini Mosque, Saidpur, 1863: china-chip mosaics and dozens of minarets."""
    many_minarets(k, 25, 9, 5.6, ('plaster', '#e2a45c'), ('plaster', '#f0c98d'), ('plaster', '#e8b878'), 9, '#1f6f63', tile=('paint', '#c4603a'), domes=3, tall=6)


@site
def thakurgaon(k):
    """Jamalpur zamindar's mosque: white stucco, blue and pink tile bands, about eighty minarets."""
    many_minarets(k, 17, 9, 5.8, ('plaster', '#f2f6fb'), ('plaster', '#ffffff'), ('plaster', '#f7f9fc'), 7, '#6f8fae', tile=('paint', '#2ba3b4'), domes=3, tall=8, r=1.9, tr=.46)
    with k.at(-11.5, -16):                   # arched gatehouse
        W, T = ('plaster', '#f2f6fb'), ('plaster', '#ffffff')
        k.shell(W, 0, 0, 0, 6, 4.4, 5, .7, [[dict(u=0, w=2.6, h=3.9, kind='cusp', fill=None, trim=T, tw=.25)], [dict(u=0, w=1.6, h=3.2, kind='cusp', fill=None, trim=T)]] * 2, roof=W, back=True)
        k.cornice(T, 0, 0, 6, 4.4, 4.6)
        k.crown(('paint', '#e58fb0'), 0, 0, 6.2, 4.6, 5.2, w=.5, h=.5)
        for sx in (-1, 1):
            for sy in (-1, 1):
                k.turret(W, sx * 3, sy * 2.2, 0, 8, .4, T, 8, 7, 'onion', 'gold', T, 8)
        k.dome(T, 0, 0, 5.2, 1.5, 'onion', 28, 16, .05, 'gold')


@site
def panchagarh(k):
    """Mirzapur Shahi Mosque: maroon ground picked out in white, three orange domes."""
    R, T, O = ('plaster', '#a83245'), ('plaster', '#fffaf2'), ('plaster', '#f0a050')
    L, W, H = 14.5, 6.4, 5.5
    k.box(('paving', '#ffd9a0'), 0, -4.5, 0, 20, 18, .5)
    with k.at(0, 0, .5):
        F = [dict(u=u, w=1.05, h=2.3, kind='cusp', trim=T, tw=.16) for u in (-4.7, 0, 4.7)]
        k.shell(R, 0, 0, 0, L, W, H, .9, [F, [F[1]], (), [F[1]]], roof=T)
        for z, c in ((0, T), (.3, R), (.6, T)):
            k.box(c, 0, 0, z, L + .3, W + .3, .3)
        k.box(T, 0, 0, H - .75, L + .1, W + .1, .3)
        k.cornice(T, 0, 0, L, W, H - .4, s=1.1)
        for u in (-4.7, 0, 4.7):             # white framed bays with rows of tiny panels
            k.beam(T, (u - 1.95, -W / 2 - .06, .9), (u - 1.95, -W / 2 - .06, H - .7), .16, .16)
            k.beam(T, (u + 1.95, -W / 2 - .06, .9), (u + 1.95, -W / 2 - .06, H - .7), .16, .16)
            k.box(T, u, -W / 2 - .08, 3.1, 2.5, .16, .12, bottom=True)
            k.box(T, u, -W / 2 - .08, 3.75, 2.9, .16, .12, bottom=True)
            k.chala(T, u, -W / 2 - .05, 3.2, 1.5, .14, .35, 'do', .15, .02, .06, 8)
            for s in (-1, 1):
                for j in range(9):
                    for i in range(3):
                        x = u + s * (.98 + .27 * i)
                        z = 1.0 + j * .41
                        panels(k, T, (x - .1, -W / 2), (x + .1, -W / 2), z, 1, 1, .21, .33, 1, 1, d=.045)
            for i in range(6):
                panels(k, T, (u - 1.2 + i * .48 - .1, -W / 2), (u - 1.2 + i * .48 + .1, -W / 2), 4.05, 1, 1, .36, .45, 1, 1, d=.045)
        for s in (-1, 1):
            for j in range(5):
                panels(k, T, (s * L / 2, -s * W / 2), (s * L / 2, s * W / 2), .95 + j * .72, 7, 1, .62, .56, .88, 1, d=.05)
            for sy in (-1, 1):
                k.turret(T, s * L / 2, sy * W / 2, 0, H + 1.4, .55, O, 8, 5, 'onion', O, O, 10)
        for x in (-4.6, 0, 4.6):
            R2 = 2.0 if x else 2.15
            k.cyl(T, x, 0, H - .1, R2 * 1.02, .7, 32, cap=False)
            k.lathe(O, [(R2, 0), (R2 * 1.1, .08), (R2, .25)], x, 0, H + .5, 32)
            k.dome(('plaster', '#f6b877'), x, 0, H + .65, R2, 'point', 40, finial=O, lotus=O, fs=1.4)
    for s in (-1, 1):
        k.box(O, s * 9, -11, .5, .9, .9, 1.3)
        k.dome(O, s * 9, -11, 1.8, .5, 'point', 16, finial=None)


@site
def kurigram(k):
    """Chandamari Mosque, Rajarhat: whitewashed, pleated turrets, three close domes."""
    W = ('plaster', '#fdfdfb')
    mosque3(k, 13.5, 6.4, 5.2, W, W, ('plaster', '#eef0f0'), (2.0, 2.35, 2.0), 'point', turret=.72, tH=6.6, fin=W, arch_kind='cusp', court=3.5, inner=W, tkind='onion')


@site
def lalmonirhat(k):
    """Nidaria Mosque: a small three-domed Mughal mosque of thick brick walls."""
    B, T = ('brick', '#ffe3d2'), ('aged', '#ead8c4')
    mosque3(k, 13, 5.6, 4.6, B, T, ('aged', '#d8c4b0'), (1.7, 1.95, 1.7), 'hemi', turret=.5, tH=5.6, tdome=T, arch_kind='point', court=3, inner=T, fin=T, drum=.5)


@site
def gaibandha(k):
    """Friendship Centre, 2011: brick pavilions sunk to field level under grass roofs, round pools and courts."""
    B, G, C = ('redbrick', '#ffd4bd'), ('brick', '#7fae4a'), ('concrete', '#d6d2c6')
    D = 3.0
    k.box(('paving', '#ffcfb4'), 0, 0, -D - .2, 62, 40, .2)
    for a, b in (((-31, 20), (-31, -20)), ((31, -20), (31, 20)), ((31, 20), (-31, 20))):
        k.wall(B, b, a, -D, D, .5)            # retaining walls face inwards
        k.beam(C, (*a, .05), (*b, .05), .7, .14)
    k.wall(B, (31, -20), (-5, -20), -D, D, .5)
    k.wall(B, (-11, -20), (-31, -20), -D, D, .5)
    for a, b in (((-31, -20), (-11, -20)), ((-5, -20), (31, -20))):
        k.beam(C, (*a, .05), (*b, .05), .7, .14)
    for i in range(14):
        k.box(B, -8, -26 + i * .45 * 1, -D, 6, .45, D - .214 * (i + 1) + .214)

    def pav(x, y, w, d):
        k.box(B, x, y, -D, w + .5, d + .5, .15)
        n = max(2, round(w / 2.6))
        m = max(2, round(d / 2.6))
        k.shell(B, x, y, -D, w, d, D - .1, .45, [k.row(n, w, 1.5, 2.3, kind='flat', fill='glass', col='#6b4a34', mull=2)] + [k.row(m, d, 1.5, 2.3, kind='flat', fill='glass', col='#6b4a34', mull=2)] + [k.row(n, w, 1.5, 2.3, kind='flat', fill='glass', col='#6b4a34', mull=2)] + [k.row(m, d, 1.5, 2.3, kind='flat', fill='glass', col='#6b4a34', mull=2)])
        k.box(C, x, y, -.12, w + .3, d + .3, .28, bottom=True)
        k.box(G, x, y, .1, w - .5, d - .5, .34)
        k.shell(B, x, y, .15, w + .3, d + .3, .35, .22, back=True)
    for i, (x, w) in enumerate(((-24.5, 9), (-12.5, 9), (0, 10), (12.5, 9), (24.5, 9))):
        for j, (y, d) in enumerate(((-13.6, 7.6), (-.4, 11), (13.4, 8.4))):
            if (i, j) in ((1, 0), (2, 1), (3, 2)):
                k.box(C, x, y, -D, w, d, .25)     # reflecting pools
                k.box('glass', x, y, -D + .22, w - .6, d - .6, .05)
            else:
                pav(x, y, w, d)


# ------------------------------------------------------------------ Mymensingh division

@site
def mymensingh(k):
    """Shashi Lodge: red walls, cream columns, twin domed kiosks and a marble nymph in the garden."""
    R, T, D = ('plaster', '#a8382e'), ('plaster', '#f2d68c'), ('aged', '#c9c2b6')
    k.box('brick', 0, 0, 0, 58, 17, 1)
    with k.at(0, 0, 1):
        bays = [dict(u=(i - 6.5) * 4, w=1.7, h=3.7, kind='round', fill='shutter', col='#35556a', trim=T, tw=.25) for i in range(14)]
        k.shell(R, 0, 0, 0, 56, 14, 6, .7, [bays, k.row(3, 14, 1.7, 3.7, kind='round', fill='shutter', col='#35556a', trim=T, tw=.25), bays, k.row(3, 14, 1.7, 3.7, kind='round', fill='shutter', col='#35556a', trim=T, tw=.25)], roof=R)
        k.cornice(T, 0, 0, 56, 14, 5.5, s=1.3)
        k.parapet(T, 0, 0, 56, 14, 6.2, post=4, urn=T)
        for i in range(15):
            x = max(-27.6, min(27.6, (i - 7) * 4))
            for e in ((-.32, .32) if 0 < i < 14 else (0,)):
                k.column(T, x + e, -7.35, 0, 5.4, .22, 'corinth')
            k.box(T, x, -7.3, 5.35, 1.4, .7, .3, bottom=True)
        for x, w in ((0, 13), (-22, 9), (22, 9)):
            with k.at(x, -7):
                k.shell(R, 0, -2.2, 0, w, 4.4, 6.4, .7, [[dict(u=u, w=2, h=4.2, kind='round', trim=T, tw=.28) for u in ((-3.6, 0, 3.6) if w > 10 else (-1.9, 1.9))], [dict(u=0, w=1.7, h=3.9, trim=T)], (), [dict(u=0, w=1.7, h=3.9, trim=T)]], roof=R)
                k.cornice(T, 0, -2.2, w, 4.4, 5.9, s=1.2)
                m = 4 if w > 10 else 3
                for i in range(m):
                    k.column(T, -w / 2 + .4 + (w - .8) * i / (m - 1), -4.75, 0, 5.9, .28, 'corinth')
                k.parapet(T, 0, -2.2, w, 4.4, 6.55, post=w / 3, urn=T)
                k.stairs(('marble'), 0, -5.2, -1, w * .55, 1, 2, cheek=T)
                if w > 10:
                    k.pediment(T, 0, -4.3, 6.6, 7, 2, .8, R)
                else:
                    for s in (-1, 1):
                        with k.at(s * 2.1, -2.2, 6.4):
                            k.shell(R, 0, 0, 0, 3.5, 3.5, 2.6, .4, [[dict(u=0, w=1.1, h=1.9, kind='round', trim=T, fill='glass', col='#f2d68c', frame='paint')]] * 4, roof=R)
                            k.cornice(T, 0, 0, 3.5, 3.5, 2.2, s=.8)
                            for a in (-1, 1):
                                for b in (-1, 1):
                                    k.column(T, a * 1.7, b * 1.7, 0, 2.3, .13, 'tuscan', 10)
                            k.chhatri(T, 0, 0, 2.7, 1.45, 1.7, D, 8, 'point', D, 16)
    with k.at(0, -23):                       # fountain statue in the garden, kept as a plain draped figure
        k.cyl(('marble'), 0, 0, 0, 4.4, .7, 40)
        k.cyl('glass', 0, 0, .7, 4, .02, 40)
        k.box(('marble'), 0, 0, .3, 1.5, 1.5, 2.2)
        k.cornice('marble', 0, 0, 1.5, 1.5, 2.3, s=.5)
        k.lathe('marble', [(.42, 0), (.36, .3), (.3, .7), (.34, 1.0), (.24, 1.3), (.31, 1.6), (.2, 1.8), (.08, 1.86), (.08, 1.95), (.15, 2.05), (.15, 2.22), (.07, 2.34), (0, 2.36)], 0, 0, 2.5, 18, True, 7, .07)


@site
def jamalpur(k):
    """Dayamoyee Temple, 1696: the rose-pink front with twisted columns and its stepped gate tower."""
    P, T, S = ('plaster', '#e5829a'), ('plaster', '#f3a4b6'), ('paint', '#b9b8a6')
    k.box(('plaster', '#4a4348'), 0, 0, 0, 27, 10, .8)
    with k.at(0, 0, .8):
        F = [dict(u=u, w=1.7, h=2.2, sill=.9, kind='flat', fill='shutter', col='#8a9aa2', trim=T) for u in (-11, -8, -5, 5, 8, 11)] + [dict(u=0, w=3.0, h=4.3, kind='cusp', trim=T, tw=.3)]
        k.shell(P, 0, 0, 0, 26, 8, 6, .7, [F, k.row(2, 8, 1.4, 2.2, sill=.9, kind='flat', fill='shutter', col='#8a9aa2', trim=T), (), k.row(2, 8, 1.4, 2.2, sill=.9, kind='flat', fill='shutter', col='#8a9aa2', trim=T)], roof=P)
        for u in (-11, -8, -5, 5, 8, 11):
            H = [(u + 1.15 * cos(pi - t * pi / 14), 3.5 + 1.1 * sin(t * pi / 14)) for t in range(15)]
            k.band(T, H, lambda d: (lambda a, b: (a, -4 - d, b)), .2, .12)
        k.cornice(T, 0, 0, 26, 8, 5.5, s=1.2)
        k.parapet(T, 0, 0, 26, 8, 6.1, h=.8, post=3)

        def twist(x, y, z, h, r):            # barley-sugar column
            n, m = 14, 30
            vs = [(x + r * (1 + .16 * sin(3 * (tau * i / n) + j * .75)) * cos(tau * i / n), y + r * (1 + .16 * sin(3 * (tau * i / n) + j * .75)) * sin(tau * i / n), z + h * j / m) for j in range(m + 1) for i in range(n)]
            k.add(S, vs, [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(m) for i in range(n)], smooth=True)
            k.box(T, x, y, z - .25, r * 3, r * 3, .28)
            k.box(T, x, y, z + h, r * 3, r * 3, .28, bottom=True)
        for u in (-12.5, -9.5, -6.5, -3.4, -2.2, 2.2, 3.4, 6.5, 9.5, 12.5):
            twist(u, -4.35, .25, 3.6, .2)
            k.box(T, u, -4.3, 4.1, .55, .5, 1.5, bottom=True)
            k.sikhara(P, u, -4.0, 6.2, .42, 1.7, 5, 'curve', 'gold')
        k.shell(P, 0, -1, 6, 7, 5, 2.6, .5, [[dict(u=0, w=1.1, h=1.7, sill=.4, kind='round', trim=T)] + [dict(u=u, w=.8, h=1.5, sill=.4, kind='round', trim=T) for u in (-2.2, 2.2)]], roof=P)
        k.cornice(T, 0, -1, 7, 5, 8.2)
        k.shell(P, 0, -1, 8.6, 4, 3.6, 1.5, .4, [[dict(u=0, w=.8, h=1.1, kind='round', trim=T)]], roof=P)
        k.cornice(T, 0, -1, 4, 3.6, 9.7, s=.7)
        k.hip(P, 0, -1, 10.2, 4, 3.6, 2.6, .25, 0)
        k.finial('gold', 0, -1, 12.7, .4)
        for s in (-1, 1):
            k.sikhara(P, s * 3.1, -3.2, 8.7, .5, 2.0, 5, 'curve', 'gold')
            k.quadgrid(('paint', '#c4421f'), (s * 3.1, -3.2, 11.4), (.9, 0, .1), (0, 0, .55))
        k.stairs(T, 0, -4, -.8, 3.6, .8, 1.6)


@site
def sherpur(k):
    """Ghagra Lashkar Khan Mosque, 1808: one dome over a small square room ringed by turrets."""
    W, T = ('aged', '#fff6ea'), ('plaster', '#f6ead6')
    S, H = 9.2, 5
    k.box('brick', 0, -2, 0, 14, 17, .6)
    k.stairs('brick', 0, -10.5, 0, 3, .6, 1.1)
    with k.at(0, 0, .6):
        F = [dict(u=0, w=1.4, h=2.7, kind='cusp', trim=T, tw=.22)] + [dict(u=u, w=1.0, h=2.2, kind='cusp', trim=T, fill='jali', col='#8a7a66', step=.22) for u in (-2.8, 2.8)]
        k.shell(W, 0, 0, 0, S, S, H, 1, [F, F[:1], (), F[:1]], roof=W)
        k.sweep(T, k.ring(0, 0, S, S), 0, k.PLINTH)
        k.cornice(T, 0, 0, S, S, H - .5)
        k.crown(T, 0, 0, S + .2, S + .2, H + .1, w=.55, h=.6)
        for i in range(4):
            for y in ((-S / 2, S / 2)):
                k.turret(W, (i - 1.5) * S / 3, y, 0, H + (2.2 if i in (0, 3) else 1.4), .55 if i in (0, 3) else .3, T, 8, 6, 'onion', 'gold', T, 8)
        for s in (-1, 1):
            for i in (1, 2):
                k.turret(W, s * S / 2, (i - 1.5) * S / 3, 0, H + 1.4, .3, T, 8, 6, 'onion', 'gold', T, 8)
        k.cyl(W, 0, 0, H - .1, 3.65, 1.3, 8, smooth=False, rot=22.5)
        k.lathe(T, [(3.5, 0), (3.8, .1), (3.5, .32)], 0, 0, H + 1.1, 40)
        k.dome(('aged', '#f3e6d2'), 0, 0, H + 1.3, 3.5, 'point', 48, finial='gold', lotus=T)


@site
def netrokona(k):
    """Susang Durgapur zamindar house: a tin-roofed timber bungalow in red, white and green."""
    W, R, G = ('plaster', '#f4efe4'), ('paint', '#c23b2c'), ('paint', '#2f8a4e')
    k.box(('plaster', '#c4473a'), 0, 0, 0, 23, 12, .7)
    with k.at(0, 0, .7):
        F = [dict(u=u, w=1.1, h=2.3, kind='flat', fill='shutter', col='#2f8a4e', trim=R, tw=.1) for u in (-8, -5.2, -2.4, 2.4, 5.2, 8)]
        k.shell(W, 0, 1.2, 0, 19.5, 7.4, 3.3, .3, [F, F[2:4], F, F[2:4]])
        for i in range(9):
            x = -10.6 + 21.2 * i / 8
            k.box(R, x, -5, 0, .16, .16, 2.9)
            k.beam(G, (x, -5, 2.2), (x + .55, -5, 2.8), .09)
            k.beam(G, (x, -5, 2.2), (x - .55, -5, 2.8), .09)
        k.box(R, 0, -5, 2.8, 21.6, .18, .18, bottom=True)
        for i in range(8):                   # crossed white rails
            a, b = -10.6 + 21.2 * i / 8, -10.6 + 21.2 * (i + 1) / 8
            if i in (3, 4) and False:
                continue
            if i == 4 or i == 3:
                continue
            for z in (.1, .85):
                k.beam(W, (a, -5, z), (b, -5, z), .08)
            m = 3
            for j in range(m):
                p, q = a + (b - a) * j / m, a + (b - a) * (j + 1) / m
                k.beam(W, (p, -5, .1), (q, -5, .85), .06)
                k.beam(W, (p, -5, .85), (q, -5, .1), .06)
        k.hip(('tin', '#6d4a40'), 0, 0, 2.95, 21.6, 10.6, 2.9, .7, ridge=6.5, under=G)
        for x in (-8.2, 8.2):                # gabled fronts
            k.add(('tin', '#6d4a40'), [(x - 2.2, -6.6, 2.9), (x, -6.6, 4.8), (x, -2.4, 4.8), (x - 2.2, -2.4, 2.9), (x + 2.2, -6.6, 2.9), (x + 2.2, -2.4, 2.9)], [(0, 1, 2, 3), (3, 2, 1, 0), (1, 4, 5, 2), (2, 5, 4, 1)])
            k.add(G, [(x - 2, -6.3, 2.95), (x + 2, -6.3, 2.95), (x, -6.3, 4.6)], [(0, 1, 2), (2, 1, 0)])
            for t in range(9):
                u = -2 + 4 * t / 8
                k.beam(W, (x + u, -6.36, 2.95), (x + u, -6.36, 2.95 + 1.6 * (1 - abs(u) / 2)), .06)
            for e in (-1.9, 1.9):
                k.box(R, x + e, -6.2, -.7, .18, .18, 3.6)
        k.stairs(('plaster', '#c4473a'), 0, -6, -.7, 4.6, .7, 1.5)
    k.cyl('steel', -4, -11, 0, .06, 7, 8)


# ------------------------------------------------------------------ Sylhet division

@site
def sylhet(k):
    """Ali Amjad's Clock, 1874, with the Keane Bridge arching behind it."""
    R, S = ('tin', '#e8502a'), ('paint', '#b7382a')
    k.box('paving', 0, 0, 0, 12, 12, .5)
    k.box(('plaster', '#f3ead9'), 0, 0, .5, 6.6, 6.6, .5)
    k.shell(('plaster', '#f3ead9'), 0, 0, 1, 5.6, 5.6, 3, .4, [[dict(u=0, w=1.4, h=2.3, kind='flat', fill='door', col='#8a3a24', trim=R)]] + [k.row(2, 5.6, .9, 1.3, sill=1, kind='flat', fill='shutter', col='#8a3a24')] * 3)
    k.hip(('tin', '#c9c5bd'), 0, 0, 3.7, 5.8, 5.8, .55, 1.0, .0 if False else None)
    k.hip(R, 0, 0, 4.0, 5.0, 5.0, 2.2, .7, 0)
    k.box(R, 0, 0, 4.9, 3.5, 3.5, 5.4, .84)
    for a in range(4):                       # ribs of the iron cladding, one dial on each face
        with k.at(0, 0, 0, a * 90):
            for i in range(15):
                u = -1.68 + 3.36 * i / 14
                k.beam(('tin', '#d8451f'), (u, -1.75, 4.95), (u * .84, -1.475, 10.25), .07, .07)
            with k.at(0, 0, 0):
                clock(k, 0, -1.68, 8.4, .98, ('paint', '#cfc9ba'))
            for i in range(9):
                k.beam('steel', (-1.95 + i * .4875, -1.95, 10.3), (-1.95 + i * .4875, -2.05, 10.85), .04)
            k.beam('steel', (-2.05, -2.05, 10.85), (2.05, -2.05, 10.85), .05)
    k.box(R, 0, 0, 10.25, 3.9, 3.9, .16, bottom=True)
    k.hip(('tin', '#e0603a'), 0, 0, 10.4, 3.1, 3.1, 2.2, .3, 0)
    k.finial('steel', 0, 0, 12.5, .35)
    k.cyl('steel', 0, 0, 13, .04, 1.6, 6)
    # Keane Bridge: bow-topped steel spans over the Surma
    n, span, w = 3, 30, 5.5
    with k.at(-6, 34, 0, 6):
        for j in range(n):
            x0 = -n * span / 2 + j * span + .6
            ln = span - 1.2
            m = 8
            b = ln / m
            z0 = 5.2
            hh = lambda i: .2 + 6.4 * sin(pi * i / m) ** .8
            for s in (-1, 1):
                y = s * w / 2
                k.box(S, x0 + ln / 2, y, z0 - .4, ln, .4, .6, bottom=True)
                for i in range(m):
                    a, c = x0 + i * b, x0 + (i + 1) * b
                    k.beam(S, (a, y, z0 + hh(i)), (c, y, z0 + hh(i + 1)), .42)
                    if 0 < i:
                        k.beam(S, (a, y, z0), (a, y, z0 + hh(i)), .24)
                    if 0 < i < m - 1:
                        k.beam(S, (a, y, z0 + (0 if i >= m / 2 else hh(i))), (c, y, z0 + (hh(i + 1) if i >= m / 2 else 0)), .16)
            for i in range(2, m - 1):
                k.beam(S, (x0 + i * b, -w / 2, z0 + hh(i)), (x0 + i * b, w / 2, z0 + hh(i)), .2)
        k.box(('concrete', '#77736c'), 0, 0, 4.9, n * span, w - .4, .3, bottom=True)
        for i in range(n + 1):
            for s in (-1, 1):
                k.cyl(S, -n * span / 2 + i * span, s * w / 2, -2, .8, 6.8, 20)
            k.beam(S, (-n * span / 2 + i * span, -w / 2, 1), (-n * span / 2 + i * span, w / 2, 4), .2)
            k.beam(S, (-n * span / 2 + i * span, w / 2, 1), (-n * span / 2 + i * span, -w / 2, 4), .2)


@site
def moulvibazar(k):
    """Khoja Mosque, Goyghor, 1476: whitewashed single-domed sultanate mosque on a low hill."""
    sultanate(k, 9.6, 5.2, ('plaster', '#fbf7ee'), ('plaster', '#ffffff'), 3.7, ('plaster', '#f0ece2'), .75, terra=False, plinth=.6)
    k.finial('gold', 0, 0, 8.7, .6)
    k.box(('marble', '#ddd8cd'), 0, -9, 0, 13, 6.5, .35)
    for s in (-1, 1):
        k.balustrade(('plaster', '#ffffff'), (min(s * 2, s * 6.4), -12.1), (max(s * 2, s * 6.4), -12.1), .35, .9)


@site
def habiganj(k):
    """Shankarpasha Shahi Mosque, early 1500s: carved red brick, one large dome and a three-domed verandah."""
    B, D = ('terra', '#ffbfa0'), ('oldbrick', '#ffc0a4')
    S, H = 9.4, 5.6
    k.box('oldbrick', 0, -1.5, 0, 13, 16.5, .4)
    with k.at(0, 0, .4):
        t = curve_top(S, .6)
        F = [dict(u=u, w=1.25, h=2.7, kind='point', trim='terra') for u in (-2.9, 0, 2.9)]
        k.shell(B, 0, 0, 0, S, S, H, 1.3, [F, F, (), F], top=(t, t))
        k.box('oldbrick', 0, 0, H - .75, S - .2, S - .2, .3)
        k.shell(B, 0, -6.3, 0, S, 3.2, H - .6, .9, [F, [F[1]], (), [F[1]]], top=(t, lambda u: -.6))
        k.box('oldbrick', 0, -6.3, H - 1.4, S - .2, 3.0, .3)
        for x in (-3, 0, 3):
            k.dome(D, x, -6.2, H - 1.0, 1.3, 'hemi', 24, finial=None)
        for dz in (-.25, -.75):
            k.cornice('terra', 0, 0, S, S, H + dz, s=.5, curve=rect_curve(S, S, .6))
        k.sweep('terra', [(-S / 2, -7.9), (0, -7.9), (S / 2, -7.9)], H - .95, k.STRING, closed=False, s=1.4, curve=lambda x, y: t(x))
        for sx in (-1, 1):
            for y, h in ((-7.9, H - .7), (-4.7, H), (4.7, H)):
                k.cyl(B, sx * S / 2, y, 0, .75, h, 8, smooth=False, rot=22.5)
                for z in (.4, 1.6, 2.8, 4.0):
                    k.lathe('terra', [(.72, -.1), (.86, -.05), (.86, .08), (.72, .12)], sx * S / 2, y, z, 8, False, rot=22.5)
        for u in (-1.45, 1.45):
            panels(k, 'terra', (u - .4, -7.9), (u + .4, -7.9), .5, 1, 3, .9, 1.05, 1, 1.2, d=.1, inner='terra')
        for a, b in (((S / 2, -4.7), (S / 2, 4.7)), ((-S / 2, 4.7), (-S / 2, -4.7))):
            panels(k, 'terra', a, b, 3.2, 8, 1, .95, .95, S / 8, 1, d=.1, inner='terra')
        k.cyl('oldbrick', 0, 0, H - .7, 4.2, .9, 40, cap=False)
        k.dome(D, 0, 0, H + .1, 4.05, 'hemi', 48, finial=None)


@site
def sunamganj(k):
    """Pagla Jame Mosque, 1931: two tall pale-green storeys, three domes and a crown of minarets."""
    G, T, D = ('plaster', '#a9dcae'), ('plaster', '#d9f2d6'), ('marble', '#eef0ea')
    L, W = 34, 15
    k.box(('brick', '#d98a7a'), 0, 0, 0, L + 3, W + 3, 1.1)
    k.stairs(('marble'), 0, -W / 2 - 1.5, 0, 6, 1.1, 2.2)
    with k.at(0, 0, 1.1):
        for f in range(2):
            F = k.row(9, L, 2.1, 4 if f == 0 else 3.8, sill=0 if f == 0 else .5, kind='round', fill='shutter', col='#3d5a5e', trim=T, tw=.28)
            Sd = k.row(4, W, 2.0, 4 if f == 0 else 3.8, sill=0 if f == 0 else .5, kind='round', fill='shutter', col='#3d5a5e', trim=T, tw=.28)
            k.shell(G, 0, 0, f * 5.6, L, W, 5.6, .8, [F, Sd, F, Sd])
            k.cornice(T, 0, 0, L, W, f * 5.6 + 5.0, s=1.2)
            for i in range(10):
                x = max(-L / 2 + .3, min(L / 2 - .3, -L / 2 + L * i / 9))
                for e in (-.24, .24):
                    k.column(T, x + (e if 0 < i < 9 else 0), -W / 2 - .15, f * 5.6, 4.9, .17, 'tuscan', 10)
        k.box(G, 0, 0, 11, L - .2, W - .2, .25)
        k.parapet(T, 0, 0, L, W, 11.25, post=L / 9)
        for x, R in ((-10.5, 2.9), (0, 3.8), (10.5, 2.9)):
            k.cyl(G, x, 0, 11.1, R, 1.5, 8, smooth=False)
            k.lathe(T, [(R, 0), (R * 1.12, .1), (R, .4)], x, 0, 12.5, 32)
            k.dome(D, x, 0, 12.8, R, 'onion', 40, 20, .05, 'gold', lotus=T)
        for i, x in enumerate((-17, -5.7, 5.7, 17)):
            for y in ((-W / 2, W / 2) if i in (0, 3) else (-W / 2,)):
                k.minaret(G, x, y, 11.2, 9.5 if i in (0, 3) else 7.2, .95 if i in (0, 3) else .7, 8, 2, T, 'onion', D, ribs=8)
