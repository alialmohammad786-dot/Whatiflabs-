# Ratzenberger, Imola 1994: built from REAL recordings. Engine = F1 V8 recordings (CC0), re-pitched to the revs on screen.
# Field recordings: Freesound CC0 via RezSFX (FSD50K). Tyre squeal: mellow-road pack. Music: own.
from sfxlib import *
import subprocess, re
from scipy.signal import fftconvolve
D = 99.5; T = tt(D); N = len(T); CUT = 82.9; OFF = 79.333; SL = .42; KICK = 58.15; TG = 6.2; TA = 24.4; ROLL = 21.3; S = '/home/claude/snd/'; FS = S + 'rezsfx/packs/field/audio/'
rg = np.random.default_rng(11)
def load(f, a=0, d=None):
    c = ['ffmpeg', '-v', 'error', '-ss', str(a)] + (['-t', str(d)] if d else []) + ['-i', f, '-ac', '1', '-ar', '44100', '-f', 'f32le', '-']; x = np.frombuffer(subprocess.run(c, capture_output=True, check=True).stdout, np.float32).astype(float); return x / (np.sqrt((x ** 2).mean()) + 1e-9) * .12
def cv(p): return np.interp(T, [a for a, b in p], [b for a, b in p])
m = Mix(D)
js = open('../ep_rr.js').read(); env_ = dict(T_A=24.4, T_B=31, T_C=37.5, T_D=44.5, T_E=50, T_F=61, T_H=68)
VK = eval(re.search(r'const VK = (\[\[.*?\]\]);', js).group(1), {}, env_); sm = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1)); ga = (T >= TG) & (T < TA); CUTS = [6.2, 24.4, 31, 37.5, 44.5, 50, 61, 68]
v = np.interp(T, [a for a, b in VK], [b for a, b in VK]); v = np.where(ga, 0, v)
gear = np.clip(1 + np.floor(v / 46), 1, 6); fr = np.where(gear < 6, (v / 46) % 1, np.clip((v - 230) / 80, 0, 1)); rpm = 8400 + 3600 * fr
idle = np.where(T < 19.0, 900, 3800 + 200 * np.sin(T * 3.1) + 3000 * np.maximum(0, np.sin(T * 5.2)) ** 6 * (T < ROLL) + 2600 * sm((T - ROLL) / 1.0)); rpm = np.where(ga, idle, rpm)
k = np.exp(-np.arange(int(.07 * SR)) / (.011 * SR)); k /= k.sum(); rpm = fftconvolve(np.concatenate([np.full(len(k), rpm[0]), rpm]), k)[len(k):len(k) + N]; rpm *= 1 + .004 * lp(noise(D), 9) * 14
def tape(x, sec):
    X = int(.012 * SR); f = np.sin(np.linspace(0, np.pi / 2, X)) ** 2; parts = [x[:int(.4 * SR)].copy()]; n = len(parts[0])
    while n < sec * SR:
        L = int(rg.uniform(.22, .55) * SR); a = rg.integers(0, len(x) - L - 260); ref = parts[-1][-X:]; cand = np.lib.stride_tricks.sliding_window_view(x[a:a + X + 240], X); c = cand @ ref; b = a + int(np.argmax(c)); y = x[b:b + L].copy(); y[:X] = y[:X] * f + ref * (1 - f); parts[-1] = parts[-1][:-X]; parts.append(y); n += len(y) - X
    return np.concatenate(parts)
slow = np.interp(T, [OFF, OFF + .3, CUT], [1, .46, .38]); rpm = rpm * slow; fire = rpm / 60 * 3.6; eng = np.zeros(N)
for f, f0, w in ((S + 'cabin-tones/recordings/f1_v8_a.mp3', 476.1, np.interp(fire, [300, 520, 760], [1, .9, .15])), (S + 'cabin-tones/recordings/f1_v8_b.mp3', 536.5, np.interp(fire, [420, 640], [.25, 1])), (S + 'Eoin-s-Racing-Game/assets/audio/engine-high.mp3', 541, np.interp(fire, [420, 700], [.15, .85]))):
    tp = tape(load(f), 34); pos = np.cumsum(fire / f0) % (len(tp) - 2); eng += np.interp(pos, np.arange(len(tp)), tp) * w
