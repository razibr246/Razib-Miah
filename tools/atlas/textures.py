"""Turns the CC0 Poly Haven sources into the small shared webp set the site ships, and draws the
terracotta relief (temple walls) from scratch. Usage: python textures.py <source folder> <out folder>"""
import sys, os
import numpy as np
from PIL import Image, ImageFilter

src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
N = 1024


def load(n):
    return np.asarray(Image.open(f'{src}/{n}.jpg').convert('RGB').resize((N, N), Image.LANCZOS)).astype(float) / 255


def save(a, n, q=82):
    Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8')).save(f'{out}/{n}.webp', quality=q, method=6)


def neutral(a, mean, keep, contrast=1.0):
    """Pull a photo texture towards white so a tint shows its true colour while stains stay visible."""
    l = a.mean(2, keepdims=True)
    a = l + (a - l) * keep
    return np.clip((a - a.mean()) * contrast + mean, 0, 1)


SET = {   # name: (source, mean brightness or None, colour kept, contrast)
    'brick': ('medieval_red_brick', None, 1, 1), 'redbrick': ('red_brick_03', None, 1, 1),
    'oldbrick': ('castle_brick_02_red', None, 1, 1), 'plaster': ('painted_plaster_wall', .87, .35, .8),
    'aged': ('worn_plaster_wall', .72, .45, 1.15), 'concrete': ('concrete_wall_008', .74, .5, .9),
    'marble': ('marble_01', .82, .4, .7), 'stone': ('large_sandstone_blocks_01', .62, .35, 1),
    'tile': ('clay_roof_tiles_02', None, 1, 1), 'tin': ('box_profile_metal_sheet', .80, 0, .9),
    'wood': ('wood_planks', .66, .5, 1), 'paving': ('herringbone_brick', .56, .9, 1),
    'grass': ('leafy_grass', None, 1, 1), 'grass2': ('sparse_grass', None, 1, 1),
    'mud': ('brown_mud', None, 1, 1), 'bark': ('bark_brown_02', None, 1, 1),
}
for n, (s, mean, keep, con) in SET.items():
    c = load(s + '_col')
    if mean:
        c = neutral(c, mean, keep, con)
    save(c, n + '_col', 80)
    save(load(s + '_nor'), n + '_nor', 84)

# Terracotta: a 2 m square of moulded plaques, rosettes, lozenges and friezes like those on
# Kantajew and Puthia, drawn as a height map and then turned into colour and normals.
rng = np.random.default_rng(7)
y, x = np.mgrid[0:N, 0:N] / N
H = np.full((N, N), .35)


def smooth(e0, e1, v):
    t = np.clip((v - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


rows = [(.0, .05, 'bead'), (.05, .30, 'fig'), (.30, .36, 'leaf'), (.36, .61, 'rose'), (.61, .66, 'bead'), (.66, .91, 'loz'), (.91, 1.0, 'leaf')]
for y0, y1, kind in rows:
    m = (y >= y0) & (y < y1)
    v = (y - y0) / (y1 - y0)
    edge = smooth(0, .07, v) * smooth(0, .07, 1 - v)
    if kind == 'bead':
        u = (x * 24) % 1 - .5
        h = .45 + .4 * np.sqrt(np.clip(1 - (u * 2.1) ** 2 - ((v - .5) * 2.1) ** 2, 0, 1))
    elif kind == 'leaf':
        u = (x * 16) % 1 - .5
        w = .46 * np.sqrt(np.clip(1 - v, 0, 1))
        h = .42 + .35 * smooth(0, .12, w - abs(u)) - .15 * smooth(.05, .0, abs(u))
    else:
        n = 4
        cell = np.floor(x * n).astype(int)
        u = (x * n) % 1 - .5
        w = v - .5
        fr = np.maximum(abs(u), abs(w))
        h = .75 - .35 * smooth(.47, .44, fr) + .18 * smooth(.40, .38, fr) - .18 * smooth(.37, .35, fr)
        r, a = np.hypot(u, w), np.arctan2(w, u)
        ins = smooth(.36, .34, fr)
        if kind == 'rose':
            p = .5 + .5 * np.cos(a * 8)
            h += ins * (.30 * smooth(.33, .29, r / (.72 + .28 * p)) - .16 * smooth(.17, .15, r) + .32 * smooth(.09, .05, r))
        elif kind == 'loz':
            d = abs(u) + abs(w)
            h += ins * (.25 * smooth(.35, .33, d) - .2 * smooth(.26, .24, d) + .28 * smooth(.16, .12, d))
        else:                       # little standing figures under an arch
            for c in range(n):
                q = cell == c
                sw = rng.uniform(-.05, .05)
                f = np.zeros_like(x)
                for cx, cy, rx, ry in ((sw * .5, -.20, .055, .065), (sw * .3, -.06, .075, .10), (-.045, .14, .035, .15), (.05 + sw * .4, .14, .035, .15), (-.12, -.04 + sw, .07, .028), (.13, -.08 - sw, .08, .028)):
                    f = np.maximum(f, np.sqrt(np.clip(1 - ((u - cx) / rx) ** 2 - ((w - cy) / ry) ** 2, 0, 1)))
                arch = smooth(.02, 0, abs(np.hypot(u, np.minimum(w + .08, 0) * 1.1) - .27)) * (w < .3)
                h = np.where(q, h + ins * (.36 * f + .16 * arch), h)
    H = np.where(m, h * edge + .25 * (1 - edge), H)
noise = np.asarray(Image.fromarray((rng.random((N, N)) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.6))) / 255.
noise = (noise - noise.mean()) / noise.std()
H = H + .012 * noise
blur = lambda a, r: np.asarray(Image.fromarray((np.clip(np.tile(a, (3, 3)), 0, 1) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(r)))[N:2 * N, N:2 * N] / 255.
soft = blur(H, 1.2)
gx = (np.roll(soft, -1, 1) - np.roll(soft, 1, 1)) * 9
gy = (np.roll(soft, -1, 0) - np.roll(soft, 1, 0)) * 9
nz = 1 / np.sqrt(gx ** 2 + gy ** 2 + 1)
save(np.dstack([-gx * nz * .5 + .5, gy * nz * .5 + .5, nz * .5 + .5]), 'terra_nor', 88)
cav = np.clip((H - blur(H, 14)) * 1.7 + .62, .25, 1.05)[..., None]
patch = blur(np.clip(.5 + .22 * np.asarray(Image.fromarray((rng.random((16, 16)) * 255).astype('uint8')).resize((N, N), Image.BICUBIC)) / 255. - .11, 0, 1), 10)[..., None]
base = np.array([.86, .47, .30]) * (.72 + .56 * patch)
save(base * cav * (1 + .03 * noise[..., None]), 'terra_col', 84)
