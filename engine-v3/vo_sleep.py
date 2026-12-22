import soundfile as sf, numpy as np, json, subprocess, os
from kokoro_onnx import Kokoro
k = Kokoro("kokoro.onnx", "voices.bin")
NAR = k.get_voice_style("am_michael") * 0.7 + k.get_voice_style("am_puck") * 0.3
P = [
 ("Is sleeping three to eleven, the same as ten to six?", 0.3, 1.02),
 ("Same guy, cloned. Both get exactly eight hours.", 0.35, 1.03),
 ("But your brain runs on a clock, and sunlight sets it.", 0.3, 1.03),
 ("At ten, that clock says sleep. Clone one drifts off in the dark.", 0.3, 1.04),
 ("Clone two goes down at three. By sunrise, he's only halfway through.", 0.25, 1.04),
 ("Light leaks in, and he sleeps through the morning sun that resets his clock.", 0.35, 1.04),
 ("In eighty-eight thousand people, falling asleep after midnight was linked to a twenty-five percent higher risk of heart disease.", 0.4, 1.05),
 ("But here's the twist. Sleeping at the same times every day predicted a longer life, better than hours slept.", 0.35, 1.04),
 ("So, what time do you fall asleep?", 0.6, 1.0),
]
SR=44100; os.makedirs("vs4",exist_ok=True); ch=[]; t=0.2; info=[]
for i,(x,p,sp) in enumerate(P):
    a,sr=k.create(x,voice=NAR,speed=sp,lang="en-us"); e=np.convolve(np.abs(a),np.ones(240)/240,"same"); nz=np.where(e>0.006)[0]; a=a[max(0,nz[0]-150):nz[-1]+300]
    sf.write(f"vs4/{i}r.wav",a,sr); subprocess.run(["ffmpeg","-v","error","-y","-i",f"vs4/{i}r.wav","-af","highpass=f=80,equalizer=f=3000:t=q:w=1.2:g=3,acompressor=threshold=-20dB:ratio=3:attack=5:release=80","-ar",str(SR),"-ac","1",f"vs4/{i}.wav"],check=True)
    b,_=sf.read(f"vs4/{i}.wav",dtype="float32"); d=len(b)/SR; info.append(dict(i=i,text=x,start=round(t,3),end=round(t+d,3))); ch.append((t,b)); t+=d+p
D=t+0.2; o=np.zeros(int(D*SR)+SR,dtype=np.float32)
for s,b in ch: q=int(s*SR); o[q:q+len(b)]+=b
o=o/np.abs(o).max()*.9; sf.write("/root/sleep/audio/vo.wav",o[:int(D*SR)],SR); json.dump(dict(duration=round(D,2),phrases=info),open("/root/sleep/timing.json","w"),indent=1)
for p in info: print(p["i"],p["start"],p["end"],p["text"])
print("DUR",round(D,2))
