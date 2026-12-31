#!/bin/bash
# ./snap.sh <ep> out.jpg t1 t2 ... : stills side by side
cd /home/claude/whatif; EP=$1; O=$2; shift 2; curl -s -o /dev/null http://127.0.0.1:8123/ep3.html || { (setsid nohup python3 -m http.server 8123 --bind 127.0.0.1 >/dev/null 2>&1 &); sleep 1; }
mkdir -p stills/$EP; timeout 580 node stills3.js "http://127.0.0.1:8123/ep_race2.html?e=$EP" stills/$EP/b "$@" 2>&1 | grep -vE "404"; I=""; F=""; n=0; for t in "$@"; do I="$I -i stills/$EP/b_$t.jpg"; F="$F[$n]scale=${SW:-430}:-1[a$n];"; n=$((n+1)); done; L=""; for ((k=0;k<n;k++)); do L="$L[a$k]"; done; [ $n = 1 ] && ffmpeg -v error -y $I -vf scale=${SW:-430}:-1 $O || ffmpeg -v error -y $I -filter_complex "$F${L}hstack=$n" $O
