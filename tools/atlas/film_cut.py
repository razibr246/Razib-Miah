"""Plans, renders and cuts the film. Everything is 24 frames a second and every cut lands on a beat of 21 frames.
python3 tools/atlas/film_cut.py plan            prints the shot list
python3 tools/atlas/film_cut.py render WORK     renders missing frames (hours; safe to stop and start again, so keep WORK out of /tmp)
python3 tools/atlas/film_cut.py cut WORK OUT    joins shots, titles and score into OUT/atlas-film.mp4 and .webm
python3 tools/atlas/film_cut.py cards WORK [a,b] takes the district pictures again into WORK/cards, with the film's grade
WORK/titles comes from titles.py. SKIES is described in film.py, MAP in film_map.py; PY may name a Python that has numpy."""
import json, os, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
A = json.load(open(f'{ROOT}/data/atlas.json')); FPS, BEAT = 24, 21
HERO = dict(dhaka=('dhaka', 'kishoreganj'), chattogram=('bandarban', 'chattogram'), rajshahi=('rajshahi', 'naogaon'), khulna=('bagerhat', 'khulna'),
            barishal=('barishal', 'bhola'), sylhet=('sylhet', 'sunamganj'), rangpur=('dinajpur', 'rangpur'), mymensingh=('mymensingh', 'netrokona'))


# The grade: lift the middle, cool the shadows and warm the lights, then let the bright parts glow a little, as a lens does.
GRADE = ("scale=1920:1080,format=gbrp,eq=gamma=1.17:contrast=1.10:saturation=1.15,colorbalance=rs=-0.015:bs=0.03:gm=-0.008:rh=0.02:gh=-0.012:bh=-0.005,split[a][b];"
         "[b]scale=480:270,colorlevels=rimin=0.56:gimin=0.56:bimin=0.56,gblur=sigma=11,scale=1920:1080:flags=bicubic[g];[a][g]blend=all_mode=screen:all_opacity=0.42,format=yuv420p,vignette=PI/9")

# a soft dark pool behind the opening and closing titles, so they read over the map: black, strongest in the middle
SCRIM = "split[x][y];[y]geq=r=0:g=0:b=0:a='175*exp(-pow((X-W/2)/(W*0.30),4)-pow((Y-H*0.53)/(H*0.27),4))'[z];[z][x]overlay=0:0:format=auto,"


def plan():
    out = [('open', 210, None)]
    for d in A['divs']:
        a, b = HERO[d['slug']]; rest = [s['slug'] for s in A['sites'] if s['div'] == d['slug'] and s['slug'] not in (a, b)]; h = (len(rest) + 1) // 2
        out += [(a, 105, d['slug'])] + [(s, 42, None) for s in rest[:h]] + [(b, 105, None)] + [(s, 42, None) for s in rest[h:]]
    return out + [('close', 168, None)]


def whole(f):
    """A JPEG that was still being written when the machine stopped has no end marker."""
    with open(f, 'rb') as h: h.seek(0, 2); n = h.tell(); h.seek(max(0, n - 2)); return n > 2 and h.read() == b'\xff\xd9'


def rested():
    """Hours of rendering would drain a laptop, so on battery below 30% it waits for the charger (macOS only)."""
    while True:
        try: o = subprocess.run(['pmset', '-g', 'batt'], capture_output=True, text=True).stdout
        except OSError: return
        k = o.split('%')[0].split()[-1:] if '%' in o else []
        if 'Battery Power' not in o or not k or int(k[0]) >= 30: return
        print('waiting for the charger', flush=True); time.sleep(60)