eng += .55 * np.interp((np.cumsum(fire / 541 / 2)) % (len(tp) - 2), np.arange(len(tp)), tp)
eng = eng + .5 * bp(eng, 180, 700); eng = lp(eng, 6200) + .10 * np.sin(2 * np.pi * np.cumsum(rpm / 60 * 9.5) / SR) * .12 * (v / 300)
acc = np.gradient(fftconvolve(v, np.ones(4410) / 4410, 'same')) * SR; thr = np.interp(acc, [-60, -15, 0, 12], [.34, .45, .66, 1]); thr = np.where(ga, np.interp(T, [18.7, 19.1, 21.2, 22.3, TA], [0, .42, .42, .75, .9]), thr)
for c in CUTS: thr = np.where(np.abs(T - c) < .05, np.roll(thr, int(.1 * SR)), thr)
thr = fftconvolve(thr, np.ones(1764) / 1764, 'same'); cutg = np.ones(N); cl_ = lambda t: min(abs(t - c) for c in CUTS) > .15; ups = [i for i in np.where((np.diff(gear) > 0) & (T[1:] < CUT))[0] if cl_(i / SR)]; dns = [i for i in np.where((np.diff(gear) < 0) & (T[1:] < CUT))[0] if cl_(i / SR)]
for i in ups: cutg[i:i + int(.06 * SR)] = .22
gate = (T < CUT).astype(float); m.add(eng * thr * cutg * gate * np.interp(T, [OFF, OFF + .4], [1, .7]), 0, 1.0)
bf = [load(S + f'cabin-tones/recordings/bf{i}.mp3') for i in (1, 2, 3, 4)]
for j, i in enumerate(dns): b_ = lp(bf[j % 4], 5200)[:int(.35 * SR)]; m.add(b_ * .6 * np.exp(-np.arange(len(b_)) / SR * 9), i / SR, .8)
wn = np.concatenate([load(FS + 'sound-of-strong-wind-344887.ogg')] * 7)[:N]; wn = lp(wn, 1500); w2 = np.concatenate([load(FS + 'wind-deep-blow-432056.ogg')] * 21)[:N]; vv = (v / 300) ** 1.6 * gate * np.interp(T, [OFF, OFF + .5], [1, .5]); m.add(wn * vv, 0, .85); m.add(w2 * vv, 0, .8)
def fade(x, a, r): n = len(x); e = np.ones(n); A = int(a * SR); Rr = int(r * SR); e[:A] = np.linspace(0, 1, A); e[-Rr:] *= np.linspace(1, 0, Rr); return x * e
def one(x, d=None): x = x / (np.abs(x).max() + 1e-9); return x if d is None else x[:int(d * SR)]
def onset(x): e = np.abs(x); return max(0, int(np.argmax(e > e.max() * .35)) - int(.01 * SR))
def loop(x, n):
    k = int(.35 * SR); r = np.sin(np.linspace(0, np.pi / 2, k)) ** 2; o = x.copy()
    while len(o) < n: o = np.concatenate([o[:-k], o[-k:] * (1 - r) + x[:k] * r, x[k:]])
    return o[:n]
