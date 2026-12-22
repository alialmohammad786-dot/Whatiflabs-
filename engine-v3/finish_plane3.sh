#!/bin/bash
# Plane video v3: old-style captions, no narrator, intense score + blaring alarms that speed up, calm ending.  ./finish_plane3.sh audio|full
cd "$(dirname "$0")"
FC="[0:a]aresample=44100,volume=${MU:-0.62},aformat=channel_layouts=stereo[mu];[1:a]aresample=44100,volume=${SF:-0.75},aformat=channel_layouts=stereo[s];[2:a]aresample=44100,volume=${HT:-0.50},aformat=channel_layouts=stereo[h];[3:a]aresample=44100,lowpass=f=6000,adelay=32750:all=1,volume=${VO:-1.7},aformat=channel_layouts=stereo[v];"
FC+="[mu][s][h][v]amix=inputs=4:normalize=0:duration=longest,apad,atrim=0:42,volume=${GA:-6.5dB},alimiter=limit=0.84:level=false:attack=4:release=60[a]"
ffmpeg -v error -y -i sfx/bed_plane3.wav -i sfx/sfx_plane3.wav -i sfx/sfx_plane3_hits.wav -i /home/claude/tts/vs/f0.wav -filter_complex "$FC" -map "[a]" -ar 44100 out/plane3.wav
[ "$1" = full ] || exit 0
ls $PWD/out/ch/planeb_0*.mp4 | sort | sed "s/^/file '/; s/$/'/" > out/planeb_list.txt
ffmpeg -v error -y -f concat -safe 0 -i out/planeb_list.txt -framerate 30 -i out/cap/%05d.png -i out/plane3.wav -filter_complex "[1:v]fade=t=out:st=41.5:d=0.5:alpha=1[c];[0:v][c]overlay=0:1280:format=auto,format=yuv420p[v]" -map "[v]" -map 2:a -c:v libx264 -preset slow -crf 16 -maxrate 14M -bufsize 28M -c:a aac -b:a 192k -t 42 -movflags +faststart out/whatif_plane_intense.mp4
