"""Makes the sky pictures behind the landmarks: the upper half of the CC0 Poly Haven skies, 4096 x 1024, with the
bright parts rolled off gently so clouds near the sun keep their shape. Needs ffmpeg, numpy and Pillow.
python tools/atlas/skies.py <folder with the *_4k.hdr files>"""
import os, subprocess, sys
import numpy as np
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
W, H = 4096, 2048
for name, src, k, sat in (('day', 'sunflowers_puresky', 1.7, 1.45), ('golden', 'evening_road_01_puresky', .95, 1.4), ('dusk', 'belfast_sunset_puresky', .37, 1.1)):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{sys.argv[1]}/{src}_4k.hdr', '-f', 'rawvideo', '-pix_fmt', 'gbrpf32le', '-'], capture_output=True, check=True).stdout
    a = np.frombuffer(raw, '<f4').reshape(3, H, W)[[2, 0, 1]].transpose(1, 2, 0)[:H // 2] * k
    l = np.maximum(a @ np.array([.2126, .7152, .0722]), 1e-5)[..., None]
    to = np.where(l < .35, 1 - np.exp(-l), .2953 + .70 * (1 - np.exp(-(l - .35) * .62)))   # shadows as before, a longer shoulder for the bright clouds
    c = np.maximum(to + (a / l * to - to) * sat, 0)
    if name == 'day': c, to = np.roll(c, W // 2, 1), np.roll(to, W // 2, 1)                  # by day the sun is behind the viewer, so the deep blue side belongs behind the building
    if name == 'day':                                                                      # rain-washed blue, and clouds that are white rather than cream
        warm = np.clip((c[..., :1] - c[..., 2:]) / np.maximum(to, 1e-4) * 4 + 1, 0, 1); c = c * (1 - warm) * np.array([.92, 1, 1.10]) + to * warm * np.array([1.0, 1.0, 1.02])
    over = np.clip((c.max(2, keepdims=True) - 1) / np.maximum(c.max(2, keepdims=True) - to, 1e-5), 0, 1)
    c = np.clip(c + (to - c) * over, 0, 1)                                                  # too-bright colours turn paler instead of clipping
    s = np.where(c < .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055)
    p = f'{ROOT}/assets/atlas/hdri/{name}.webp'
    Image.fromarray((s * 255 + np.random.default_rng(1).uniform(0, 1, s.shape)).clip(0, 255).astype('uint8')).save(p, quality=86, method=6)
    print(name, os.path.getsize(p))
