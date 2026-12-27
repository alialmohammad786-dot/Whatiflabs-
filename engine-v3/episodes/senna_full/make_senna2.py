# Two-minute Senna: built from REAL recordings. Engine = 2012 F1 car (Red Bull Renault V8) race-start demo, Ears68, Freesound 181187, CC0, re-pitched to 1994 V10 revs.
# Field recordings: Freesound CC0 via RezSFX (FSD50K). Tyre squeal: mellow-road pack. Music: own.
from sfxlib import *
import subprocess, re
from scipy.signal import fftconvolve
D = 120.5; T = tt(D); N = len(T); GO = 20.6; CUT = 103.9333; END = 109.2; S = '/home/claude/snd/'; FS = S + 'rezsfx/packs/field/audio/'
rg = np.random.default_rng(11)
def load(f, a=0, d=None):
    c = ['ffmpeg', '-v', 'error', '-ss', str(a)] + (['-t', str(d)] if d else []) + ['-i', f, '-ac', '1', '-ar', '44100', '-f', 'f32le', '-']; x = np.frombuffer(subprocess.run(c, capture_output=True, check=True).stdout, np.float32).astype(float); return x / (np.sqrt((x ** 2).mean()) + 1e-9) * .12
def cv(p): return np.interp(T, [a for a, b in p], [b for a, b in p])
m = Mix(D)
js = open('../ep_senna2.js').read(); env_ = dict(T_SC=28.2, T_IN=48.2, T_L6=55.4, T_TB=62.6, T_TO=69.0, T_MR=75.8, T_AC=81.4, T_RZ=88.4, T_L7=95.0, OFF=102.5)
VK = eval(re.search(r'const VK = (\[\[.*?\]\]);', js).group(1), {}, env_); sm = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1))
v = np.where(T < GO, 0, np.where(T < 28.2, 262 * (1 - np.exp(-np.clip(T - GO, 0, 99) / 2.3)), np.interp(T, [a for a, b in VK], [b for a, b in VK])))
gear = np.clip(1 + np.floor(v / 47), 1, 6); fr = np.where(gear < 6, (v / 47) % 1, np.clip((v - 235) / 75, 0, 1)); rpm = 9000 + 5000 * fr; blip = 700 * np.maximum(0, np.sin(T * 5.2)) ** 6
idle = 4300 + 250 * np.sin(T * 3.1) + blip * 3 * (T < 8.6) + 5600 * sm((T - 17.4) / 1.5) * (1 + .09 * np.sin(T * 19)); rpm = np.where(T < GO + .04, idle, np.maximum(rpm, 10500 * np.exp(-np.clip(T - GO, 0, 99) / 1.4)))
k = np.exp(-np.arange(int(.07 * SR)) / (.011 * SR)); k /= k.sum(); rpm = fftconvolve(np.concatenate([np.full(len(k), rpm[0]), rpm]), k)[len(k):len(k) + N]; rpm *= 1 + .004 * lp(noise(D), 9) * 14
def tape(x, sec):
    X = int(.012 * SR); f = np.sin(np.linspace(0, np.pi / 2, X)) ** 2; parts = [x[:int(.4 * SR)].copy()]; n = len(parts[0])
    while n < sec * SR:
        L = int(rg.uniform(.22, .55) * SR); a = rg.integers(0, len(x) - L - 260); ref = parts[-1][-X:]; cand = np.lib.stride_tricks.sliding_window_view(x[a:a + X + 240], X); c = cand @ ref; b = a + int(np.argmax(c)); y = x[b:b + L].copy(); y[:X] = y[:X] * f + ref * (1 - f); parts[-1] = parts[-1][:-X]; parts.append(y); n += len(y) - X
    return np.concatenate(parts)
fire = rpm / 60 * 5; eng = np.zeros(N)
for f, f0, w in ((S + 'cabin-tones/recordings/f1_v8_a.mp3', 476.1, np.interp(fire, [300, 520, 760], [1, .9, .15])), (S + 'cabin-tones/recordings/f1_v8_b.mp3', 536.5, np.interp(fire, [420, 640], [.25, 1])), (S + 'Eoin-s-Racing-Game/assets/audio/engine-high.mp3', 541, np.interp(fire, [420, 700], [.15, .85]))):
    tp = tape(load(f), 34); pos = np.cumsum(fire / f0) % (len(tp) - 2); eng += np.interp(pos, np.arange(len(tp)), tp) * w
