# Lauda 1976. Engine = F1 V8 race start, Ears68, Freesound 181187 (CC0), re-pitched to one bank of a flat-12. Rain, thunder, wind, birds = Freesound CC0 via RezSFX.
from sfxlib import *
import subprocess, re
from scipy.signal import fftconvolve
D = 105.0; T = tt(D); N = len(T); CUT = 49.2; HOSP = 55.0; MZ = 66.5; END = 92.0; S = '/home/claude/snd/'; FS = S + 'rezsfx/packs/field/audio/'
rg = np.random.default_rng(11)
def load(f, a=0, d=None):
    c = ['ffmpeg', '-v', 'error', '-ss', str(a)] + (['-t', str(d)] if d else []) + ['-i', f, '-ac', '1', '-ar', '44100', '-f', 'f32le', '-']; x = np.frombuffer(subprocess.run(c, capture_output=True, check=True).stdout, np.float32).astype(float); return x / (np.sqrt((x ** 2).mean()) + 1e-9) * .12
def cv(p): return np.interp(T, [a for a, b in p], [b for a, b in p])
m = Mix(D)
js = open('../ep_nl.js').read(); env_ = dict(GO=14.2, T_P=22.0, T_L2=28.5, T_B=35.0, T_C=41.0, OFF=47.5, T_H=55.0, T_M=66.5, GO2=72.4, T_M2=79.0, T_M3=85.0, T_END=92.0)
VK = eval(re.search(r'const VK = (\[\[.*?\]\]);', js).group(1), {}, env_); v = np.interp(T, [p for p, q in VK], [q for p, q in VK]); v = np.where((T >= 22.0) & (T < 28.5), 0, v)
gear = np.clip(1 + np.floor(v / 47), 1, 6); fr = (v / 47) % 1; rpm = 8200 + 3600 * fr; park = 2900 + 200 * np.sin(T * 3) + 2600 * np.maximum(0, np.sin(T * 2.2 - .6)) ** 8
for g0 in (14.2, 72.4): park += 5200 * np.clip((T - g0 + 1.6) / 1.2, 0, 1) * (T < g0 + 1)
park += 4500 * np.clip((T - 27.5) / .5, 0, 1) * (T < 28.5); rpm = np.where(v < 5, park, rpm)
k = np.exp(-np.arange(int(.07 * SR)) / (.011 * SR)); k /= k.sum(); rpm = fftconvolve(np.concatenate([np.full(len(k), rpm[0]), rpm]), k)[len(k):len(k) + N]; rpm *= 1 + .005 * lp(noise(D), 9) * 14
rpm = np.where((T > 47.5) & (T < 50), rpm * (1 + .10 * np.sin((T - 47.5) * 9) * np.exp(-(T - 47.5) * .8)), rpm)
def tape(x, sec):
    X = int(.012 * SR); f = np.sin(np.linspace(0, np.pi / 2, X)) ** 2; parts = [x[:int(.4 * SR)].copy()]; n = len(parts[0])
    while n < sec * SR:
        L = int(rg.uniform(.22, .55) * SR); a = rg.integers(0, len(x) - L - 260); ref = parts[-1][-X:]; cand = np.lib.stride_tricks.sliding_window_view(x[a:a + X + 240], X); c = cand @ ref; b = a + int(np.argmax(c)); y = x[b:b + L].copy(); y[:X] = y[:X] * f + ref * (1 - f); parts[-1] = parts[-1][:-X]; parts.append(y); n += len(y) - X
    return np.concatenate(parts)
fire = rpm / 60 * 3; eng = np.zeros(N); R_ = S + 'cabin-tones/recordings/'
for f, f0, w in ((R_ + 'f1_v8_a.mp3', 476.1, np.interp(fire, [160, 480, 620], [1, 1, .35])), (R_ + 'f1_v8_b.mp3', 536.5, np.interp(fire, [420, 560], [.25, 1]))):
    tp = tape(load(f), 34); pos = np.cumsum(fire / f0) % (len(tp) - 2); eng += np.interp(pos, np.arange(len(tp)), tp) * w
