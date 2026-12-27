# Bianchi, Suzuka 2014. V6 engine = hillclimb V6 formula car, Ears68, Freesound 185152 (CC0). Rain, thunder, wind, birds = Freesound CC0 via RezSFX.
from sfxlib import *
import subprocess, re
from scipy.signal import fftconvolve
D = 81.0; T = tt(D); N = len(T); CUT = 60.8; END = 67.5; S = '/home/claude/snd/'; FS = S + 'rezsfx/packs/field/audio/'
rg = np.random.default_rng(11)
def load(f, a=0, d=None):
    c = ['ffmpeg', '-v', 'error', '-ss', str(a)] + (['-t', str(d)] if d else []) + ['-i', f, '-ac', '1', '-ar', '44100', '-f', 'f32le', '-']; x = np.frombuffer(subprocess.run(c, capture_output=True, check=True).stdout, np.float32).astype(float); return x / (np.sqrt((x ** 2).mean()) + 1e-9) * .12
def cv(p): return np.interp(T, [a for a, b in p], [b for a, b in p])
m = Mix(D)
js = open('../ep_jb.js').read(); env_ = dict(T_ST=12.4, T_GO=19.0, T_OV=25.5, T_TY=32.5, T_42=40.0, T_43=50.0, OFF=58.6)
VK = eval(re.search(r'const VK = (\[\[.*?\]\]);', js).group(1), {}, env_); v = np.interp(T, [p for p, q in VK], [q for p, q in VK]); v = np.where((T >= 12.4) & (T < 18.99), 0, v)
gear = np.clip(1 + np.floor(v / 36), 1, 8); fr = (v / 36) % 1; rpm = 8400 + 3400 * fr; park = 4300 + 260 * np.sin(T * 3) + 2600 * np.maximum(0, np.sin(T * 2.6 - .6)) ** 8; rpm = np.where(v < 5, park, rpm)
k = np.exp(-np.arange(int(.07 * SR)) / (.011 * SR)); k /= k.sum(); rpm = fftconvolve(np.concatenate([np.full(len(k), rpm[0]), rpm]), k)[len(k):len(k) + N]; rpm *= 1 + .005 * lp(noise(D), 9) * 14
rpm = np.where(T > 58.6, rpm * (1 + .10 * np.sin((T - 58.6) * 9) * np.exp(-(T - 58.6) * .8)), rpm)
def tape(x, sec):
    X = int(.012 * SR); f = np.sin(np.linspace(0, np.pi / 2, X)) ** 2; parts = [x[:int(.4 * SR)].copy()]; n = len(parts[0])
    while n < sec * SR:
        L = int(rg.uniform(.22, .55) * SR); a = rg.integers(0, len(x) - L - 260); ref = parts[-1][-X:]; cand = np.lib.stride_tricks.sliding_window_view(x[a:a + X + 240], X); c = cand @ ref; b = a + int(np.argmax(c)); y = x[b:b + L].copy(); y[:X] = y[:X] * f + ref * (1 - f); parts[-1] = parts[-1][:-X]; parts.append(y); n += len(y) - X
    return np.concatenate(parts)
fire = rpm / 60 * 3; eng = np.zeros(N); R_ = S + 'cabin-tones/recordings/'
for f, f0, w in ((R_ + 'f1_v6_a.mp3', 188.4, np.interp(fire, [200, 330], [1, .15])), (R_ + 'f1_v6_b.mp3', 285.7, np.interp(fire, [200, 300, 480], [.3, 1, .35])), (R_ + 'f1_v6_c.mp3', 351.8, np.interp(fire, [260, 420], [.2, 1]))):
    tp = tape(load(f), 34); pos = np.cumsum(fire / f0) % (len(tp) - 2); eng += np.interp(pos, np.arange(len(tp)), tp) * w
