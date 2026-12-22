import soundfile as sf, numpy as np, json, subprocess, os
from kokoro_onnx import Kokoro
k = Kokoro("kokoro.onnx", "voices.bin"); D = 42
NAR = k.get_voice_style("am_michael") * 0.7 + k.get_voice_style("am_puck") * 0.3
FO = k.get_voice_style("af_heart"); GP = k.get_voice_style("bm_lewis")
CLEAN = "highpass=f=80,equalizer=f=3000:t=q:w=1.2:g=3,acompressor=threshold=-20dB:ratio=3:attack=5:release=80"
BOX = "highpass=f=450,lowpass=f=3200,acompressor=threshold=-22dB:ratio=6,volume=1.6"
L = [  # id, start, voice, speed, text, fx
 ("n0", 0.15, NAR, 1.05, "What if your plane wouldn't stop speeding up?", CLEAN),
 ("n1", 2.75, NAR, 1.05, "You're the captain, minutes from landing in Hong Kong.", CLEAN),
 ("n2", 6.15, NAR, 1.03, "Then the engines go to full power. On their own.", CLEAN),
 ("n3", 9.6, NAR, 1.05, "You pull the levers back. They push forward again.", CLEAN),
 ("n4", 12.95, NAR, 1.08, "Autothrottle, off. Fuel, off. Nothing works.", CLEAN),
 ("n5", 16.6, NAR, 1.05, "You turn to your first officer. The seat is empty.", CLEAN),
 ("n6", 20.0, NAR, 1.05, "Then you see the city. And it's coming fast.", CLEAN),
 ("n7", 23.1, NAR, 1.05, "You pull up. But the yoke is locked solid.", CLEAN),
 ("n8", 26.2, NAR, 0.95, "So you look at your family, one last time.", CLEAN),
 ("n9", 29.1, NAR, 0.92, "And you close your eyes.", CLEAN),
 ("f0", 32.75, FO, 1.0, "Captain? Are you okay?", CLEAN),
 ("n10", 34.6, NAR, 1.03, "Blue sky. Calm engines. You were asleep.", CLEAN),
 ("n11", 37.55, NAR, 1.05, "Some airlines really do let pilots nap. It's called controlled rest.", CLEAN),
]
G = [("g0", "Pull up.", 1.15), ("g1", "Terrain. Terrain.", 1.1), ("g2", "Too low.", 1.1)]
os.makedirs("vs", exist_ok=True); SR = 44100
def say(i, v, sp, txt, fx):
    a, sr = k.create(txt, voice=v, speed=sp, lang="en-us")
    e = np.convolve(np.abs(a), np.ones(240) / 240, "same"); nz = np.where(e > 0.006)[0]; a = a[max(0, nz[0] - 200):nz[-1] + 600]
    sf.write(f"vs/{i}_raw.wav", a, sr); subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f"vs/{i}_raw.wav", "-af", fx, "-ar", "44100", "-ac", "1", f"vs/{i}.wav"], check=True)
    return sf.read(f"vs/{i}.wav", dtype="float32")[0]
out = np.zeros(SR * D, dtype=np.float32); info = []
for i, t0, v, sp, txt, fx in L:
    b = say(i, v, sp, txt, fx); s = int(t0 * SR); n = min(len(b), len(out) - s); out[s:s + n] += b[:n]
    amp = [round(float(np.sqrt(np.mean(b[int(j * SR / 30):int((j + 1) * SR / 30)] ** 2) + 1e-9)), 3) for j in range(int(len(b) / SR * 30))]
    info.append(dict(id=i, t=t0, d=round(len(b) / SR, 2), text=txt, amp=amp)); print(i, t0, round(t0 + len(b) / SR, 2))
for i, txt, sp in G: b = say(i, GP, sp, txt, BOX); sf.write(f"/home/claude/whatif/sfx/{i}_plane.wav", b, SR); print(i, len(b) / SR)
sf.write("/home/claude/whatif/sfx/voice_plane.wav", out / np.abs(out).max() * 0.9, SR)
json.dump(info, open("/home/claude/whatif/assets/voice_plane.json", "w"))
