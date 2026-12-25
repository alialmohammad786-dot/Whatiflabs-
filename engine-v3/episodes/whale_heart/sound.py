# real sounds from higgsfield-library/sfx on story beats + original synthesised music bed
import numpy as np, soundfile as sf, subprocess
import synth as S
SR,N,D=S.SR,S.N,S.DUR; t=np.arange(N)/SR; L=np.zeros(N+SR*8); R=L.copy()
def lib(n,a=0,d=None,fo=.15):
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f'higgsfield-library/sfx/{n}.mp3','-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).astype(float)
    x=x[int(a*SR):][:int(d*SR) if d else None].copy(); k=min(int(fo*SR),len(x)); x[-k:]*=np.linspace(1,0,k); return S.norm(x)
def peak(x): e=np.convolve(np.abs(x),np.ones(960)/960,'same'); return int(e.argmax())/SR
def put(x,at,g,p0=0,p1=None):
    a=int(at*SR)
    if a<0: x=x[-a:]; a=0
    p=np.linspace(p0,p0 if p1 is None else p1,len(x)); L[a:a+len(x)]+=x*g*np.sqrt((1-p)/2)*1.414; R[a:a+len(x)]+=x*g*np.sqrt((1+p)/2)*1.414
def on(n,at,g,p=0,**k): x=lib(n,**k); put(x,at-peak(x),g,p)      # loudest moment lands on `at`
def beat(at,g):  # clean lub-dub
    put(S.thud(78,40,.32),at,g); put(S.thud(95,50,.24),at+.2,g*.6)
wf=lib('whoosh_fast'); pk=peak(wf)
for i,c in enumerate([1.95,4.0,6.8,14.95,18.5,21.75]): put(wf[max(0,int((pk-.4)*SR)):int((pk+.35)*SR)],c-.4,.34,*((-.6,.6) if i%2 else (.6,-.6)))
put(lib('underwater',0,1.95),0,.22); put(S.riser(.6),.3,.16)
for b in (.72+.12*0,1.5): beat(b,.6)
for b in (2.0,2.8,3.6): beat(b,.3)
on('impact_body',4.55,.8); put(S.boom(1.6,75,30),4.55,.7); beat(5.6,.55)
put(S.riser(.85),6.93,.25); on('bone_crack',7.78,.95); put(S.boom(2,80,30),7.78,.7); on('impact_body',7.8,.4)
for b in (6.9,7.25,7.55): beat(b,.4)
beat(10.0,.5); beat(10.9,.5)
put(lib('blood_flow',0,3.55,.3),11.4,.4); beat(12.0,.95); on('splash',12.75,.3,d=1.8)
beat(15.7,1.0); on('suspense_hit',15.72,.45); put(S.whoosh(1.0,1800,900,250),15.75,.22)
put(lib('underwater',1,3.25,.4),18.5,.36); beat(20.35,1.0); put(S.boom(1.8,60,28),20.35,.4)
for i in range(int((23.35-21.85)/.25)):   # clock ticks
    k=S.hp(S.noise(.02),2500)*S.env_exp(.02,.004); put(S.norm(k),21.9+i*.25,.12,.4)
on('bone_crack',23.4,.4,d=.8); put(S.thud(110,60,.3),23.4,.4)
x=np.stack([L,R],1)[:N]; x[-14400:]*=np.linspace(1,0,14400)[:,None]; sf.write('audio/sfx.wav',np.tanh(x*.9)*.9,SR)
# music: slow D-minor pulse, drops out for "But" and for "And the next one?"
saw=lambda f,tt,d=.004: sum(2*((f*(1+q)*tt)%1)-1 for q in(-d,0,d))/3
m=np.zeros(N); D2,F2,BB2,C2=73.42,87.31,58.27,65.41
for a,b,ch,root in [(0,4,(146.8,174.6,220),D2),(4,9.6,(116.5,146.8,174.6),BB2),(9.85,14.95,(174.6,220,261.6),F2),(14.95,17.2,(130.8,164.8,196),C2),(18.5,21.75,(146.8,174.6,220),D2),(21.75,D,(116.5,146.8,174.6),BB2)]:
    e=np.clip((t-a)/.3,0,1)*np.clip((b-t)/.25,0,1); m+=.24*S.lp(sum(saw(f,t) for f in ch)/3,650)*e; k=a
    while k<b-.1:
        n=int(.28*SR);tt=np.arange(n)/SR;i=int(k*SR);z=.42*S.lp(saw(root,tt),380)*np.exp(-tt/.11);m[i:i+n]+=z[:max(0,N-i)][:len(m[i:i+n])];k+=.3
m=np.tanh(m*.9)*np.clip((D-t)/.8,0,1); sf.write('audio/music.wav',np.stack([m,m],1)*.8,SR)
# soft bells only (no hiss or hum)
at=np.zeros(N+SR*4)
for i,k in enumerate(np.arange(0,D-.5,1.2)):
    if 17.0<k<18.5: continue
    f=[587.3,698.5,880,698.5,466.2,587.3,880,1046.5][i%8]; n=int(2.6*SR);tt=np.arange(n)/SR; at[int(k*SR):int(k*SR)+n]+=(np.sin(6.283*f*tt)+.3*np.sin(6.283*f*2.76*tt)*np.exp(-tt/.2))*np.exp(-tt/.8)*.3
at=S.reverb(at[:N],1.4,.5)[:N]; sf.write('audio/atmos.wav',np.stack([at,at],1)*.7,SR)