eng = lp(eng, 6500); ph = np.cumsum(rpm / 60 * 8.3) / SR * 2 * np.pi; eng += .010 * np.sin(ph) * np.clip(v / 200, 0, 1)
acc = np.gradient(fftconvolve(v, np.ones(4410) / 4410, 'same')) * SR; thr = np.interp(acc, [-60, -15, 0, 12], [.34, .45, .62, 1]); thr = np.where(T < 12.4, .42, thr); thr = np.where((T >= 12.4) & (T < 19), .26, thr); thr = np.where(T > 58.6, np.interp(T, [58.6, 59.2, 60.8], [.8, .3, .25]), thr); thr = fftconvolve(thr, np.ones(1764) / 1764, 'same')
gate = (T < CUT).astype(float); cutg = np.ones(N); drv = (T > 19.2) & (T < 58.6); ups = np.where((np.diff(gear) > 0) & drv[1:])[0]; dns = np.where((np.diff(gear) < 0) & drv[1:])[0]
for i in ups: cutg[i:i + int(.045 * SR)] = .25
m.add(eng * thr * cutg * gate, 0, 1.0); bf = [load(R_ + f'bf{i}.mp3') for i in (1, 2, 3, 4)]
for j, i in enumerate(dns): b_ = lp(bf[j % 4], 4800)[:int(.3 * SR)]; m.add(b_ * .5 * np.exp(-np.arange(len(b_)) / SR * 10), i / SR, .6)
def fade(x, a, r): n = len(x); e = np.ones(n); A = int(a * SR); Rr = int(r * SR); e[:A] = np.linspace(0, 1, A); e[-Rr:] *= np.linspace(1, 0, Rr); return x * e
def bed(x, sec, xf=1.0):
    X = int(xf * SR); out = np.zeros(int(sec * SR) + len(x)); p = 0; w = np.sin(np.linspace(0, np.pi / 2, X)); y = x.copy(); y[:X] *= w; y[-X:] *= w[::-1]
    while p < sec * SR: out[p:p + len(y)] += y; p += len(y) - X
    return out[:int(sec * SR)]
rl = cv([[0, 1], [12.4, .95], [18.9, .8], [19, .40], [25.5, .35], [31, .75], [40, .9], [60.8, 1], [81, 1]]) * gate
m.add(lp(bed(load(FS + 'evening-rain-91113.ogg'), D), 3600) * rl, 0, .26); m.add(lp(bed(load(FS + 'big-rain-drops-2-396483.ogg'), D), 5000) * rl, 0, .20)
wn = lp(bed(load(FS + 'sound-of-strong-wind-344887.ogg'), D), 1300); w2 = bed(load(FS + 'wind-deep-blow-432056.ogg'), D, .6); vv = (v / 260) ** 1.5 * gate; m.add(wn * vv, 0, .65); m.add(w2 * vv, 0, .75)
for a, f, st, d, w in ((1.0, 'ambient-rolling-thunder-432106', 0, 6.8, .55), (13.6, 'distant-thunder-195522', 0, 9, .55), (30.0, 'distant-thunder-ambience-396485', 2, 8, .45), (44.8, 'ambient-rolling-thunder-432106', 0, 6.8, .7), (53.0, 'distant-thunder-195522', 4, 5.5, .5)): x = load(FS + f + '.ogg', st, d); m.add(fade(x, .3, 2.0), a, w)
c1 = load(FS + 'crowd-noise-at-parade-340969.ogg', 1, 6); m.add(lp(fade(c1, .8, 1.5), 1800), 12.6, .16)
m.add(fade(load(FS + 'racingcar-v-319393.ogg', 4, 5), .5, 2), 25.6, .55)
br = load(FS + 'man-gasp-of-breath-401333.ogg')
for a, w in ((13.0, .35), (17.9, .35), (57.6, .4), (58.85, .8)): m.add(br, a, w)
sq = load(S + 'mr/public/sounds/tyre_squeal.mp3'); x = lp(sq[int(1.0 * SR):int(1.55 * SR)], 2600); m.add(fade(x, .05, .2), 58.65, .30)
dr = load(FS + 'bike-tire-on-dirt-road-218301.ogg', 8, 5); dr = np.interp(np.arange(int(2.0 * SR)) * 1.5, np.arange(len(dr)), dr); L = int((CUT - 59.35) * SR); m.add(dr[:L] * np.linspace(.3, 1.5, L), 59.35, .9); pu = load(FS + 'ext-rain-in-puddle-202898.ogg', 2, 3); m.add(lp(pu, 3000)[:L] * np.linspace(.4, 1.4, L), 59.35, .5); r_ = load(FS + 'car-engine-at-medium-rpm-from-inside-401547.ogg', .2, 2); m.add(lp(r_, 160)[:L] * np.linspace(.3, 1.4, L), 59.35, .9)
m.buf[int(CUT * SR):] = 0
b1 = load(FS + 'birds-singing-in-glen-250777.ogg')
for a, st in ((END - .1, 0), (END + 5.0, 1.5), (END + 9.4, .5)): x = b1[int(st * SR):]; x = x[:int((D - a) * SR)]; m.add(fade(x, .8, 1.2), a, .28)
m.save('sfx_jb.wav'); print('ups', len(ups), 'downs', len(dns))
mu = Mix(D); hz = lambda n: 440 * 2 ** ((n - 69) / 12)
def strg(n, sec, a=.9, rel=.9): t = tt(sec); f = hz(n); p = 2 * np.pi * np.cumsum(f * (1 + .003 * np.sin(2 * np.pi * 5.2 * t) * np.minimum(1, t / 1.2))) / SR; return lp(sum(np.sin(k * p * (1 + d)) / k ** 1.25 for k in range(1, 7) for d in (-.0018, .002)), 2200) * np.sin(np.pi / 2 * np.minimum(1, t / a)) ** 2 * np.sin(np.pi / 2 * np.minimum(1, (sec - t) / rel)) ** 2
def pno(n): t = tt(4.5); f = hz(n); return sum(a * np.sin(2 * np.pi * f * h * (1 + .0004 * h * h) * t) * np.exp(-t * (1.0 + .55 * h)) for h, a in ((1, 1), (2, .42), (3, .18), (4, .09), (5, .04))) * np.minimum(1, t / .005) * np.minimum(1, (4.5 - t) / .3)
def pulse(): t = tt(.34); return np.sin(2 * np.pi * (48 * t + 3 * (1 - np.exp(-t * 28)))) * np.exp(-t * 11)
def chords(seq, t0, step, w):
    for i, ch in enumerate(seq):
        for n in ch: mu.add(strg(n, step + .9), t0 + i * step, w)
