# Sound for "What if you ate a ghost pepper?" — all synthesised. Writes audio/sfx.wav, music.wav, atmos.wav.
import numpy as np, soundfile as sf
import synth as S
SR, N, D = S.SR, S.N, S.DUR
t = np.arange(N) / SR
rng = np.random.default_rng(71)
L = np.zeros(N + SR * 5); R = np.zeros(N + SR * 5)
def put(x, at, gain=1.0, p0=0.0, p1=None):
    a = max(0, int(at * SR)); x = x[: len(L) - a]
    p = np.linspace(p0, p0 if p1 is None else p1, len(x))
    L[a:a + len(x)] += x * gain * np.sqrt((1 - p) / 2) * 1.414; R[a:a + len(x)] += x * gain * np.sqrt((1 + p) / 2) * 1.414
tt_ = lambda d: np.arange(int(d * SR)) / SR
env = lambda d, a=0.005, r=0.05: np.minimum(1, tt_(d) / a) * np.minimum(1, (d - tt_(d)) / r)
def big(d=0.55):
    n = int(d * SR); x = S.whoosh(d, 350, 3200, 700)[:n] + 0.9 * S.norm(S.lp(S.noise(d), 260)[:n] * np.hanning(n) ** 2); return S.norm(x)
def crunch(d=0.45, seed=1):             # bite into something crisp: dense crackle bursts + a low thump
    r = np.random.default_rng(seed); n = int(d * SR); x = np.zeros(n + 3000)
    for _ in range(90):
        a = min(n - 1, int(abs(r.normal(0, 0.06)) * SR)); L2 = int(r.uniform(30, 260)); x[a:a + L2] += r.standard_normal(L2) * np.exp(-np.arange(L2) / (L2 / 3)) * r.uniform(0.3, 1)
    x = S.bp(x[:n], 600, 7000) + 0.6 * S.norm(S.lp(x[:n], 300)); x *= np.exp(-tt_(d) / 0.12)
    return S.norm(x)
def chew(d, rate=3.2, seed=2):
    out = np.zeros(int(d * SR) + SR)
    for k in range(int(d * rate)): c = crunch(0.2, seed + k) * (0.5 + 0.5 * (k % 2)); a = int(k / rate * SR); out[a:a + len(c)] += c
    return S.norm(out[:int(d * SR)])
def gulp():
    x = tt_(0.32); f = 220 * np.exp(-x * 4) + 90
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-((x - 0.08) / 0.07) ** 2) + 0.6 * np.sin(2 * np.pi * np.cumsum(f * 1.6) / SR) * np.exp(-((x - 0.2) / 0.05) ** 2)
    return S.norm(S.lp(s + 0.15 * S.lp(S.noise(0.32), 500)[:len(x)], 1200))
def sizzle(d):
    x = tt_(d); n = len(x); c = np.zeros(n + 2000)
    for _ in range(int(d * 500)):
        a = int(rng.uniform(0, d) * SR); L2 = int(rng.uniform(20, 120)); c[a:a + L2] += rng.standard_normal(L2) * np.exp(-np.arange(L2) / (L2 / 4)) * rng.uniform(0.1, 1)
    return S.norm(S.hp(c[:n], 2500) * 0.7 + 0.4 * S.bp(S.noise(d), 3000, 9000)[:n]) * env(d, 0.2, 0.3)
def siren(d=1.6, f0=700, f1=1200, rate=3.0):
    x = tt_(d); f = f0 + (f1 - f0) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * rate * x)))
    s = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.5 + np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.5
    return S.norm(S.lp(s, 3500) * env(d, 0.02, 0.2))
def heartbeat(d, bpm=150):
    out = np.zeros(int(d * SR) + SR); per = 60 / bpm
    for k in range(int(d / per)):
        for off, g in ((0, 1), (0.13, 0.65)):
            th = S.thud(68, 36, 0.25) * g; a = int((k * per + off) * SR); out[a:a + len(th)] += th
    return S.norm(out[:int(d * SR)])
def ring(d, f=4200):
    x = tt_(d); return S.norm(np.sin(2 * np.pi * f * x) * env(d, 0.4, 0.5) * (0.8 + 0.2 * np.sin(2 * np.pi * 5 * x)))
