from sfxlib import *
import wave as _w
D = 42; T = tt(D); m = Mix(D); h = Mix(D)
def curve(p): return np.interp(T, [a for a, b in p], [b for a, b in p])
def load(f):
    with _w.open(f) as w: return np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768
# engines: pitched turbine tone + low rumble that climb with thrust; low-passed, no hiss
n1 = curve([[0, .54], [6.4, .54], [8.4, 1.04], [10.3, 1.04], [10.9, .97], [12.2, 1.06], [31, 1.10], [31.01, .60], [42, .60]])
vol = curve([[0, .35], [6.3, .35], [8.4, .85], [23, 1.0], [25.7, 1.0], [26.6, .30], [28.8, .25], [29.5, .55], [30.5, .10], [30.8, 0], [31.4, 0], [32.6, .22], [41, .22], [42, 0]])
ph = 2 * np.pi * np.cumsum(n1) / SR; eng = sum(a * np.sin(ph * f) for f, a in ((96, .9), (193, .5), (291, .22), (610, .10), (1220, .05)))
rum = lp(noise(D), 170) * 2.2 + bp(noise(D), 170, 420) * .45
m.add((eng * .32 + rum * (.4 + .6 * n1)) * vol, 0, .5)
# airframe shudder as speed builds
sh = curve([[0, 0], [12, 0], [20, .4], [25.7, 1], [26.6, .2], [29, .5], [30.4, 0], [42, 0]]); m.add(lp(noise(D), 90) * (0.5 + .5 * np.sin(2 * np.pi * 11 * T)) * sh * 3, 0, .35)
def click(f=2600, v=1): t = tt(.05); return (np.sin(2 * np.pi * f * t) * np.exp(-t * 160) + bp(noise(.05), 900, 5000) * np.exp(-t * 120) * .8 + np.sin(2 * np.pi * 180 * t) * np.exp(-t * 70)) * v
def tone(fs, sec, a=.005, r=.02): t = tt(sec); return sum(np.sin(2 * np.pi * f * t) for f in fs) / len(fs) * env(sec, a, r)
# lever slides, switch clicks, yoke strain, cloth
def slide(sec, up=True): t = tt(sec); return bp(noise(sec), 250, 1400) * np.sin(np.pi * t / sec) ** .7 * (0.6 + .4 * np.sin(2 * np.pi * 34 * t))
for a, d in ((6.3, 1.2), (9.95, .75), (11.0, .9)): m.add(slide(d), a, .30); h.add(click(1100), a + d, .55)
for a, f in ((13.47, 2300), (14.64, 1700), (15.32, 1600)): h.add(click(f, 1.3), a, .8)
for a in (.2, 9.4, 13.0, 14.2, 16.1, 26.7, 29.0): m.add(lp(bp(noise(.35), 300, 1800), 1500) * np.sin(np.pi * tt(.35) / .35) ** 2, a, .14)
for a in (6.45, 9.45, 12.9, 14.0, 16.5, 19.7, 26.1, 28.9, 32.95, 36.8, 38.7): m.add(whoosh(.55, 200, 1500), a - .1, .16)
for k in range(9): t = tt(.16); m.add(np.sin(2 * np.pi * (150 + 60 * (k % 3)) * t * (1 + .3 * t)) * np.exp(-t * 22) + bp(noise(.16), 300, 1100) * np.exp(-t * 30) * .5, 23.35 + k * .24, .42)
h.add(impact(.7, 70, False), 23.3, .55)
# ALARMS: blaring, and they speed up and get louder as the city gets close
al = Mix(D); g0, g1, g2 = (load(f'g{i}_plane.wav') for i in range(3))
def sq(f, sec): t = tt(sec); return lp(np.tanh(3.2 * np.sin(2 * np.pi * f * t)), 5200) * env(sec, .004, .012)
def horn(sec): t = tt(sec); return lp(np.tanh(2.6 * (np.sin(2*np.pi*392*t) + np.sin(2*np.pi*466*t) + .6*np.sin(2*np.pi*196*t))), 2600) * env(sec, .01, .03)
def whoop(): t = tt(.38); f = 420 * (2.6 ** (t / .38)); return np.tanh(1.8 * np.sin(2 * np.pi * np.cumsum(f) / SR)) * env(.38, .02, .04)
gap = [[6.6, .62], [12, .50], [17, .40], [20, .30], [23, .19], [25.9, .105]]; lev = [[6.6, .20], [12, .25], [16.5, .28], [20, .38], [23, .52], [25.9, .66]]
I = lambda k, x: float(np.interp(x, [p for p, q in k], [q for p, q in k]))
x = 6.65; n = 0
while x < 25.95:
    g = I(gap, x); al.add(sq(980 if n % 2 == 0 else 1240, min(.13, g * .62)), x, I(lev, x)); x += g; n += 1
