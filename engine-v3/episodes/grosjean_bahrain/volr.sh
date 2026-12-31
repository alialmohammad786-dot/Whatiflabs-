L(){ ffmpeg -hide_banner -nostats "$@" -i out/rg.wav -af ebur128=peak=true:framelog=quiet -f null - 2>&1 | grep -E "^ +(I|Peak):" | tr '\n' ' '; }
echo "all $(L)"; for a in 0 7 13 18 22 28 34 37.6 40.4 42 48 54 58 61 64.5 68 72 76 80 85 90; do echo "$a $(L -ss $a -t 3)"; done
