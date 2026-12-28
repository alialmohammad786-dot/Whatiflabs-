# HD cut of Lauda: opens a 4.5 s gap at 49.2 s in the finished stems and fills it with the crash and fire (real CC0 recordings).
from sfxlib import *
import subprocess
from scipy.io import wavfile
FS='/home/claude/snd/rezsfx/packs/field/audio/'
def load(f,a=0,d=None,sr=44100):
    c=['ffmpeg','-v','error','-ss',str(a)]+(['-t',str(d)] if d else [])+['-i',f,'-ac','1','-ar',str(sr),'-f','f32le','-']; return np.frombuffer(subprocess.run(c,capture_output=True,check=True).stdout,np.float32).astype(float)
nz=lambda x:x/(np.sqrt((x**2).mean())+1e-9)*.12
CUT=49.2;G=4.5
def gap(f):
    x=load(f); i=int(CUT*SR); return np.concatenate([x[:i],np.zeros(int(G*SR)),x[i:]])
s=gap('sfx_nl.wav'); b=gap('bed_nl.wav')
def add(t,x,g,at): i=int(at*SR); x=x[:len(t)-i]; t[i:i+len(x)]+=x*g
def onset(x): e=np.abs(x); return max(0,int(np.argmax(e>e.max()*.35))-int(.01*SR))
def fade(x,a,r): x=x.copy(); A=int(a*SR); Rr=int(r*SR); x[:A]*=np.linspace(0,1,A); x[-Rr:]*=np.linspace(1,0,Rr); return x
fx=np.zeros(len(s)); N=int(G*SR)
c=load(FS+'car-crash-from-inside-346300.ogg'); c=c[onset(c):][:int(2.2*SR)]; c=c/np.abs(c).max(); add(fx,fade(c,.002,.8),.95,CUT)
t=tt(.7); add(fx,np.sin(2*np.pi*(44*t+4*(1-np.exp(-t*20))))*np.exp(-t*6),.7,CUT)
w=load(FS+'fireball-woosh-267887.ogg'); w=w/np.abs(w).max(); add(fx,fade(w[:int(2.2*SR)],.05,.5),.55,CUT+.35)
w=load(FS+'fireblast-med-381855.ogg'); w=w/np.abs(w).max(); add(fx,fade(w[:int(2.0*SR)],.02,.5),.55,CUT+1.9)
def loop(x,n):
    while len(x)<n: k=int(.3*SR); r=np.linspace(0,1,k); x=np.concatenate([x[:-k],x[-k:]*(1-r)+x[:k]*r,x[k:]])
    return x[:n]
for f,g in (('fire-massive-no-cracking-387924',1.0),('grand-feu-big-fire-gran-incendio-368684',.8),('flames-317832',.6)):
    x=loop(nz(load(FS+f+'.ogg')),N); e=np.interp(np.arange(N)/SR,[0,.25,1.4,2.6,3.8,4.3,4.5],[0,.12,.8,1.25,1.7,1.3,0]); add(fx,x*e,g,CUT)
fx=np.tanh(fx*1.1); pk=np.abs(fx).max(); s=s+fx*.46/pk*np.abs(s).max()
wavfile.write('sfx_nlhd.wav',SR,(np.clip(s,-1,1)*32767).astype(np.int16))
t=tt(G); d=sum(np.sin(2*np.pi*f*t) for f in (43.65,65.4,87.3))*.10*np.interp(t,[0,.5,3.9,4.5],[0,.5,1,0]); add(b,d,1,CUT); wavfile.write('bed_nlhd.wav',SR,(np.clip(b,-1,1)*32767).astype(np.int16)); print(len(s)/SR)