chords([[45, 52, 57], [41, 48, 57], [38, 50, 57]], 0, 4.2, .10)
for a, n in ((.4, 69), (2.4, 72), (4.6, 71), (6.6, 67), (8.8, 69), (10.6, 64)): mu.add(pno(n), a, .20)
chords([[41, 53, 57, 60], [43, 55, 59, 62]], 12.6, 3.2, .10)
for a, n in ((13.0, 72), (13.9, 77), (14.8, 81), (15.7, 79), (16.6, 74), (17.5, 79)): mu.add(pno(n), a, .24)
chords([[45, 57, 60], [41, 57, 60], [43, 55, 62], [40, 56, 59]] * 2, 19, 4.4, .085); chords([[45, 57, 64], [41, 60, 65]], 53.0, 3.7, .11)
x = 19.2
while x < CUT - .1:
    e = (x - 19.2) / 41.6; mu.add(pulse(), x, .32 + .45 * e)
    if x > 40: mu.add(pulse(), x + .19, .30 * e)
    x += .80 - .30 * e
t = tt(8); fz = 98 * 4 ** ((t / 8) ** 1.3); mu.add(np.sin(2 * np.pi * np.cumsum(fz) / SR) * (t / 8) ** 2 * np.minimum(1, (8 - t) / .004), CUT - 8, .20)
mu.buf[int(CUT * SR):] = 0; mu.add(pno(41), CUT + 1.0, .6); mu.add(pno(53), CUT + 1.0, .28); mu.add(pno(60), CUT + 3.4, .22)
chords([[41, 53, 60, 69], [45, 52, 60, 64], [46, 53, 62, 65], [43, 55, 62, 67], [41, 53, 60, 65]], END - .2, 2.6, .10)
for a, n in ((.2, 72), (1.2, 77), (2.2, 76), (3.2, 72), (4.6, 69), (5.8, 74), (6.8, 77), (7.8, 79), (9.0, 81), (10.6, 77)): mu.add(pno(n), END + a, .32)
t = tt(2.4); ir = lp(np.random.default_rng(2).standard_normal(len(t)), 2400) * np.exp(-t * 2.6); ir /= np.sqrt((ir ** 2).sum()); rv = fftconvolve(mu.buf, ir)[:N]; g = np.ones(N); g[int(CUT * SR):int((CUT + .98) * SR)] = 0; mu.buf = (mu.buf + .32 * rv) * g * cv([[0, 0], [.3, 1], [79.4, 1], [80.9, 0], [81, 0]]); mu.save('bed_jb.wav')
