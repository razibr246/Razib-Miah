"""Downloads the open data behind the map of Bangladesh into a work folder (needs rasterio and Pillow; about a minute).
python tools/atlas/map_data.py WORK
Colour: EOxCloudless 2016 (CC BY 4.0; the later years are non-commercial, so keep to 2016). Height: Copernicus DEM GLO-90. Land cover: ESA WorldCover 2021 (CC BY 4.0).
Division outlines: geoBoundaries ADM1 (CC0)."""
import io, json, os, sys, urllib.request
os.environ.update(AWS_NO_SIGN_REQUEST='YES', GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR')
import numpy as np, rasterio
from PIL import Image
from rasterio.enums import Resampling
from concurrent.futures import ThreadPoolExecutor
NEAR = (87.8, 20.4, 92.9, 26.8); WIDE = (83.0, 16.8, 98.0, 30.0)      # west, south, east, north


def fetch(url, tries=4):
    for i in range(tries):
        try: return urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'}), timeout=60).read()
        except Exception as e:
            if i == tries - 1: raise
            print('again', str(e)[:60])


def satellite(box, nx, ny, px):
    W, S, E, N = box; out = Image.new('RGB', (nx * px, ny * px)); dx, dy = (E - W) / nx, (N - S) / ny
    def one(k):
        i, j = k % nx, k // nx; b = (W + dx * i, N - dy * (j + 1), W + dx * (i + 1), N - dy * j)
        return i, j, Image.open(io.BytesIO(fetch('https://tiles.maps.eox.at/wms?service=WMS&version=1.1.1&request=GetMap&layers=s2cloudless&styles=&srs=EPSG:4326'
                                                 f'&bbox={",".join(f"{v:.6f}" for v in b)}&width={px}&height={px}&format=image/jpeg'))).convert('RGB')
    with ThreadPoolExecutor(4) as ex:
        for i, j, im in ex.map(one, range(nx * ny)): out.paste(im, (i * px, j * px))
    return out


def grid(box, k, urls, how):
    """Reads many map tiles at k pixels a degree and lays them on one grid; a missing tile is open sea."""
    W, S, E, N = box; w, h = round((E - W) * k), round((N - S) * k); out = np.zeros((h, w), 'f4')
    def one(u):
        try:
            with rasterio.open(u) as d: b = d.bounds; return b, d.read(1, out_shape=(round((b.top - b.bottom) * k), round((b.right - b.left) * k)), resampling=how)
        except rasterio.errors.RasterioIOError: return None
    with ThreadPoolExecutor(12) as ex:
        for r in ex.map(one, urls):
            if r is None: continue
            b, a = r; x, y = round((b.left - W) * k), round((N - b.top) * k); x0, y0, x1, y1 = max(0, x), max(0, y), min(w, x + a.shape[1]), min(h, y + a.shape[0])
            if x1 > x0 and y1 > y0: out[y0:y1, x0:x1] = a[y0 - y:y1 - y, x0 - x:x1 - x]
    return out


def dem(box): W, S, E, N = box; return [f'https://copernicus-dem-90m.s3.amazonaws.com/{n}/{n}.tif' for la in range(int(S), int(np.ceil(N))) for lo in range(int(W), int(np.ceil(E))) for n in [f'Copernicus_DSM_COG_30_N{la:02d}_00_E{lo:03d}_00_DEM']]


if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True); p = lambda n: f'{out}/{n}'
    jobs = {'near.png': lambda: satellite(NEAR, 4, 5, 1024).resize((4080, 5120), Image.LANCZOS).save(p('near.png')),
            'wide.png': lambda: satellite(WIDE, 3, 3, 1000).resize((3000, 2640), Image.LANCZOS).save(p('wide.png')),
            'near_h.npy': lambda: np.save(p('near_h.npy'), grid(NEAR, 500, dem(NEAR), Resampling.average)),
            'wide_h.npy': lambda: np.save(p('wide_h.npy'), grid(WIDE, 100, dem(WIDE), Resampling.average)),
            'near_c.npy': lambda: np.save(p('near_c.npy'), grid(NEAR, 500, [f'https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_N{la:02d}E{lo:03d}_Map.tif' for la in (18, 21, 24) for lo in (87, 90)], Resampling.mode).astype('u1')),
            'adm1.geojson': lambda: open(p('adm1.geojson'), 'wb').write(fetch(json.loads(fetch('https://www.geoboundaries.org/api/current/gbOpen/BGD/ADM1/'))['gjDownloadURL']))}
    for n, f in jobs.items():
        if not os.path.exists(p(n)): f()
        print(n, os.path.getsize(p(n)), flush=True)
