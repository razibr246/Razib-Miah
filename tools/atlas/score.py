"""Synthesises the film's score from scratch (no samples, no licences): a tanpura drone, plucked strings, a bamboo-flute line, soft strings and a dhol pulse.
python tools/atlas/score.py OUT.wav SECONDS "cut,times,in,seconds"   (needs numpy)"""
import functools, sys, wave
import numpy as np
SR = 48000; out, T = sys.argv[1], float(sys.argv[2]); cuts = [float(x) for x in sys.argv[3].split(',')] if len(sys.argv) > 3 and sys.argv[3] else []
n = int(T * SR); L = np.zeros(n + SR * 8); R = np.zeros_like(L); rg = np.random.default_rng(7)
SA = 138.59                                    # C sharp
sc = [0, 2, 4, 7, 9]                           # raga Bhupali: sa re ga pa dha
hz = lambda d: SA * 2 ** ((sc[d % 5] + 12 * (d // 5)) / 12)


def put(x, t, g=1., pan=0.):
    i = int(t * SR)
    if i < 0 or i >= n: return
    x = x[:len(L) - i]; L[i:i + len(x)] += x * g * np.sqrt((1 - pan) / 2); R[i:i + len(x)] += x * g * np.sqrt((1 + pan) / 2)


def pluck(f, d=3.5, bright=.5):                # Karplus-Strong string
    N = int(SR / f); b = rg.uniform(-1, 1, N); k = np.convolve(np.r_[b, b, b], np.ones(3) / 3, 'same')[N:2 * N]; b = k * (1 - bright) + b * bright
    m = int(d * SR); o = np.empty(m // N * N + N)
    for i in range(0, len(o), N): o[i:i + N] = b; b = .9965 * (.5 * b + .5 * np.roll(b, 1))
    return o * np.minimum(1, np.arange(len(o)) / 60)


@functools.cache                               # only three notes, plucked ninety times
def drone(f, d=7.):                            # tanpura: buzzing partials that bloom one after another
    t = np.arange(int(d * SR)) / SR; o = np.zeros_like(t)
    for h in range(1, 22): o += np.sin(2 * np.pi * f * h * t * (1 + .00004 * h * h) + h) / h ** .85 * np.exp(-t * (.35 + .05 * h)) * (1 - np.exp(-t * (30 / h))) * (1 + .5 * np.sin(2 * np.pi * (.25 + .06 * h) * t + h))
    return o * .16


def flute(f, d, f0=None, vib=5.2):             # bansuri: slides in from the last note, breath, late vibrato
    t = np.arange(int((d + .35) * SR)) / SR; g = f if f0 is None else f + (f0 - f) * np.exp(-t * 16)
    ph = 2 * np.pi * np.cumsum(g * (1 + .006 * np.sin(2 * np.pi * vib * t) * np.clip((t - .35) * 2, 0, 1))) / SR
    e = np.clip(t / .09, 0, 1) * np.clip((d + .35 - t) / .35, 0, 1); w = rg.normal(0, 1, len(t)); w = np.convolve(w, np.ones(12) / 12, 'same')
    return (np.sin(ph) + .28 * np.sin(2 * ph) + .10 * np.sin(3 * ph) + .03 * np.sin(4 * ph) + w * .10) * e * (.88 + .12 * np.sin(2 * np.pi * 4.8 * t))


def pad(fs, d):
    t = np.arange(int(d * SR)) / SR; a, b = np.zeros_like(t), np.zeros_like(t)
    for f in fs:
        for det, q in ((-.0025, 0), (.0022, 1), (.0006, 0), (-.0009, 1)):
            for h in range(1, 7): (a if q == 0 else b).__iadd__(np.sin(2 * np.pi * f * (1 + det) * h * t + rg.uniform(0, 6)) / h ** 1.7)
    e = np.sin(np.pi * np.clip(t / d, 0, 1)) ** .6; return a * e, b * e


def drum(f=62, d=.9, hard=1.):
    t = np.arange(int(d * SR)) / SR; return np.sin(2 * np.pi * np.cumsum(f * (1 + 1.6 * np.exp(-t * 38))) / SR) * np.exp(-t * 6.5) + hard * .16 * rg.normal(0, 1, len(t)) * np.exp(-t * 95)


def tak(): t = np.arange(int(.18 * SR)) / SR; return (np.sin(2 * np.pi * 420 * t) * .5 + rg.normal(0, 1, len(t)) * .35) * np.exp(-t * 48)


beat = .875                                    # 21 frames, so every cut lands on a beat
bar = beat * 4; bars = int(T / bar) + 1; end = T - 9
for i in range(int(T / 1.9)):                  # drone, all through
    put(drone([hz(3) / 2, SA, SA, SA / 2][i % 4]), i * 1.9, .55 * min(1, .35 + i / 8), [-.35, .15, .3, -.05][i % 4])
prog = [[0, 3, 5], [4, 7, 5], [3, 6, 8], [0, 3, 7]]
for b in range(0, bars, 2):
    t = b * bar
    if t > T - 4: break
    g = np.interp(t, [0, 8, 30, T * .72, T - 14, T], [.02, .045, .06, .085, .08, .03]); a, c = pad([hz(d) / 2 for d in prog[b // 2 % 4]] + [hz(prog[b // 2 % 4][0]) / 4], bar * 2 + 1.6); put(a, t, g, -.6); put(c, t, g, .6)
pat = [0, 3, 5, 7, 5, 3, 4, 2]
for k in range(int((end - 8) / (beat / 2))):   # rolling strings
    t = 8 + k * beat / 2; b = int(t / bar); f = np.interp(t, [8, 14, T * .7, end], [.10, .19, .26, .20])
    if k % 8 in (6,) and b % 2: continue
    put(pluck(hz(pat[(k + b * 3) % 8] + prog[b // 2 % 4][0] % 3), 2.2, .35), t + rg.normal(0, .004), f * (1.15 if k % 4 == 0 else .8), .35 * np.sin(k * .7))
phr = [[(5, 2), (6, 1), (7, 3), (6, .5), (5, .5), (3, 1), (5, 4)], [(7, 1.5), (8, .5), (9, 2), (8, 1), (7, 1), (6, 1), (7, 5)], [(9, 1), (10, 3), (9, .5), (8, .5), (7, 1), (6, 1), (5, 5)], [(3, 1), (5, 1), (6, 1), (7, 1), (9, 2), (8, .5), (7, .5), (6, 1), (5, 4)]]
t = 3.2; k = 0; last = None
while t < T - 12:
    for d, l in phr[k % 4]:
        if t < T - 8: put(flute(hz(d) * 2 if k % 4 != 3 else hz(d) * 2, l * beat * .97, last), t, .125, .08)
        last = hz(d) * 2; t += l * beat
    t += beat * (4 if k % 2 else 2); k += 1; last = None
for b in range(int(16 / bar), int(end / bar)):  # dhol: enters gently and grows
    g = np.interp(b * bar, [16, 40, T * .75, end], [.22, .42, .62, .5])
    for q, s in ((0, 1), (1.5, .55), (2, .8), (3.25, .45)): put(drum(58 if q == 0 else 74), b * bar + q * beat, g * s, 0)
    for q in (1, 2.5, 3, 3.5, 3.75): put(tak(), b * bar + q * beat, g * .24, .25)
for c in cuts:                                 # a low swell and hit where each division opens
    m = int(1.6 * SR); w = np.convolve(rg.normal(0, 1, m), np.ones(40) / 40, 'same') * np.linspace(0, 1, m) ** 3; put(w, c - 1.6, .55, -.2); put(drum(40, 2.4, .5), c, .75); put(pluck(SA / 2, 5, .3), c, .45, .1); put(pluck(hz(3), 5, .3), c + .03, .3, -.2)
S = np.stack([L[:n], R[:n]]); m = int(3.2 * SR); t = np.arange(m) / SR   # room
ir = rg.normal(0, 1, (2, m)) * np.exp(-t * 2.1) * np.clip(t / .02, 0, 1); ir = np.stack([np.convolve(x, np.ones(9) / 9, 'same') for x in ir]); ir /= np.sqrt((ir ** 2).sum(1, keepdims=True)); N = n + m
wet = np.fft.irfft(np.fft.rfft(S, N) * np.fft.rfft(ir, N), N)[:, :n]; S = S + .38 * wet
f = np.clip(np.arange(n) / SR / 1.2, 0, 1) * np.clip((T - np.arange(n) / SR) / 5, 0, 1); S = np.tanh(S / np.percentile(np.abs(S), 99.7) * .82) * f * .86
with wave.open(out, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((S.T * 32767).astype('<i2').tobytes())
print('score', T, 's peak', round(float(np.abs(S).max()), 2))
