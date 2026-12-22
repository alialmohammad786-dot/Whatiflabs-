import sys; sys.path.insert(0,'/home/claude/whatif/sfx')
from sfxlib import *
D=39.5; T=tt(D)
def cur(p): return np.interp(T,[a for a,b in p],[b for a,b in p])
def step(sec=.12,f=500): return lp(noise(sec),f)*env(sec,.003,sec*.8)
def click(f=2500,d=.03): return hp(noise(d),f)*env(d,.001,d*.8)
def pop_(f=620): s=tt(.12); return np.sin(2*np.pi*(f+500*s/.12)*s)*np.exp(-s*28)
fx=Mix(D)
for c in (3.35,6.9,9.95,13.65,17.95,19.9,22.2,25.1,29.95,36.85): fx.add(whoosh(.6,300,3500),c-.3,.32)
for k in range(14): fx.add(click(1800,.02),.6+k*.09,.12); fx.add(click(1800,.02),2.05+k*.08,.12)       # clock hands ticking
for t in (.55,2.0,4.7,4.8,5.85,8.05,10.1,13.8,15.65,20.85,25.25,28.4,31.6,32.15): fx.add(pop_(),t,.3)   # labels
fx.add(whoosh(.5,3000,400),4.0,.7); fx.add(impact(1.0,60),4.2,.6); fx.add(chime([1175,1568],1.0),4.25,.16)   # clone split
s=tt(.8); fx.add(np.sin(2*np.pi*(700*s+900*s*s))*np.sin(np.pi*s/.8)*(.6+.4*np.sin(2*np.pi*18*s)),7.2,.16)      # x-ray scan
for k in range(16): fx.add(click(2200,.02),8.0+k*.1,.16)
fx.add(chime([523,659,784],1.8),8.8,.28)                                                                          # sunlight
fx.add(click(1500,.05),11.35,.9); fx.add(lp(noise(.06),900)*env(.06,.001,.05),11.37,.6)                         # lamp off
for a in (11.9,16.2,18.6): fx.add(lp(noise(1.5),420)*np.sin(np.pi*tt(1.5)/1.5)**2,a,.22)                         # slow breaths
for a in (13.95,14.2,14.5,14.75): fx.add(click(3000,.015),a,.18)
fx.add(step(.2,260),14.98,.7)                                                                                     # phone down
s=tt(1.8); fx.add(riser(1.8,180,2.4,.5),15.55,.35); fx.add(whoosh(1.7,200,2600),15.6,.45)                        # time-lapse
for k in range(4): fx.add(chime([700+70*k,1050+105*k],.5),16.2+k*.33,.14)
def chirp(f0,f1,sec): u=tt(sec); f=np.linspace(f0,f1,len(u)); return np.sin(2*np.pi*np.cumsum(f)/SR)*env(sec,.005,.05)
r=np.random.default_rng(4)
for a in np.arange(17.3,22.0,.33):
    f=r.uniform(2400,3800); fx.add(chirp(f,f*r.uniform(1.1,1.4),r.uniform(.06,.12)),a+r.uniform(0,.2),.07)
fx.add(chime([784,988,1175],1.6),20.4,.22)
for k in range(26): fx.add(click(1200,.02),22.45+k*.045,.16)                                                      # counter
fx.add(lp(noise(2.9),500)*np.sin(np.pi*tt(2.9)/2.9),22.2,.16); fx.add(impact(1.2,55),23.7,.4)
s=tt(.65); fx.add(np.sin(2*np.pi*(900*s-300*s*s))*np.sin(np.pi*s/.65)*(.6+.4*np.sin(2*np.pi*18*s)),26.4,.15)
for k in range(5):                                                                                                 # heartbeat
    a=25.1+(k+2)/1.35
    if a<29.9:
        u=tt(.16); b=np.sin(2*np.pi*52*u)*np.exp(-u*24); fx.add(b,a,1.0); fx.add(b,a+.15,.6)
fx.add(impact(1.6,42),27.15,.8)
fx.add(impact(1.0,70),30.7,.4)
for i in range(5):
    for k in range(6): fx.add(click(2000,.02),30.45+i*.12+k*.2,.08)
for i in range(5): fx.add(chime([660*2**(i*2/12),990*2**(i*2/12)],.8),34.35+i*.07,.16)
fx.add(lp(noise(1.2),700)*np.sin(np.pi*tt(1.2)/1.2)**2,37.2,.35)                                                  # yawn breath
fx.save('audio/sfx.wav')
# original bed: music box + bells + pad, D minor ~88 bpm, sleepy
m=Mix(D)
def note(f,sec,k):
    s=tt(sec)
    if k=='box': return (np.sin(2*np.pi*f*s)+.35*np.sin(4*np.pi*f*s)+.16*np.sin(2*np.pi*f*3.01*s))*np.exp(-s*3)*np.minimum(1,s/.003)
    if k=='bell': return sum(np.sin(2*np.pi*f*p*s+p)*np.exp(-s*(1.6+.7*i))/(1+i) for i,p in enumerate((1,2,2.76,4.07)))*np.minimum(1,s/.004)
    v=sum(np.sin(2*np.pi*f*(1+d)*s) for d in (-.004,0,.005))+.3*np.sin(4*np.pi*f*s); return lp(v,1100)*np.minimum(1,s/1.2)*np.minimum(1,(sec-s)/1.2)
hz=lambda n:440*2**((n-69)/12); beat=60/88
CH=[[50,53,57],[46,50,53],[53,57,60],[48,52,55]]
MEL=[74,69,65,69,77,76,74,69, 74,70,65,70,77,74,70,65, 72,69,65,69,77,76,72,69, 76,72,67,72,79,76,74,72]
t=0;bar=0
while t<D:
    for n in CH[bar%4]: m.add(note(hz(n),8*beat+1,'pad'),t,.09)
    for k in range(8):
        n=MEL[(bar%4)*8+k]; m.add(note(hz(n),1.6,'box'),t+k*beat,.16 if k%2==0 else .11)
        if k in (0,4): m.add(note(hz(n-24),2.5,'bell'),t+k*beat,.1)
    t+=8*beat;bar+=1
for k in range(int(D/beat)):
    tb=k*beat
    if 22.2<=tb<29.9: s=tt(.4); m.add(np.sin(2*np.pi*55*s)*np.exp(-s*9),tb,.3)
m.buf*=np.interp(T,[0,.3,22,22.4,29.6,29.95,30.7,30.9,38.7,39.5],[.7,1,1,.7,.7,.15,.15,1,1,0]); m.save('audio/music.wav')
a=Mix(D); a.add(lp(noise(D),150),0,.6); a.save('audio/atmos.wav')
