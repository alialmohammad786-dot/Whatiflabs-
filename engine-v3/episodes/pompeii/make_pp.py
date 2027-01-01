# Pompeii: real CC0 field recordings (Freesound via RezSFX) plus own synth rumble and own music.
from sfxlib import *
import subprocess, re
from scipy.signal import fftconvolve
D = 96.0; T = tt(D); N = len(T); S = '/home/claude/snd/'; FS = S + 'rezsfx/packs/field/audio/'; rg = np.random.default_rng(11)
BOOM = 17.2; T_C = 26; T_D = 36; T_E = 45.6; FALL = 54.6; T_F = 58; CUT = 81.0; ROOF = 37.6
def load(f, a=0, d=None):
    c = ['ffmpeg', '-v', 'error', '-ss', str(a)] + (['-t', str(d)] if d else []) + ['-i', f, '-ac', '1', '-ar', '44100', '-f', 'f32le', '-']; x = np.frombuffer(subprocess.run(c, capture_output=True, check=True).stdout, np.float32).astype(float); return x / (np.sqrt((x ** 2).mean()) + 1e-9) * .12
def cv(p): return np.interp(T, [a for a, b in p], [b for a, b in p])
def fade(x, a, r): n = len(x); e = np.ones(n); A = int(a * SR); Rr = int(r * SR); e[:A] = np.linspace(0, 1, A); e[-Rr:] *= np.linspace(1, 0, Rr); return x * e
def one(x, d=None): x = x / (np.abs(x).max() + 1e-9); return x if d is None else x[:int(d * SR)]
def onset(x): e = np.abs(x); return max(0, int(np.argmax(e > e.max() * .35)) - int(.01 * SR))
def loop(x, n):
    k = int(.35 * SR); r = np.sin(np.linspace(0, np.pi / 2, k)) ** 2; o = x.copy()
    while len(o) < n: o = np.concatenate([o[:-k], o[-k:] * (1 - r) + x[:k] * r, x[k:]])
    return o[:n]
def beat(): t = tt(.30); return np.sin(2 * np.pi * (50 * t + 2.5 * (1 - np.exp(-t * 26)))) * np.exp(-t * 12)
m = Mix(D); sm = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1)); F = lambda n, *a: load(FS + n + '.ogg', *a)
js = open('../ep_pp.js').read(); ZK = eval(re.search(r'ZK = (\[\[.*?\]\]), XK', js).group(1), {}, dict(BOOM=BOOM, T_C=T_C, T_D=T_D, T_F=T_F)); z = np.interp(T, [a for a, b in ZK], [b for a, b in ZK]); v = np.abs(np.gradient(z)) * SR; v[v > 9] = 0; v[(T > T_E - .1) & (T < T_F)] = 0
# town: birds, people, far market
g0 = cv([[0, .8], [1, 1], [16.9, 1], [17.3, .5], [22, .35], [26, 0], [96, 0]]); m.add(lp(loop(F('birds-singing-in-glen-250777'), N), 9000) * cv([[0, 1], [16.9, 1], [17.25, 0], [96, 0]]), 0, .30); m.add(lp(loop(F('chattering-crowd-266191'), N), 3600) * g0, 0, .42); m.add(lp(loop(F('crowd-noise-at-parade-340970'), N), 2600) * g0, 0, .22)
for a in (3.4, 6.9, 12.2): c = one(F('chisels-on-wood-256953', 1 + a / 4, .9)); m.add(lp(fade(c, .01, .3), 3000), a, .10)
# panic: gasp, shouting, running
m.add(fade(F('small-crowd-gasp-shock-surprise-264376', 0, 3.4), .02, 1), 18.15, .75); pc = loop(F('screaming-crowd-124022'), N); m.add(lp(pc, 3000) * cv([[19.5, 0], [21, .55], [26, .9], [30, .8], [35.9, .35], [36.1, .40], [40, .30], [45.5, .12], [45.7, .05], [50, 0], [71.2, 0], [72.4, .55], [76, .5], [79, .2], [80.5, 0], [96, 0]]), 0, .55); fa = loop(F('large-crowd-far-away-360702'), N); m.add(lp(fa, 1800) * cv([[18.5, 0], [21, .6], [30, .7], [36, .4], [45.5, .2], [46, 0], [96, 0]]), 0, .40)
# footsteps follow the camera speed (stone before the stones fall, gravel after)
st = one(F('footsteps-stone-422756')); gv = one(F('footsteps-gravel-422743')); ph = np.cumsum(np.where(v < .25, 0, np.where(v < 2.2, 1.75, 2.9))) / SR; sp = np.where(np.diff(np.floor(ph)) > 0)[0]
for j, i in enumerate(sp):
    t0 = i / SR
    if t0 > CUT - .2: break
    x = st if t0 < 28 else gv; r = .92 + .16 * rg.random(); x = np.interp(np.arange(int(len(x) / r)) * r, np.arange(len(x)), x); run = v[i] > 2.2; m.add(x, t0, (.16 if t0 < 28 else .20) * (1.5 if run else 1) * (.8 + .4 * rg.random()))
