# Two-minute Senna: built from REAL recordings. Engine = 2012 F1 car (Red Bull Renault V8) race-start demo, Ears68, Freesound 181187, CC0, re-pitched to 1994 V10 revs.
# Field recordings: Freesound CC0 via RezSFX (FSD50K). Tyre squeal: mellow-road pack. Music: own.
from sfxlib import *
import subprocess, re
from scipy.signal import fftconvolve
D = 97.0; T = tt(D); N = len(T); GO = 21.6; H0 = 37.6; H1 = 40.4; TS = 40.45; CUT = 84.0; TO = 67.6; REV = (); S = '/home/claude/snd/'; FS = S + 'rezsfx/packs/field/audio/'
rg = np.random.default_rng(11)
def load(f, a=0, d=None):
    c = ['ffmpeg', '-v', 'error', '-ss', str(a)] + (['-t', str(d)] if d else []) + ['-i', f, '-ac', '1', '-ar', '44100', '-f', 'f32le', '-']; x = np.frombuffer(subprocess.run(c, capture_output=True, check=True).stdout, np.float32).astype(float); return x / (np.sqrt((x ** 2).mean()) + 1e-9) * .12
def cv(p): return np.interp(T, [a for a, b in p], [b for a, b in p])
m = Mix(D)
js = open('../ep_rg.js').read(); env_ = dict(T_2=6.5, T_G=13, GO=21.6, T_1=28, T_3=34.4, H0=37.6, H1=40.4)
VK = eval(re.search(r'const VK = (\[\[.*?\]\]);', js).group(1), {}, env_); sm = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1))
v = np.interp(T, [a for a, b in VK], [b for a, b in VK]); v = np.where((T >= 13) & (T < GO), 0, v); v = np.where(T > H1, 0 * T, v)
gear = np.clip(1 + np.floor(v / 41), 1, 8); fr = np.where(gear < 8, (v / 41) % 1, np.clip((v - 287) / 40, 0, 1)); rpm = 8600 + 3400 * fr; blip = 700 * np.maximum(0, np.sin(T * 5.2)) ** 6
idle = 4300 + 250 * np.sin(T * 3.1) + blip * 3 * (T < 18) + 5200 * sm((T - 18.6) / 1.2) * (1 + .09 * np.sin(T * 19)); rpm = np.where((T >= 13) & (T < GO + .04), idle, np.where(T < 13, rpm, np.maximum(rpm, 10500 * np.exp(-np.clip(T - GO, 0, 99) / 1.4)))); rv_ = 0 * T; rpm = np.where(T > H1, np.maximum(3600 * (T < 54.7) + 900, 9500 * np.exp(-(T - H1) * 1.2)) + rv_ * (6800 + 900 * np.sin(T * 17)), rpm)
k = np.exp(-np.arange(int(.07 * SR)) / (.011 * SR)); k /= k.sum(); rpm = fftconvolve(np.concatenate([np.full(len(k), rpm[0]), rpm]), k)[len(k):len(k) + N]; rpm *= 1 + .004 * lp(noise(D), 9) * 14
def tape(x, sec):
    X = int(.012 * SR); f = np.sin(np.linspace(0, np.pi / 2, X)) ** 2; parts = [x[:int(.4 * SR)].copy()]; n = len(parts[0])
    while n < sec * SR:
        L = int(rg.uniform(.22, .55) * SR); a = rg.integers(0, len(x) - L - 260); ref = parts[-1][-X:]; cand = np.lib.stride_tricks.sliding_window_view(x[a:a + X + 240], X); c = cand @ ref; b = a + int(np.argmax(c)); y = x[b:b + L].copy(); y[:X] = y[:X] * f + ref * (1 - f); parts[-1] = parts[-1][:-X]; parts.append(y); n += len(y) - X
    return np.concatenate(parts)
slow = np.interp(T, [H0, H0 + .35, H1 - .1, H1], [1, .42, .36, .36]); rpm = rpm * slow; fire = rpm / 60 * 3.6; eng = np.zeros(N)
for f, f0, w in ((S + 'cabin-tones/recordings/f1_v8_a.mp3', 476.1, np.interp(fire, [300, 520, 760], [1, .9, .15])), (S + 'cabin-tones/recordings/f1_v8_b.mp3', 536.5, np.interp(fire, [420, 640], [.25, 1])), (S + 'Eoin-s-Racing-Game/assets/audio/engine-high.mp3', 541, np.interp(fire, [420, 700], [.15, .85]))):
    tp = tape(load(f), 34); pos = np.cumsum(fire / f0) % (len(tp) - 2); eng += np.interp(pos, np.arange(len(tp)), tp) * w
