"""Building kit for the PHENOMENA atlas models.

Every landmark is described in metres with these parts (walls with real arched openings, domes,
cornices, curved Bengal roofs...). Parts are collected per material, so a finished building is only
a handful of meshes and stays cheap to draw in the browser. Front of every building faces -Y.
"""
import math, random
import bpy
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree
from mathutils.geometry import delaunay_2d_cdt

pi, tau = math.pi, math.tau
sin, cos = math.sin, math.cos


def hexc(c):
    """'#rrggbb' to linear rgb, which is what vertex colours are stored in."""
    c = c.lstrip('#')
    out = []
    for i in (0, 2, 4):
        v = int(c[i:i + 2], 16) / 255
        out.append(v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4)
    return tuple(out)


WHITE = (1, 1, 1)


def arch(w, h, kind='round', n=7):
    """Outline of an opening from bottom left, over the top, to bottom right. h is the full height."""
    a = w / 2
    if kind == 'flat':
        return [(-a, 0), (-a, h), (a, h), (a, 0)]
    if kind == 'circle':
        return [(-a * cos(t), a + a * sin(t)) for t in [tau * i / (n * 3) - pi / 2 for i in range(n * 3)]]
    if kind == 'tri':
        return [(-a, 0), (0, h), (a, 0)]
    rise = {'round': a, 'seg': a * .4, 'point': a * 1.15, 'ogee': a * 1.25, 'cusp': a * 1.1}[kind]
    rise = min(rise, h * .8)
    s = h - rise
    pts = [(-a, 0)]
    m = n * 2 if kind != 'cusp' else 28
    for i in range(m + 1):
        t = pi * i / m
        x, y = -a * cos(t), sin(t)
        if kind == 'point':      # flatter shoulders that meet in a low point, the usual Bengal arch
            k = 1 - abs(cos(t))
            y = .80 * sin(t) + .20 * k
        elif kind == 'ogee':
            k = 1 - abs(cos(t))
            y = .74 * sin(t) + .26 * k ** 3
        elif kind == 'cusp':     # scalloped Mughal arch
            y = (.82 * sin(t) + .18 * (1 - abs(cos(t))) ** 2)
            c = .90 + .10 * abs(sin(t * 4.5))
            x *= c
            y *= c if 0 < i < m else 1
        pts.append((x, s + rise * y))
    pts.append((a, 0))
    return pts