def drip():
    x = tt_(0.18); f = 900 * np.exp(x * 6); return S.norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-x / 0.04) * np.minimum(1, x / 0.002))
def pop(f=520):
    x = tt_(0.12); fr = f * 2.4 ** (x / 0.12); return S.norm(np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-x / 0.03) * np.minimum(1, x / 0.004))
def tick(i):
    x = tt_(0.03); return S.norm(np.sin(2 * np.pi * (1800 + i * 40) * x) * np.exp(-x / 0.006))
def blip(f):
    x = tt_(0.15); return S.norm(np.sin(2 * np.pi * f * x) * np.exp(-x / 0.05) * np.minimum(1, x / 0.002))
def splash(d=0.8):
    x = tt_(d); return S.norm(S.bp(S.noise(d), 400, 6000)[:len(x)] * (np.exp(-x / 0.08) + 0.4 * np.exp(-x / 0.35)) * np.minimum(1, x / 0.01))
def slide(d=2.0):
    x = tt_(d); return S.norm(S.bp(S.noise(d), 200, 1800)[:len(x)] * (0.6 + 0.4 * np.sin(2 * np.pi * 1.3 * x)) * env(d, 0.15, 0.3))
def shimmer(d=2.4, base=880):
    x = tt_(d); s = sum(np.sin(2 * np.pi * base * r * x + i) * np.exp(-((x - d * (0.2 + 0.15 * i)) / (d * 0.25)) ** 2) for i, r in enumerate([1, 1.25, 1.5, 2, 2.5, 3]))
    s += 0.3 * S.hp(S.noise(d), 6000)[:len(x)] * env(d, 0.4, 0.6); return S.norm(s * env(d, 0.3, 0.6))
def ahh():                               # relief: soft major chord swell
    x = tt_(1.4); s = sum(np.sin(2 * np.pi * f * x) for f in (523.25, 659.25, 783.99)) / 3
    return S.norm(s * np.minimum(1, x / 0.25) * np.exp(-np.maximum(0, x - 0.3) / 0.5))
def boing():
    x = tt_(0.5); f = 220 * (1 + 0.35 * np.sin(2 * np.pi * 11 * x) * np.exp(-x * 5)) * (1 + 0.6 * x)
    return S.norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-x * 5))

def roar(d):
    x = tt_(d); n = len(x); r = S.lp(rng.standard_normal(n), 900) * (0.6 + 0.4 * np.abs(S.lp(rng.standard_normal(n), 8)) / 0.05)
    c = np.zeros(n + 2000)
    for _ in range(int(d * 120)):
        a = int(rng.uniform(0, d) * SR); L2 = int(rng.uniform(40, 300)); c[a:a + L2] += rng.standard_normal(L2) * np.exp(-np.arange(L2) / (L2 / 4)) * rng.uniform(0.2, 1)
    return S.norm(S.norm(r) + 0.4 * S.norm(S.hp(c[:n], 1500))) * env(d, 0.08, 0.3)
def kettle(d, f=2100):
    x = tt_(d); fr = f * (1 + 0.04 * np.sin(2 * np.pi * 6 * x)) * (1 + 0.15 * np.minimum(1, x / 0.6))
    s = np.sin(2 * np.pi * np.cumsum(fr) / SR) + 0.5 * S.bp(S.noise(d), 1800, 5000)[:len(x)]
    return S.norm(s * env(d, 0.3, 0.2))
def punch():
    return S.norm(S.boom(0.5, 110, 45)[:int(0.5 * SR)] + 0.5 * S.whoosh(0.5, 600, 3000, 800)[:int(0.5 * SR)])
CUTS = [2.75, 6.2, 10.3, 14.15, 18.2, 22.2, 25.75, 30.1, 31.55, 35.85, 37.2, 41.8, 45.5, 48.5]
for i, c in enumerate(CUTS):
    pan = (-0.7, 0.7) if i % 2 == 0 else (0.7, -0.7)
    put(big(0.55), c - 0.3, 0.4, *pan); put(S.boom(0.6, 60, 34), c, 0.14)