eng += .55 * np.interp((np.cumsum(fire / 541 / 2)) % (len(tp) - 2), np.arange(len(tp)), tp)
eng = eng + .5 * bp(eng, 180, 700); eng = lp(eng, 6200) + .10 * np.sin(2 * np.pi * np.cumsum(rpm / 60 * 9.5) / SR) * .12 * (v / 300)
acc = np.gradient(fftconvolve(v, np.ones(4410) / 4410, 'same')) * SR; thr = np.interp(acc, [-60, -15, 0, 12], [.34, .45, .62, 1]); thr = np.where((T >= 13) & (T < GO), np.interp(T, [13, 18, 18.6, 20.0, GO], [.45, .45, .5, .95, 1]), np.where((T >= GO) & (T < 27.5), 1, thr)); thr = np.where(T > H1, (.75 * np.exp(-np.clip(T - H1, 0, 99) * .9) + .22 + .62 * rv_) * 0, thr)
thr = fftconvolve(thr, np.ones(1764) / 1764, 'same'); cutg = np.ones(N); ups = np.where((np.diff(gear) > 0) & ((T[1:] > GO + .25) | (T[1:] < 13)) & (T[1:] < H1))[0]; dns = np.where((np.diff(gear) < 0) & (T[1:] < H1) & (np.abs(T[1:] - 13) > .2))[0]
for i in ups: cutg[i:i + int(.05 * SR)] = .22
gate = (T < TS).astype(float); m.add(eng * thr * cutg * gate * np.interp(T, [H0, H0 + .4], [1, .75]), 0, 1.0)
bf = [load(S + f'cabin-tones/recordings/bf{i}.mp3') for i in (1, 2, 3, 4)]
for j, i in enumerate(dns):
    if i / SR < CUT - .4: b_ = lp(bf[j % 4], 5200)[:int(.35 * SR)]; m.add(b_ * .6 * np.exp(-np.arange(len(b_)) / SR * 9), i / SR, .8)
wn = np.concatenate([load(FS + 'sound-of-strong-wind-344887.ogg')] * 7)[:N]; wn = lp(wn, 1500); w2 = np.concatenate([load(FS + 'wind-deep-blow-432056.ogg')] * 21)[:N]; vv = (v / 300) ** 1.6 * gate * np.interp(T, [H0, H0 + .5], [1, .5]); m.add(wn * vv, 0, .85); m.add(w2 * vv, 0, .8)
def fade(x, a, r): n = len(x); e = np.ones(n); A = int(a * SR); Rr = int(r * SR); e[:A] = np.linspace(0, 1, A); e[-Rr:] *= np.linspace(1, 0, Rr); return x * e
def one(x, d=None): x = x / (np.abs(x).max() + 1e-9); return x if d is None else x[:int(d * SR)]
def onset(x): e = np.abs(x); return max(0, int(np.argmax(e > e.max() * .35)) - int(.01 * SR))
def loop(x, n):
    k = int(.35 * SR); r = np.sin(np.linspace(0, np.pi / 2, k)) ** 2; o = x.copy()
    while len(o) < n: o = np.concatenate([o[:-k], o[-k:] * (1 - r) + x[:k] * r, x[k:]])
    return o[:n]
# other cars: the real engine loop, a little lower, moving with the pack
eb = tape(load(S + 'cabin-tones/recordings/f1_v8_b.mp3'), 30); 
for f, d, g in ((.86, .7, .30), (.93, 2.1, .26)):
    q = np.interp((np.cumsum(np.roll(fire, int(d * SR)) / 536.5 * f)) % (len(eb) - 2), np.arange(len(eb)), eb); m.add(lp(q, 2600) * ((T > 13) & (T < H0)) * np.interp(T, [13, 18, 20, 28, 34, H0], [.25, .3, .8, 1, .6, .5]), 0, g)
