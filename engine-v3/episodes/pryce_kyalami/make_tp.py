# Tom Pryce, Kyalami 1977: built from REAL recordings. Engine = F1 V8 recordings (CC0), re-pitched to the revs on screen.
# Field recordings: Freesound CC0 via RezSFX (FSD50K). Tyre squeal: mellow-road pack. Music: own.
from sfxlib import *
import subprocess, re
from scipy.signal import fftconvolve
D = 97.3; T = tt(D); N = len(T); CUT = 75.633; SWV = 74.9; TR = 6.4; TG = 17.0; GO = 27.6; TS = 62.6; S = '/home/claude/snd/'; FS = S + 'rezsfx/packs/field/audio/'
rg = np.random.default_rng(11)
def load(f, a=0, d=None):
    c = ['ffmpeg', '-v', 'error', '-ss', str(a)] + (['-t', str(d)] if d else []) + ['-i', f, '-ac', '1', '-ar', '44100', '-f', 'f32le', '-']; x = np.frombuffer(subprocess.run(c, capture_output=True, check=True).stdout, np.float32).astype(float); return x / (np.sqrt((x ** 2).mean()) + 1e-9) * .12
def cv(p): return np.interp(T, [a for a, b in p], [b for a, b in p])
m = Mix(D)
js = open('../ep_tp.js').read(); env_ = dict(T_R=6.4, T_G=17, GO=27.6, T_P=33.8, T_Q=40.4, T_L=47.2, T_K=54.6, T_S=62.6)
VK = eval(re.search(r'const VK = (\[\[.*?\]\]);', js).group(1), {}, env_); sm = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1)); ga = (T >= TG) & (T < GO); CUTS = [6.4, 17, 33.8, 40.4, 47.2, 54.6, 62.6]
v = np.interp(T, [a for a, b in VK], [b for a, b in VK]); v = np.where(ga, 0, v)
gear = np.clip(1 + np.floor(v / 54), 1, 5); fr = np.where(gear < 5, (v / 54) % 1, np.clip((v - 216) / 54, 0, 1)); rpm = 6600 + 4000 * fr; rpm = np.where((T >= GO) & (T < GO + 1.2), 8800, rpm)
idle = 3000 + 200 * np.sin(T * 3.1) + 2400 * np.maximum(0, np.sin(T * 4.2)) ** 3 + 5200 * sm((T - 25.8) / 1.2) * (1 + .07 * np.sin(T * 14)); rpm = np.where(ga, idle, rpm)
k = np.exp(-np.arange(int(.07 * SR)) / (.011 * SR)); k /= k.sum(); rpm = fftconvolve(np.concatenate([np.full(len(k), rpm[0]), rpm]), k)[len(k):len(k) + N]; rpm *= 1 + .004 * lp(noise(D), 9) * 14
def tape(x, sec):
    X = int(.012 * SR); f = np.sin(np.linspace(0, np.pi / 2, X)) ** 2; parts = [x[:int(.4 * SR)].copy()]; n = len(parts[0])
    while n < sec * SR:
        L = int(rg.uniform(.22, .55) * SR); a = rg.integers(0, len(x) - L - 260); ref = parts[-1][-X:]; cand = np.lib.stride_tricks.sliding_window_view(x[a:a + X + 240], X); c = cand @ ref; b = a + int(np.argmax(c)); y = x[b:b + L].copy(); y[:X] = y[:X] * f + ref * (1 - f); parts[-1] = parts[-1][:-X]; parts.append(y); n += len(y) - X
    return np.concatenate(parts)
