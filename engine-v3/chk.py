import subprocess,glob,numpy as np,sys
for f in sorted(glob.glob(f'out/ch/{sys.argv[1]}_0*.mp4')):
    r=subprocess.run(['ffmpeg','-v','error','-i',f,'-vf','scale=27:48','-f','rawvideo','-pix_fmt','gray','-'],capture_output=True).stdout; a=np.frombuffer(r,np.uint8).reshape(-1,48,27).astype(float); m=a.mean((1,2)); d=np.abs(np.diff(a,axis=0)).mean((1,2)); i=int(d.argmax()); flag='  <-- LOOK' if m.max()>200 or d.max()>14 else ''
    print(f[-9:-4],len(m),int(m.min()),int(m.max()),'jump',round(d.max(),1),'at',i,flag)
