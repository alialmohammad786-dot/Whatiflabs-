#!/bin/bash
# ./finish_senna2.sh audio|full
cd "$(dirname "$0")"
ffmpeg -v error -y -i sfx/sfx_senna2.wav -i sfx/bed_senna2.wav -filter_complex "[0:a]aresample=44100,volume=${SF:-2.5}[s];[1:a]aresample=44100,volume='if(lt(t,17),${M1:-0.9},if(lt(t,105),${M2:-0.50},${M3:-1.1}))':eval=frame[m];[s][m]amix=inputs=2:normalize=0,volume=${GA:-1.8dB},alimiter=limit=0.84:level=false:attack=4:release=60,aformat=channel_layouts=stereo[a]" -map "[a]" -ar 44100 out/senna2.wav
[ "$1" = full ] || exit 0
ls $PWD/out/ch/senna2_0*.mp4 | sort | sed "s/^/file '/; s/$/'/" > out/senna2_list.txt
ffmpeg -v error -y -f concat -safe 0 -i out/senna2_list.txt -framerate 30 -i out/capsn2/%05d.png -i out/senna2.wav -filter_complex "[0:v][1:v]overlay=0:270:format=auto,format=yuv420p[v]" -map "[v]" -map 2:a -c:v libx264 -preset slow -crf 20 -maxrate 6M -bufsize 12M -c:a aac -b:a 192k -t 120.5 -movflags +faststart out/whatif_senna_full.mp4; ls -la out/whatif_senna_full.mp4
