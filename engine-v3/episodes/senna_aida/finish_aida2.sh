#!/bin/bash
# ./finish_aida.sh audio|full
cd "$(dirname "$0")"
ffmpeg -v error -y -i sfx/sfx_aida.wav -i sfx/bed_aida.wav -filter_complex "[0:a]aresample=44100,volume=${SF:-2.2}[s];[1:a]aresample=44100,volume='if(lt(t,31.6),0.45,if(lt(t,81),0.85,0.72))':eval=frame[m];[s][m]amix=inputs=2:normalize=0,volume=${GA:-4.6dB},alimiter=limit=0.80:level=false:attack=4:release=60,aformat=channel_layouts=stereo[a]" -map "[a]" -ar 44100 out/aida.wav
[ "$1" = full ] || exit 0
ls $PWD/out/ch/aida2f_0*.mp4 | sort | sed "s/^/file '/; s/$/'/" > out/aida2_list.txt
ffmpeg -v error -y -f concat -safe 0 -i out/aida2_list.txt -framerate 30 -i out/capaida/%05d.png -i out/aida.wav -filter_complex "[0:v][1:v]overlay=0:270:format=auto,format=yuv420p[v]" -map "[v]" -map 2:a -c:v libx264 -preset medium -crf 20 -maxrate 6M -bufsize 12M -c:a aac -b:a 192k -t 96.5 -movflags +faststart out/whatif_senna_aida_v2.mp4; ls -la out/whatif_senna_aida_v2.mp4
