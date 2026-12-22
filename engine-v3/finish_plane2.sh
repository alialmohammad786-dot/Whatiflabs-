#!/bin/bash
# Plane video, no narrator: soothing original music all through, softened alarms and engines, first officer's one line kept. Picture copied untouched.
cd "$(dirname "$0")"
FC="[1:a]aresample=44100,volume=${MU:-1.0},aformat=channel_layouts=stereo,volume='if(between(t,32.3,34.5),1-0.68*min(1,min((t-32.3)/0.4,(34.5-t)/0.4)),1)':eval=frame[mu];[2:a]aresample=44100,volume=${SF:-0.30},aformat=channel_layouts=stereo[s];[3:a]aresample=44100,volume=${HT:-0.34},aformat=channel_layouts=stereo[h];[4:a]aresample=44100,adelay=32750:all=1,volume=${VO:-1.9},lowpass=f=6000,aformat=channel_layouts=stereo[v];"
FC+="[mu][s][h][v]amix=inputs=4:normalize=0:duration=longest,apad,atrim=0:42,volume=${GA:-0dB},alimiter=limit=0.85:level=false[a]"
ffmpeg -v error -y -i out/whatif_plane.mp4 -i sfx/bed_plane2.wav -i sfx/sfx_plane2.wav -i sfx/sfx_plane2_hits.wav -i /home/claude/tts/vs/f0.wav -filter_complex "$FC" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k -t 42 -movflags +faststart out/whatif_plane_calm.mp4