class Kit:
    def __init__(self, seed=1):
        self.thin = set()                    # (material, face number) of details too fine to cast baked shade
        self.buf = {}
        self.M = Matrix.Identity(4)
        self.stack = []
        self.rng = random.Random(seed)
        self.grid = 1.7      # walls are split about this finely so baked shading has somewhere to live

    # -- placement ---------------------------------------------------------
    def at(self, x=0, y=0, z=0, rot=0, s=1):
        self.stack.append(self.M.copy())
        self.M = self.M @ Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(rot), 4, 'Z') @ Matrix.Scale(s, 4)
        return self

    def __enter__(self):
        return self

    def __exit__(self, *a):
        self.M = self.stack.pop()

    # -- raw geometry --------------------------------------------------------
    def add(self, mat, vs, fs, uvs=None, smooth=False, tint=None):
        """mat is 'name' or ('name', '#tint')."""
        if isinstance(mat, tuple):
            mat, tint = mat
        t = hexc(tint) if isinstance(tint, str) else (tint or WHITE)
        b = self.buf.setdefault(mat, dict(v=[], f=[], uv=[], c=[], s=[]))
        o = len(b['v'])
        M = self.M
        b['v'].extend([M @ Vector(v) for v in vs])
        for i, f in enumerate(fs):
            b['f'].append(tuple(o + k for k in f))
            b['c'].append(t)
            b['s'].append(smooth)
            if uvs:
                b['uv'].append(uvs[i])
            else:
                p = [Vector(vs[k]) for k in f]
                n = (p[1] - p[0]).cross(p[2] - p[0])
                ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
                if az >= ax and az >= ay:
                    b['uv'].append([(q.x, q.y) for q in p])
                elif ay >= ax:
                    b['uv'].append([(q.x, q.z) for q in p])
                else:
                    b['uv'].append([(q.y, q.z) for q in p])

    def quadgrid(self, mat, o, u, v, tint=None):
        """Flat patch from corner o along u and v; normal is u x v."""
        o, u, v = Vector(o), Vector(u), Vector(v)
        nu = max(1, min(24, round(u.length / self.grid)))
        nv = max(1, min(24, round(v.length / self.grid)))
        vs = [o + u * (i / nu) + v * (j / nv) for j in range(nv + 1) for i in range(nu + 1)]
        fs = [(j * (nu + 1) + i, j * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i)
              for j in range(nv) for i in range(nu)]
        self.add(mat, vs, fs, tint=tint)

    def box(self, mat, x, y, z, sx, sy, sz, taper=1.0, bottom=False):
        """Box centred on x,y standing on z. taper scales the top."""
        a, b = sx / 2, sy / 2
        c, d = a * taper, b * taper
        B = [Vector((x + i * a, y + j * b, z)) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        T = [Vector((x + i * c, y + j * d, z + sz)) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        if taper == 1.0:
            for i in range(4):
                j = (i + 1) % 4
                self.quadgrid(mat, B[i], B[j] - B[i], T[i] - B[i])
            self.quadgrid(mat, T[0], T[1] - T[0], T[3] - T[0])
            if bottom:
                self.quadgrid(mat, B[3], B[2] - B[3], B[0] - B[3])
        else:
            fs = [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)]
            if bottom:
                fs.append((3, 2, 1, 0))
            self.add(mat, B + T, fs)

    def beam(self, mat, p, q, w, h=None):
        """Square bar between two points: trusses, railings, cables."""
        h = h or w
        p, q = Vector(p), Vector(q)
        d = (q - p).normalized()
        up = Vector((0, 0, 1)) if abs(d.z) < .95 else Vector((0, 1, 0))
        r = d.cross(up).normalized() * w / 2
        u = r.cross(d).normalized() * h / 2
        vs = [p - r - u, p + r - u, p + r + u, p - r + u, q - r - u, q + r - u, q + r + u, q - r + u]
        self.add(mat, vs, [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (3, 2, 1, 0), (4, 5, 6, 7)])

    def prism(self, mat, pts, z, h, taper=1.0, top=True, cx=0, cy=0):
        """Upright extrusion of a counter-clockwise plan."""
        n = len(pts)
        q = [(cx + (x - cx) * taper, cy + (y - cy) * taper) for x, y in pts]
        for i in range(n):
            j = (i + 1) % n
            A, B = Vector((*pts[i], z)), Vector((*pts[j], z))
            C, D = Vector((*q[j], z + h)), Vector((*q[i], z + h))
            if taper == 1.0:
                self.quadgrid(mat, A, B - A, D - A)
            else:
                self.add(mat, [A, B, C, D], [(0, 1, 2, 3)])
        if top:
            self.fill(mat, q, [], lambda u, v: (u, v, z + h))

    def fill(self, mat, outer, holes, place, grid=None):
        """Triangulated flat sheet with holes. outer is counter-clockwise seen from the front."""
        g = grid or self.grid
        vs, es = [], []

        def loop(p):
            o = len(vs)
            vs.extend(Vector(q) for q in p)
            es.extend((o + i, o + (i + 1) % len(p)) for i in range(len(p)))
        out = []
        for i, a in enumerate(outer):
            b = outer[(i + 1) % len(outer)]
            k = max(1, min(20, round(math.dist(a, b) / g)))
            out += [(a[0] + (b[0] - a[0]) * t / k, a[1] + (b[1] - a[1]) * t / k) for t in range(k)]
        loop(out)
        for h in holes:
            loop(h)

        def inside(p, poly):
            r = False
            for i in range(len(poly)):
                (x1, y1), (x2, y2) = poly[i - 1], poly[i]
                if (y1 > p[1]) != (y2 > p[1]) and p[0] < (x2 - x1) * (p[1] - y1) / (y2 - y1) + x1:
                    r = not r
            return r
        xs, ys = [p[0] for p in outer], [p[1] for p in outer]
        nx, ny = int((max(xs) - min(xs)) / g), int((max(ys) - min(ys)) / g)
        for i in range(1, min(nx, 40) + 1):
            for j in range(1, min(ny, 40) + 1):
                p = (min(xs) + (max(xs) - min(xs)) * i / (nx + 1), min(ys) + (max(ys) - min(ys)) * j / (ny + 1))
                if inside(p, outer) and not any(inside(p, h) for h in holes):
                    vs.append(Vector(p))
        v2, _, f2, *_ = delaunay_2d_cdt(vs, es, [], 0, 1e-5)
        fs = []
        for f in f2:
            c = sum((v2[i] for i in f), Vector((0, 0))) / len(f)
            if inside(c, outer) and not any(inside(c, h) for h in holes):
                a, b, d = v2[f[0]], v2[f[1]], v2[f[2]]
                fs.append(tuple(f) if (b - a).cross(d - a) > 0 else tuple(reversed(f)))
        self.add(mat, [place(v.x, v.y) for v in v2], fs, uvs=[[(v2[i].x, v2[i].y) for i in f] for f in fs])

    def lathe(self, mat, prof, x=0, y=0, z=0, seg=24, smooth=True, ribs=0, amp=0, rot=0, arc=1.0):
        """Turned shape from (radius, height) pairs listed bottom to top. ribs pleats it, as on many domes."""
        n = seg if arc < 1 else seg
        vs, fs, uvs = [], [], []
        rm = max(r for r, _ in prof) or 1
        L = [0]
        for (r0, z0), (r1, z1) in zip(prof, prof[1:]):
            L.append(L[-1] + math.hypot(r1 - r0, z1 - z0))
        for r, h in prof:
            for i in range(n + 1):
                a = tau * arc * i / n + math.radians(rot)
                k = r * (1 + (amp * (abs(sin(a * ribs / 2)) - .5) if ribs else 0))
                vs.append((x + k * cos(a), y + k * sin(a), z + h))
        for j in range(len(prof) - 1):
            for i in range(n):
                a, b = j * (n + 1) + i, (j + 1) * (n + 1) + i
                if prof[j][0] < 1e-6:
                    f = (a, b + 1, b)
                elif prof[j + 1][0] < 1e-6:
                    f = (a, a + 1, b)
                else:
                    f = (a, a + 1, b + 1, b)
                fs.append(f)
                U = lambda k: (k % (n + 1) / n * tau * arc * rm, L[k // (n + 1)])
                uvs.append([U(k) for k in f])
        self.add(mat, vs, fs, uvs, smooth)

    def cyl(self, mat, x, y, z, r, h, seg=20, r2=None, smooth=True, cap=True, rot=0):
        r2 = r if r2 is None else r2
        k = max(1, min(12, round(h / (self.grid * 1.3))))
        p = [(r + (r2 - r) * i / k, h * i / k) for i in range(k + 1)]
        self.lathe(mat, p, x, y, z, seg, smooth, rot=rot)
        if cap:
            self.lathe(mat, [(r2, h), (0, h)], x, y, z, seg, False, rot=rot)

    # -- walls ---------------------------------------------------------------
    def wall(self, mat, p, q, z, h, t=.6, ops=(), trim=None, back=False, top=None):
        """Wall from p to q; its outside is on the right of that direction. Openings are really cut
        through, so light and shadow fall into them. ops: dicts with u (centre, 0 = middle), w, h,
        sill, kind, fill, trim. top(u) optionally gives a curved top edge."""
        p, q = Vector(p), Vector(q)
        L = (q - p).length
        d = (q - p) / L
        n = Vector((d.y, -d.x))
        mid = (p + q) / 2

        def pl(dep):
            return lambda u, v: (mid.x + d.x * u - n.x * dep, mid.y + d.y * u - n.y * dep, z + v)
        holes = []
        for o in ops:
            s = o.get('sill', 0)
            pts = arch(o['w'], o['h'], o.get('kind', 'round'), o.get('n', 7))
            holes.append([(x + o['u'], max(y + s, .002)) for x, y in pts])
        if top:
            k = 24
            outer = [(-L / 2, 0), (L / 2, 0)] + [(L / 2 - L * i / k, h + top(L / 2 - L * i / k)) for i in range(k + 1)]
        else:
            outer = [(-L / 2, 0), (L / 2, 0), (L / 2, h), (-L / 2, h)]
        self.fill(mat, outer, holes, pl(0))
        if back:
            f = pl(t)
            ro = [(-u, v) for u, v in reversed(outer)]
            rh = [[(-u, v) for u, v in reversed(H)] for H in holes]
            self.fill(mat, [(-u, v) for u, v in reversed(outer)][::1], rh, lambda u, v: f(-u, v))
        if top or back:
            e = outer[1:] if top else outer[2:4]
            for a, b in zip(e, e[1:]):
                self.add(mat, [pl(0)(*a), pl(t)(*a), pl(t)(*b), pl(0)(*b)], [(3, 2, 1, 0)][:1])
        for o, H in zip(ops, holes):
            m = o.get('reveal', mat)
            rd = o.get('depth', t)
            f0, f1 = pl(0), pl(rd)
            closed = o.get('kind') == 'circle' or o.get('sill', 0) > 0
            seq = list(zip(H, H[1:] + H[:1])) if closed else list(zip(H, H[1:]))
            for a, b in seq:
                self.add(m, [f0(*a), f0(*b), f1(*b), f1(*a)], [(0, 1, 2, 3)])
            self._fill(o, H, pl, rd)
            tr = o.get('trim', trim)
            if tr:
                self.band(tr, H, pl, o.get('tw', .16), o.get('td', .09), closed)

    def band(self, mat, H, pl, w, d, closed=False):
        """Raised moulding that follows an opening's edge."""
        cx = sum(p[0] for p in H) / len(H)
        cy = sum(p[1] for p in H) / len(H)
        m = len(H)
        out = []
        for i in range(m):
            a = Vector(H[i - 1] if i or closed else H[0])
            b = Vector(H[(i + 1) % m] if i < m - 1 or closed else H[-1])
            t = (b - a).normalized()
            nn = Vector((-t.y, t.x))
            if nn.dot(Vector(H[i]) - Vector((cx, cy))) < 0:
                nn = -nn
            if not closed and i in (0, m - 1):
                nn = Vector((math.copysign(1, H[i][0] - cx), 0))
            out.append((H[i][0] + nn.x * w, max(.002, H[i][1] + nn.y * w)))
        rng = range(m) if closed else range(m - 1)
        f = pl(-d)
        g = pl(0)
        for i in rng:
            j = (i + 1) % m
            self.add(mat, [f(*H[i]), f(*out[i]), f(*out[j]), f(*H[j])], [(0, 1, 2, 3)])
            self.add(mat, [f(*out[i]), g(*out[i]), g(*out[j]), f(*out[j])], [(0, 1, 2, 3)])
            self.add(mat, [g(*H[i]), f(*H[i]), f(*H[j]), g(*H[j])], [(0, 1, 2, 3)])

    def _fill(self, o, H, pl, rd):
        kind = o.get('fill', 'void')
        if not kind:
            return
        col = o.get('col', '#4a3020')
        fr = o.get('frame', 'wood')
        w, h, u, s = o['w'], o['h'], o['u'], o.get('sill', 0)
        f = pl(rd * .98)
        P = [(x, y) for x, y in H]
        if kind == 'void':
            self.add('dark', [f(*p) for p in P], [tuple(reversed(range(len(P))))])
            return
        if kind == 'glass':
            self.add('glass', [f(*p) for p in P], [tuple(reversed(range(len(P))))])
            g = pl(rd * .9)
            k = o.get('mull', 2)
            for i in range(1, k):
                x = u - w / 2 + w * i / k
                self.beam((fr, col), g(x, s), g(x, s + h * .97), .07)
            for i in range(1, o.get('bars', 3) + 1):
                y = s + h * .8 * i / (o.get('bars', 3) + .3)
                self.beam((fr, col), g(u - w / 2, y), g(u + w / 2, y), .06)
            return
        if kind == 'jali':       # pierced lattice
            self.add('dark', [f(*p) for p in P], [tuple(reversed(range(len(P))))])
            g = pl(rd * .55)
            st = o.get('step', .28)
            m = o.get('mat', 'plaster')
            k = int(w / st)
            for i in range(1, k):
                x = u - w / 2 + w * i / k
                e = 1 - abs(2 * i / k - 1) ** 2 * .3
                self.beam((m, col), g(x, s), g(x, s + h * e), .07)
            for i in range(1, int(h * .92 / st)):
                self.beam((m, col), g(u - w / 2, s + i * st), g(u + w / 2, s + i * st), .07)
            return
        # louvred shutters or a panelled door, two leaves, dark behind
        self.add('dark', [f(*p) for p in P], [tuple(reversed(range(len(P))))])
        g = pl(rd * .72)
        g2 = pl(rd * .72 - .05)
        self.add((fr, col), [g(*p) for p in P], [tuple(reversed(range(len(P))))])
        top = s + h - (w * .5 if o.get('kind', 'round') != 'flat' else .08)
        self.beam((fr, col), g2(u, s), g2(u, s + h * .97), .09)
        for sd in (-1, 1):
            self.beam((fr, col), g2(u + sd * w * .46, s), g2(u + sd * w * .46, top), .09)
            if kind == 'shutter':
                k = max(4, int((top - s) / .22))
                for i in range(k):
                    y = s + .12 + (top - s - .15) * i / k
                    self.beam((fr, col), g2(u + sd * w * .05, y), g2(u + sd * w * .44, y), .1, .05)
            else:
                for a, b in ((.06, .42), (.52, .94)):
                    y0, y1 = s + (top - s) * a, s + (top - s) * b
                    for A, B in (((.08, y0), (.41, y0)), ((.08, y1), (.41, y1)), ((.08, y0), (.08, y1)), ((.41, y0), (.41, y1))):
                        self.beam((fr, col), g2(u + sd * w * A[0], A[1]), g2(u + sd * w * B[0], B[1]), .06)

    def ring(self, x, y, sx, sy):
        a, b = sx / 2, sy / 2
        return [(x - a, y - b), (x + a, y - b), (x + a, y + b), (x - a, y + b)]

    def shell(self, mat, x, y, z, sx, sy, h, t=.6, ops=((), (), (), ()), trim=None, top=None, roof=None, back=False):
        """Four walls. ops in order front, right, back, left; one list is reused for missing sides."""
        r = self.ring(x, y, sx, sy)
        for i in range(4):
            self.wall(mat, r[i], r[(i + 1) % 4], z, h, t, ops[i] if i < len(ops) else (), trim, back, top[i % 2] if top else None)
        if roof is not None:
            self.box(roof, x, y, z + h - .25, sx - .1, sy - .1, .2)

    @staticmethod
    def row(n, L, w, h, **k):
        """n equal openings spread along a wall of length L."""
        return [dict(u=-L / 2 + L * (i + .5) / n, w=w, h=h, **k) for i in range(n)]

    # -- mouldings -----------------------------------------------------------
    CORNICE = [(0, 0), (.10, .05), (.10, .14), (.22, .22), (.34, .30), (.34, .42), (.42, .46), (.42, .56), (0, .60)]
    STRING = [(0, 0), (.08, .03), (.12, .10), (.08, .17), (0, .20)]
    PLINTH = [(.22, 0), (.22, .30), (.14, .38), (.14, .52), (0, .60)]

    def sweep(self, mat, path, z, prof, closed=True, s=1.0, curve=None, smooth=False):
        """Runs a moulding profile (out, up) around a counter-clockwise plan with mitred corners."""
        P = [Vector(p) for p in path]
        if curve:
            Q = []
            for i, a in enumerate(P):
                b = P[(i + 1) % len(P)]
                Q += [a.lerp(b, k / 12) for k in range(12)] if (closed or i < len(P) - 1) else [a]
            src = P
            P = Q
        n = len(P)
        off = []
        for i in range(n):
            a = P[i - 1] if i or closed else None
            c = P[(i + 1) % n] if i < n - 1 or closed else None
            e = [(q - r).normalized() for q, r in ((P[i], a), (c, P[i])) if q is not None and r is not None]
            ns = [Vector((k.y, -k.x)) for k in e]
            m = sum(ns, Vector((0, 0))).normalized()
            off.append(m / max(.35, m.dot(ns[0])))
        dz = [curve(p.x, p.y) if curve else 0 for p in P]
        k = len(prof)
        vs = [(P[i].x + off[i].x * o * s, P[i].y + off[i].y * o * s, z + u * s + dz[i]) for i in range(n) for o, u in prof]
        fs, uv = [], []
        run = 0
        for i in range(n if closed else n - 1):
            j = (i + 1) % n
            le = (P[j] - P[i]).length
            for a in range(k - 1):
                fs.append((i * k + a, j * k + a, j * k + a + 1, i * k + a + 1))
                uv.append([(run, a * .12), (run + le, a * .12), (run + le, a * .12 + .12), (run, a * .12 + .12)])
            run += le
        self.add(mat, vs, fs, uv, smooth)
        if not closed:
            self.add(mat, vs[:k], [tuple(range(k))])
            self.add(mat, vs[-k:], [tuple(reversed(range(k)))])

    def cornice(self, mat, x, y, sx, sy, z, s=1.0, prof=None, curve=None):
        self.sweep(mat, self.ring(x, y, sx, sy), z, prof or self.CORNICE, s=s, curve=curve)

    def dentils(self, mat, p, q, z, w=.18, h=.2, d=.18, step=.42):
        p, q = Vector(p), Vector(q)
        L = (q - p).length
        t = (q - p) / L
        n = Vector((t.y, -t.x))
        for i in range(int(L / step)):
            c = p + t * (step * (i + .5) + (L % step) / 2) + n * d / 2
            with self.at(c.x, c.y, z, math.degrees(math.atan2(t.y, t.x))):
                self.box(mat, 0, 0, 0, w, d, h, bottom=True)

    def merlons(self, mat, p, q, z, w=.6, h=.7, t=.16):
        """Row of lotus-petal battlements, the usual crown of Mughal walls."""
        p, q = Vector(p), Vector(q)
        L = (q - p).length
        k = max(1, round(L / w))
        d = (q - p) / L
        a = L / k / 2 * .94
        sh = [(-a, 0), (a, 0), (a, h * .45), (a * .72, h * .7), (a * .25, h * .86), (0, h), (-a * .25, h * .86), (-a * .72, h * .7), (-a, h * .45)]
        n = Vector((d.y, -d.x)) * t / 2
        m = len(sh)
        for i in range(k):
            c = p + d * (L * (i + .5) / k)
            F = [(c.x + d.x * u + n.x, c.y + d.y * u + n.y, z + v) for u, v in sh]
            B = [(c.x + d.x * u - n.x, c.y + d.y * u - n.y, z + v) for u, v in sh]
            self.add(mat, F + B, [tuple(range(m)), tuple(reversed(range(m, 2 * m)))] + [(j, m + j, m + (j + 1) % m, (j + 1) % m) for j in range(1, m)])

    def crown(self, mat, x, y, sx, sy, z, **k):
        r = self.ring(x, y, sx, sy)
        for i in range(4):
            self.merlons(mat, r[i], r[(i + 1) % 4], z, **k)

    def balustrade(self, mat, p, q, z, h=.9, step=.36, post=3.2, urn=None):
        p, q = Vector(p), Vector(q)
        L = (q - p).length
        d = (q - p) / L
        a = math.degrees(math.atan2(d.y, d.x))
        c = (p + q) / 2
        with self.at(c.x, c.y, z, a):
            self.box(mat, 0, 0, 0, L, .22, .1)
            self.box(mat, 0, 0, h - .12, L, .26, .12, bottom=True)
            k = max(1, round(L / post))
            for i in range(k + 1):
                x = -L / 2 + L * i / k
                self.box(mat, x, 0, 0, .3, .32, h + .06)
                if urn:
                    self.lathe(urn, [(.05, 0), (.1, .05), (.05, .14), (.17, .3), (.19, .42), (.08, .55), (.02, .72), (0, .74)], x, 0, h + .06, 8)
                if i < k:
                    m = max(1, int((L / k - .3) / step))
                    for j in range(m):
                        self.lathe(mat, [(.05, 0), (.10, .22 * h), (.04, .5 * h), (.06, h - .2)], x + .15 + (L / k - .3) * (j + .5) / m, 0, .1, 5, True)

    def parapet(self, mat, x, y, sx, sy, z, **k):
        r = self.ring(x, y, sx, sy)
        for i in range(4):
            self.balustrade(mat, r[i], r[(i + 1) % 4], z, **k)

    def stairs(self, mat, x, y, z, w, h, run, n=None, cheek=None):
        """Flight descending towards -Y from height z+h at y."""
        n = n or max(2, round(h / .17))
        for i in range(n):
            hh = h * (n - i) / n
            self.box(mat, x, y - run * (i + .5) / n, z, w, run / n, hh)
        if cheek:
            for s in (-1, 1):
                a, b = x + s * (w / 2), x + s * (w / 2 + .35)
                a, b = min(a, b), max(a, b)
                vs = [(a, y, z), (b, y, z), (b, y - run, z), (a, y - run, z), (a, y, z + h + .3), (b, y, z + h + .3), (b, y - run, z + .35), (a, y - run, z + .35)]
                self.add(cheek, vs, [(3, 2, 6, 7), (2, 1, 5, 6), (0, 3, 7, 4), (7, 6, 5, 4)])

    # -- columns, domes, towers -------------------------------------------------
    def column(self, mat, x, y, z, h, r=.3, kind='tuscan', seg=16, cap=None):
        cap = cap or mat
        self.box(mat, x, y, z, r * 2.9, r * 2.9, r * .5)
        b = r * .5
        body = [(r * 1.35, b), (r * 1.38, b + r * .2), (r * 1.1, b + r * .4), (r * 1.2, b + r * .55), (r, b + r * .8)]
        top = h - (r * 2.4 if kind == 'corinth' else r * 1.0)
        body += [(r * (1 - .14 * t * t), b + r * .8 + (top - b - r * .8) * t) for t in (.25, .5, .75, 1)]
        self.lathe(mat, body, x, y, z, seg if kind != 'corinth' else 20, True, *((10, .1) if kind == 'corinth' else (0, 0)))
        if kind == 'corinth':
            q = [(r * .95, 0), (r * 1.05, r * .1), (r * .95, r * .2), (r * 1.25, r * .8), (r * 1.05, r * .95), (r * 1.4, r * 1.55), (r * 1.15, r * 1.7), (r * 1.6, r * 2.1)]
            self.lathe(cap, q, x, y, z + top, 16, True, 8, .22)
            self.box(cap, x, y, z + h - r * .3, r * 3.0, r * 3.0, r * .3, bottom=True)
        else:
            self.lathe(cap, [(r * .86, 0), (r * 1.05, r * .1), (r * .9, r * .2), (r * .95, r * .4), (r * 1.3, r * .7)], x, y, z + top, seg)
            self.box(cap, x, y, z + h - r * .3, r * 2.8, r * 2.8, r * .3, bottom=True)

    def pediment(self, mat, x, y, z, w, h, d=.8, face=None):
        a = w / 2
        F = [(x - a, y - d / 2, z), (x + a, y - d / 2, z), (x, y - d / 2, z + h)]
        B = [(x - a, y + d / 2, z), (x + a, y + d / 2, z), (x, y + d / 2, z + h)]
        self.add(face or mat, F + B, [(0, 1, 2), (5, 4, 3), (1, 4, 5, 2), (3, 0, 2, 5)])
        for s in (-1, 1):
            self.beam(mat, (x + s * (a + .2), y - d / 2 - .1, z + .05), (x, y - d / 2 - .1, z + h + .14), .34, .26)
        self.box(mat, x, y - d / 2 - .1, z - .12, w + .5, .36, .24, bottom=True)

    DOMES = {
        'hemi': lambda t: (cos(t), sin(t)),
        'low': lambda t: (cos(t), .72 * sin(t)),
        'tall': lambda t: (max(0, cos(t)) ** .92, 1.12 * sin(t)),
        'point': lambda t: (max(0, cos(t)) ** .95, .92 * sin(t) + .16 * (t / (pi / 2)) ** 5),
    }

    def dome(self, mat, x, y, z, r, kind='hemi', seg=32, ribs=0, amp=.05, finial='gold', fs=1.0, lotus=None):
        if kind in ('onion', 'bulb'):
            k = 1.0 if kind == 'onion' else .82
            p = [(.80, 0), (.90, .12), (.985, .30), (1.0, .46), (.97, .62), (.88, .80), (.74, .96), (.56, 1.10), (.36, 1.22), (.18, 1.33), (.07, 1.43), (0, 1.50)]
            prof = [(a * r, b * r * k) for a, b in p]
        else:
            f = self.DOMES[kind]
            m = max(6, seg // 3)
            prof = [f(pi / 2 * i / m) for i in range(m + 1)]
            prof = [(max(0, a) * r, b * r) for a, b in prof]
            prof[-1] = (0, prof[-1][1])
        self.lathe(mat, prof, x, y, z, seg, True, ribs, amp)
        top = z + prof[-1][1]
        if lotus:
            self.lathe(lotus, [(r * .36, -r * .10), (r * .30, 0), (r * .12, r * .05), (r * .05, r * .1)], x, y, top, 16, True, 8, .25)
        if finial:
            self.finial(finial, x, y, top - .03 * r, (r * .30 if r < 1.2 else .36 + (r - 1.2) * .13) * fs)
        return top

    def finial(self, mat, x, y, z, s):
        """Stacked-pot spire (kalasha)."""
        p = [(.30, 0), (.16, .12), (.14, .25), (.42, .50), (.46, .66), (.34, .86), (.12, 1.0), (.10, 1.1), (.26, 1.28), (.28, 1.38), (.18, 1.52), (.07, 1.64), (.14, 1.8), (.05, 1.95), (.03, 2.6), (0, 2.75)]
        self.lathe(mat, [(a * s, b * s) for a, b in p], x, y, z, 12)

    def chhatri(self, mat, x, y, z, r, h, dome=None, n=8, kind='onion', finial='gold', ribs=0, cap=None):
        """Small pillared kiosk with a dome."""
        cap = cap or mat
        self.cyl(cap, x, y, z, r * 1.18, .14, 16)
        for i in range(n):
            a = tau * (i + .5) / n
            self.cyl(mat, x + r * .88 * cos(a), y + r * .88 * sin(a), z + .1, r * .10, h, 6, cap=False)
        self.lathe(cap, [(r * .8, h), (r * 1.32, h + .04), (r * 1.36, h + .12), (r * 1.0, h + .24), (r * .9, h + .34)], x, y, z, 16)
        self.dome(dome or mat, x, y, z + h + .3, r * .95, kind, 16, ribs, .08, finial)

    def minaret(self, mat, x, y, z, h, r, seg=8, bands=3, trim=None, top='onion', dome=None, taper=.78, balcony=True, finial='gold', ribs=0):
        trim = trim or mat
        self.cyl(trim, x, y, z, r * 1.3, h * .05, seg, smooth=False, rot=180 / seg)
        sh = h * .74
        self.cyl(mat, x, y, z + h * .05, r, sh, seg, r * taper, smooth=seg > 12, rot=180 / seg, cap=False)
        for i in range(bands + 1):
            t = i / (bands + .001)
            rr = r * (1 + (taper - 1) * t)
            zz = z + h * .05 + sh * t
            big = balcony and i > 0
            k = 1.45 if big else 1.18
            self.lathe(trim, [(rr * .98, -.35 * r), (rr * 1.12, -.2 * r), (rr * k, 0), (rr * k, .14 * r), (rr * .98, .22 * r)], x, y, zz, max(seg, 8), seg > 12, rot=180 / seg)
        rr = r * taper
        self.chhatri(mat, x, y, z + h * .79 + .15 * r, rr * .92, h * .09, dome, 6, top, finial, ribs, trim)

    def turret(self, mat, x, y, z, h, r, dome=None, seg=8, bands=4, kind='onion', finial='gold', trim=None, ribs=0):
        """Engaged corner tower with ring mouldings and a small cupola."""
        trim = trim or mat
        self.cyl(mat, x, y, z, r, h, seg, smooth=seg > 12, rot=180 / seg)
        for i in range(bands + 1):
            zz = z + h * i / bands
            self.lathe(trim, [(r, -.12), (r * 1.14, -.07), (r * 1.2, .02), (r * 1.14, .10), (r, .15)], x, y, zz if i else z + .13, seg, seg > 12, rot=180 / seg)
        if dome is not False:
            self.dome(dome or mat, x, y, z + h + .1, r * .95, kind, 16, ribs, .08, finial)

    # -- roofs ------------------------------------------------------------------
    def chala(self, mat, x, y, z, sx, sy, h, kind='char', curve=.5, over=.35, t=.22, n=16):
        """Curved Bengal hut roof: 'char' has four slopes, 'do' two slopes with a bowed ridge along X."""
        a, b = sx / 2 + over, sy / 2 + over

        def H(u, v):
            if kind == 'char':
                e = max(abs(u), abs(v))
                return h * (1 - e ** 1.7) - curve * (min(abs(u), abs(v)) / max(e, 1e-6)) ** 2 * e ** 2
            return h * (1 - abs(v) ** 1.9) - curve * u * u
        P = [(x + a * (2 * i / n - 1), y + b * (2 * j / n - 1), z + H(2 * i / n - 1, 2 * j / n - 1)) for j in range(n + 1) for i in range(n + 1)]
        fs = [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(n) for i in range(n)]
        self.add(mat, P, fs, smooth=True)
        edge = [i for i in range(n + 1)] + [(k + 1) * (n + 1) - 1 for k in range(1, n + 1)] + [n * (n + 1) + i for i in range(n - 1, -1, -1)] + [k * (n + 1) for k in range(n - 1, 0, -1)]
        m = len(edge)
        E1 = [P[i] for i in edge]
        E0 = [(p[0], p[1], p[2] - t) for p in E1]
        self.add(mat, E0 + E1, [(i, (i + 1) % m, m + (i + 1) % m, m + i) for i in range(m)])
        self.add(mat, [(p[0], p[1], p[2] - t) for p in P], [tuple(reversed(f)) for f in fs], smooth=True)
        return z + h

    def hip(self, mat, x, y, z, sx, sy, h, over=.5, ridge=None, under=None):
        """Straight hipped roof."""
        a, b = sx / 2 + over, sy / 2 + over
        r = ridge if ridge is not None else max(0, a - b)
        vs = [(x - a, y - b, z), (x + a, y - b, z), (x + a, y + b, z), (x - a, y + b, z), (x - r, y, z + h), (x + r, y, z + h)]
        sl = math.hypot(b, h)
        uv = [[(-a, 0), (a, 0), (r, sl), (-r, sl)], [(-b, 0), (b, 0), (0, sl)], [(-a, 0), (a, 0), (r, sl), (-r, sl)], [(-b, 0), (b, 0), (0, sl)]]
        self.add(mat, vs, [(0, 1, 5, 4), (1, 2, 5), (2, 3, 4, 5), (3, 0, 4)], uv)
        self.add(under or mat, vs[:4], [(3, 2, 1, 0)])
        for p, q in ((0, 4), (1, 5), (2, 5), (3, 4), (4, 5)):
            self.beam(mat, vs[p], vs[q], .16)

    def sikhara(self, mat, x, y, z, s, h, bands=9, kind='curve', finial='gold', seg=8):
        """Small ribbed temple spire (ratna)."""
        prof = []
        for i in range(bands + 1):
            t = i / bands
            r = s * (1 - t ** 2.2) ** .62 if kind == 'curve' else s * (1 - t)
            prof += [(max(r, .06 * s) * 1.0, h * t)]
            if i < bands:
                r2 = s * (1 - (t + .75 / bands) ** 2.2) ** .62 if kind == 'curve' else s * (1 - t - .75 / bands)
                prof += [(max(r2, .05 * s) * .93, h * (t + .75 / bands)), (max(r2, .05 * s) * 1.06, h * (t + .8 / bands))]
        self.lathe(mat, prof, x, y, z, seg, False, rot=180 / seg)
        self.lathe(mat, [(.1 * s, -.05 * s), (.34 * s, .02 * s), (.38 * s, .1 * s), (.3 * s, .18 * s), (.1 * s, .24 * s)], x, y, z + h, 16, True, 12, .2)
        if finial:
            self.finial(finial, x, y, z + h + .2 * s, s * .3)

    def flag(self, x, y, z, h=6, s=1.0):
        self.cyl('steel', x, y, z, .06 * s, h, 8)
        n = 10
        W, H = 2.0 * s, 1.2 * s
        vs = [(x + .06 + W * i / n, y + .10 * s * sin(i * .9) * i / n, z + h - H + H * j / 4) for j in range(5) for i in range(n + 1)]
        fs = [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(4) for i in range(n)]
        uv = [[(vv % (n + 1) / n, vv // (n + 1) / 4) for vv in f] for f in fs]
        self.add('flag', vs, fs, uv, True)

    # -- finish --------------------------------------------------------------------
    def finish(self, rays=28, reach=None):
        """Bakes soft contact shading into vertex colours, then makes one object per material."""
        allv, allf = [], []
        for m, b in self.buf.items():
            o = len(allv)
            allv += b['v']
            if m not in ('glass',):
                allf += [tuple(o + k for k in f) for i, f in enumerate(b['f']) if (m, i) not in self.thin]
        lo = [min(v[i] for v in allv) for i in range(3)]
        hi = [max(v[i] for v in allv) for i in range(3)]
        g = max(hi[0] - lo[0], hi[1] - lo[1])
        R = reach or max(2.5, min(9, g * .12))
        o = len(allv)
        c = ((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2)
        allv += [Vector((c[0] + i * g, c[1] + j * g, min(0, lo[2]) - .001)) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        allf.append((o, o + 1, o + 2, o + 3))
        tree = BVHTree.FromPolygons(allv, allf)
        dirs = []
        for i in range(rays):      # cosine-spread directions around +Z
            r = math.sqrt((i + .5) / rays)
            a = i * 2.399963
            dirs.append(Vector((r * cos(a), r * sin(a), math.sqrt(1 - r * r))))
        objs = []
        for m, b in self.buf.items():
            me = bpy.data.meshes.new(m)
            me.from_pydata(b['v'], [], b['f'])
            uvl = me.uv_layers.new(name='UVMap')
            col = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER')
            uvflat, cflat, cache = [], [], {}
            V = b['v']
            nofx = m in ('dark', 'glass', 'flag')
            acc = {}
            nrm = []
            for f in b['f']:
                q = [V[k] for k in f]
                n = Vector((0, 0, 0))
                for i in range(len(q)):
                    n += (q[i - 1] - q[0]).cross(q[i] - q[0])
                nrm.append(n.normalized() if n.length > 1e-12 else Vector((0, 0, 1)))
            for fi, f in enumerate(b['f']):
                if b['s'][fi]:
                    for k in f:
                        acc[k] = acc.get(k, Vector((0, 0, 0))) + nrm[fi]
            for fi, f in enumerate(b['f']):
                cen = sum((V[k] for k in f), Vector((0, 0, 0))) / len(f)
                t = b['c'][fi]
                for ci, k in enumerate(f):
                    uvflat += b['uv'][fi][ci]
                    if nofx:
                        ao = 1
                    else:
                        n = acc[k].normalized() if b['s'][fi] else nrm[fi]
                        key = (round(V[k].x, 2), round(V[k].y, 2), round(V[k].z, 2), round(n.x, 1), round(n.y, 1), round(n.z, 1))
                        ao = cache.get(key)
                        if ao is None:
                            org = V[k].lerp(cen, .12) + n * .03
                            q = n.to_track_quat('Z', 'Y')
                            s = 0
                            for d in dirs:
                                h = tree.ray_cast(org, q @ d, R)
                                s += 1 if h[0] is None else min(1, h[3] / R) ** .7 * .9
                            ao = .16 + .84 * (s / rays) ** 1.15
                            cache[key] = ao
                    cflat += (t[0] * ao, t[1] * ao, t[2] * ao, 1)
            uvl.data.foreach_set('uv', uvflat)
            col.data.foreach_set('color', cflat)
            me.color_attributes.active_color = col
            me.polygons.foreach_set('use_smooth', b['s'])
            me.materials.append(bpy.data.materials.get(m) or bpy.data.materials.new(m))
            me.validate()
            ob = bpy.data.objects.new(m, me)
            bpy.context.scene.collection.objects.link(ob)
            objs.append(ob)
        return objs, lo, hi