# 1 hook: eye the pepper, then the bite (2.28)
put(blip(1320), 0.3, 0.1); put(blip(1760), 0.75, 0.08); put(S.whoosh(0.35, 400, 2000, 600), 1.85, 0.2); put(crunch(0.5, 3), 2.28, 1.0); put(S.thud(110, 60, 0.15), 2.28, 0.45); put(chew(0.45, 3.5, 5), 2.45, 0.35)
# 2 counter ticks up, fire roars, slam on a million (4.6)
put(roar(3.4), 2.8, 0.25)
for i in range(40): put(tick(i), 3.0 + (i / 40) ** 0.6 * 1.55, 0.2)
put(S.riser(1.5), 3.1, 0.25); put(S.boom(2.0, 75, 26), 4.6, 0.8); put(S.reverb(S.clang(700, 1.0, 0.8, seed=3), 0.9, 0.3), 4.6, 0.25)
# 3 bars grow, whip down to the jalapeño
put(pop(440), 6.3, 0.4); put(S.riser(1.8), 6.45, 0.3); put(S.boom(1.4, 80, 30), 8.15, 0.5); put(roar(0.9), 7.85, 0.18)
put(S.whoosh(0.5, 2500, 600, 300), 8.35, 0.45); put(S.thud(120, 50, 0.3), 8.8, 0.7); put(pop(780), 8.8, 0.4); put(boing(), 8.95, 0.25)
# 4 chewing, then the burn, then FIRE (13.2)
put(chew(1.4, 3.4, 9), 10.35, 0.3); put(S.riser(1.0), 10.8, 0.25); put(S.boom(1.6, 70, 28), 11.65, 0.6); put(heartbeat(2.4, 160), 11.8, 0.45)
put(kettle(2.0), 12.15, 0.12); put(roar(1.9), 12.3, 0.35); put(sizzle(1.9), 12.3, 0.2); put(ring(1.8), 12.3, 0.04)
put(S.boom(2.0, 85, 26), 13.2, 0.9); put(roar(1.2) , 13.2, 0.4); put(S.whoosh(0.6, 300, 2600, 700), 13.15, 0.4)
# 5 dip, then the thermometer (15.9) reads normal (16.9)
put(S.boom(2.4, 80, 26), 14.15, 0.85); put(kettle(1.4, 1900), 14.3, 0.05); put(S.whoosh(0.4, 500, 2200, 700), 15.9, 0.25); put(blip(988), 16.85, 0.25); put(blip(1318), 16.97, 0.25)
# 6 capsaicin docks (20.7 + i*0.3)
put(S.slowmo_air(4.0), 18.25, 0.18); put(pop(520), 19.1, 0.35)
for i in range(5): d = 18.2 + 2.2 + i * 0.3 + 0.3; put(S.reverb(S.clang(900 + i * 60, 0.35, 0.7, seed=10 + i), 0.5, 0.25), d, 0.3, -0.6 + i * 0.3); put(pop(300 + i * 40), d, 0.3)
put(pop(640), 21.05, 0.3)
# 7 nerve to brain, alarm (24.0)
for i in range(10): put(blip(600 + i * 60), 22.3 + i * 0.13, 0.12, -0.5 + i * 0.1)
put(S.boom(1.8, 75, 28), 24.0, 0.8); put(siren(1.7), 24.05, 0.32); put(heartbeat(1.7, 170), 24.0, 0.45)
# 8 sweat (25.9), eyes water (27.0), nose runs (28.3)
put(heartbeat(4.3, 140), 25.75, 0.3); put(ring(4.0, 3800), 25.8, 0.035)
for a in (25.9, 27.0, 28.3): put(punch(), a, 0.4)
for a in (26.2, 26.6, 27.4, 27.9, 28.7, 29.3): put(drip(), a, 0.25, rng.uniform(-0.5, 0.5))
for a in (28.9, 29.5): put(S.lp(S.noise(0.3), 1200)[:int(0.3 * SR)] * np.hanning(int(0.3 * SR)), a, 0.25)
# 9a gulping water, 9b water slides off (33.25)
for g in (30.35, 30.62, 30.89, 31.16): put(gulp(), g, 0.55)
put(pop(520), 32.2, 0.3); put(splash(), 33.25, 0.45); put(slide(2.4), 33.3, 0.35, -0.8, 0.8); put(sizzle(3.5), 31.6, 0.1); put(S.reverb(S.clang(220, 0.6, 0.5, seed=21), 0.6, 0.3), 35.3, 0.25)
# 10a milk + relief (36.7)
for g in (36.1, 36.35, 36.6): put(gulp(), g, 0.5)
put(ahh(), 36.75, 0.35); put(shimmer(1.2, 1046), 36.75, 0.2)
# 10b casein arrives, then lifts the capsaicin off
for i in range(5): put(pop(500 + i * 60), 37.8 + i * 0.12 + 0.4, 0.25, -0.6 + i * 0.3)
put(pop(700), 38.3, 0.35)
for i in range(5): d = 37.2 + 2.3 + i * 0.25; put(pop(700 + i * 80), d, 0.35, -0.6 + i * 0.3); put(blip(1046 + i * 120), d + 0.35, 0.12)
put(S.whoosh(1.4, 300, 2400, 500), 39.4, 0.25)
# 11 endorphins, then bliss (46.9)
put(S.boom(2.0, 60, 30), 41.8, 0.3); put(shimmer(2.8, 880), 42.1, 0.4); put(shimmer(2.2, 1174), 42.9, 0.25); put(pop(880), 44.3, 0.3)
put(shimmer(2.0, 660), 46.7, 0.25); put(ahh(), 46.9, 0.35)
# 12 reach for another one... and BITE (51.7)
put(S.thud(150, 80, 0.1), 49.3, 0.3); put(pop(600), 50.25, 0.3); put(S.whoosh(0.35, 400, 2000, 600), 51.35, 0.25)
put(crunch(0.5, 31), 51.7, 1.0); put(S.boom(2.0, 85, 26), 51.72, 0.9); put(roar(0.8), 51.72, 0.45); put(kettle(0.6, 2300), 51.8, 0.12)
x = np.stack([L, R], 1)[:N]; x[-6000:] *= np.linspace(1, 0, 6000)[:, None]
sf.write('audio/sfx.wav', np.tanh(x * 0.9) * 0.9, SR)