for a in np.arange(12.2, 19.9, 1.9): al.add(horn(.5), a, .16)
for a in np.arange(20.0, 25.8, .84): al.add(horn(.46), a, .22 + .30 * (a - 20) / 6)
al.add(g1, 18.95, 1.3)
for a in (21.3, 22.9, 24.35): al.add(whoop(), a, .42); al.add(g0, a + .42, 1.6)
al.buf *= curve([[0, 1], [25.95, 1], [26.25, .07], [28.8, .07], [29.5, .22], [30.3, 0], [42, 0]])
m.buf *= .55; m.buf += al.buf
# last look: heartbeat, one breath, then silence
def beat(v): t = tt(.32); return np.sin(2 * np.pi * 52 * t * (1 - .5 * t)) * np.exp(-t * 14) * v
for a in np.arange(26.4, 31.2, .86): h.add(beat(1.5), a, .8); h.add(beat(1.0), a + .24, .8)
m.add(bp(noise(1.3), 350, 1500) * np.sin(np.pi * tt(1.3) / 1.3) ** 2, 28.6, .22); m.add(bp(noise(1.0), 350, 1700) * np.sin(np.pi * tt(1.0) / 1.0) ** 2, 31.75, .26)
# the noise: a soft two-tone cabin chime wakes you
def ding(f): t = tt(1.8); return (np.sin(2 * np.pi * f * t) + .35 * np.sin(2 * np.pi * f * 2 * t) * np.exp(-t * 3) + .12 * np.sin(2 * np.pi * f * 3 * t) * np.exp(-t * 6)) * np.exp(-t * 2.6) * np.minimum(1, t / .004)
h.add(ding(659.3), 31.15, .75); h.add(ding(523.3), 31.62, .75)
m.save('sfx_plane3.wav'); h.save('sfx_plane3_hits.wav')

# intense original score 6.3-26 s: driving low pulse, drums that double up, rising strings; then hush, then calm pad
from scipy.signal import fftconvolve
b = Mix(D); hz = lambda n: 440 * 2 ** ((n - 69) / 12)
def bass(n, sec): t = tt(sec); f = hz(n); return lp(np.tanh(2.2 * (np.sin(2*np.pi*f*t) + .5*np.sin(4*np.pi*f*t) + .3*np.sin(6*np.pi*f*t))), 900) * np.exp(-t * 7) * np.minimum(1, t / .004) * np.minimum(1, (sec - t) / .02)
def kick(): t = tt(.38); return np.sin(2 * np.pi * (46 * t + 5.5 * (1 - np.exp(-t * 26)))) * np.exp(-t * 9)
def tom(f): t = tt(.35); return (np.sin(2*np.pi*(f*t + 1.6*(1 - np.exp(-t*22)))) + .25*lp(noise(.35), 900)) * np.exp(-t * 11)
def strg(n, sec): t = tt(sec); f = hz(n); v = 2*np.pi*np.cumsum(f*(1 + .004*np.sin(2*np.pi*6*t)))/SR; return lp(sum(np.sin(k*v*(1+d))/k for k in range(1, 7) for d in (-.002, .0025)), 3200) * np.minimum(1, t/.5) * np.minimum(1, (sec-t)/.3)
q = 60 / 138 / 2   # eighth note at 138 bpm
root = [38, 38, 34, 36]; k = 0; x = 6.3
while x < 25.9:
    e = (x - 6.3) / 19.6; r = root[(k // 16) % 4]; b.add(bass(r + (12 if k % 8 in (3, 6) else 0), .3), x, .42 + .25 * e)
    if k % 4 == 0 or (e > .5 and k % 4 == 2): b.add(kick(), x, .75 + .25 * e)
    if e > .28 and k % 2: b.add(tom(95 + 25 * (k % 3)), x, .18 + .34 * e)
    if e > .68: b.add(tom(140), x + q / 2, .30 * e)
    x += q; k += 1
bar = q * 16
for i, ch in enumerate(([62, 65], [62, 69], [65, 70], [67, 72], [69, 74, 75], [74, 75, 81])):
    t0 = 6.3 + i * bar * .9
    for n in ch:
        if t0 < 25.5: b.add(strg(n, min(bar, 26.05 - t0)), t0, .045 + .022 * i)
def rise(sec): t = tt(sec); f = 180 * 5 ** ((t / sec) ** 1.4); v = 2*np.pi*np.cumsum(f)/SR; return (np.sin(v) + .5*np.sin(1.5*v)) * (t/sec)**2 * np.minimum(1, (sec-t)/.05)
b.add(rise(6.0), 20.0, .30)
# opening: low uneasy hum, end: warm pad and soft keys
def pad(n, sec): s = tt(sec); f = hz(n); return lp(sum(np.sin(2*np.pi*f*(1+d)*s) for d in (-.003, 0, .004)), 1400) * np.minimum(1, s/.9) * np.minimum(1, (sec-s)/.9)
def key(n): s = tt(2.6); f = hz(n); return (np.sin(2*np.pi*f*s) + .3*np.sin(4*np.pi*f*s)*np.exp(-s*4)) * np.exp(-s*1.9) * np.minimum(1, s/.008) * np.minimum(1, (2.6-s)/.3)
for n in (38, 50, 57): b.add(pad(n, 6.8), 0, .16)
for j in range(4): b.add(kick(), 2.8 + j * .87, .28 + .08 * j)
b.add(rise(1.6) , 4.75, .16)
for n in (38, 45): b.add(pad(n, 4.6), 25.9, .13)
for i, ch in enumerate(([60,64,67,71], [57,60,64,67], [53,57,60,64], [60,64,67,74])):
    ln = min(3.6, 42 - (31.9 + i*2.7))
    for n in ch: b.add(pad(n - 12, ln), 31.9 + i*2.7, .15)
    for j, n in enumerate((ch[2], ch[3], ch[1]+12, ch[2])): b.add(key(n), 32.0 + i*2.7 + j*.675, .20)
b.buf *= curve([[0,0],[.4,1],[25.95,1],[26.2,.9],[30.2,.5],[30.9,0],[31.8,0],[32.4,1],[40.6,1],[42,0]]); b.save('bed_plane3.wav')