eng += .55 * np.interp((np.cumsum(fire / 541 / 2)) % (len(tp) - 2), np.arange(len(tp)), tp)
eng = eng + .5 * bp(eng, 180, 700); eng = lp(eng, 8200)
acc = np.gradient(fftconvolve(v, np.ones(4410) / 4410, 'same')) * SR; thr = np.interp(acc, [-60, -15, 0, 12], [.34, .45, .62, 1]); thr = np.where(T < GO, np.interp(T, [0, 8.5, 9.1, 15.4, 16.4, 17.4, 19, GO], [.50, .50, .22, .22, .5, .55, .95, 1]), np.where(T < 28.2, 1, thr)); thr = np.where((T > 28.2) & (T < 55.4), thr * .62, thr)
thr = fftconvolve(thr, np.ones(1764) / 1764, 'same'); cutg = np.ones(N); ups = np.where((np.diff(gear) > 0) & (T[1:] > GO + .25))[0]; dns = np.where(np.diff(gear) < 0)[0]
for i in ups: cutg[i:i + int(.05 * SR)] = .22
gate = (T < CUT).astype(float); m.add(eng * thr * cutg * gate, 0, 1.0)
bf = [load(S + f'cabin-tones/recordings/bf{i}.mp3') for i in (1, 2, 3, 4)]
for j, i in enumerate(dns):
    if i / SR < CUT - .4: b_ = lp(bf[j % 4], 5200)[:int(.35 * SR)]; m.add(b_ * .6 * np.exp(-np.arange(len(b_)) / SR * 9), i / SR, .8)
wn = np.concatenate([load(FS + 'sound-of-strong-wind-344887.ogg')] * 7)[:N]; wn = lp(wn, 1500); w2 = np.concatenate([load(FS + 'wind-deep-blow-432056.ogg')] * 21)[:N]; vv = (v / 300) ** 1.6 * gate; m.add(wn * vv, 0, .85); m.add(w2 * vv, 0, .8)
def fade(x, a, r): n = len(x); e = np.ones(n); A = int(a * SR); Rr = int(r * SR); e[:A] = np.linspace(0, 1, A); e[-Rr:] *= np.linspace(1, 0, Rr); return x * e
c1 = load(FS + 'crowd-noise-at-parade-340969.ogg', 1, 12); m.add(fade(c1, .3, 3.0) * np.interp(np.arange(len(c1)) / SR, [0, 8.4, 9.4, 12], [1, .8, .25, .2]), 0, .62)
m.add(fade(load(FS + 'crowd-cheer-430046.ogg', 0, 9), .4, 5), 18.6, .75); m.add(fade(load(FS + 'crowd-cheering-and-applause-360620.ogg', 0, 5), .5, 3), 56.0, .45); m.add(fade(load(FS + 'crowd-cheering-and-applause-360620.ogg', 0, 4.5), .4, 3), 95.2, .5)
rc = np.concatenate([fade(load(FS + 'car-engine-outside-rpmmed-401555.ogg', .1, 2.5), .06, .06)] * 9); q = np.arange(int(20 * SR)) * 1.15 % (len(rc) - 2); rc = np.interp(q, np.arange(len(rc)), rc); g = np.interp(tt(20), [0, 5, 8.4, 9.8, 13.2, 15.5, 20], [.15, .3, .5, 1.5, 1.5, .4, .2]); m.add(rc * g * np.minimum(1, (20 - tt(20)) / .1), 28.2, .8)
m.add(fade(load(FS + 'racingcar-v-319393.ogg', 4, 6.5), .5, 2), 22.2, .55); m.add(fade(load(FS + 'single-racing-car-passing-by-nuerburg-ring-265992.ogg', 5, 5), .8, 2), 76.4, .75)
cl = load(FS + 'f4-clothes-in-the-wind-371717.ogg')
for a, st, d, w in ((9.4, 2.0, .9, .55), (10.9, 5.0, .5, .3), (13.0, 7.0, .6, .3), (15.2, 3.1, .7, .5), (37.8, 6.2, .5, .5), (38.6, 8.0, 3.0, .35)): x = cl[int(st * SR):int((st + d) * SR)]; m.add(fade(x, .08, .15), a, w)
br = load(FS + 'man-gasp-of-breath-401333.ogg')
for a, w in ((16.0, .35), (19.2, .45), (99.6, .4), (102.62, .8)): m.add(br, a, w)
sq = load(S + 'mr/public/sounds/tyre_squeal.mp3')
for a, d, w in ((71.6, 1.6, .28), (84.2, 1.3, .24), (91.4, 1.4, .26)): m.add(fade(bp(sq, 500, 5200)[int(.8 * SR):int((.8 + d) * SR)], .25, .5), a, w)
x = sq[int(1.0 * SR):int((1.0 + CUT - 102.62) * SR)]; m.add(x * np.linspace(.5, 1.2, len(x)), 102.62, 1.0)
dr = load(FS + 'bike-tire-on-dirt-road-218301.ogg', 8, 3); dr = np.interp(np.arange(int(1.2 * SR)) * 1.6, np.arange(len(dr)), dr); L = int((CUT - 102.95) * SR); m.add(dr[:L] * np.linspace(.3, 1.6, L), 102.95, 1.1); r_ = load(FS + 'car-engine-at-medium-rpm-from-inside-401547.ogg', .2, 2); m.add(lp(r_, 160)[:L] * np.linspace(.3, 1.5, L), 102.95, .9)
for a in (48.45, 50.95): t = tt(.10); m.add(bp(noise(.10), 900, 3000) * np.exp(-t * 38), a, .10)
m.buf[int(CUT * SR):] = 0
b1 = load(FS + 'birds-singing-in-glen-250777.ogg'); m.add(fade(b1, .8, 1.5), END - .1, .30); m.add(fade(b1[int(1.5 * SR):], .8, 1.5), END + 5.4, .26); m.add(fade(lp(load(FS + 'wind-on-grass-424740.ogg', 5, 11), 900), 1.5, 2.5), END - .1, .20)
m.save('sfx_senna2.wav'); print('ups', len(ups), 'downs', len(dns))
mu = Mix(D); hz = lambda n: 440 * 2 ** ((n - 69) / 12)
def strg(n, sec, a=.9, rel=.9): t = tt(sec); f = hz(n); p = 2 * np.pi * np.cumsum(f * (1 + .003 * np.sin(2 * np.pi * 5.2 * t) * np.minimum(1, t / 1.2))) / SR; return lp(sum(np.sin(k * p * (1 + d)) / k ** 1.25 for k in range(1, 7) for d in (-.0018, .002)), 2200) * np.sin(np.pi / 2 * np.minimum(1, t / a)) ** 2 * np.sin(np.pi / 2 * np.minimum(1, (sec - t) / rel)) ** 2
def pno(n): t = tt(4.5); f = hz(n); return sum(a * np.sin(2 * np.pi * f * h * (1 + .0004 * h * h) * t) * np.exp(-t * (1.0 + .55 * h)) for h, a in ((1, 1), (2, .42), (3, .18), (4, .09), (5, .04))) * np.minimum(1, t / .005) * np.minimum(1, (4.5 - t) / .3)
def pulse(): t = tt(.34); return np.sin(2 * np.pi * (48 * t + 3 * (1 - np.exp(-t * 28)))) * np.exp(-t * 11)
def chords(seq, t0, step, w):
    for i, ch in enumerate(seq):
        for n in ch: mu.add(strg(n, step + .9), t0 + i * step, w)
