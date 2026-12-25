"""Turns the open data from map_data.py into the pictures and heights the map is built from (needs numpy, scipy, Pillow, rasterio, shapely).
python tools/atlas/map_bake.py WORK"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from rasterio import features
from rasterio.transform import from_bounds
from shapely.geometry import shape, mapping
from shapely.ops import unary_union
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.dont_write_bytecode = True
from map_data import NEAR, WIDE
W = sys.argv[1]; p = lambda n: f'{W}/{n}'
ss = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
lum = lambda c: c @ np.array([.3, .59, .11], 'f4')
SLUG = {'BD-A': 'barishal', 'BD-B': 'chattogram', 'BD-C': 'dhaka', 'BD-D': 'khulna', 'BD-E': 'rajshahi', 'BD-F': 'rangpur', 'BD-G': 'sylhet', 'BD-H': 'mymensingh'}


def big(a, shp, order=1): return nd.zoom(a.astype('f4'), (shp[0] / a.shape[0], shp[1] / a.shape[1]), order=order)


# heights and what covers the ground, 500 cells a degree
H = np.maximum(np.load(p('near_h.npy')), 0); C = np.load(p('near_c.npy')); h, w = H.shape; T = from_bounds(*NEAR, w, h)
water = (C == 80) | (C == 0); divs = {SLUG[f['properties']['shapeISO']]: shape(f['geometry']).buffer(0) for f in json.load(open(p('adm1.geojson')))['features']}
land = features.rasterize([mapping(unary_union([d.buffer(.004) for d in divs.values()]))], (h, w), transform=T).astype(bool)
# the outline file is coarse in the delta, so there every bit of dry ground counts and the real waterline decides the coast
px = lambda W_, S_, E_, N_: (slice(round((NEAR[3] - N_) * 500), round((NEAR[3] - S_) * 500)), slice(round((W_ - NEAR[0]) * 500), round((E_ - NEAR[0]) * 500)))
for b in ((89.9, 21.6, 91.35, 22.95), (90.3, 22.9, 90.8, 23.3), (91.3, 21.3, 91.95, 22.6)): land[px(*b)] = True
# the sea is the wide open water joined to the bay; rivers narrower than about 6 km stay on the land
disc = np.hypot(*np.mgrid[-13:14, -13:14]) <= 13; core = nd.binary_erosion(water, disc[::1]); lab, _ = nd.label(core); sea = np.isin(lab, np.unique(lab[-300:][core[-300:]])); sea = nd.binary_dilation(sea, disc) & water
plate = land & ~sea; lab, n = nd.label(plate); size = nd.sum(plate, lab, range(1, n + 1)); plate = np.isin(lab, 1 + np.where(size > 160)[0])
soft = nd.gaussian_filter(big(plate, (5120, 4080)), 2.4)                     # smooth coast, four times finer than it is drawn
wet = (water & plate).astype('f4'); b = px(88.7, 22.1, 89.75, 23.0); wet[b] = np.maximum(wet[b] * .35, nd.binary_opening(wet[b] > 0, iterations=2))   # shrimp ponds, unlike rivers, stay faint
river = nd.gaussian_filter(big(wet, (5120, 4080)), 1.3)

# colour: lift the haze off the satellite picture, separate field from forest, make the rivers clear and deep
sat = np.asarray(Image.open(p('near.png')), 'f4') / 255; lo, hi = np.percentile(sat[soft > .5], (.4, 99.6), axis=0); c = np.clip((sat - lo * .92) / (hi - lo * .92), 0, 1) ** .92
g = lum(c)[..., None]; c = np.clip(g + (c - g) * 1.75, 0, 1); cov = lambda *k: nd.gaussian_filter(big(np.isin(C, k), (5120, 4080)), 2.2)[..., None]
tree, crop, mang, town = cov(10), cov(30, 40), cov(95), cov(50)
c = c * (1 + tree * (np.array([-.42, -.10, -.42]))) * (1 + crop * np.array([.18, .16, -.30])) * (1 - mang) + mang * np.array([.075, .23, .10]) * (.45 + 1.5 * g) * (1 + town * np.array([.20, .02, -.02]))
detail = lum(sat) / nd.gaussian_filter(lum(sat), 14); c = np.clip(c * (detail[..., None] ** 1.5), 0, 1); c[..., 2] = np.minimum(c[..., 2], c[..., 1] * .82); c[..., 0] = np.minimum(c[..., 0], c[..., 1] * 1.45); r = ss(.25, .7, river)[..., None]
c = c * (1 - r) + r * np.array([.055, .27, .30]) * (.75 + .5 * g)
Image.fromarray((np.dstack([c, soft]) * 255).astype('u1')).save(p('map_near.png')); Image.fromarray((np.clip(river, 0, 1) * 255).astype('u1')).save(p('map_river.png'))
np.save(p('map_h.npy'), nd.gaussian_filter(H, .8)[::2, ::2]); np.save(p('map_soft.npy'), soft)

# the country around: colour from height (plain, forest, bare rock, snow), fine marks from the satellite
Hw = np.maximum(np.load(p('wide_h.npy')), 0); sw = np.asarray(Image.open(p('wide.png')).resize(Hw.shape[::-1], Image.LANCZOS), 'f4') / 255; L = lum(sw); fine = np.clip(L / np.maximum(.03, nd.gaussian_filter(L, 5)), .5, 1.7)
stops = [(0, (.16, .20, .11)), (120, (.17, .19, .10)), (500, (.07, .14, .06)), (2200, (.08, .13, .07)), (3600, (.24, .20, .13)), (4900, (.40, .33, .24)), (5500, (.86, .89, .93)), (9000, (1, 1, 1))]
cw = np.stack([np.interp(Hw, [s[0] for s in stops], [s[1][k] for s in stops]) for k in range(3)], -1) * fine[..., None]
bay = nd.binary_opening(Hw <= 0, iterations=6); bay = nd.binary_dilation(bay, iterations=5) & (Hw <= 0); 
x0, y0, k = round((NEAR[0] - WIDE[0]) * 100), round((WIDE[3] - NEAR[3]) * 100), 5; mouth = (water & ~plate & nd.binary_dilation(sea, iterations=20))[:h // k * k, :w // k * k].reshape(h // k, k, w // k, k).mean((1, 3)) > .5   # the river mouths, seen in finer data
bay[y0:y0 + mouth.shape[0], x0:x0 + mouth.shape[1]] |= mouth; Hw = np.where(bay, 0, Hw); far = nd.distance_transform_edt(bay); shelf = np.exp(-far / 26)[..., None]
cw = np.where(bay[..., None], np.array([.006, .035, .055]) + shelf * np.array([.03, .20, .20]), cw)
Image.fromarray((np.clip(cw, 0, 1) * 255).astype('u1')).save(p('map_wide.png')); Image.fromarray((nd.gaussian_filter(bay.astype('f4'), .8) * 255).astype('u1')).save(p('map_bay.png')); np.save(p('map_wide_h.npy'), nd.gaussian_filter(Hw, .7))

# outlines: the coast from the soft edge, division borders where two divisions meet
edge = [shape(s) for s, v in features.shapes((soft > .5).astype('u1'), transform=from_bounds(*NEAR, 4080, 5120)) if v == 1]
edge = [e.simplify(.0022) for e in edge if e.area > 2e-4]; inside = unary_union(edge).buffer(-.006); keys = list(divs); lines = []
for i, a in enumerate(keys):
    for b in keys[i + 1:]:
        q = divs[a].buffer(.001).intersection(divs[b].buffer(.001)).intersection(inside)
        m = divs[a].boundary.intersection(divs[b].buffer(.003)).intersection(inside)
        for s in getattr(m, 'geoms', [m]):
            if s.geom_type == 'LineString' and s.length > .01: lines.append([list(map(lambda v: round(v, 4), xy)) for xy in s.simplify(.0015).coords])
json.dump({'edge': [[[round(x, 4), round(y, 4)] for x, y in e.exterior.coords] for e in edge], 'borders': lines}, open(p('map_lines.json'), 'w'))
print('plates', len(edge), 'edge points', sum(len(e.exterior.coords) for e in edge), 'borders', len(lines), 'plate share', plate.mean().round(3))

# the same map for the web page: one picture (coast cut out in its transparency), one of heights and rivers, one outline file
web = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), 'assets/atlas/map'); os.makedirs(web, exist_ok=True); size = (1632, 2048)
near = Image.open(p('map_near.png')); rgb = np.asarray(near.convert('RGB'), 'f4'); al = np.asarray(near.split()[3], 'f4') / 255; far_ = nd.distance_transform_edt(al < .5, return_distances=False, return_indices=True); rgb = np.where(al[..., None] < .5, rgb[far_[0], far_[1]], rgb)   # colour runs on past the coast, so no dark fringe shows
Image.fromarray(rgb.astype('u1')).resize(size, Image.LANCZOS).save(f'{web}/land.webp', quality=80, method=6)
hh = np.asarray(Image.fromarray((np.sqrt(np.clip(np.load(p('map_h.npy')), 0, 1000) / 1000)).astype('f4')).resize((816, 1024), Image.BILINEAR)); g2 = lambda a: np.asarray(Image.fromarray(a.astype('f4')).resize((816, 1024), Image.LANCZOS))
Image.fromarray((np.clip(np.dstack([hh, g2(river), g2(al)]), 0, 1) * 255).astype('u1')).save(f'{web}/shape.webp', lossless=False, quality=93, method=6, exact=True)
ids = features.rasterize([(mapping(d.buffer(.02)), 1 + sorted(divs).index(k)) for k, d in divs.items()], (1024, 816), transform=from_bounds(*NEAR, 816, 1024)); ids = np.where(ids == 0, 0, ids); Image.fromarray((ids * 28).astype('u1')).save(f'{web}/divisions.png', optimize=True)
divl = {}
for k, d in divs.items():
    s = d.simplify(.012); s = max(getattr(s, 'geoms', [s]), key=lambda q: q.area); divl[k] = [[round(x, 3), round(y, 3)] for x, y in s.exterior.coords]
rnd = lambda ls: [[[round(x, 3), round(y, 3)] for x, y in l] for l in ls]
json.dump({'box': NEAR, 'edge': rnd([e.simplify(.004).exterior.coords for e in edge]), 'borders': rnd(lines), 'order': sorted(divs), 'divs': divl}, open(f'{web}/lines.json', 'w'), separators=(',', ':'))
wide = Image.open(p('map_wide.png')); wide.resize((1024, 901), Image.LANCZOS).save(f'{web}/around.webp', quality=72, method=6)
print({f: os.path.getsize(f'{web}/{f}') for f in sorted(os.listdir(web))})
