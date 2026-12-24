# Higgsfield library (made 24 Dec 2026)
Files made once with Higgsfield and kept here so WhatIfLab, Zack D Films-style and Roblox shorts can reuse them for free. Using them costs nothing. Making NEW ones costs Higgsfield credits: ask Zak first.

## Get it (only the part you need)
```bash
git clone --depth 1 --filter=blob:none --sparse https://github.com/alialmohammad786-dot/Whatiflabs- wl && cd wl
git sparse-checkout set higgsfield-library/models higgsfield-library/sfx    # add /shots and /backgrounds when needed
```
Single file: `https://raw.githubusercontent.com/alialmohammad786-dot/Whatiflabs-/main/higgsfield-library/<folder>/<file>`

## models/ (.glb, about 40,000 triangles, 2K textures)
Load with `hf.js`: `const o = await hf('shark', { size: 4 }); scene.add(o);` It centres the model, stands it on y=0, makes its longest side `size`, and turns it to face +Z. `tick(o, t, 'beat'|'swim'|'spin'|'float')` adds simple movement.
- They are solid objects with no skeleton: move, turn, scale, slice with clipping planes or show in X-ray, but they cannot walk or open their mouth. For moving people use `engine-v3` (`person()`).
- Raw files face +X. `hf.js` already handles the exceptions.
- `eyeball` has two irises, about 100 degrees apart. `hf.js` points one at the camera: keep the camera within 30 degrees of the front.
- Light them with an environment map (`scene.environment`) or metal ones look black.

## shots/ (.mp4, 1080x1920, 25 fps, about 5 s, silent)
Finished full-screen moving shots. Use as a cutaway of 1.5 to 4 s, under captions and with a sound from `sfx/`. Convert to 30 fps when joining. At most 3 per video, so the video still has its own scenes, and do not use the same shot in two videos close together.

## backgrounds/ (.jpg, 1530x2720)
Blocky toy-world towns and skies for the Roblox "In this town" shorts. Empty ground in the lower third for characters.

## sfx/ (.mp3, 48 kHz, levelled to -18 LUFS)
Short real sounds. Place on story beats only, never as a constant layer.
