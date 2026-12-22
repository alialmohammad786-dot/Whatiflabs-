#!/bin/bash
export CHROME=/usr/bin/google-chrome GL=swiftshader SCALE=1.5; cd /root/sleep
C=(0 3.35 6.9 9.95 13.65 15.8 17.95 19.9 22.2 25.1 27.5 29.95 33.4 36.85 39.5)
for try in 1 2 3; do for ((i=$1;i<14;i+=2)); do f=ch/$(printf %02d $i).mp4; [ -f $f ] || { node render.mjs video ch/p$i.mp4 30 ${C[$i]} ${C[$((i+1))]} > ch/log$i.txt 2>&1 && mv ch/p$i.mp4 $f; }; done; done; echo done > ch/w$1
