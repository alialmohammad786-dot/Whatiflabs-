# Two-minute Senna: built from REAL recordings. Engine = 2012 F1 car (Red Bull Renault V8) race-start demo, Ears68, Freesound 181187, CC0, re-pitched to 1994 V10 revs.
# Field recordings: Freesound CC0 via RezSFX (FSD50K). Tyre squeal: mellow-road pack. Music: own.
from sfxlib import *
import subprocess, re
from scipy.signal import fftconvolve
D = 102.0; T = tt(D); N = len(T); GO = 24; H1 = 47.2; TS = 58.0; CUT = 89.0; END = 89.0; REV = ((50.7, 52.0), (52.7, 54.4)); S = '/home/claude/snd/'; FS = S + 'rezsfx/packs/field/audio/'
rg = np.random.default_rng(11)
def load(f, a=0, d=None):
    c = ['ffmpeg', '-v', 'error', '-ss', str(a)] + (['-t', str(d)] if d else []) + ['-i', f, '-ac', '1', '-ar', '44100', '-f', 'f32le', '-']; x = np.frombuffer(subprocess.run(c, capture_output=True, check=True).stdout, np.float32).astype(float); return x / (np.sqrt((x ** 2).mean()) + 1e-9) * .12
def cv(p): return np.interp(T, [a for a, b in p], [b for a, b in p])
m = Mix(D)
js = open('../ep_jz.js').read(); env_ = dict(T_Q2=6.6, T_G=13.2, GO=24, T_L=30, T_M=36.6, T_T1=43, H1=47.2)
VK = eval(re.search(r'const VK = (\[\[.*?\]\]);', js).group(1), {}, env_); sm = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1))
v = np.interp(T, [a for a, b in VK], [b for a, b in VK]); v = np.where((T >= 13.2) & (T < 24), 0, v); v = np.where(T > H1, 125 * np.exp(-np.clip(T - H1, 0, 99) / 1.2), v)
gear = np.clip(1 + np.floor(v / 47), 1, 6); fr = np.where(gear < 6, (v / 47) % 1, np.clip((v - 235) / 75, 0, 1)); rpm = 9000 + 5000 * fr; blip = 700 * np.maximum(0, np.sin(T * 5.2)) ** 6
idle = 4300 + 250 * np.sin(T * 3.1) + blip * 3 * (T < 20) + 5600 * sm((T - 20.6) / 1.5) * (1 + .09 * np.sin(T * 19)); rpm = np.where((T >= 13.2) & (T < GO + .04), idle, np.where(T < 13.2, rpm, np.maximum(rpm, 10500 * np.exp(-np.clip(T - GO, 0, 99) / 1.4)))); rv_ = sum(sm((T - a) / .25) * (1 - sm((T - b + .3) / .3)) for a, b in REV); rpm = np.where(T > H1, np.maximum(3600 * (T < 54.7) + 900, 9500 * np.exp(-(T - H1) * 1.2)) + rv_ * (6800 + 900 * np.sin(T * 17)), rpm)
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
acc = np.gradient(fftconvolve(v, np.ones(4410) / 4410, 'same')) * SR; thr = np.interp(acc, [-60, -15, 0, 12], [.34, .45, .62, 1]); thr = np.where((T >= 13.2) & (T < GO), np.interp(T, [13.2, 20, 20.6, 22.2, GO], [.45, .45, .5, .95, 1]), np.where((T >= GO) & (T < 30), 1, thr)); thr = np.where(T > H1, (.75 * np.exp(-np.clip(T - H1, 0, 99) * .9) + .22 + .62 * rv_) * np.interp(T, [54.6, 55.2], [1, 0]), thr)
thr = fftconvolve(thr, np.ones(1764) / 1764, 'same'); cutg = np.ones(N); ups = np.where((np.diff(gear) > 0) & ((T[1:] > GO + .25) | (T[1:] < 13)) & (T[1:] < H1))[0]; dns = np.where((np.diff(gear) < 0) & (T[1:] < H1) & (np.abs(T[1:] - 13.2) > .2))[0]
for i in ups: cutg[i:i + int(.05 * SR)] = .22
gate = (T < TS).astype(float); m.add(eng * thr * cutg * gate, 0, 1.0)
bf = [load(S + f'cabin-tones/recordings/bf{i}.mp3') for i in (1, 2, 3, 4)]
for j, i in enumerate(dns):
    if i / SR < CUT - .4: b_ = lp(bf[j % 4], 5200)[:int(.35 * SR)]; m.add(b_ * .6 * np.exp(-np.arange(len(b_)) / SR * 9), i / SR, .8)
