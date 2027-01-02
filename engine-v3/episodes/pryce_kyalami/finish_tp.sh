#!/bin/bash
# ./finish_tp.sh audio|full
cd "$(dirname "$0")"
ffmpeg -v error -y -i sfx/sfx_tp.wav -i sfx/bed_tp.wav -filter_complex "[0:a]aresample=44100,volume='if(between(t,17,25.5),1.75,if(between(t,25.5,33),0.95,if(gt(t,62.6),0.95,1.15)))':eval=frame[s];[1:a]aresample=44100,volume='if(lt(t,27),0.55,if(lt(t,75.6),0.42,0.78))':eval=frame[m];[s][m]amix=inputs=2:normalize=0,volume=${GA:-5.5dB},alimiter=limit=0.80:level=false:attack=4:release=60,aformat=channel_layouts=stereo[a]" -map "[a]" -ar 44100 out/tp.wav
[ "$1" = full ] || exit 0
ls $PWD/out/ch/tp_0*.mp4 | sort | sed "s/^/file '/; s/$/'/" > out/tp_list.txt
ffmpeg -v error -y -f concat -safe 0 -i out/tp_list.txt -framerate 30 -i out/captp/%05d.png -i out/tp.wav -filter_complex "[0:v]tpad=stop_mode=add:color=black:stop_duration=25[b];[b][1:v]overlay=0:270:format=auto,format=yuv420p[v]" -map "[v]" -map 2:a -c:v libx264 -preset medium -crf 20 -maxrate 6M -bufsize 12M -c:a aac -b:a 192k -t 97.3 -movflags +faststart out/whatif_pryce.mp4; ls -la out/whatif_pryce.mp4
