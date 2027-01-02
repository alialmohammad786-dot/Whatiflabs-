#!/bin/bash
# ./volx.sh file t1 t2 ...
F=$1; shift; L(){ ffmpeg -hide_banner -nostats "$@" -i $F -af ebur128=peak=true:framelog=quiet -f null - 2>&1 | grep -E "^ +(I|Peak):" | tr '\n' ' '; }
echo "all $(L)"; for a in "$@"; do echo "$a $(L -ss $a -t 3)"; done