slow = np.interp(T, [SWV, SWV + .3, CUT], [1, .55, .5]); rpm = rpm * slow; fire = rpm / 60 * 3.6; eng = np.zeros(N)
for f, f0, w in ((S + 'cabin-tones/recordings/f1_v8_a.mp3', 476.1, np.interp(fire, [300, 520, 760], [1, .9, .15])), (S + 'cabin-tones/recordings/f1_v8_b.mp3', 536.5, np.interp(fire, [420, 640], [.25, 1])), (S + 'Eoin-s-Racing-Game/assets/audio/engine-high.mp3', 541, np.interp(fire, [420, 700], [.15, .85]))):
    tp = tape(load(f), 34); pos = np.cumsum(fire / f0) % (len(tp) - 2); eng += np.interp(pos, np.arange(len(tp)), tp) * w
eng += .55 * np.interp((np.cumsum(fire / 541 / 2)) % (len(tp) - 2), np.arange(len(tp)), tp)
eng = eng + .5 * bp(eng, 180, 700); eng = lp(eng, 6200) + .10 * np.sin(2 * np.pi * np.cumsum(rpm / 60 * 9.5) / SR) * .12 * (v / 300)
acc = np.gradient(fftconvolve(v, np.ones(4410) / 4410, 'same')) * SR; thr = np.interp(acc, [-60, -15, 0, 12], [.34, .45, .66, 1]); thr = np.where(ga, np.interp(T, [17, 25.8, 26.6, GO], [.4, .42, .85, 1]), thr)
for c in CUTS: thr = np.where(np.abs(T - c) < .05, np.roll(thr, int(.1 * SR)), thr)
thr = fftconvolve(thr, np.ones(1764) / 1764, 'same'); cutg = np.ones(N); cl_ = lambda t: min(abs(t - c) for c in CUTS) > .15; ups = [i for i in np.where((np.diff(gear) > 0) & (T[1:] < CUT))[0] if cl_(i / SR)]; dns = [i for i in np.where((np.diff(gear) < 0) & (T[1:] < CUT))[0] if cl_(i / SR)]
for i in ups: cutg[i:i + int(.06 * SR)] = .22
gate = (T < CUT).astype(float); m.add(eng * thr * cutg * gate * np.interp(T, [SWV, SWV + .4], [1, .7]), 0, 1.0)
bf = [load(S + f'cabin-tones/recordings/bf{i}.mp3') for i in (1, 2, 3, 4)]
for j, i in enumerate(dns): b_ = lp(bf[j % 4], 5200)[:int(.35 * SR)]; m.add(b_ * .6 * np.exp(-np.arange(len(b_)) / SR * 9), i / SR, .8)
wn = np.concatenate([load(FS + 'sound-of-strong-wind-344887.ogg')] * 7)[:N]; wn = lp(wn, 1500); w2 = np.concatenate([load(FS + 'wind-deep-blow-432056.ogg')] * 21)[:N]; vv = (v / 300) ** 1.6 * gate * np.interp(T, [SWV, SWV + .5], [1, .5]); m.add(wn * vv, 0, .85); m.add(w2 * vv, 0, .8)
def fade(x, a, r): n = len(x); e = np.ones(n); A = int(a * SR); Rr = int(r * SR); e[:A] = np.linspace(0, 1, A); e[-Rr:] *= np.linspace(1, 0, Rr); return x * e
def one(x, d=None): x = x / (np.abs(x).max() + 1e-9); return x if d is None else x[:int(d * SR)]
def onset(x): e = np.abs(x); return max(0, int(np.argmax(e > e.max() * .35)) - int(.01 * SR))
def loop(x, n):
    k = int(.35 * SR); r = np.sin(np.linspace(0, np.pi / 2, k)) ** 2; o = x.copy()
    while len(o) < n: o = np.concatenate([o[:-k], o[-k:] * (1 - r) + x[:k] * r, x[k:]])
    return o[:n]
