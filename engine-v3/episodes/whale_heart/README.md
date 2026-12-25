# What if you had a blue whale's heart? (25 Dec 2026)
First short made with higgsfield-library models + engine-v3 person(). Best starting point for the next one.
Setup: copy this folder, link node_modules, link higgsfield-library/, put Male_Adult_08_prepared in models/rb/Male_Adult_08 and the two .hdr files in models/ (see engine-v3/README.md).
plate/ = jpg frames of shots/heart_inside.mp4: `ffmpeg -i heart_inside.mp4 -vsync 0 -q:v 2 plate/%04d.jpg`; a shot with `plate: { dir, n0 }` shows a library clip full screen under the captions.
Reusable in src/shots.js: xman() real head + x-ray body, shatter() breaks any model into pieces, whale() swim bend, rays(), dark(), studio().
Render: 2 workers with rch.sh, about 3 s a frame, 15 min for 24 s.
