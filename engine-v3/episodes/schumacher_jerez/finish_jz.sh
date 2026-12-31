#!/bin/bash
# ./finish_jz.sh audio|full
cd "$(dirname "$0")"
ffmpeg -v error -y -i sfx/sfx_jz.wav -i sfx/bed_jz.wav -filter_complex "[0:a]aresample=44100,volume=${SF:-2.2}[s];[1:a]aresample=44100,volume='if(lt(t,47.2),0.45,if(lt(t,82),0.85,0.72))':eval=frame[m];[s][m]amix=inputs=2:normalize=0,volume=${GA:-4.6dB},alimiter=limit=0.80:level=false:attack=4:release=60,aformat=channel_layouts=stereo[a]" -map "[a]" -ar 44100 out/jz.wav
[ "$1" = full ] || exit 0
ls $PWD/out/ch/jz_0*.mp4 | sort | sed "s/^/file '/; s/$/'/" > out/jz_list.txt
ffmpeg -v error -y -f concat -safe 0 -i out/jz_list.txt -framerate 30 -i out/capjz/%05d.png -i out/jz.wav -filter_complex "[0:v][1:v]overlay=0:270:format=auto,format=yuv420p[v]" -map "[v]" -map 2:a -c:v libx264 -preset medium -crf 20 -maxrate 6M -bufsize 12M -c:a aac -b:a 192k -t 102 -movflags +faststart out/whatif_schumacher.mp4; ls -la out/whatif_schumacher.mp4