chords([[45, 52, 57], [41, 48, 57], [38, 50, 57], [40, 52, 56]], 0, 4.2, .10)
for a, n in ((.4, 69), (1.5, 72), (2.6, 76), (4.4, 72), (5.6, 69), (7.0, 77), (9.2, 74), (10.4, 77), (11.6, 81), (13.0, 80), (14.4, 76)): mu.add(pno(n), a, .22)
A = [[45, 57, 60], [41, 57, 60], [43, 55, 62], [40, 56, 59]]; chords(A * 2, 17, 4.4, .085); chords([[45, 57, 64], [41, 60, 65], [38, 57, 65], [40, 59, 64]] * 2, 52.2, 5.0, .095); chords([[45, 64, 69], [41, 65, 69], [43, 62, 67]], 92.2, 4.0, .115)
x = 17.4
while x < CUT - .1:
    e = (x - 17.4) / 86.5; calm = .45 if 28 < x < 55 else 1; mu.add(pulse(), x, (.35 + .5 * e) * calm)
    if x > 55.4: mu.add(pulse(), x + .19, .28 * e + .1)
    x += .80 - .34 * e
t = tt(8); fz = 98 * 4 ** ((t / 8) ** 1.3); mu.add(np.sin(2 * np.pi * np.cumsum(fz) / SR) * (t / 8) ** 2 * np.minimum(1, (8 - t) / .004), CUT - 8, .22)
mu.buf[int(CUT * SR):] = 0; mu.add(pno(41), CUT + 1.0, .6); mu.add(pno(53), CUT + 1.0, .28)
chords([[41, 53, 60, 69], [45, 52, 60, 64], [46, 53, 62, 65], [41, 53, 60, 65]], END - .2, 2.7, .10)
for a, n in ((.2, 72), (1.2, 77), (2.2, 76), (3.2, 72), (4.6, 69), (5.8, 74), (6.8, 77), (7.8, 81), (9.2, 77)): mu.add(pno(n), END + a, .32)
t = tt(2.4); ir = lp(np.random.default_rng(2).standard_normal(len(t)), 2400) * np.exp(-t * 2.6); ir /= np.sqrt((ir ** 2).sum()); rv = fftconvolve(mu.buf, ir)[:N]; g = np.ones(N); g[int(CUT * SR):int((CUT + .98) * SR)] = 0; mu.buf = (mu.buf + .32 * rv) * g * cv([[0, 0], [.3, 1], [118.8, 1], [120.4, 0], [120.5, 0]]); mu.save('bed_senna2.wav')
