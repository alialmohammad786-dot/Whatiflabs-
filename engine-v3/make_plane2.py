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
# warnings: overspeed clacker (only between narration peaks it sits low) and master chime
al = Mix(D)
for a in np.arange(6.65, 25.6, .34): al.add(click(1500, 1) * 1.0, a, .16 if a < 20 else .24)
for a in np.arange(6.7, 25.7, 1.6): al.add(tone((740, 932), .22), a, .16); al.add(tone((587, 740), .28), a + .24, .16)
g0, g1, g2 = (load(f'g{i}_plane.wav') for i in range(3))
def whoop(): t = tt(.38); f = 420 * (2.6 ** (t / .38)); return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(.38, .02, .04)
al.add(g1, 18.95, .55)
for a in (22.25, 25.35): al.add(whoop(), a, .20); al.add(g0, a + .40, .75)
al.buf *= curve([[0, 1], [25.9, 1], [26.6, .10], [28.8, .10], [29.4, .5], [30.4, 0], [42, 0]])
m.buf += al.buf * .32
# last look: heartbeat, one breath, then silence
def beat(v): t = tt(.32); return np.sin(2 * np.pi * 52 * t * (1 - .5 * t)) * np.exp(-t * 14) * v
for a in np.arange(26.4, 31.2, .86): h.add(beat(1.5), a, .8); h.add(beat(1.0), a + .24, .8)
m.add(bp(noise(1.3), 350, 1500) * np.sin(np.pi * tt(1.3) / 1.3) ** 2, 28.6, .22); m.add(bp(noise(1.0), 350, 1700) * np.sin(np.pi * tt(1.0) / 1.0) ** 2, 31.75, .26)
# the noise: a soft two-tone cabin chime wakes you
def ding(f): t = tt(1.8); return (np.sin(2 * np.pi * f * t) + .35 * np.sin(2 * np.pi * f * 2 * t) * np.exp(-t * 3) + .12 * np.sin(2 * np.pi * f * 3 * t) * np.exp(-t * 6)) * np.exp(-t * 2.6) * np.minimum(1, t / .004)
h.add(ding(659.3), 31.15, .75); h.add(ding(523.3), 31.62, .75)
m.save('sfx_plane2.wav'); h.save('sfx_plane2_hits.wav')
# soothing original music for the whole video (no copyright): slow warm pads, sparse felt-piano notes, soft reverb, no hiss
from scipy.signal import fftconvolve
b = Mix(D); hz = lambda n: 440 * 2 ** ((n - 69) / 12)
def pad(n, sec):
    s = tt(sec); f = hz(n); w = sum(np.sin(2*np.pi*f*(1+d)*s + p) for d, p in ((-.0025,0),(0,1),(.003,2))) + .22*np.sin(4*np.pi*f*s)
    return w * np.sin(np.pi/2*np.minimum(1, s/1.8))**2 * np.sin(np.pi/2*np.minimum(1, (sec-s)/1.8))**2
def key(n):
    s = tt(4.0); f = hz(n)
    return (np.sin(2*np.pi*f*s) + .28*np.sin(4*np.pi*f*s)*np.exp(-s*3) + .08*np.sin(6*np.pi*f*s)*np.exp(-s*6)) * np.exp(-s*1.25) * np.minimum(1, s/.012) * np.minimum(1, (4-s)/.3)
C = [[48,55,60,64,71],[45,52,60,64,67],[41,48,57,60,64],[43,50,57,60,64],[45,52,59,60,64],[41,48,57,60,67]]   # Cmaj7 Am7 Fmaj7 G(sus) Am9 Fmaj9
E_ = [[48,55,60,64,71],[45,52,60,64,67],[41,48,57,60,64],[48,55,60,64,67]]
seq = [(i*5.3, 7.1, c, 5.3) for i, c in enumerate(C)] + [(31.8+i*2.7, 4.5, c, 2.7) for i, c in enumerate(E_)]
for t0, ln, ch, step in seq:
    ln = min(ln, D - t0)
    for j, n in enumerate(ch): b.add(pad(n, ln), t0, .085 if j else .11)
    mel = (ch[2]+12, ch[4], ch[3]+12, ch[4]+12)
    for j, n in enumerate(mel): b.add(key(n), t0 + .15 + j*step/4, .15 if j % 2 == 0 else .11)
b.buf = b.buf[:D*SR]
rs = np.random.default_rng(4); t = tt(2.6); ir = lp(rs.standard_normal(len(t)), 2600) * np.exp(-t*2.4); ir /= np.sqrt((ir**2).sum())
b.buf = b.buf + .45 * fftconvolve(b.buf, ir)[:len(b.buf)]
b.buf *= curve([[0,0],[.5,1],[28.5,1],[30.4,.45],[31.6,.5],[32.8,1.1],[40.3,1.1],[42,0]]); b.save('bed_plane2.wav')