# contact, tyre slide
hit = lp(one(load(FS + 'car-crash-from-inside-346300.ogg')), 4200); hit = hit[onset(hit):]; m.add(fade(hit[:int(.5 * SR)], .002, .3), H0, .55)
sq = load(S + 'mr/public/sounds/tyre_squeal.mp3'); sl = np.interp(np.arange(int(2.6 * SR)) * .55, np.arange(len(sq) - int(.9 * SR)), sq[int(.9 * SR):]); m.add(fade(lp(sl, 3400), .1, .1), H0 + .1, .42); m.add(fade(sq[int(1.0 * SR):int(2.2 * SR)], .25, .5), 6.6, .20); m.add(fade(sq[int(1.0 * SR):int(2.2 * SR)], .25, .5), 29.0, .20)
# the hit: real crash, sub drop, fireball
kr = load(FS + 'car-crash-from-inside-346300.ogg'); kr = np.tanh(one(kr[onset(kr):], 2.4) * 4); m.add(fade(kr, .001, 1.0), H1, 1.25); mt = one(load(FS + 'banging-to-iron-379007.ogg'), 1.5); m.add(fade(mt, .001, .5), H1 + .03, .55); ex = one(load(FS + 'explosion-with-debris-367622.ogg'), 3.0); m.add(fade(ex, .002, 1.5), H1 + .02, .9)
t = tt(1.2); m.add(np.sin(2 * np.pi * (40 * t + 5 * (1 - np.exp(-t * 14)))) * np.exp(-t * 3.6), H1, 1.0)
fw = one(load(FS + 'close-fireball-explosion-with-rolling-echo-251759.ogg')); m.add(fade(fw, .05, 1.0), H1 + .35, .75)
t = tt(5); m.add(np.sin(2 * np.pi * 3150 * t) * np.exp(-t * .9) * np.minimum(1, t / .15), H1 + .5, .030)
# fire: inside the helmet it is close and muffled, outside it is open
A = loop(load(FS + 'fire-massive-no-cracking-387924.ogg'), N); B = loop(load(FS + 'grand-feu-big-fire-gran-incendio-368684.ogg'), N); Cc = loop(load(FS + 'crackling-fire-419223.ogg'), N); Fl = loop(load(FS + 'flames-317832.ogg'), N)
fin_ = np.interp(T, [H1 + .4, H1 + 1.8, 53, 55.4, 57.2, 58.6, 63.8, 66.0, 67.3, TO + .1, TO + .7], [0, .75, .85, 1.35, 1.35, .7, .8, 1.5, 1.9, 1.7, 0]); m.add(lp(A * 1.0 + B * .7 + Fl * .5, 2300) * fin_, 0, 1.0); m.add(hp(Cc, 900) * fin_, 0, .20)
fo_ = np.interp(T, [TO - .1, TO + .5, 73, 75.2, 79, 82, 83.4, 84], [0, .30, .42, .40, .62, .72, 1.3, 1.5]); m.add((A * .7 + B * .8) * fo_, 0, .9); m.add(Cc * fo_, 0, .40)
wh = one(load(FS + 'fire-whoosh-244926.ogg')); m.add(fade(wh, .05, .6), 54.6, .5); m.add(fade(wh, .05, .6), 65.4, .7); m.add(fade(wh, .05, .6), 82.3, .7)
# knocks against the barrier, cloth, breath, heart
for a, w in ((46.0, .5), (49.25, .38), (51.95, .38), (62.0, .25), (62.7, .32), (63.3, .5)): k = one(load(FS + 'banging-to-iron-379007.ogg')); m.add(fade(lp(k[onset(k):][:int(.7 * SR)], 1500), .001, .4), a, w)
br = [load(FS + 'man-gasp-of-breath-401333.ogg'), load(FS + 'male-gasp-2-344417.ogg'), load(FS + 'male-gasp-3-344416.ogg')]
for j, (a, w) in enumerate(((14.0, .3), (19.6, .35), (42.0, .8), (44.4, .5), (46.4, .6), (48.6, .5), (51.0, .5), (53.6, .6), (55.4, .55), (57.8, .5), (60.6, .5), (62.9, .6), (64.4, .7), (68.0, .8), (69.7, .6), (71.6, .45), (76.6, .4))): m.add(lp(br[0 if j < 2 else j % 3], 4200), a, w * .9)
def beat(): t = tt(.30); return np.sin(2 * np.pi * (50 * t + 2.5 * (1 - np.exp(-t * 26)))) * np.exp(-t * 12)
x = H0 + .1
while x < TO: m.add(beat(), x, .62); m.add(beat(), x + .17, .32); x += .72 if x < H1 else .46 if x < 57.5 else .74 if x < 60.6 else .42
# outside: extinguisher, night wind, medical car idling
ht = tt(12.5); hs = hp(noise(12.5), 1400); hs = lp(hs, 6500) * .10 * np.interp(ht, [0, .5, 11, 12.5], [0, 1, 1, .6]) * (.8 + .2 * np.sin(ht * 9)); m.add(hs, 71.0, .55)
wg = lp(load(FS + 'wind-on-grass-424740.ogg', 5, 11), 900); m.add(fade(wg, 1, 2), 68.0, .25)
rad = bp(noise(.12), 900, 2600); 
for a in (72.2, 73.1, 77.4): m.add(rad * .10 * np.exp(-tt(.12) * 18), a, .5)
m.buf[int((CUT - .02) * SR):] = 0; q = int(.4 * SR); m.buf[int((CUT - .02) * SR) - q:int((CUT - .02) * SR)] *= np.linspace(1, 0, q)
m.save('sfx_rg.wav'); print('ups', len(ups), 'downs', len(dns))
mu = Mix(D); hz = lambda n: 440 * 2 ** ((n - 69) / 12)
def strg(n, sec, a=.9, rel=.9): t = tt(sec); f = hz(n); p = 2 * np.pi * np.cumsum(f * (1 + .003 * np.sin(2 * np.pi * 5.2 * t) * np.minimum(1, t / 1.2))) / SR; return lp(sum(np.sin(k * p * (1 + d)) / k ** 1.25 for k in range(1, 7) for d in (-.0018, .002)), 2200) * np.sin(np.pi / 2 * np.minimum(1, t / a)) ** 2 * np.sin(np.pi / 2 * np.minimum(1, (sec - t) / rel)) ** 2
def pno(n): t = tt(4.5); f = hz(n); return sum(a * np.sin(2 * np.pi * f * h * (1 + .0004 * h * h) * t) * np.exp(-t * (1.0 + .55 * h)) for h, a in ((1, 1), (2, .42), (3, .18), (4, .09), (5, .04))) * np.minimum(1, t / .005) * np.minimum(1, (4.5 - t) / .3)
def pulse(): t = tt(.34); return np.sin(2 * np.pi * (48 * t + 3 * (1 - np.exp(-t * 28)))) * np.exp(-t * 11)
def chords(seq, t0, step, w):
    for i, ch in enumerate(seq):
        for n in ch: mu.add(strg(n, step + .9), t0 + i * step, w)
