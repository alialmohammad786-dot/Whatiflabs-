# WhatIfLab engine v3 (22 Dec 2026)
Real rigged people, real props, HDR light, draped duvet. First used for "Is sleeping 3am to 11am the same as 10pm to 6am?".

- `src/lib10.js`: person(), pose/IK (`man.reach`), face(), bedroom(), drape(), brain(), heart(), wallClock(). `src/shots.js`: the episode.
- Put models in `models/` (paths used by lib10.js):
  - People: Microsoft Rocketbox (MIT), `https://raw.githubusercontent.com/microsoft/Microsoft-Rocketbox/master/Assets/Avatars/Adults/<Name>/Export/<Name>_facial.fbx` saved as `models/rb/<Name>/f.fbx`, textures from `<Name>/Textures/*.tga` converted to .jpg (opacity to .png). Used: Male_Adult_01 (m002), 03 (m004), 05 (m009), 08 (m014, the hero), 10 (m024).
  - `Male_Adult_08_prepared/` = the hero with the red shirt and roughness maps already made; copy to `models/rb/Male_Adult_08`.
  - Props: KhronosGroup/glTF-Sample-Assets `Models/<n>/glTF-Binary/<n>.glb`: SheenChair, IridescenceLamp, DiffuseTransmissionPlant, DiffuseTransmissionTeacup.
  - From mrdoob/three.js r160 `examples/textures`: hardwood2_{diffuse,bump,roughness}.jpg, equirectangular/{royal_esplanade_1k,moonless_golf_1k}.hdr
- npm: three@0.169, playwright, @fontsource/montserrat. Stills: `node render.mjs stills 1,5.5 out`. Render: `./rch.sh 0 &` and `./rch.sh 1 &` (2 workers, about 70 min for 40 s, retries if the GPU context is lost; do not run stills at the same time, memory runs out). Join, then `bash mix.sh <dur> out.mp4`.
