#!/bin/bash
# back up finished render pieces to a temporary branch (deleted when the video is done)
mkdir -p /home/claude/bk && cd /home/claude/bk; if [ ! -d .git ]; then git init -q; git remote add origin https://github.com/alialmohammad786-dot/Whatiflabs-.git; git checkout -q --orphan tmp-senna-render; fi
while true; do for f in /home/claude/whatif/out/ch/senna2_0*.mp4; do [ -f "$f" ] && cp -n "$f" . 2>/dev/null; done; git add -A; git commit -qm "render pieces" && git push -q -f origin tmp-senna-render; echo "$(date) $(ls *.mp4 2>/dev/null | wc -l) pieces; $(git status -sb | head -1)"; [ $(ls *.mp4 2>/dev/null | wc -l) -ge 121 ] && break; sleep 480; done
