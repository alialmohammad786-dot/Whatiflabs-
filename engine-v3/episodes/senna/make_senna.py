# "Ayrton Senna at Imola, 1994": V10 engine from the real speed curve, crowd, wind, restrained score. No hiss beds.
from sfxlib import *
from scipy.signal import fftconvolve
D = 43; T = tt(D); m = Mix(D); mu = Mix(D); GO = 9.95; CUT = 31.0
def curve(p): return np.interp(T, [a for a, b in p], [b for a, b in p])
sm = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1))
v = np.where(T < GO, 0, np.where(T < 12.4, 232 * (1 - np.exp(-np.clip(T - GO, 0, 9) / 1.55)), np.where(T < 20, 118 + 7 * np.sin(T * 1.3) + 26 * np.exp(-((T - 17) / .7) ** 2), np.where(T < 23.7, 122 + 150 * sm((T - 20.2) / 4.2), np.where(T < 27.3, 252 + (T - 23.7) * 9, 288 + 18 * sm((T - 27.3) / 3.2))))))
gear = np.clip(1 + np.floor(v / 47), 1, 6); fr = np.where(gear < 6, (v / 47) % 1, np.clip((v - 235) / 75, 0, 1)); rpm = np.where(v < 2, 0, 8800 + 5400 * fr)
idle = 4200 + 500 * np.sin(T * 5) + 5200 * sm((T - 8.9) / .7) + 700 * np.sin(T * 21) * sm((T - 8.9) / .7); rpm = np.where(T < GO + .05, idle, np.maximum(rpm, 9600 * np.exp(-np.clip(T - GO, 0, 9) / 1.2)))
k = np.exp(-np.arange(int(.09 * SR)) / (.016 * SR)); k /= k.sum(); rpm = fftconvolve(np.concatenate([np.full(len(k), rpm[0]), rpm]), k)[len(k):len(k) + len(T)]
f = rpm / 60; ph = 2 * np.pi * np.cumsum(f) / SR; jit = lp(noise(D), 60); jit = jit / jit.std() * .10
eng = sum(a * np.sin(ph * h + p + jit * h * .25) for h, a, p in ((.5, .16, .3), (1, .22, 0), (1.5, .14, 1), (2.5, .38, 2), (5, 1.0, .5), (7.5, .30, 1.7), (10, .52, .2), (15, .24, 1.1), (20, .10, .4)))
eng = np.tanh(eng * 1.25); eng = lp(eng, 5200) + .35 * bp(eng, 250, 900)
load = curve([[0, .16], [5.9, .16], [6.3, .07], [8.8, .07], [9.4, .5], [GO, .62], [10.1, 1], [12.38, 1], [12.42, .34], [16.2, .34], [16.7, .62], [17.4, .34], [19.98, .34], [20.05, .85], [23.68, .95], [23.72, .85], [27.28, .85], [27.32, 1], [CUT - .004, 1], [CUT, 0], [43, 0]])
shift = np.ones(len(T)); idx = np.where((np.diff(gear) > 0) & (T[1:] > GO + .2))[0]
for i in idx: a, b = i, i + int(.045 * SR); shift[a:b] = .18
m.add(eng * load * shift, 0, .34)
wind = curve([[0, 0], [GO, 0], [12.4, .35], [12.42, .12], [20, .12], [23.7, .55], [27.3, .65], [CUT - .004, .85], [CUT, 0], [43, 0]]); m.add(lp(noise(D), 420) * wind, 0, .55)
# crowd on the grid, slow swell
cr = bp(noise(D), 350, 1500) * (1 + .4 * lp(noise(D), 3) * 30); cr = np.clip(cr, -3, 3); m.add(cr * curve([[0, .5], [2.8, .30], [6, .22], [6.5, .05], [9, .05], [GO, .55], [11.2, .25], [12.38, 0], [43, 0]]), 0, .10)
# cloth, glove, whooshes on head turns
for a in (6.7, 7.2, 9.1, 16.9): t = tt(.4); m.add(bp(noise(.4), 400, 2400) * np.sin(np.pi * t / .4) ** 2, a, .13)
for a in (2.7, 5.3, 5.95, 9.3, 16.6, 18.8, 24.05, 26.5): m.add(whoosh(.5, 200, 1300), a, .10)
def clunk(): t = tt(.12); return np.sin(2 * np.pi * 150 * t) * np.exp(-t * 45) + bp(noise(.12), 700, 3000) * np.exp(-t * 70) * .5
m.add(clunk(), 9.0, .4)
for i in idx: m.add(clunk(), i / SR, .22)
# overtaking the safety car, soft road-car hum
t = tt(2.6); m.add(lp(np.sign(np.sin(2 * np.pi * 88 * t)), 420) * np.sin(np.pi * t / 2.6) ** 2, 16.4, .10)
# birds and a light breeze for the last scene
r = np.random.default_rng(5)
for a in (34.9, 36.2, 37.9, 39.4, 40.7):
    for j in range(r.integers(2, 5)): L = .09 + r.random() * .06; t = tt(L); f0 = 2900 + r.random() * 1200; m.add(np.sin(2 * np.pi * (f0 * t + 2600 * t * t * (1 if j % 2 else -1))) * np.sin(np.pi * t / L) ** 2, a + j * .16, .045)
