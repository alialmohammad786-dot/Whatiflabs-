#!/usr/bin/env python3
"""Build a YouTube caption file (.srt) from an episode's on-screen CAPS list.
Usage: python3 make_srt.py ep_gta5.js out/whatif_gta6_part4.srt [extra.json]
CAPS entries look like [start, end, 'text<br>more'] (single quotes). Optional extra.json adds
spoken lines that have no on-screen caption: [[start, end, "text"], ...] (e.g. the narrator's opening)."""
import re, sys, json

def ts(t):
    ms = int(round(t * 1000)); h, ms = divmod(ms, 3600000); m, ms = divmod(ms, 60000); s, ms = divmod(ms, 1000)
    return f"{h:02}:{m:02}:{s:02},{ms:03}"

src = open(sys.argv[1], encoding="utf-8").read()
block = src[src.index("const CAPS = ["):]
block = block[:block.index("];") + 2]
caps = [(float(a), float(b), t) for a, b, t in re.findall(r"\[\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*'((?:[^'\\]|\\.)*)'\s*\]", block)]
if len(sys.argv) > 3:
    caps += [(float(a), float(b), t) for a, b, t in json.load(open(sys.argv[3], encoding="utf-8"))]
caps.sort()
out = []
for i, (a, b, t) in enumerate(caps, 1):
    t = t.replace("\\'", "'").replace("<br>", "\n")
    t = re.sub(r"<[^>]+>", "", t).strip()
    out.append(f"{i}\n{ts(a)} --> {ts(b)}\n{t}\n")
open(sys.argv[2], "w", encoding="utf-8").write("\n".join(out))
print(f"{len(caps)} captions -> {sys.argv[2]}")