# ---------- music: plucky, curious D minor groove; drops out on "But", builds tense in the body, warm major at the end ----------
BEAT = 60 / 104
def pluck(f, d=0.35, bright=3200):
    x = tt_(d); s = sum(np.sin(2 * np.pi * f * k * x) / k ** 1.4 for k in range(1, 7)); return S.lp(s, bright) * np.exp(-x / (d / 5)) * np.minimum(1, x / 0.003)
def bassn(f, d=0.45): x = tt_(d); return (np.sin(2 * np.pi * f * x) + 0.35 * np.sin(4 * np.pi * f * x)) * np.exp(-x / 0.18) * np.minimum(1, x / 0.006)
def kick(): x = tt_(0.3); return np.sin(2 * np.pi * np.cumsum(45 + 80 * np.exp(-x / 0.03)) / SR) * np.exp(-x / 0.09)
def snare(): x = tt_(0.18); return (S.bp(S.noise(0.18), 1500, 7000)[:len(x)] * 0.8 + 0.4 * np.sin(2 * np.pi * 190 * x)) * np.exp(-x / 0.05)
def hat(): x = tt_(0.04); return S.hp(S.noise(0.04), 7000)[:len(x)] * np.exp(-x / 0.008)
m = np.zeros(N + SR * 3)
def add(sig, at, g):
    a = int(at * SR); m[a:a + len(sig)] += g * sig[: len(m) - a]