# garage: voices, metal tools, then the starter
ch = loop(load(FS + 'chattering-crowd-266191.ogg'), int(18.4 * SR)); m.add(fade(lp(ch, 3000), .05, .5), TG, .34); cw = loop(load(FS + 'crowd-noise-at-parade-340969.ogg'), int(18.4 * SR)); m.add(fade(lp(cw, 1500), .05, .5), TG, .22)
ml = one(load(FS + '07-metal-420107.ogg'), 1.2); 
for a, w in ((7.4, .25), (10.4, .18), (14.6, .22), (17.0, .16)): m.add(fade(lp(ml, 5000), .002, .5), a, w)
gr = load(FS + 'angle-grinder-on-metal-386097.ogg', 0, 3); m.add(fade(lp(gr, 2400), .3, .6), 12.0, .10)
st = load(FS + 'car-start-up-257931.ogg'); st = st[onset(st):][:int(1.1 * SR)]; m.add(fade(st, .02, .4), 18.5, .7)
# a distant car on the track while you wait
eb = tape(load(S + 'cabin-tones/recordings/f1_v8_b.mp3'), 12); 
for a in (8.8, 15.4): t = tt(3.4); q = np.cumsum(np.interp(t, [0, 1.5, 1.9, 3.4], [1.08, 1.05, .86, .80])) % (len(eb) - 2); m.add(lp(np.interp(q, np.arange(len(eb)), eb), 2600) * np.exp(-((t - 1.7) / .7) ** 2), a, .55)
# tyres at the limit in the slow corners
sq = load(S + 'mr/public/sounds/tyre_squeal.mp3'); 
for a, b, w in ((34.2, 1.3, .22), (41.2, 1.2, .2), (55.0, 1.6, .24), (57.1, 1.0, .3)): m.add(fade(sq[int(1.0 * SR):int((1.0 + b) * SR)], .2, .45), a, w)
# the kerb: hard hits, scrape, stones
hit = lp(one(load(FS + 'car-crash-from-inside-346300.ogg')), 2600); hit = hit[onset(hit):]; iron = one(load(FS + 'banging-to-iron-379007.ogg')); iron = iron[onset(iron):]
for a, w in ((0, .35), (.17, .55), (.33, .9), (.50, .7), (.70, .5), (.95, .35)): m.add(fade(hit[:int(.22 * SR)], .001, .12), KICK + a, w); t = tt(.16); m.add(np.sin(2 * np.pi * 62 * t) * np.exp(-t * 22), KICK + a, w * .8)
m.add(fade(iron[:int(.8 * SR)], .001, .5), KICK + .33, .7); dr = load(FS + 'bike-tire-on-dirt-road-218301.ogg', 8, 3); m.add(fade(dr[:int(1.3 * SR)], .1, .5), KICK + .2, .9)
# the loose wing: a light rattle that grows with speed
rt = np.zeros(N); t0 = KICK + 1.2
while t0 < OFF: i = int(t0 * SR); L_ = int(.05 * SR); rt[i:i + L_] += lp(iron[:L_], 3800) * np.exp(-np.arange(L_) / SR * 70) * rg.uniform(.4, 1); t0 += rg.uniform(.045, .12)
m.add(rt * (v / 306) ** 2, 0, .22)
# the wing breaks
kr = load(FS + 'car-crash-from-inside-346300.ogg'); kr = np.tanh(one(kr[onset(kr):], 2.0) * 3); m.add(fade(lp(kr, 5000), .001, 1.2), OFF, .8); m.add(fade(iron[:int(1.2 * SR)], .001, .8), OFF + .04, .8); t = tt(1.2); m.add(np.sin(2 * np.pi * (40 * t + 5 * (1 - np.exp(-t * 14)))) * np.exp(-t * 3.6), OFF, .9)
sl = np.interp(np.arange(int(3.3 * SR)) * .5, np.arange(len(sq) - int(.9 * SR)), sq[int(.9 * SR):]); m.add(fade(lp(sl, 2600), .2, .05), OFF + .2, .42); sc = loop(load(FS + 'angle-grinder-on-metal-386097.ogg', 0, 3), int(3.4 * SR)); m.add(fade(lp(sc, 1800), .1, .05), OFF + .1, .30)
br = [load(FS + 'man-gasp-of-breath-401333.ogg'), load(FS + 'male-gasp-2-344417.ogg'), load(FS + 'male-gasp-3-344416.ogg')]
for j, (a, w) in enumerate(((11.6, .3), (20.2, .4), (47.2, .5), (60.2, .55), (64.0, .4), (69.5, .4), (79.7, .9), (81.3, .8))): m.add(lp(br[j % 3], 4200), a, w * .9)
def beat(): t = tt(.30); return np.sin(2 * np.pi * (50 * t + 2.5 * (1 - np.exp(-t * 26)))) * np.exp(-t * 12)
x = 59.4
while x < CUT: m.add(beat(), x, .55); m.add(beat(), x + .17, .28); x += .86 if x < 68 else .70 if x < OFF else .44
m.buf[int((CUT - .01) * SR):] = 0; m.save('sfx_rr.wav'); print('ups', len(ups), 'downs', len(dns))
mu = Mix(D); hz = lambda n: 440 * 2 ** ((n - 69) / 12)
def strg(n, sec, a=.9, rel=.9): t = tt(sec); f = hz(n); p = 2 * np.pi * np.cumsum(f * (1 + .003 * np.sin(2 * np.pi * 5.2 * t) * np.minimum(1, t / 1.2))) / SR; return lp(sum(np.sin(k * p * (1 + d)) / k ** 1.25 for k in range(1, 7) for d in (-.0018, .002)), 2200) * np.sin(np.pi / 2 * np.minimum(1, t / a)) ** 2 * np.sin(np.pi / 2 * np.minimum(1, (sec - t) / rel)) ** 2
def pno(n): t = tt(4.5); f = hz(n); return sum(a * np.sin(2 * np.pi * f * h * (1 + .0004 * h * h) * t) * np.exp(-t * (1.0 + .55 * h)) for h, a in ((1, 1), (2, .42), (3, .18), (4, .09), (5, .04))) * np.minimum(1, t / .005) * np.minimum(1, (4.5 - t) / .3)
def pulse(): t = tt(.34); return np.sin(2 * np.pi * (48 * t + 3 * (1 - np.exp(-t * 28)))) * np.exp(-t * 11)
def chords(seq, t0, step, w):
    for i, ch in enumerate(seq):
        for n in ch: mu.add(strg(n, step + .9), t0 + i * step, w)
