#!/bin/bash
# ./finish_rg.sh audio|full
cd "$(dirname "$0")"
ffmpeg -v error -y -i sfx/sfx_rg.wav -i sfx/bed_rg.wav -filter_complex "[0:a]aresample=44100,volume='if(lt(t,40.35),3.0,if(lt(t,41.8),2.7,if(lt(t,67.6),1.75,2.1)))':eval=frame[s];[1:a]aresample=44100,volume='if(lt(t,40.4),0.50,if(lt(t,57.4),0.40,if(lt(t,60.7),0.34,if(lt(t,67.6),0.36,if(lt(t,84),0.60,0.46)))))':eval=frame[m];[s][m]amix=inputs=2:normalize=0,volume=${GA:-4.6dB},alimiter=limit=0.80:level=false:attack=4:release=60,aformat=channel_layouts=stereo[a]" -map "[a]" -ar 44100 out/rg.wav
[ "$1" = full ] || exit 0
ls $PWD/out/ch/rg_0*.mp4 | sort | sed "s/^/file '/; s/$/'/" > out/rg_list.txt
ffmpeg -v error -y -f concat -safe 0 -i out/rg_list.txt -framerate 30 -i out/caprg/%05d.png -i out/rg.wav -filter_complex "[0:v][1:v]overlay=0:270:format=auto,format=yuv420p[v]" -map "[v]" -map 2:a -c:v libx264 -preset medium -crf 20 -maxrate 6M -bufsize 12M -c:a aac -b:a 192k -t 97 -movflags +faststart out/whatif_grosjean.mp4; ls -la out/whatif_grosjean.mp4