# the ground: small quake, then the explosion
def rum(sec, f=46, s=1): x = np.random.default_rng(s).standard_normal(int(sec * SR)); y = lp(x, f) ; return y / np.abs(y).max()
for a, d, w in ((14.7, 2.0, .55), (22.4, 2.2, .35), (50.1, 1.7, .40), (52.4, 1.5, .45), (67.5, 4.5, .5)): r_ = rum(d, 60, int(a)); m.add(r_ * np.sin(np.pi * np.linspace(0, 1, len(r_))) ** .7, a, w)
pt = one(F('rock-drop-381155', 0, 1.2)); m.add(lp(pt, 3500), 15.1, .22)
ex = one(F('explosion-with-debris-367622')); ex = np.interp(np.arange(int(len(ex) / .62)) * .62, np.arange(len(ex)), ex); m.add(fade(ex, .002, 3), BOOM, 1.0); hb = one(F('06-10-2014-huge-thunder-from-lightning-strike-336314')); m.add(fade(hb[onset(hb):], .002, 4), BOOM + .05, .95); t = tt(2.6); m.add(np.sin(2 * np.pi * (34 * t + 9 * (1 - np.exp(-t * 6)))) * np.exp(-t * 1.5), BOOM, 1.0)
rl = loop(F('ambient-rolling-thunder-432106'), N); rf = loop(F('fire-massive-no-cracking-387924'), N); roar = lp(rl, 420) * 1.3 + lp(rf, 260) * 1.6 + rum(D, 55, 9) * .30; m.add(roar * cv([[BOOM, 0], [18.5, 1], [24, .9], [26, .8], [36, .65], [45.5, .6], [45.7, .34], [54, .42], [57.9, .5], [58.1, .42], [61, .22], [62.6, .05], [67.2, .04], [70, .5], [74, 1.1], [78, 2.0], [80.6, 3.0], [81, 3], [96, 0]]), 0, .95)
for a, n, w in ((21.6, '06-10-2014-huge-thunder-from-lightning-strike-336314', .35), (23.9, '02-08-2013-thunder-distant-236996', .4), (25.0, '06-10-2014-huge-thunder-from-lightning-strike-336314', .32), (39.9, '06-10-2014-huge-thunder-from-lightning-strike-336314', .42), (41.6, '02-08-2013-thunder-distant-236996', .4), (43.8, '06-10-2014-huge-thunder-from-lightning-strike-336314', .42), (60.4, '02-08-2013-thunder-distant-236996', .25)): x = one(F(n)); x = x[onset(x):][:int(5.5 * SR)]; m.add(fade(lp(x, 2400), .005, 2.5), a + .25, w)
# falling stones: hail recording, near ticks
hl = loop(F('hail-on-roof-232288'), N); hg = cv([[26.5, 0], [28, .4], [30, .9], [35, 1.1], [45.5, 1.15], [45.6, .55], [53, .75], [54.6, .9], [55, 1.3], [57.9, 1.3], [58.1, .45], [60.5, .22], [62.6, .02], [63, 0], [96, 0]]); m.add(np.where((T > T_E) & (T < FALL), lp(hl, 1500) * 1.7, lp(hl, 7000)) * hg, 0, 1.05)
tk = one(F('rock-drop-381155')); pk = [tk[i:i + int(.28 * SR)] for i in (onset(tk), int(.5 * len(tk)) )]
a = 27.0
while a < 45.4: x = pk[0] * np.exp(-tt(.28)[:len(pk[0])] * 14); r = .8 + 1.1 * rg.random(); x = np.interp(np.arange(int(len(x) / r)) * r, np.arange(len(x)), x); m.add(x, a, .08 + .20 * rg.random()); a += rg.exponential(.42 if a < 30 else .16)
# wind and ash
w1 = loop(F('sound-of-strong-wind-344887'), N); w2 = loop(F('wind-deep-blow-432056'), N); m.add(lp(w1, 1300) * cv([[22, 0], [27, .35], [45.5, .45], [45.7, .06], [57.9, .12], [58.1, .4], [62.6, .28], [68, .3], [72, .6], [78, 1.2], [80.8, 2.2], [81, 2.2], [96, 0]]), 0, .7); m.add(w2 * cv([[58, 0], [60, .4], [67, .35], [76, .7], [80.8, 1.6], [81, 1.6], [96, 0]]), 0, .5)
# roof in the street
db = one(F('explosion-with-debris-367622')); m.add(fade(hp(db, 90), .002, 1.6), ROOF + .5, .85); wd = one(F('rubber-metal-wood-impact-collision-bang-54850')); wd = wd[onset(wd):]; m.add(fade(wd[:int(1.6 * SR)], .002, .6), ROOF + .1, .5)
for k, a in enumerate((.35, .55, .7, .9, 1.1, 1.3)): m.add(tk[onset(tk):][:int(1.1 * SR)], ROOF + a, .32 - .03 * k)
# inside: creaks, trickle, coughing, then the ceiling
cr = one(F('door-opening-and-closing-with-creaking-337153')); 
for a, s_, w in ((47.2, .4, .16), (50.0, 2.2, .34), (51.6, 3.6, .30), (52.9, .9, .40), (54.0, 2.4, .5)): x = cr[int(s_ * SR):int((s_ + 1.3) * SR)]; x = np.interp(np.arange(int(len(x) / .6)) * .6, np.arange(len(x)), x); m.add(fade(lp(x, 1900), .05, .5), a, w)
m.add(lp(one(F('a-person-coughing-365476')), 3600), 47.0, .24); m.add(lp(one(F('7-cough-422136')), 3600), 51.2, .22); m.add(lp(one(F('7-cough-422136')), 2600), 63.6, .12)
m.add(fade(wd, .001, 1.2), FALL, .95); m.add(fade(db, .002, 1.4), FALL + .12, 1.15); t = tt(1.4); m.add(np.sin(2 * np.pi * (42 * t + 5 * (1 - np.exp(-t * 12)))) * np.exp(-t * 3), FALL + .35, .9)
for k, a in enumerate((.5, .8, 1.0, 1.3, 1.7, 2.2)): m.add(tk[onset(tk):][:int(1.2 * SR)], FALL + a, .36 - .03 * k)
# breathing and heart
br = [F('man-gasp-of-breath-401333'), F('male-gasp-2-344417'), F('male-gasp-3-344416')]
for j, (a, w) in enumerate(((18.4, .55), (27.6, .4), (29.5, .4), (31.5, .4), (33.4, .42), (35.2, .42), (37.0, .4), (39.2, .6), (41.4, .4), (43.6, .4), (46.2, .5), (48.6, .38), (50.6, .45), (53.2, .5), (55.4, .7), (58.6, .6), (60.4, .45), (62.9, .36), (65.3, .32), (69.2, .45), (72.4, .6), (73.8, .6), (75.0, .6), (76.4, .65), (77.8, .7), (79.2, .8))): m.add(lp(br[j % 3], 4200), a, w * .75)
x = 62.8
while x < 80.9: m.add(beat(), x, .30 if x < 68 else .55); m.add(beat(), x + .17, .15 if x < 68 else .28); x += .84 if x < 67.5 else .62 if x < 72 else .44
m.buf[int((CUT - .02) * SR):] = 0; q = int(.25 * SR); m.buf[int((CUT - .02) * SR) - q:int((CUT - .02) * SR)] *= np.linspace(1, 0, q); m.save('sfx_pp.wav')
mu = Mix(D); hz = lambda n: 440 * 2 ** ((n - 69) / 12)
def strg(n, sec, a=.9, rel=.9): t = tt(sec); f = hz(n); p = 2 * np.pi * np.cumsum(f * (1 + .003 * np.sin(2 * np.pi * 5.2 * t) * np.minimum(1, t / 1.2))) / SR; return lp(sum(np.sin(k * p * (1 + d)) / k ** 1.25 for k in range(1, 7) for d in (-.0018, .002)), 2200) * np.sin(np.pi / 2 * np.minimum(1, t / a)) ** 2 * np.sin(np.pi / 2 * np.minimum(1, (sec - t) / rel)) ** 2
def pno(n): t = tt(4.5); f = hz(n); return sum(a * np.sin(2 * np.pi * f * h * (1 + .0004 * h * h) * t) * np.exp(-t * (1.0 + .55 * h)) for h, a in ((1, 1), (2, .42), (3, .18), (4, .09), (5, .04))) * np.minimum(1, t / .005) * np.minimum(1, (4.5 - t) / .3)
def pulse(): t = tt(.34); return np.sin(2 * np.pi * (48 * t + 3 * (1 - np.exp(-t * 28)))) * np.exp(-t * 11)
def chords(seq, t0, step, w):
    for i, ch in enumerate(seq):
        for n in ch: mu.add(strg(n, step + .9), t0 + i * step, w)