eng = lp(eng, 7000)
acc = np.gradient(fftconvolve(v, np.ones(4410) / 4410, 'same')) * SR; thr = np.interp(acc, [-60, -15, 0, 12], [.34, .45, .62, 1]); idle = v < 5; thr = np.where(idle, .30 + .35 * np.clip((rpm - 4000) / 4500, 0, 1), thr); thr = np.where((T > 47.5) & (T < 50), np.interp(T, [47.5, 48.0, 49.2], [.8, .3, .25]), thr); thr = fftconvolve(thr, np.ones(1764) / 1764, 'same')
gate = (((T < CUT) | ((T >= MZ) & (T < END))) * np.interp(T, [MZ, MZ + .8, END - .5, END], [0, 1, 1, 0]) ** (T > 60)).astype(float); cutg = np.ones(N); drv = ((T > 14.5) & (T < 21.9)) | ((T > 28.7) & (T < 47.5)) | ((T > 72.7) & (T < 91.8)); drv &= ~np.any([np.abs(T - c) < .1 for c in (35.0, 41.0, 79.0, 85.0)], axis=0); ups = np.where((np.diff(gear) > 0) & drv[1:])[0]; dns = np.where((np.diff(gear) < 0) & drv[1:])[0]
for i in ups: cutg[i:i + int(.045 * SR)] = .25
m.add(eng * thr * cutg * gate, 0, .62); bf = [load(R_ + f'bf{i}.mp3') for i in (1, 2, 3, 4)]
for j, i in enumerate(dns): b_ = lp(bf[j % 4], 4800)[:int(.3 * SR)]; m.add(b_ * .5 * np.exp(-np.arange(len(b_)) / SR * 10), i / SR, .6)
def fade(x, a, r): n = len(x); e = np.ones(n); A = int(a * SR); Rr = int(r * SR); e[:A] = np.linspace(0, 1, A); e[-Rr:] *= np.linspace(1, 0, Rr); return x * e
def bed(x, sec, xf=1.0):
    X = int(xf * SR); out = np.zeros(int(sec * SR) + len(x)); p = 0; w = np.sin(np.linspace(0, np.pi / 2, X)); y = x.copy(); y[:X] *= w; y[-X:] *= w[::-1]
    while p < sec * SR: out[p:p + len(y)] += y; p += len(y) - X
    return out[:int(sec * SR)]
