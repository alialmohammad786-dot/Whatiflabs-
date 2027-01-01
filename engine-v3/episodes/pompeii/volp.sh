L(){ ffmpeg -hide_banner -nostats "$@" -i out/pp.wav -af ebur128=peak=true:framelog=quiet -f null - 2>&1 | grep -E "^ +(I|Peak):" | tr '\n' ' '; }
echo "all $(L)"; for a in 0 5 11 14.5 17 20 24 28 33 37 41 46 50 54 58 63 68 73 77 82 86 90; do echo "$a $(L -ss $a -t 3)"; done