N_ = lambda s: 146.83 * 2 ** (s / 12)      # semitones over D3
minor = [(0, [0, 3, 7, 10]), (-4, [-4, 0, 3, 7]), (-7, [-7, -3, 0, 5]), (-2, [-2, 2, 5, 9])]
major = [(0, [0, 4, 7, 11]), (5, [5, 9, 12, 16]), (-3, [-3, 0, 4, 7]), (7, [7, 11, 14, 17])]
mel = [7, 10, 12, 10, 7, 5, 3, 5, 7, 12, 10, 7, 5, 3, 2, 0]
k = 0; at = 0.0
while at < D - 0.5:
    sec = 'intro' if at < 10.3 else 'burn' if at < 14.1 else 'gap' if at < 18.2 else 'sci' if at < 30.1 else 'cure' if at < 41.8 else 'bliss' if at < 51.65 else 'gap'
    prog = major if sec == 'bliss' else minor; root, ch = prog[(k // 8) % 4]
    if sec == 'gap': at += BEAT / 2; k += 1; continue
    if k % 4 == 0: add(bassn(N_(root - 12)), at, 0.55 if sec != 'bliss' else 0.4)
    if sec in ('intro', 'cure', 'bliss') or k % 2 == 0: add(pluck(N_(ch[(k * 3) % 4] + 12), 0.4, 3400 if sec != 'sci' else 1800), at, 0.32)
    if sec in ('intro', 'bliss') and k % 2 == 0: add(pluck(N_(mel[(k // 2) % 16] + (12 if sec == 'intro' else 19)), 0.5, 4200), at, 0.22)
    if sec in ('burn', 'sci', 'cure'):
        if k % 2 == 0: add(kick(), at, 0.5 if sec != 'burn' else 0.62)
        if k % 4 == 2: add(snare(), at, 0.28)
        add(hat(), at, 0.08 if k % 2 else 0.14)
    elif sec == 'intro' and k % 4 == 0: add(kick(), at, 0.35)
    at += BEAT / 2; k += 1
pad = sum(np.sin(2 * np.pi * f * t + 0.5 * np.sin(2 * np.pi * 0.18 * t)) for f in (73.42, 110.0, 146.83)) / 3
padmask = np.clip((t - 14.0) / 1.0, 0, 1) * np.clip((30.3 - t) / 0.5, 0, 1)
m = m[:N] + 0.22 * S.lp(pad, 900) * padmask
m *= np.clip(t / 0.3, 0, 1) * np.clip((D - t) / 0.9, 0, 1)
m *= 1 - 0.85 * (np.clip((t - 14.1) / 0.05, 0, 1) * np.clip((18.2 - t) / 0.05, 0, 1))
m *= 1 - np.clip((t - 51.68) / 0.03, 0, 1)
m = S.reverb(np.tanh(m * 0.85), 0.7, 0.18, 5000)[:N]
sf.write('audio/music.wav', np.stack([m, 0.88 * m + 0.12 * np.roll(m, int(0.008 * SR))], 1) / np.abs(m).max() * 0.75, SR)

# ---------- atmos: kitchen room tone in face shots, wet low drone in the macro shots, eerie bells under it all ----------
room = S.lp(rng.standard_normal(N), 400) * 0.6 + 0.15 * S.bp(rng.standard_normal(N), 2000, 6000)
fridge = 0.25 * np.sin(2 * np.pi * 60 * t) + 0.1 * np.sin(2 * np.pi * 120 * t)
inside = np.zeros(N)
for a, b in [(18.2, 25.75), (31.55, 35.85), (37.2, 45.5)]: inside += np.clip((t - a) / 0.15, 0, 1) * np.clip((b - t) / 0.15, 0, 1)
drone = S.lp(rng.standard_normal(N), 160) * (0.7 + 0.3 * np.sin(2 * np.pi * t / 2.3)) + 0.3 * np.sin(2 * np.pi * 55 * t + 2 * np.sin(2 * np.pi * 0.3 * t))
def bell(f, d=3.0):
    x = tt_(d); return sum(a * np.sin(2 * np.pi * f * r * x) * np.exp(-x / (d / (3 + 2 * i))) for i, (r, a) in enumerate([(1, 1), (2.0, 0.35), (3.01, 0.18)])) * np.minimum(1, x / 0.012)
bells = np.zeros(N + SR * 4)
for i, f in enumerate([587.33, 349.23, 440.0, 329.63, 587.33, 523.25, 440.0, 349.23, 329.63, 293.66, 440.0, 392.0, 349.23, 293.66, 440.0]):
    at = 0.5 + i * 2.4
    if at > D - 1: break
    b = bell(f); a = int(at * SR); bells[a:a + len(b)] += b
bells = S.reverb(bells, 2.4, 0.6, 4200)[:N]
amb = S.norm(room + fridge) * 0.35 * (1 - inside) + S.norm(drone) * 0.6 * inside + S.norm(bells) * 0.35
amb *= np.clip(t / 0.4, 0, 1) * np.clip((D - t) / 1.0, 0, 1)
sf.write('audio/atmos.wav', np.stack([amb, 0.7 * amb + 0.3 * np.roll(amb, int(0.017 * SR))], 1) / np.abs(amb).max() * 0.7, SR)
print('ok')