wn = np.concatenate([load(FS + 'sound-of-strong-wind-344887.ogg')] * 7)[:N]; wn = lp(wn, 1500); w2 = np.concatenate([load(FS + 'wind-deep-blow-432056.ogg')] * 21)[:N]; vv = (v / 300) ** 1.6 * gate; m.add(wn * vv, 0, .85); m.add(w2 * vv, 0, .8)
def fade(x, a, r): n = len(x); e = np.ones(n); A = int(a * SR); Rr = int(r * SR); e[:A] = np.linspace(0, 1, A); e[-Rr:] *= np.linspace(1, 0, Rr); return x * e
c1 = load(FS + 'crowd-noise-at-parade-340969.ogg', 1, 12); m.add(fade(c1[:int(7.5 * SR)], .3, 2.0), 13.1, .42); ch_ = load(FS + 'crowd-cheer-430046.ogg', 0, 9); m.add(fade(ch_, .4, 5), 23.6, .5)
def one(x, d=None): x = x / (np.abs(x).max() + 1e-9); return x if d is None else x[:int(d * SR)]
def onset(x): e = np.abs(x); return max(0, int(np.argmax(e > e.max() * .35)) - int(.01 * SR))
kr = load(FS + 'car-crash-from-inside-346300.ogg'); kr = np.tanh(one(kr[onset(kr):], 2.2) * 3.5)
m.add(fade(lp(kr, 6500), .002, .8), H1, 1.15)
t = tt(.6); m.add(np.sin(2 * np.pi * (46 * t + 4 * (1 - np.exp(-t * 20)))) * np.exp(-t * 7), H1, .8)
sq = load(S + 'mr/public/sounds/tyre_squeal.mp3'); sb = bp(sq, 500, 5200); m.add(fade(sq[int(1.0 * SR):int(1.8 * SR)], .1, .3), 46.6, .35); m.add(fade(sq[int(1.0 * SR):int(1.9 * SR)], .03, .3), H1 + .05, .6); m.add(fade(sb[int(.8 * SR):int(2.2 * SR)], .25, .5), 9.0, .26); m.add(fade(sb[int(.8 * SR):int(2.0 * SR)], .25, .5), 2.8, .24)
dr = load(FS + 'bike-tire-on-dirt-road-218301.ogg', 8, 5); d3 = np.interp(np.arange(int(3.1 * SR)) * 1.55, np.arange(len(dr)), dr); m.add(d3 * np.interp(np.arange(len(d3)) / SR, [0, .4, 1.3, 2.6, 3.1], [0, 1.2, .8, 0, 0]), 47.7, 1.5)
for a, b in REV: L = int((b - a) * SR); m.add(fade(d3[:L], .15, .3), a, 1.1)
br = load(FS + 'man-gasp-of-breath-401333.ogg')
for a, w in ((13.6, .35), (22.4, .4), (38.4, .35), (47.4, .6), (50.1, .4), (55.2, .6), (82.6, .35)): m.add(br, a, w)
# cars going past: the real engine loop with distance and doppler
src = [tape(load(S + 'cabin-tones/recordings/f1_v8_b.mp3'), 20), tape(load(S + 'Eoin-s-Racing-Game/assets/audio/engine-high.mp3'), 20)]
def fly(tp, ms, dist, f, g, k, w=4.2):
    t = tt(2 * w) - w; x = -t * ms; r = np.sqrt(x ** 2 + dist ** 2); vr = np.gradient(r) * SR; dop = 343 / (343 + vr); y = src[k]; pos = np.cumsum(f * dop / (536.5, 541)[k]) % (len(y) - 2); q = np.interp(pos, np.arange(len(y)), y); q = q + .5 * bp(q, 180, 700); gn = (dist / r) ** 1.15; near = lp(q, 7000); far = lp(q, 1700); u = np.clip(gn * 1.3, 0, 1); q = (near * u + far * (1 - u)) * gn; e = np.minimum(1, (w - np.abs(t)) / .8); i0 = max(0, int((TS - (tp - w)) * SR)); m.add((q * e)[i0:], tp - w + i0 / SR, g)
