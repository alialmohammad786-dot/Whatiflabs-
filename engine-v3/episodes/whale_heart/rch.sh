#!/bin/bash
export CHROME=/usr/bin/google-chrome GL=swiftshader SCALE=1.5
C=(0 1.95 4.0 6.8 9.85 11.35 14.95 17.25 18.5 21.75 24.6)
for try in 1 2 3; do for i in $1; do f=ch/$(printf %02d $i).mp4; [ -f $f ] || { node render.mjs video ch/p$i.mp4 30 ${C[$i]} ${C[$((i+1))]} > ch/log$i.txt 2>&1 && mv ch/p$i.mp4 $f; }; done; done
