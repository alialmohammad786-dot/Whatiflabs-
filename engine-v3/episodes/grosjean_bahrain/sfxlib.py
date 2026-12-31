import numpy as np, wave
from scipy.signal import butter, sosfilt
SR = 44100
rng = np.random.default_rng(7)
def tt(sec): return np.arange(int(sec * SR)) / SR
def noise(sec): return rng.standard_normal(int(sec * SR))
def _f(x, kind, f): sos = butter(4, f, kind, fs=SR, output='sos'); return sosfilt(sos, x)
def lp(x, f): return _f(x, 'lowpass', f)
def hp(x, f): return _f(x, 'highpass', f)
def bp(x, a, b, order=4): sos = butter(order, [a, min(b, SR / 2 - 100)], 'bandpass', fs=SR, output='sos'); return sosfilt(sos, x)
def env(sec, a, r):
    t = tt(sec); e = np.minimum(1, t / max(a, 1e-4)); tail = np.clip((sec - t) / max(r, 1e-4), 0, 1); return e * tail
def whoosh(sec=0.7, f0=300, f1=4000, rev=False):
    n = noise(sec); t = tt(sec); out = np.zeros_like(n); segs = 24
    for i in range(segs):
        a, b = int(i * len(n) / segs), int((i + 1) * len(n) / segs); f = f0 * (f1 / f0) ** (i / segs); out[a:b] = bp(n, max(60, f * 0.5), f * 1.5)[a:b]
    e = np.sin(np.pi * t / sec) ** 2; s = out * e * 2.5; return s[::-1] if rev else s
def impact(sec=1.5, f=50, crack=True):
    t = tt(sec); s = np.sin(2 * np.pi * f * t * (1 - 0.3 * t / sec)) * np.exp(-t * 4) * 1.4 + lp(noise(sec), 300) * np.exp(-t * 6) * 1.2
    if crack: s[:int(0.08 * SR)] += hp(noise(0.08), 2000) * np.exp(-tt(0.08) * 40) * 1.2
    return s
def drone(sec, f1=55, f2=82, amt=0.5):
    t = tt(sec); s = np.sin(2 * np.pi * f1 * t) + 0.6 * np.sin(2 * np.pi * f2 * t) + 0.3 * lp(noise(sec), 200)
    return s * np.minimum(1, t / 0.5) * np.minimum(1, (sec - t) / 0.5) * amt
def riser(sec, f0=200, mult=2, amt=0.5):
    t = tt(sec); f = f0 * mult ** (t / sec); ph = 2 * np.pi * np.cumsum(f) / SR; return (np.sin(ph) * 0.5 + bp(noise(sec), 500, 5000) * 0.5 * t / sec) * (t / sec) * amt
def chime(freqs, sec=2.0):
    t = tt(sec); return sum(np.sin(2 * np.pi * f * t) * np.exp(-t * 2.5) for f in freqs) / len(freqs)
def crackle(sec, dens=0.01, f=2000):
    n = len(tt(sec)); x = np.zeros(n); idx = rng.random(n) < dens / 10; x[idx] = rng.standard_normal(idx.sum()) * 3; return hp(x, f)
class Mix:
    def __init__(self, D): self.buf = np.zeros(int(D * SR))
    def add(self, s, t, vol=1.0):
        a = int(t * SR); s = np.asarray(s) * vol; b = min(len(self.buf), a + len(s))
        if a < len(self.buf) and b > a: self.buf[a:b] += s[:b - a]
    def save(self, name):
        x = self.buf / max(1e-6, np.max(np.abs(self.buf))) * 0.9; y = (x * 32767).astype(np.int16)
        with wave.open(name, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(y.tobytes())
        print('ok', name, float(np.max(np.abs(self.buf))))