# the grid: a crowd and other engines all around
ch = loop(load(FS + 'crowd-noise-at-parade-340969.ogg'), int(13 * SR)); m.add(fade(lp(ch, 2600), .1, 3), TG, .34)
eb = tape(load(S + 'cabin-tones/recordings/f1_v8_b.mp3'), 34)
for f, p_, g in ((.52, 0, .26), (.58, 1.7, .22), (.47, 3.1, .2)): q = np.cumsum(f * (1 + .25 * np.maximum(0, np.sin(T * 3.7 + p_)) ** 4 + .55 * sm((T - 25.6) / 1.4) * (T < GO + .3) + .45 * sm((T - GO) / 1.0) * (.8 + .2 * np.sin(T * 1.9 + p_)) * (T >= GO + .3))) % (len(eb) - 2); m.add(lp(np.interp(q, np.arange(len(eb)), eb), 2600) * np.interp(T, [TG, TG + .2, 25.6, GO + 1.5, 32, 33.7, 33.8], [0, .5, 1, 1.2, .7, .5, 0]), 0, g)
# the car you follow or pass
fol = np.interp(T, [0, 6.3, 6.4, 33.7, 33.8, 36.5, 40.3, 40.4, 43, 47.1, 47.2, 75.6], [.4, .4, 0, 0, .4, 1, .15, .5, 1, .15, .55, .6]); q = np.cumsum(np.roll(fire, int(.35 * SR)) / 536.5 * .92) % (len(eb) - 2); m.add(lp(np.interp(q, np.arange(len(eb)), eb), 2400) * fol, 0, .28)
# rain on the helmet and wet tyres
rn = hp(noise(10.6), 900); rn = lp(rn, 7000); rn *= .8 + .2 * lp(noise(10.6), 30)[:len(rn)] * 8; m.add(fade(rn * .12, .05, .05), TR, .8); dl = np.zeros(int(10.6 * SR)); t0 = .1
while t0 < 10.4: i = int(t0 * SR); L_ = int(.012 * SR); dl[i:i + L_] += np.sin(2 * np.pi * rg.uniform(1400, 3200) * np.arange(L_) / SR) * np.exp(-np.arange(L_) / SR * 420) * rg.uniform(.2, 1); t0 += rg.exponential(.022)
m.add(dl, TR, .20)
# tyres at the start and in the slow corners
sq = load(S + 'mr/public/sounds/tyre_squeal.mp3')
for a, b, w in ((GO + .02, 1.5, .55), (38.0, 1.3, .24), (45.0, 1.4, .24), (52.0, 1.1, .2), (58.2, 1.8, .26), (SWV, .72, .5)): m.add(fade(sq[int(1.0 * SR):int((1.0 + b) * SR)], .06, .3), a, w)
# gear lever: a small metal click for each change
ck = one(load(FS + '07-metal-420107.ogg'), 1.0); ck = ck[onset(ck):][:int(.09 * SR)]
for i in list(ups) + list(dns): m.add(fade(lp(ck, 4200), .001, .06), i / SR - .05, .30)
br = [load(FS + 'man-gasp-of-breath-401333.ogg'), load(FS + 'male-gasp-2-344417.ogg'), load(FS + 'male-gasp-3-344416.ogg')]
for j, (a, w) in enumerate(((9.8, .3), (18.6, .4), (26.4, .4), (52.6, .35), (62.9, .4), (71.0, .45), (75.0, .9))): m.add(lp(br[j % 3], 4200), a, w * .9)
def beat(): t = tt(.30); return np.sin(2 * np.pi * (50 * t + 2.5 * (1 - np.exp(-t * 26)))) * np.exp(-t * 12)
x = 63
while x < CUT: m.add(beat(), x, .55); m.add(beat(), x + .17, .28); x += .82 if x < 69 else .64 if x < 73.5 else .46
m.buf[int((CUT - .01) * SR):] = 0; m.save('sfx_tp.wav'); print('ups', len(ups), 'downs', len(dns))
mu = Mix(D); hz = lambda n: 440 * 2 ** ((n - 69) / 12)
def strg(n, sec, a=.9, rel=.9): t = tt(sec); f = hz(n); p = 2 * np.pi * np.cumsum(f * (1 + .003 * np.sin(2 * np.pi * 5.2 * t) * np.minimum(1, t / 1.2))) / SR; return lp(sum(np.sin(k * p * (1 + d)) / k ** 1.25 for k in range(1, 7) for d in (-.0018, .002)), 2200) * np.sin(np.pi / 2 * np.minimum(1, t / a)) ** 2 * np.sin(np.pi / 2 * np.minimum(1, (sec - t) / rel)) ** 2
def pno(n): t = tt(4.5); f = hz(n); return sum(a * np.sin(2 * np.pi * f * h * (1 + .0004 * h * h) * t) * np.exp(-t * (1.0 + .55 * h)) for h, a in ((1, 1), (2, .42), (3, .18), (4, .09), (5, .04))) * np.minimum(1, t / .005) * np.minimum(1, (4.5 - t) / .3)
def pulse(): t = tt(.34); return np.sin(2 * np.pi * (48 * t + 3 * (1 - np.exp(-t * 28)))) * np.exp(-t * 11)
def chords(seq, t0, step, w):
    for i, ch in enumerate(seq):
        for n in ch: mu.add(strg(n, step + .9), t0 + i * step, w)
