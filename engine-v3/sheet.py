import sys
from PIL import Image
out, files = sys.argv[1], sys.argv[2:]
ims = [Image.open(f) for f in files]; h = 480; ims = [i.resize((int(i.width * h / i.height), h)) for i in ims]
W = sum(i.width for i in ims[:8]); rows = [ims[i:i + 8] for i in range(0, len(ims), 8)]
S = Image.new('RGB', (W, h * len(rows))); y = 0
for r in rows:
    x = 0
    for i in r: S.paste(i, (x, y)); x += i.width
    y += h
S.save(out, quality=88)
