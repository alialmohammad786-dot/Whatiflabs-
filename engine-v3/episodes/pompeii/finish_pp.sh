#!/bin/bash
# ./finish_pp.sh audio|full
cd "$(dirname "$0")"
ffmpeg -v error -y -i sfx/sfx_pp.wav -i sfx/bed_pp.wav -filter_complex "[0:a]aresample=44100,volume='if(lt(t,17.1),2.0,if(lt(t,26),2.2,2.3))':eval=frame[s];[1:a]aresample=44100,volume='if(lt(t,17),0.55,if(lt(t,58),0.42,if(lt(t,67.6),0.55,if(lt(t,81),0.42,0.62))))':eval=frame[m];[s][m]amix=inputs=2:normalize=0,volume=${GA:-4.4dB},alimiter=limit=0.80:level=false:attack=4:release=60,aformat=channel_layouts=stereo[a]" -map "[a]" -ar 44100 out/pp.wav
[ "$1" = full ] || exit 0
ls $PWD/out/ch/pp_0*.mp4 | sort | sed "s/^/file '/; s/$/'/" > out/pp_list.txt
ffmpeg -v error -y -f concat -safe 0 -i out/pp_list.txt -framerate 30 -i out/cappp/%05d.png -i out/pp.wav -filter_complex "[0:v][1:v]overlay=0:270:format=auto,format=yuv420p[v]" -map "[v]" -map 2:a -c:v libx264 -preset medium -crf 20 -maxrate 6M -bufsize 12M -c:a aac -b:a 192k -t 96 -movflags +faststart out/whatif_pompeii.mp4; ls -la out/whatif_pompeii.mp4
