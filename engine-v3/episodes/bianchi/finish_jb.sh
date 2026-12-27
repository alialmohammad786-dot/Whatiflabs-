#!/bin/bash
# ./finish_jb.sh audio|full
cd "$(dirname "$0")"
ffmpeg -v error -y -i sfx/sfx_jb.wav -i sfx/bed_jb.wav -filter_complex "[0:a]aresample=44100,volume=${SF:-4.2}[s];[1:a]aresample=44100,volume='if(lt(t,19),${M1:-0.75},if(lt(t,61.5),${M2:-0.42},${M3:-1.0}))':eval=frame[m];[s][m]amix=inputs=2:normalize=0,volume=${GA:-1.8dB},alimiter=limit=0.84:level=false:attack=4:release=60,aformat=channel_layouts=stereo[a]" -map "[a]" -ar 44100 out/jb.wav
[ "$1" = full ] || exit 0
ls $PWD/out/ch/jb_0*.mp4 | sort | sed "s/^/file '/; s/$/'/" > out/jb_list.txt
ffmpeg -v error -y -f concat -safe 0 -i out/jb_list.txt -framerate 30 -i out/capjb/%05d.png -i out/jb.wav -filter_complex "[0:v][1:v]overlay=0:270:format=auto,format=yuv420p[v]" -map "[v]" -map 2:a -c:v libx264 -preset slow -crf 20 -maxrate 6M -bufsize 12M -c:a aac -b:a 192k -t 81 -movflags +faststart out/whatif_bianchi.mp4; ls -la out/whatif_bianchi.mp4
