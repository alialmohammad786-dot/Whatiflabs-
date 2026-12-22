#!/bin/bash
# Rebuild the engine v3 workspace: run inside /home/claude/whatif after copying these files there (sfxlib.py + make_*.py -> sfx/, vo_*.py -> /home/claude/tts).
set -e; mkdir -p assets/{glb,hands,rb} out/ch sfx stills
npm i playwright three169@npm:three@0.169.0 n8ao@1.9.4 @webxr-input-profiles/assets @fontsource/inter @fontsource/cormorant-garamond --legacy-peer-deps --ignore-scripts
cp node_modules/@webxr-input-profiles/assets/dist/profiles/generic-hand/*.glb assets/hands/; cp node_modules/@fontsource/inter/files/inter-latin-{600,700}-normal.woff2 .; cp node_modules/@fontsource/cormorant-garamond/files/cormorant-garamond-latin-600-normal.woff2 .
curl -fsSo assets/waternormals.jpg https://raw.githubusercontent.com/mrdoob/three.js/r160/examples/textures/waternormals.jpg
# real people: Microsoft Rocketbox (MIT). 115 rigged adults, children and professions with facial animation.
git clone -q --depth 1 --filter=blob:none --no-checkout https://github.com/microsoft/Microsoft-Rocketbox.git /tmp/rb; cd /tmp/rb; git ls-tree -r --name-only HEAD > /tmp/rbtree.txt
for d in Professions/Pilot_Female_01 Adults/Male_Adult_02 Adults/Female_Adult_05 Children/Female_Child_01 Children/Male_Child_01; do grep "^Assets/Avatars/$d/" /tmp/rbtree.txt | grep -E "Textures/|_facial.fbx"; done | xargs -d '\n' git checkout -q HEAD --
cd - ; python3 - <<'P'
import glob,os,shutil
from PIL import Image
for f in glob.glob('/tmp/rb/Assets/Avatars/*/*/Export/*_facial.fbx'): shutil.copy(f,'assets/rb/')
for f in glob.glob('/tmp/rb/Assets/Avatars/*/*/Textures/*.tga'):
    im=Image.open(f); n=os.path.basename(f)[:-4]; im.save(f'assets/rb/{n}.png') if 'opacity' in n else im.convert('RGB').save(f'assets/rb/{n}.jpg',quality=93)
P