for tp, ms, dist, f, g, k in ((59.2, 60, 13.6, 760, .8, 0), (61.6, 60, 12.4, 800, 1.35, 0), (64.4, 62, 14.0, 740, .9, 1), (67.8, 62, 11.7, 740, 1.3, 1), (69.1, 62, 13.1, 750, .9, 0), (71.9, 52, 10.5, 700, 1.3, 0)): fly(tp, ms, dist, f, g * 1.7, k)
b1 = load(FS + 'birds-singing-in-glen-250777.ogg'); wg = lp(load(FS + 'wind-on-grass-424740.ogg', 5, 11), 900)
for a, g in ((54.8, .20), (62.0, .16), (74.0, .20), (82.0, .34)): m.add(fade(b1, .8, 1.5), a, g)
for a in (55.0, 64.0, 75.0, 82.0): m.add(fade(wg, 1.2, 2.0), a, .20)
c2 = load(FS + 'crowd-cheering-and-applause-360620.ogg', 0, 5); m.add(fade(ch_, .5, 5), 66.4, .5); m.add(fade(ch_, .5, 5), 71.0, .5); m.add(fade(c2, .5, 3), 75.0, .30)
m.buf[int((CUT - .05) * SR):] = 0
m.save('sfx_jz.wav'); print('ups', len(ups), 'downs', len(dns))
mu = Mix(D); hz = lambda n: 440 * 2 ** ((n - 69) / 12)
def strg(n, sec, a=.9, rel=.9): t = tt(sec); f = hz(n); p = 2 * np.pi * np.cumsum(f * (1 + .003 * np.sin(2 * np.pi * 5.2 * t) * np.minimum(1, t / 1.2))) / SR; return lp(sum(np.sin(k * p * (1 + d)) / k ** 1.25 for k in range(1, 7) for d in (-.0018, .002)), 2200) * np.sin(np.pi / 2 * np.minimum(1, t / a)) ** 2 * np.sin(np.pi / 2 * np.minimum(1, (sec - t) / rel)) ** 2
def pno(n): t = tt(4.5); f = hz(n); return sum(a * np.sin(2 * np.pi * f * h * (1 + .0004 * h * h) * t) * np.exp(-t * (1.0 + .55 * h)) for h, a in ((1, 1), (2, .42), (3, .18), (4, .09), (5, .04))) * np.minimum(1, t / .005) * np.minimum(1, (4.5 - t) / .3)
def pulse(): t = tt(.34); return np.sin(2 * np.pi * (48 * t + 3 * (1 - np.exp(-t * 28)))) * np.exp(-t * 11)
def chords(seq, t0, step, w):
    for i, ch in enumerate(seq):
        for n in ch: mu.add(strg(n, step + .9), t0 + i * step, w)
chords([[45, 57, 60], [41, 57, 60], [43, 55, 62]], 0, 4.3, .10); chords([[45, 52, 57], [41, 48, 57]], 13.1, 5.2, .10)
for a, n in ((.2, 69), (1.6, 72), (3.2, 76), (13.6, 69), (15.2, 72), (17.0, 76), (18.8, 74), (20.4, 71)): mu.add(pno(n), a, .22)
x = 0.4
while x < 12.8: mu.add(pulse(), x, .55); mu.add(pulse(), x + .19, .22); x += .62
x = 20.2
while x < H1 - .2: mu.add(pulse(), x, .38 + .40 * (x - 20) / 27); x += .66 if x < 24 else .56 if x < 43 else .40
chords([[45, 57, 60], [41, 57, 60], [43, 55, 62], [40, 56, 59]] * 2, GO, 3.0, .085); t = tt(8); fz = 98 * 4 ** ((t / 8) ** 1.3); mu.add(np.sin(2 * np.pi * np.cumsum(fz) / SR) * (t / 8) ** 2 * np.minimum(1, (8 - t) / .004), H1 - 8, .22)
mu.buf[int(H1 * SR):] = 0
chords([[38, 50, 57], [41, 53, 57]], 49.0, 4.4, .07)
for a, n in ((49.4, 65), (51.6, 62), (54.8, 60), (56.4, 57)): mu.add(pno(n), a, .26)
chords([[45, 52, 57, 60], [41, 53, 57, 60], [43, 55, 59, 62], [40, 52, 55, 59], [45, 52, 57, 60], [41, 53, 57, 60]], TS, 4.0, .075)
for a, n in ((58.6, 69), (60.8, 72), (63.0, 71), (65.4, 67), (67.4, 69), (69.6, 64), (71.8, 65), (74.8, 72), (77.0, 71), (78.6, 67), (80.4, 69)): mu.add(pno(n), a, .24)
chords([[41, 53, 57, 60, 69], [45, 52, 60, 64]], 82.0, 3.4, .10)
for a, n in ((82.6, 77), (83.8, 76), (85.0, 72), (86.4, 69), (87.6, 64)): mu.add(pno(n), a, .30)
mu.buf[int(CUT * SR):] = 0; mu.add(pno(41), 90.0, .7); mu.add(pno(53), 90.0, .3); mu.add(pno(56), 91.6, .22)
chords([[41, 53, 60, 65], [43, 55, 62, 67], [48, 55, 60, 64, 72]], 93.8, 2.5, .10)
for a, n in ((94.0, 72), (95.0, 77), (96.0, 79), (97.6, 84), (98.8, 79), (100.0, 76)): mu.add(pno(n), a, .34)
t = tt(2.4); ir = lp(np.random.default_rng(2).standard_normal(len(t)), 2400) * np.exp(-t * 2.6); ir /= np.sqrt((ir ** 2).sum()); rv = fftconvolve(mu.buf, ir)[:N]; g = np.ones(N); g[int(CUT * SR):int((CUT + .98) * SR)] = 0; mu.buf = (mu.buf + .32 * rv) * g * cv([[0, 0], [.3, 1], [100.4, 1], [101.9, 0], [102, 0]]); mu.save('bed_jz.wav')