m.add(lp(noise(D), 260) * curve([[0, 0], [34.6, 0], [36, .5], [38, .3], [40, .5], [42.9, 0], [43, 0]]), 0, .30)
m.save('sfx_senna.wav')
# score: heartbeat pulse and low strings that climb to the cut, then piano and warm strings
hz = lambda n: 440 * 2 ** ((n - 69) / 12)
def strg(n, sec, a=.9, rel=.9): t = tt(sec); f = hz(n); v = 2 * np.pi * np.cumsum(f * (1 + .003 * np.sin(2 * np.pi * 5.2 * t) * np.minimum(1, t / 1.2))) / SR; return lp(sum(np.sin(k * v * (1 + d)) / k ** 1.25 for k in range(1, 7) for d in (-.0018, .002)), 2300) * np.sin(np.pi / 2 * np.minimum(1, t / a)) ** 2 * np.sin(np.pi / 2 * np.minimum(1, (sec - t) / rel)) ** 2
def pno(n, v=1): t = tt(4.5); f = hz(n); return v * sum(a * np.sin(2 * np.pi * f * h * (1 + .0004 * h * h) * t) * np.exp(-t * (1.0 + .55 * h)) for h, a in ((1, 1), (2, .42), (3, .18), (4, .09), (5, .04))) * np.minimum(1, t / .005) * np.minimum(1, (4.5 - t) / .3)
def pulse(): t = tt(.34); return np.sin(2 * np.pi * (48 * t + 3 * (1 - np.exp(-t * 28)))) * np.exp(-t * 11)
# grid: Am, quiet piano
for i, (ch, a) in enumerate((([45, 52, 57], 0), ([41, 48, 57], 3.2), ([38, 50, 57], 6.2))):
    for n in ch: mu.add(strg(n, 3.9), a, .10)
for a, n in ((.3, 69), (1.1, 72), (1.9, 76), (3.3, 72), (4.1, 69), (4.9, 77), (6.4, 74), (7.2, 77), (8.0, 81)): mu.add(pno(n), a, .20)
# race: pulse doubles, strings rise
x = 10.0; n = 0
while x < CUT - .1:
    e = (x - 10) / 21; mu.add(pulse(), x, .45 + .4 * e); 
    if e > .45: mu.add(pulse(), x + .2, .25 + .3 * e)
    x += .8 - .34 * e; n += 1
for i, ch in enumerate(([45, 57, 60], [41, 57, 60], [43, 55, 62], [45, 57, 64], [41, 60, 65], [43, 62, 67], [45, 64, 69, 72])):
    a = 10 + i * 3; L = min(3.8, CUT + .0 - a)
    for n in ch: mu.add(strg(n, L, .7, .8 if a + L < CUT - .01 else .02), a, .075 + .017 * i)
t = tt(5); fz = 110 * 4 ** ((t / 5) ** 1.3); mu.add(np.sin(2 * np.pi * np.cumsum(fz) / SR) * (t / 5) ** 2 * np.minimum(1, (5 - t) / .004), CUT - 5, .22)
# silence at the cut, one low note, then the farewell in F
mu.add(pno(41), 31.9, .55); mu.add(pno(53), 31.9, .25)
for i, (ch, a) in enumerate((([41, 53, 60, 69], 34.5), ([45, 52, 60, 64], 36.6), ([46, 53, 62, 65], 38.7), ([41, 53, 60, 65], 40.7))):
    for n in ch: mu.add(strg(n, min(3.0, 43 - a), .8, .9), a, .10)
for a, n in ((34.8, 72), (35.5, 77), (36.2, 76), (36.9, 72), (37.9, 69), (38.9, 74), (39.6, 77), (40.3, 81), (41.0, 77)): mu.add(pno(n), a, .30)
wet = mu.buf.copy(); wet[int((CUT) * SR):int((CUT + .0) * SR)] = 0; t = tt(2.4); ir = lp(np.random.default_rng(2).standard_normal(len(t)), 2400) * np.exp(-t * 2.6); ir /= np.sqrt((ir ** 2).sum()); rv = fftconvolve(wet, ir)[:len(wet)]; g = np.ones(len(rv)); a = int(CUT * SR); b = int(31.88 * SR); g[a:b] = 0; mu.buf = (mu.buf + .32 * rv) * g; mu.buf *= curve([[0, 0], [.3, 1], [41.6, 1], [43, 0]]); mu.save('bed_senna.wav')
