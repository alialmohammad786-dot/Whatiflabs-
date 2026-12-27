#!/bin/bash
# ./rone.sh <ep> <frames> <chunk> : single-worker engine-v3 render, resumable
cd "$(dirname "$0")"; for i in $(seq 1 30); do curl -s -o /dev/null http://127.0.0.1:8123/ep3.html || (nohup python3 -m http.server 8123 --bind 127.0.0.1 >/dev/null 2>&1 &); sleep 1; node render3.js $1 $2 $3 $4; pkill chrome; sleep 2; n=$(ls out/ch/$1_0*.mp4 2>/dev/null | wc -l); echo "chunks $n"; [ $((n*$3)) -ge $2 ] && break; done