rl = cv([[0, 1], [14, .9], [20, .35], [22, .30], [28, .12], [34, 0], [105, 0]]) * gate
m.add(lp(bed(load(FS + 'evening-rain-91113.ogg'), D), 3600) * rl, 0, .24); m.add(lp(bed(load(FS + 'big-rain-drops-2-396483.ogg'), D), 5000) * rl, 0, .18)
wn = lp(bed(load(FS + 'sound-of-strong-wind-344887.ogg'), D), 1300); w2 = bed(load(FS + 'wind-deep-blow-432056.ogg'), D, .6); vv = (v / 260) ** 1.5 * gate; m.add(wn * vv, 0, .65); m.add(w2 * vv, 0, .75)
x = load(FS + 'ambient-rolling-thunder-432106.ogg', 0, 6.8); m.add(fade(x, .3, 2.0), 4.0, .4)
cr = load(FS + 'crowd-noise-at-parade-340969.ogg', 1, 6)
for a, w in ((0, .10), (4.5, .10), (9, .12), (22.0, .10)): m.add(lp(fade(cr, .8, 1.5), 1800), a, w)
nb = load(FS + 'single-racing-car-passing-by-nuerburg-ring-265992.ogg'); pk = int(np.argmax(fftconvolve(np.abs(nb), np.ones(4410) / 4410, 'same'))); nb = nb[max(0, pk - int(1.8 * SR)):pk + int(1.8 * SR)]
for a, w in ((21.9, .30), (24.6, .28), (86.2, .24)): m.add(fade(nb, .5, .9), a, w)
dg_ = load(FS + 'drill-gun-2x-345073.ogg'); mt_ = load(FS + '07-metal-420107.ogg')
for a, w in ((22.5, .26), (25.0, .26)): x = dg_[:int(min(len(dg_), 2.4 * SR))]; m.add(fade(x, .02, .2), a, w)
for a, w in ((24.3, .25), (26.7, .28)): x = mt_[:int(min(len(mt_), 1.2 * SR))]; m.add(fade(x, .004, .3), a, w)
br = load(FS + 'man-gasp-of-breath-401333.ogg')
for a, w in ((12.9, .3), (27.6, .3), (47.75, .8), (66.9, .35), (71.3, .35)): m.add(br, a, w)
sq = load(S + 'mr/public/sounds/tyre_squeal.mp3'); x = sq[int(1.0 * SR):int(1.75 * SR)]; m.add(fade(x, .05, .25), 47.55, .5)
dr = load(FS + 'bike-tire-on-dirt-road-218301.ogg', 8, 5); dr = np.interp(np.arange(int(2.0 * SR)) * 1.5, np.arange(len(dr)), dr); L = int((CUT - 48.0) * SR); m.add(dr[:L] * np.linspace(.3, 1.5, L), 48.0, .9); r_ = load(FS + 'car-engine-at-medium-rpm-from-inside-401547.ogg', .2, 2); m.add(lp(r_, 160)[:L] * np.linspace(.3, 1.4, L), 48.0, .9)
m.buf[int(CUT * SR):int(HOSP * SR)] = 0
wd = lp(load(FS + 'wind-deep-blow-432056.ogg'), 500); wd = bed(wd, 4.9, .5); m.add(fade(wd, 1.2, 1.0), CUT + .9, .30)
rm = lp(bed(load(FS + 'air-conditioner-idling-119067.ogg'), 11.6), 1500); m.add(fade(rm, 1.0, .8), HOSP - .1, .13)
tb = tt(.14)
for i in range(12): m.add(np.sin(2 * np.pi * 880 * tb) * np.minimum(1, tb / .006) * np.minimum(1, (.14 - tb) / .02), HOSP + .6 + i * (1.06 if i < 6 else .92), .055)
for a in (56.6, 59.6, 62.6, 64.9): m.add(lp(br, 2600), a, .32)
cb = load(FS + 'churchbell-1-426217.ogg'); cb = lp(cb[:int(min(len(cb), 5 * SR))], 1500); m.add(fade(cb, .01, 1.8), 57.4, .20)
for a, w in ((66.6, .22), (71.0, .16), (85.3, .26), (88.6, .34)): m.add(lp(fade(cr, .8, 1.5), 2600), a, w)
ch_ = load(FS + 'crowd-cheer-430046.ogg'); ap = load(FS + 'crowd-cheering-and-applause-360620.ogg'); m.add(lp(fade(ch_[:int(7 * SR)], .8, 2.5), 4500), 86.6, .30); m.add(lp(fade(ap, .5, 2), 4500), 90.2, .20)
b1 = load(FS + 'birds-singing-in-glen-250777.ogg')
for a, st in ((END - .1, 0), (END + 5.0, 1.5), (END + 9.0, .5)): x = b1[int(st * SR):]; x = x[:int((D - a) * SR)]; m.add(fade(x, .8, 1.2), a, .28)
m.save('sfx_nl.wav'); print('ups', len(ups), 'downs', len(dns))
mu = Mix(D); hz = lambda n: 440 * 2 ** ((n - 69) / 12)
def strg(n, sec, a=.9, rel=.9): t = tt(sec); f = hz(n); p = 2 * np.pi * np.cumsum(f * (1 + .003 * np.sin(2 * np.pi * 5.2 * t) * np.minimum(1, t / 1.2))) / SR; return lp(sum(np.sin(k * p * (1 + d)) / k ** 1.25 for k in range(1, 7) for d in (-.0018, .002)), 2200) * np.sin(np.pi / 2 * np.minimum(1, t / a)) ** 2 * np.sin(np.pi / 2 * np.minimum(1, (sec - t) / rel)) ** 2
def pno(n): t = tt(4.5); f = hz(n); return sum(a * np.sin(2 * np.pi * f * h * (1 + .0004 * h * h) * t) * np.exp(-t * (1.0 + .55 * h)) for h, a in ((1, 1), (2, .42), (3, .18), (4, .09), (5, .04))) * np.minimum(1, t / .005) * np.minimum(1, (4.5 - t) / .3)
def pulse(): t = tt(.34); return np.sin(2 * np.pi * (48 * t + 3 * (1 - np.exp(-t * 28)))) * np.exp(-t * 11)
def chords(seq, t0, step, w):
    for i, ch in enumerate(seq):
        for n in ch: mu.add(strg(n, step + .9), t0 + i * step, w)
