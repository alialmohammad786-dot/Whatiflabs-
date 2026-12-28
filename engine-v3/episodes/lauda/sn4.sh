#!/bin/bash
cd /home/claude/whatif; O=$1; shift; timeout 560 node stills3.js "http://127.0.0.1:8123/ep_race2.html?e=nl" stills/nl/b "$@" 2>&1 | grep -vE "404"; I=""; F=""; n=0; for t in "$@"; do I="$I -i stills/nl/b_$t.jpg"; F="$F[$n]scale=430:-1[a$n];"; n=$((n+1)); done; L=""; for ((k=0;k<n;k++)); do L="$L[a$k]"; done; ffmpeg -v error -y $I -filter_complex "$F${L}hstack=$n" $O