chords([[45, 57, 60], [41, 57, 60]], 0, 3.1, .10); chords([[45, 52, 57, 60], [41, 48, 57, 60], [48, 55, 60, 64], [43, 50, 59, 62]], TG, 4.4, .10)
for a, n in ((.2, 69), (1.7, 72), (3.3, 76), (4.9, 74), (6.9, 72), (8.4, 76), (10.2, 77), (11.6, 76), (13.5, 79), (15.1, 76), (16.9, 74), (18.6, 72), (20.3, 71), (22, 74)): mu.add(pno(n), a, .24)
x = 24.5
while x < OFF: mu.add(pulse(), x, .36 + .34 * (x - 24) / 55); x += .62 if x < 50 else .54 if x < 68 else .44
chords([[45, 57, 60], [41, 57, 60], [43, 55, 62], [45, 57, 64]], TA, 6.5, .085); chords([[38, 53, 57], [45, 52, 60], [41, 53, 57], [40, 56, 59]], 50, 4.5, .095); chords([[45, 57, 60], [41, 57, 60], [40, 56, 59]], 68, 3.8, .10)
for a, n in ((46.6, 76), (47.3, 79), (48.1, 84), (50.6, 81), (52.4, 76), (61.4, 65), (62.8, 64), (68.6, 69), (70.2, 72), (72.0, 71)): mu.add(pno(n), a, .32)
t = tt(3.5); fz = 110 * 3.2 ** (t / 3.5); mu.add(np.sin(2 * np.pi * np.cumsum(fz) / SR) * (t / 3.5) ** 2 * np.minimum(1, (3.5 - t) / .004), OFF, .22); mu.buf[int(CUT * SR):] = 0
mu.add(pno(45), 84.3, .6); mu.add(pno(57), 85.6, .3); chords([[41, 53, 57, 60], [45, 52, 57, 64], [43, 55, 59, 62], [48, 55, 60, 64]], 87.9, 2.9, .10)
for a, n in ((88.1, 72), (89.3, 69), (91.9, 76), (93.0, 74), (94.0, 72), (95.6, 71), (96.8, 72)): mu.add(pno(n), a, .34)
t = tt(2.4); ir = lp(np.random.default_rng(2).standard_normal(len(t)), 2400) * np.exp(-t * 2.6); ir /= np.sqrt((ir ** 2).sum()); rv = fftconvolve(mu.buf, ir)[:N]; g = np.ones(N); g[int(CUT * SR):int((CUT + 1.3) * SR)] = 0; mu.buf = (mu.buf + .32 * rv) * g * cv([[0, 0], [.3, 1], [97.6, 1], [99.3, 0], [99.5, 0]]); mu.save('bed_rr.wav')