def render(work):
    bl = os.environ.get('BLENDER', 'blender'); film = f'{work}/film'; bad = []
    for k, n, _ in sorted(plan(), key=lambda p: p[0] in ('open', 'close')):
        d = f'{film}/{k}'; os.makedirs(d, exist_ok=True); have = lambda: len([f for f in os.listdir(d) if f.endswith('.jpg')])
        for f in os.listdir(d):
            if not whole(f'{d}/{f}'): os.remove(f'{d}/{f}')
        script = ['film_map.py', '--', film, k, str(n)] if k in ('open', 'close') else ['film.py', '--', film, f'{k}:{n}', '--samples', '12']; t = time.time()
        for _ in range(2):                     # a second try, so one crash does not stop the night's work
            if have() >= n: break
            rested(); subprocess.run([bl, '-b', '--factory-startup', '-P', f'{HERE}/{script[0]}', *script[1:]], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        print(k, have(), 'of', n, f'{time.time() - t:.0f}s', flush=True)
        if have() < n: bad.append(k)
    print('MISSING', bad, flush=True); return not bad


def cut(work, out):
    P = plan(); seg = f'{work}/seg'; os.makedirs(seg, exist_ok=True); T, t, hits = [], 0, []
    for k, n, d in P:
        if d or k == 'close': hits.append(round(t / FPS, 3))
        t += n
    for k in ('open', 'close'): subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{work}/titles/{k}.png', '-vf', f'format=rgba,{SCRIM}null', f'{work}/titles/{k}-pool.png'], check=True)
    def one(i):
        k, n, d = P[i]; L = n / FPS; ins = ['-framerate', '24', '-i', f'{work}/film/{k}/%04d.jpg', '-loop', '1', '-t', str(L), '-framerate', '24', '-i', f'{work}/titles/{k}{"-pool" if k in ("open", "close") else ""}.png']
        a, b = (3.6, L - .7) if k == 'open' else (.8, L - 1.2) if k == 'close' else (.12, L - .22); f = 1.1 if k in ('open', 'close') else .28
        g = GRADE + (',fade=in:0:30' if k == 'open' else f',fade=out:{n - 30}:30' if k == 'close' else ',fade=in:0:8' if d else '')
        fc = f'[0]{g}[v];[1]format=rgba,fade=in:st={a}:d={f}:alpha=1,fade=out:st={b - f * .5}:d={f * .7}:alpha=1[t];[v][t]overlay=0:0:format=auto'
        if d: ins += ['-loop', '1', '-t', str(L), '-framerate', '24', '-i', f'{work}/titles/div-{d}.png']; fc += f'[w];[2]format=rgba,fade=in:st=0.25:d=0.6:alpha=1,fade=out:st={L - 1.3}:d=0.6:alpha=1[q];[w][q]overlay=0:0:format=auto'
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', *ins, '-filter_complex', fc + ',format=yuv420p[o]', '-map', '[o]', '-frames:v', str(n), '-r', '24', '-c:v', 'libx264', '-crf', '12', '-preset', 'veryfast', f'{seg}/{i:03d}.mp4'], check=True)
    with ThreadPoolExecutor(3) as ex: list(ex.map(one, range(len(P))))
    open(f'{seg}/list.txt', 'w').write(''.join(f"file '{seg}/{i:03d}.mp4'\n" for i in range(len(P)))); L = t / FPS
    if not os.path.exists(f'{work}/score.wav'): subprocess.run([os.environ.get('PY', sys.executable), f'{HERE}/score.py', f'{work}/score.wav', str(L), ','.join(map(str, hits))], check=True, cwd=work)
    src = ['ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', f'{seg}/list.txt', '-i', f'{work}/score.wav', '-shortest', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709']
    # less rumble and a little more air, so the flute carries on small speakers; then level it for the web
    lo = 'highpass=f=32,bass=g=-5:f=110,treble=g=4:f=2600,loudnorm=I=-16:TP=-1.5'
    subprocess.run(src + ['-vf', 'hqdn3d=1.2:1:2.5:2.5,scale=1280:720:flags=lanczos', '-c:v', 'libx264', '-crf', '26', '-preset', 'slow', '-maxrate', '2400k', '-bufsize', '4800k', '-c:a', 'aac', '-b:a', '160k', '-ar', '48000', '-af', lo, '-movflags', '+faststart', f'{out}/atlas-film.mp4'], check=True)
    # leaves cost a lot of bits: a touch of noise reduction and a rate cap keep the file well under 100 MB
    subprocess.run(src + ['-vf', 'hqdn3d=1.2:1:2.5:2.5', '-c:v', 'libsvtav1', '-crf', '40', '-maxrate', '3000k', '-bufsize', '6000k', '-preset', '7', '-g', '240', '-pix_fmt', 'yuv420p10le', '-c:a', 'libopus', '-b:a', '128k', '-ar', '48000', '-af', lo, f'{out}/atlas-film.webm'], check=True)
    print('film', L, 's')


def cards(work, only=None):
    """The 640 x 400 pictures under the stage, and a 1440 x 900 of Dhaka for the cover."""
    raw, out = f'{work}/stills', f'{work}/cards'; os.makedirs(raw, exist_ok=True); os.makedirs(out, exist_ok=True); todo = only or [s['slug'] for s in A['sites']]
    subprocess.run([os.environ.get('BLENDER', 'blender'), '-b', '--factory-startup', '-P', f'{HERE}/film.py', '--', raw, *todo, '--still', '--size', '1440x900', '--samples', '32'], stdout=subprocess.DEVNULL, check=True)
    g = GRADE.replace('1920:1080', '1440:900').replace('480:270', '360:225')
    def one(k, w, name, q):
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{raw}/{k}.jpg', '-filter_complex', f'{g},scale={w}:-2:flags=lanczos,unsharp=3:3:0.35', f'{raw}/{name}.png'], check=True)
        subprocess.run(['cwebp', '-quiet', '-q', str(q), f'{raw}/{name}.png', '-o', f'{out}/{name}.webp'], check=True)
    for k in todo: one(k, 640, k, 80)
    if 'dhaka' in todo: one('dhaka', 1440, 'atlas-cover', 84); one('dhaka', 720, 'atlas-cover-720', 82)


if __name__ == '__main__':
    if sys.argv[1] == 'plan': P = plan(); print(P, len(P), sum(p[1] for p in P), 'frames', sum(p[1] for p in P) / FPS, 's')
    elif sys.argv[1] == 'render': render(sys.argv[2])
    elif sys.argv[1] == 'cards': cards(sys.argv[2], sys.argv[3].split(',') if len(sys.argv) > 3 else None)
    else: cut(sys.argv[2], sys.argv[3])