chords([[45, 57, 60], [41, 57, 60], [43, 55, 62]], 0, 4.3, .10); chords([[45, 52, 57], [41, 48, 57]], 13, 4.3, .10)
for a, n in ((.2, 69), (1.6, 72), (3.2, 76), (4.8, 74), (7.0, 72), (8.6, 71), (10.2, 69), (13.4, 69), (15.0, 72), (16.7, 76), (18.2, 77)): mu.add(pno(n), a, .24)
x = 0.4
while x < 12.6: mu.add(pulse(), x, .5); mu.add(pulse(), x + .19, .2); x += .62
x = 18.6
while x < H0: mu.add(pulse(), x, .38 + .4 * (x - 18) / 20); x += .64 if x < GO else .54 if x < 34 else .42
chords([[45, 57, 60], [41, 57, 60], [43, 55, 62], [40, 56, 59], [45, 57, 60]], GO, 3.2, .085); t = tt(2.8); fz = 110 * 3.4 ** (t / 2.8); mu.add(np.sin(2 * np.pi * np.cumsum(fz) / SR) * (t / 2.8) ** 2 * np.minimum(1, (2.8 - t) / .004), H0, .24)
mu.buf[int(H1 * SR):] = 0
# in the fire: low, tense, rising until the climb out
chords([[33, 45, 52], [33, 45, 53], [32, 44, 51], [33, 45, 52]], 42.0, 3.9, .11); chords([[41, 53, 57, 60], [43, 55, 59]], 57.4, 1.7, .13)
for a, n in ((57.5, 72), (58.3, 76), (59.2, 81), (60.1, 79)): mu.add(pno(n), a, .42)
chords([[33, 45, 57], [36, 48, 60], [38, 50, 62], [40, 52, 64]], 60.8, 1.75, .13); t = tt(6.8); fz = 82 * 4 ** (t / 6.8); mu.add(lp(np.sign(np.sin(2 * np.pi * np.cumsum(fz) / SR)), 900) * (t / 6.8) ** 2 * np.minimum(1, (6.8 - t) / .01), 60.8, .13)
mu.buf[int(67.65 * SR):] = 0
chords([[41, 53, 57, 60], [43, 55, 59, 62], [45, 57, 60, 64], [41, 53, 60, 65]], 67.9, 4.0, .085)
for a, n in ((68.6, 77), (70.0, 76), (71.4, 72), (73.0, 74), (75.4, 69), (77.2, 72), (79.4, 71), (81.2, 69)): mu.add(pno(n), a, .26)
mu.buf[int(CUT * SR):] = 0; mu.add(pno(41), 85.0, .6); mu.add(pno(57), 86.2, .3)
chords([[41, 53, 60, 65], [43, 55, 62, 67], [48, 55, 60, 64, 72]], 87.9, 2.8, .10)
for a, n in ((88.8, 72), (89.9, 77), (91.0, 79), (92.8, 84), (94.0, 79), (95.2, 76)): mu.add(pno(n), a, .34)
t = tt(2.4); ir = lp(np.random.default_rng(2).standard_normal(len(t)), 2400) * np.exp(-t * 2.6); ir /= np.sqrt((ir ** 2).sum()); rv = fftconvolve(mu.buf, ir)[:N]; g = np.ones(N); g[int(CUT * SR):int((CUT + .98) * SR)] = 0; mu.buf = (mu.buf + .32 * rv) * g * cv([[0, 0], [.3, 1], [95.4, 1], [96.9, 0], [97, 0]]); mu.save('bed_rg.wav')