chords([[45, 52, 57, 60], [41, 53, 57, 60], [43, 55, 59, 62], [45, 52, 57, 60]], 0, 4.2, .085)
for a, n in ((.3, 69), (1.5, 72), (2.7, 76), (4.4, 74), (5.9, 72), (7.5, 71), (9.0, 69), (10.6, 72), (12.0, 76), (13.4, 77)): mu.add(pno(n), a, .22)
mu.buf[int(14.75 * SR):] *= .35; mu.buf[int((BOOM - .05) * SR):] = 0
chords([[33, 45, 52, 57], [29, 41, 53, 57], [31, 43, 50, 58], [32, 44, 53, 56]], BOOM + 1.2, 4.3, .11); x = BOOM + 2.6
while x < 45.3: mu.add(pulse(), x, .55); mu.add(pulse(), x + .2, .26); x += .62 if x < 27 else .48
chords([[33, 45, 52, 57], [29, 41, 53, 60], [31, 43, 55, 58], [32, 44, 53, 59]], 36, 2.5, .10); chords([[33, 45, 48], [32, 44, 47], [33, 45, 51]], 46.0, 2.9, .11); t = tt(3.4); fz = 70 * 3 ** (t / 3.4); mu.add(lp(np.sign(np.sin(2 * np.pi * np.cumsum(fz) / SR)), 800) * (t / 3.4) ** 2 * np.minimum(1, (3.4 - t) / .01), FALL - 3.4, .14); mu.buf[int(FALL * SR):] = 0
chords([[33, 45, 57], [36, 48, 60]], 58.3, 4.4, .07)
for a, n in ((59.4, 69), (61.3, 72), (63.4, 76), (65.2, 75)): mu.add(pno(n), a, .26)
chords([[33, 45, 52], [32, 44, 53], [31, 43, 54], [30, 42, 55]], 68.0, 3.1, .13); x = 71.4
while x < 80.6: mu.add(pulse(), x, .6); x += .40
t = tt(9.0); fz = 62 * 5 ** (t / 9); mu.add(lp(np.sign(np.sin(2 * np.pi * np.cumsum(fz) / SR)), 1000) * (t / 9) ** 2 * np.minimum(1, (9 - t) / .01), 72.0, .15); mu.buf[int(CUT * SR):] = 0
mu.add(pno(41), 82.0, .6); mu.add(pno(57), 83.2, .3); chords([[41, 53, 60, 65], [43, 55, 62, 67], [45, 52, 57, 60, 69]], 85.5, 3.2, .09)
for a, n in ((85.8, 72), (87.2, 77), (88.5, 74), (89.9, 76), (91.4, 72), (93.0, 69)): mu.add(pno(n), a, .34)
t = tt(2.4); ir = lp(np.random.default_rng(2).standard_normal(len(t)), 2400) * np.exp(-t * 2.6); ir /= np.sqrt((ir ** 2).sum()); rv = fftconvolve(mu.buf, ir)[:N]; g = np.ones(N); g[int(CUT * SR):int((CUT + .95) * SR)] = 0; mu.buf = (mu.buf + .32 * rv) * g * cv([[0, 0], [.3, 1], [94.4, 1], [95.9, 0], [96, 0]]); mu.save('bed_pp.wav')
