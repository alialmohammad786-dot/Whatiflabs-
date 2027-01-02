#!/bin/bash
# ./finish_rr.sh audio|full
cd "$(dirname "$0")"
ffmpeg -v error -y -i sfx/sfx_rr.wav -i sfx/bed_rr.wav -filter_complex "[0:a]aresample=44100,volume='if(between(t,6.2,23),2.6,if(between(t,51,61),1.75,if(gt(t,61),1.45,1.6)))':eval=frame[s];[1:a]aresample=44100,volume='if(lt(t,24.4),0.55,if(lt(t,82.9),0.45,0.78))':eval=frame[m];[s][m]amix=inputs=2:normalize=0,volume=${GA:-4dB},alimiter=limit=0.80:level=false:attack=4:release=60,aformat=channel_layouts=stereo[a]" -map "[a]" -ar 44100 out/rr.wav
[ "$1" = full ] || exit 0
ls $PWD/out/ch/rr_0*.mp4 | sort | sed "s/^/file '/; s/$/'/" > out/rr_list.txt
ffmpeg -v error -y -f concat -safe 0 -i out/rr_list.txt -framerate 30 -i out/caprr/%05d.png -i out/rr.wav -filter_complex "[0:v]tpad=stop_mode=add:color=black:stop_duration=25[b];[b][1:v]overlay=0:270:format=auto,format=yuv420p[v]" -map "[v]" -map 2:a -c:v libx264 -preset medium -crf 20 -maxrate 6M -bufsize 12M -c:a aac -b:a 192k -t 99.5 -movflags +faststart out/whatif_ratzenberger.mp4; ls -la out/whatif_ratzenberger.mp4
