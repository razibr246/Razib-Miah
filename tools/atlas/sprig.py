"""Draws the two leafy twigs used on every broadleaf tree, side by side: assets/atlas/tex/sprig.webp
(see-through, near-white so each tree can tint it). Every leaf drops a soft shadow on the ones below it.
python tools/atlas/sprig.py   (needs Pillow)"""
import math, os, random
from PIL import Image, ImageDraw, ImageFilter, ImageChops
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
N, K = 768, 2
W = N * K


def twigs(seed, broad, reach, size):
    rg = random.Random(seed)
    col = Image.new('RGB', (W, W), (120, 140, 90)); alp = Image.new('L', (W, W), 0)
    leaves = []

    def leaf(x, y, a, L, shade): leaves.append((x, y, a, L, shade, rg.uniform(.9, 1.12) * broad, rg.random(), rg.uniform(-.5, .5)))

    def twig(x, y, a, L, depth):
        dc, da = ImageDraw.Draw(col), ImageDraw.Draw(alp)
        n, px, py = 10, x, y
        for i in range(n):
            a += rg.uniform(-.12, .12)
            qx, qy = px + math.cos(a) * L / n, py + math.sin(a) * L / n
            w = max(3, int(W * .007 * (1.4 - i / n) * (1 if depth else .55)))
            dc.line([(px, py), (qx, qy)], fill=(112, 96, 70), width=w); da.line([(px, py), (qx, qy)], fill=255, width=w)
            if depth and 1 <= i <= 8:
                for s in (1 if i % 2 else -1,): twig(qx, qy, a + s * rg.uniform(.50, 1.05), L * (rg.uniform(.46, .64) if depth == 2 else rg.uniform(.30, .46)) * (1.12 - i * .05), depth - 1)
            if (not depth and i % 3 == 0) or (depth and i > 6):
                for s in (-1, 1): leaf(qx, qy, a + s * rg.uniform(.45, 1.2), W * rg.uniform(.7, 1.1) * size, .62 + .38 * (i / n) + rg.uniform(-.12, .08))
            px, py = qx, qy
        leaf(px, py, a, W * size, 1.02)

    twig(W * .5, W * .985, -math.pi / 2, W * reach, 2)
    rg.shuffle(leaves); leaves.sort(key=lambda q: q[4])          # darker, inner leaves first
    for x, y, a, L, shade, fat, hue, curl in leaves:
        w = L * .36 * fat; left, right, mid = [], [], []
        for i in range(19):
            t = i / 18; ww = w / 2 * math.sin(math.pi * min(1, t ** .82)) ** .85 * (1 - .25 * t); b = a + (t - .35) * curl
            px, py = x + math.cos(b) * L * t, y + math.sin(b) * L * t; nx, ny = -math.sin(b), math.cos(b)
            left.append((px + nx * ww, py + ny * ww)); right.append((px - nx * ww * .9, py - ny * ww * .9)); mid.append((px, py))
        pts = left + right[::-1]; m = int(L * .12) + 4
        x0, y0 = int(min(p[0] for p in pts)) - m, int(min(p[1] for p in pts)) - m; x1, y1 = int(max(p[0] for p in pts)) + m, int(max(p[1] for p in pts)) + m
        off = lambda ps: [(p[0] - x0, p[1] - y0) for p in ps]; sz = (x1 - x0, y1 - y0); box = (x0, y0, x1, y1)
        mask = Image.new('L', sz, 0); ImageDraw.Draw(mask).polygon(off(pts), fill=255)
        soft = ImageChops.offset(mask, int(L * .02), int(L * .06)).filter(ImageFilter.GaussianBlur(L * .05)).point(lambda v: int(v * .42))
        col.paste(Image.new('RGB', sz, (46, 58, 30)), box, soft)
        young = hue ** 3                                           # a few young leaves are paler and yellower
        base = [226 + 20 * young, 238 + 8 * young, 188 - 46 * young]
        c = lambda f: tuple(int(max(0, min(255, v * f * shade))) for v in base)
        tile = Image.new('RGB', sz, c(.95)); d = ImageDraw.Draw(tile)
        d.polygon(off(left + mid[::-1]), fill=c(.80))
        for i in range(2, 16, 2):                                  # veins, with a faint shine between them
            for side, f in ((left, .90), (right, 1.04)):
                d.line(off([mid[i], side[min(18, i + 3)]]), fill=c(f - .1), width=max(1, int(L * .012)))
        d.line(off(mid), fill=c(1.10), width=max(2, int(L * .024)))
        tile = tile.filter(ImageFilter.GaussianBlur(L * .008))
        if hue > .93: d2 = ImageDraw.Draw(tile); q = mid[13]; r = L * .05; d2.ellipse([q[0] - x0 - r, q[1] - y0 - r, q[0] - x0 + r, q[1] - y0 + r], fill=(150, 128, 78))
        col.paste(tile, box, mask); alp.paste(255, box, mask)
    # colour bleeds past the edge so small, far-off leaves do not get dark outlines
    bleed = Image.composite(col, col.filter(ImageFilter.GaussianBlur(W * .02)), alp)
    im = bleed.resize((N, N), Image.LANCZOS).convert('RGBA'); im.putalpha(alp.resize((N, N), Image.LANCZOS)); return im


out = Image.new('RGBA', (N * 2, N)); out.paste(twigs(11, 1.0, .76, .078), (0, 0)); out.paste(twigs(29, 1.35, .74, .084), (N, 0))
p = f'{ROOT}/assets/atlas/tex/sprig.webp'; out.save(p, quality=84, exact=True)
print('sprig ok', os.path.getsize(p))