chords([[45, 52, 57], [41, 48, 57], [38, 50, 57]], 0, 4.5, .10)
for a, n in ((.4, 69), (2.4, 72), (4.6, 71), (6.6, 67), (8.8, 69), (10.6, 64), (12.6, 62)): mu.add(pno(n), a, .20)
chords([[45, 57, 60], [41, 57, 60], [43, 55, 62], [40, 56, 59]] * 2, 14.2, 4.1, .085)
x = 14.4
while x < CUT - .1:
    e = (x - 14.4) / 34.8; mu.add(pulse(), x, .32 + .45 * e)
    if x > 35: mu.add(pulse(), x + .19, .30 * e)
    x += .80 - .30 * e
t = tt(8); fz = 98 * 4 ** ((t / 8) ** 1.3); mu.add(np.sin(2 * np.pi * np.cumsum(fz) / SR) * (t / 8) ** 2 * np.minimum(1, (8 - t) / .004), CUT - 8, .20)
mu.buf[int(CUT * SR):] = 0; mu.add(pno(41), CUT + 1.0, .6); mu.add(pno(53), CUT + 1.0, .28); mu.add(pno(56), CUT + 3.2, .22)
chords([[41, 53, 56, 60], [44, 51, 60]], HOSP, 3.1, .07); chords([[46, 53, 58, 65], [48, 55, 60, 64]], 61.2, 2.7, .09)
for a, n in ((57.0, 72), (58.6, 68), (60.0, 65), (61.4, 65), (62.4, 70), (63.4, 72), (64.4, 76), (65.4, 79)): mu.add(pno(n), a, .22)
chords([[41, 53, 57, 60], [43, 55, 59, 62], [45, 57, 60, 64], [46, 58, 62, 65], [41, 53, 60, 69], [48, 55, 64, 67], [46, 58, 62, 70], [48, 60, 64, 72]], MZ, 3.2, .11)
for i in range(32):
    mu.add(pno([65, 69, 72, 77, 67, 71, 74, 79, 69, 72, 76, 81, 70, 74, 77, 82][i // 2 % 16 if i % 2 == 0 else (i // 2 + 2) % 16]), MZ + .2 + i * .8, .16 + .10 * i / 32)
x = 72.4
while x < END - .3: mu.add(pulse(), x, .42 + .22 * (x - 72.4) / 20); x += .6
chords([[41, 53, 60, 69], [45, 52, 60, 64], [46, 53, 62, 65], [43, 55, 62, 67], [41, 53, 60, 65]], END - .2, 2.6, .10)
for a, n in ((.2, 72), (1.2, 77), (2.2, 76), (3.2, 72), (4.6, 69), (5.8, 74), (6.8, 77), (7.8, 79), (9.0, 81), (10.6, 77)): mu.add(pno(n), END + a, .32)
t = tt(2.4); ir = lp(np.random.default_rng(2).standard_normal(len(t)), 2400) * np.exp(-t * 2.6); ir /= np.sqrt((ir ** 2).sum()); rv = fftconvolve(mu.buf, ir)[:N]; g = np.ones(N); g[int(CUT * SR):int((CUT + .98) * SR)] = 0; mu.buf = (mu.buf + .32 * rv) * g * cv([[0, 0], [.3, 1], [103.4, 1], [104.9, 0], [105, 0]]); mu.save('bed_nl.wav')
