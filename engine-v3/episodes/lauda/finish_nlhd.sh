#!/bin/bash
# ./finish_jb.sh audio|full
cd "$(dirname "$0")"
ffmpeg -v error -y -i sfx/sfx_nlhd.wav -i sfx/bed_nlhd.wav -filter_complex "[0:a]aresample=44100,volume=${SF:-2.5}[s];[1:a]aresample=44100,volume='if(lt(t,14.2),0.75,if(lt(t,49.2),0.42,if(lt(t,76.9),0.95,if(lt(t,96.5),0.55,0.85))))':eval=frame[m];[s][m]amix=inputs=2:normalize=0,volume=${GA:-2.6dB},alimiter=limit=0.80:level=false:attack=4:release=60,aformat=channel_layouts=stereo[a]" -map "[a]" -ar 44100 out/nlhd.wav
[ "$1" = full ] || exit 0
ls $PWD/out/ch/nlhd_0*.mp4 | sort | sed "s/^/file '/; s/$/'/" > out/nlhd_list.txt
ffmpeg -v error -y -f concat -safe 0 -i out/nlhd_list.txt -framerate 30 -i out/capnlhd/%05d.png -i out/nlhd.wav -filter_complex "[0:v][1:v]overlay=0:270:format=auto,format=yuv420p[v]" -map "[v]" -map 2:a -c:v libx264 -preset slow -crf 20 -maxrate 6M -bufsize 12M -c:a aac -b:a 192k -t 109.5 -movflags +faststart out/whatif_lauda_hd.mp4; ls -la out/whatif_lauda_hd.mp4
