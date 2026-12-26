#!/bin/bash
# ./finish_senna.sh audio|full
cd "$(dirname "$0")"
ffmpeg -v error -y -i sfx/sfx_senna.wav -i sfx/bed_senna.wav -filter_complex "[0:a]aresample=44100,volume=${SF:-0.60}[s];[1:a]aresample=44100,volume='if(lt(t,9.9),0.85,if(lt(t,31),0.80,1.0))':eval=frame[m];[s][m]amix=inputs=2:normalize=0,volume=${GA:-1.5dB},alimiter=limit=0.84:level=false:attack=4:release=60,aformat=channel_layouts=stereo[a]" -map "[a]" -ar 44100 out/senna.wav
[ "$1" = full ] || exit 0
ls $PWD/out/ch/senna_0*.mp4 | sort | sed "s/^/file '/; s/$/'/" > out/senna_list.txt
ffmpeg -v error -y -f concat -safe 0 -i out/senna_list.txt -framerate 30 -i out/capsn/%05d.png -i out/senna.wav -filter_complex "[0:v][1:v]overlay=0:1280:format=auto,format=yuv420p[v]" -map "[v]" -map 2:a -c:v libx264 -preset slow -crf 18 -maxrate 9M -bufsize 18M -c:a aac -b:a 192k -t 43 -movflags +faststart out/whatif_senna.mp4; ls -la out/whatif_senna.mp4