chords([[45, 57, 60], [41, 57, 60]], 0, 3.2, .10); chords([[38, 53, 57, 60], [45, 52, 57, 60], [41, 53, 57, 60]], TR, 3.5, .09); chords([[41, 53, 57, 60], [48, 55, 60, 64], [43, 55, 59, 62]], TG, 3.5, .10)
for a, n in ((.2, 69), (1.7, 72), (3.3, 76), (4.9, 74), (6.8, 74), (8.3, 77), (10.1, 81), (11.8, 79), (13.5, 76), (15.2, 77), (17.3, 72), (18.8, 76), (20.6, 79), (22.2, 84), (24.2, 79)): mu.add(pno(n), a, .24)
x = GO
while x < CUT: mu.add(pulse(), x, .34 + .36 * (x - 27) / 48); x += .58 if x < 54 else .54 if x < 63 else .46
chords([[45, 57, 60], [41, 57, 60], [43, 55, 62], [45, 57, 64]], GO, 6.7, .085); chords([[38, 53, 57], [40, 56, 59]], 54.6, 4.0, .095); chords([[45, 57, 60], [41, 57, 60], [40, 56, 59]], 62.6, 4.3, .10)
for a, n in ((44.1, 76), (45.0, 79), (45.9, 81), (55.3, 65), (57.0, 64), (59.0, 68), (63.4, 69), (65.2, 72), (67.2, 71), (69.0, 68), (70.7, 65)): mu.add(pno(n), a, .32)
t = tt(5.0); fz = 110 * 3.2 ** (t / 5.0); mu.add(np.sin(2 * np.pi * np.cumsum(fz) / SR) * (t / 5.0) ** 2 * np.minimum(1, (5.0 - t) / .004), CUT - 5.0, .22); mu.buf[int(CUT * SR):] = 0
mu.add(pno(45), 77.1, .6); mu.add(pno(57), 78.4, .3); chords([[41, 53, 57, 60], [45, 52, 57, 64], [43, 55, 59, 62], [41, 53, 57, 65], [48, 55, 60, 64]], 80.8, 3.0, .10)
for a, n in ((80.9, 72), (82.4, 69), (85.1, 76), (86.6, 74), (88.7, 72), (90.2, 71), (92.5, 76), (93.7, 79), (94.9, 84)): mu.add(pno(n), a, .34)
t = tt(2.4); ir = lp(np.random.default_rng(2).standard_normal(len(t)), 2400) * np.exp(-t * 2.6); ir /= np.sqrt((ir ** 2).sum()); rv = fftconvolve(mu.buf, ir)[:N]; g = np.ones(N); g[int(CUT * SR):int((CUT + 1.3) * SR)] = 0; mu.buf = (mu.buf + .32 * rv) * g * cv([[0, 0], [.3, 1], [95.3, 1], [97.1, 0], [97.3, 0]]); mu.save('bed_tp.wav')
