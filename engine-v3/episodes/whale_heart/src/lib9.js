// Space props for "What if you travelled at the speed of light?"
import * as THREE from 'three';
import { makeHuman } from './human.js';
import { upgradeFace } from './face.js';
import { glowSprite } from './props.js';
import { materials } from './materials.js';
import { rng, glowTexture } from './textures.js';
import { V, lerp, clamp } from './anim.js';
import { STAND, wpos, noShadowFloor } from './lib7.js';

// ---------- people ----------
export function personC({ shirt = 0x2f8a6a, pants = 0x2d4a78, hair = 0x2a1a10, skin = 0xd9a07e, iris = [96, 66, 38], beard = false } = {}) {
  const M = materials(), man = makeHuman('plain');
  const legs = new Set(); for (const k of ['lHip', 'rHip']) man.j[k].traverse(o => legs.add(o));
  const sh = M.cloth.clone(); sh.color.set(shirt); sh.roughness = 0.8;
  const pa = M.cloth.clone(); pa.color.set(pants); pa.roughness = 0.85;
  man.root.traverse(o => { if (o.isMesh && o.material === M.cloth) o.material = legs.has(o) ? pa : sh; });
  upgradeFace(man, { iris, hairColor: hair, skin, beard });
  const hairMats = new Set(); man.j.head.traverse(o => { if (o.isMesh && o.material.color && o.material.color.getHex() === hair) hairMats.add(o.material); });
  man.hairMats = [...hairMats]; man.hair0 = new THREE.Color(hair);
  man.setHairGrey = k => man.hairMats.forEach(m => m.color.copy(man.hair0).lerp(new THREE.Color(0xe9e9e6), k));
  man.shirtMat = sh; man.pantsMat = pa;
  man.setPose(STAND);
  return man;
}
// white flight suit with orange collar and a mission patch
export function astronaut() {
  const man = personC({ shirt: 0xe9ecef, pants: 0xdfe3e8, hair: 0x2b1b12 });
  const col = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.014, 12, 32), new THREE.MeshStandardMaterial({ color: 0xff7a1a, roughness: 0.6 }));
  col.rotation.x = Math.PI / 2; col.position.set(0, 0.2, 0.0); man.j.chest.add(col);
  const patch = new THREE.Mesh(new THREE.CircleGeometry(0.03, 24), new THREE.MeshStandardMaterial({ color: 0x1f4fbf, roughness: 0.5, emissive: 0x0a1a40 }));
  patch.position.set(0.07, 0.09, 0.118); patch.rotation.y = 0.35; man.j.chest.add(patch);
  return man;
}
export function glasses(man) {
  const m = new THREE.MeshStandardMaterial({ color: 0x222222, metalness: 0.6, roughness: 0.3 }), g = new THREE.Group();
  for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.0022, 8, 24), m); r.position.set(s * 0.031, 0, 0); g.add(r);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.002, 0.002, 0.09), m); arm.position.set(s * 0.05, 0.004, -0.045); g.add(arm); }
  const br = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.002, 0.002), m); br.position.y = 0.004; g.add(br);
  g.position.set(0, 0.112, 0.098); man.j.head.add(g); return g;
}
export const SEAT = { ...STAND, lHip: [-1.45, 0, 0.1], rHip: [-1.45, 0, -0.1], lKn: [1.5, 0, 0], rKn: [1.5, 0, 0] };

// ---------- 3D value noise for textures ----------
function noise3(seed = 1) {
  const P = new Uint8Array(512), R = rng(seed); for (let i = 0; i < 256; i++) P[i] = i;
  for (let i = 255; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [P[i], P[j]] = [P[j], P[i]]; } for (let i = 0; i < 256; i++) P[i + 256] = P[i];
  const H = (x, y, z) => P[P[P[x & 255] + (y & 255)] + (z & 255)] / 255;
  const f = t => t * t * (3 - 2 * t);
  const n = (x, y, z) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = f(x - X), v = f(y - Y), w = f(z - Z);
    const l = (a, b, t) => a + (b - a) * t;
    return l(l(l(H(X, Y, Z), H(X + 1, Y, Z), u), l(H(X, Y + 1, Z), H(X + 1, Y + 1, Z), u), v), l(l(H(X, Y, Z + 1), H(X + 1, Y, Z + 1), u), l(H(X, Y + 1, Z + 1), H(X + 1, Y + 1, Z + 1), u), v), w); };
  return (x, y, z, oct = 5) => { let a = 0, s = 0.5, fr = 1; for (let i = 0; i < oct; i++) { a += s * n(x * fr, y * fr, z * fr); s *= 0.5; fr *= 2.03; } return a; };
}
function sphereTex(W, Hh, fn) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = Hh; const c = cv.getContext('2d'), id = c.createImageData(W, Hh);
  for (let y = 0; y < Hh; y++) { const lat = (0.5 - y / Hh) * Math.PI; for (let x = 0; x < W; x++) { const lon = x / W * Math.PI * 2;
    const p = [Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon)]; const [r, g, b, a = 255] = fn(p, lat); const i = (y * W + x) * 4; id.data[i] = r; id.data[i + 1] = g; id.data[i + 2] = b; id.data[i + 3] = a; } }
  c.putImageData(id, 0, 0); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
let _earth = null, _moon = null;
function earthTextures() {
  if (_earth) return _earth; const N = noise3(4), C = noise3(9);
  const day = sphereTex(1024, 512, ([x, y, z], lat) => {
    const h = N(x * 1.6 + 3, y * 1.6, z * 1.6, 6) + 0.08 * Math.abs(y) - 0.02; const ice = Math.abs(lat) > 1.25 + 0.1 * N(x * 4, y * 4, z * 4, 2);
    if (ice) return [235, 240, 245];
    if (h < 0.5) { const d = clamp((0.5 - h) * 6); return [lerp(40, 10, d), lerp(110, 45, d), lerp(170, 120, d)]; }
    const k = clamp((h - 0.5) * 5), dry = N(x * 3 + 9, y * 3, z * 3, 3), desert = clamp((dry - 0.5) * 4) * (1 - Math.abs(y) * 1.4);
    return [lerp(lerp(70, 120, k), 200, desert), lerp(lerp(125, 110, k), 170, desert), lerp(lerp(55, 70, k), 110, desert)]; });
  const clouds = sphereTex(1024, 512, ([x, y, z]) => { const c = C(x * 2.5, y * 4.5, z * 2.5, 6); const a = clamp((c - 0.47) * 4.5); return [255, 255, 255, a * 235]; });
  const night = sphereTex(1024, 512, ([x, y, z], lat) => { const h = N(x * 1.6 + 3, y * 1.6, z * 1.6, 6) + 0.08 * Math.abs(y) - 0.02;
    if (h < 0.5 || Math.abs(lat) > 1.15) return [0, 0, 0]; const c = C(x * 40, y * 40, z * 40, 2), d = N(x * 5 + 7, y * 5, z * 5, 3);
    const v = Math.max(0, (c - 0.55) * 6) * Math.max(0, (d - 0.45) * 3); return [255 * Math.min(1, v), 190 * Math.min(1, v), 110 * Math.min(1, v)]; });
  const rough = sphereTex(512, 256, ([x, y, z]) => { const h = N(x * 1.6 + 3, y * 1.6, z * 1.6, 6) + 0.08 * Math.abs(y) - 0.02; const v = h < 0.5 ? 70 : 225; return [v, v, v]; });
  rough.colorSpace = THREE.NoColorSpace;
  _earth = { day, clouds, night, rough }; return _earth;
}
function moonTex() { if (_moon) return _moon; const N = noise3(21), R = rng(5), cr = [];
  for (let i = 0; i < 60; i++) { const u = R() * 2 - 1, a = R() * 6.28, s = Math.sqrt(1 - u * u); cr.push([s * Math.cos(a), u, s * Math.sin(a), 0.04 + R() * 0.15]); }
  _moon = sphereTex(512, 256, ([x, y, z]) => { let v = 120 + 90 * (N(x * 3, y * 3, z * 3, 5) - 0.5) + (N(x * 1.2 + 5, y * 1.2, z * 1.2, 2) > 0.55 ? -35 : 0);
    for (const [a, b, c, r] of cr) { const d = Math.hypot(x - a, y - b, z - c) / r; if (d < 1.15) v += d < 0.85 ? -18 : 28 * (1.15 - d) / 0.3; }
    return [v, v * 0.98, v * 0.95]; }); return _moon; }
export function earth(R = 1) {
  const g = new THREE.Group(), T = earthTextures();
  const sm = new THREE.MeshStandardMaterial({ map: T.day, roughness: 1, roughnessMap: T.rough, metalness: 0, emissive: 0xffffff, emissiveMap: T.night, emissiveIntensity: 1.6 });
  const uSun = { value: new THREE.Vector3(-4, 1.5, 3).normalize() };
  sm.onBeforeCompile = sh => { sh.uniforms.uSunW = uSun; sh.fragmentShader = 'uniform vec3 uSunW;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { vec3 Ls = normalize((viewMatrix * vec4(uSunW, 0.)).xyz); float dd = dot(normalize(vNormal), Ls); totalEmissiveRadiance *= smoothstep(0.05, -0.25, dd); }`); };
  const surf = new THREE.Mesh(new THREE.SphereGeometry(R, 128, 96), sm); g.add(surf);
  surf.onBeforeRender = (r, scene) => { const k = scene.userData.key; if (k) uSun.value.copy(k.position).sub(k.target.position).normalize(); };
  const cl = new THREE.Mesh(new THREE.SphereGeometry(R * 1.012, 96, 64), new THREE.MeshStandardMaterial({ map: T.clouds, transparent: true, depthWrite: false, roughness: 1 })); g.add(cl);
  const atm = new THREE.Mesh(new THREE.SphereGeometry(R * 1.07, 64, 48), new THREE.ShaderMaterial({ transparent: true, side: THREE.BackSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
    vertexShader: `varying vec3 vN, vV; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec3 vN, vV; void main(){ float f = clamp(1.0 - abs(dot(vN, vV)), 0., 1.); f = f * f * f; gl_FragColor = vec4(vec3(0.3, 0.6, 1.4) * f * 1.6, 1.); }` }));
  g.add(atm);
  const rim = new THREE.Mesh(new THREE.SphereGeometry(R * 1.015, 64, 48), new THREE.ShaderMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
    vertexShader: `varying vec3 vN, vV; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec3 vN, vV; void main(){ float f = pow(clamp(1.0 - dot(vN, vV), 0., 1.), 2.5); gl_FragColor = vec4(vec3(0.35, 0.65, 1.3) * f * 0.9, 1.); }` }));
  g.add(rim);
  g.userData.spin = t => { surf.rotation.y = t * 0.05; cl.rotation.y = t * 0.065; };
  return g;
}
export function moon(R = 0.27) { return new THREE.Mesh(new THREE.SphereGeometry(R, 64, 48), new THREE.MeshStandardMaterial({ map: moonTex(), roughness: 0.95 })); }

// ---------- stars with relativistic aberration + Doppler colour ----------
export function starfield(H, n = 4200, seed = 3) {
  const R = rng(seed), pos = new Float32Array(n * 3), size = new Float32Array(n), col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const u = R() * 2 - 1, a = R() * 6.283, s = Math.sqrt(1 - u * u); pos.set([s * Math.cos(a), u, s * Math.sin(a)], i * 3);
    const b = R(); size[i] = 1.2 + Math.pow(R(), 6) * 7; const t = R(); col.set(t < 0.2 ? [1, 0.82, 0.6] : t < 0.35 ? [0.75, 0.85, 1] : [1, 0.97, 0.93], i * 3); void b; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1)); geo.setAttribute('aCol', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    uniforms: { uBeta: { value: 0 }, uFwd: { value: V(0, 0, -1) }, uPx: { value: H / 1920 * 2.2 }, uBright: { value: 1.6 }, uCap: { value: 2.6 } },
    vertexShader: `attribute float aSize; attribute vec3 aCol; uniform float uBeta, uPx, uBright, uCap; uniform vec3 uFwd; varying vec3 vC;
      void main(){ vec3 d = normalize(position); float b = uBeta, g = inversesqrt(max(1e-4, 1.0 - b*b));
        float c = dot(d, uFwd); vec3 p = d - c * uFwd; float pl = length(p); p = pl > 1e-5 ? p / pl : vec3(1,0,0);
        float c2 = (c + b) / (1.0 + b * c); float s2 = sqrt(max(0., 1. - c2*c2));
        vec3 nd = uFwd * c2 + p * s2; float D = clamp(g * (1.0 + b * c), 0.15, 8.0);
        vec3 col = aCol; col = mix(col, vec3(0.35, 0.6, 1.25), smoothstep(1.15, 3.0, D)); col = mix(col, vec3(1.0, 0.25, 0.12), smoothstep(0.95, 0.35, D));
        vC = col * min(pow(D, 1.3), uCap) * uBright * (D < 0.4 ? D / 0.4 : 1.0);
        vec4 mv = modelViewMatrix * vec4(nd * 60.0, 1.0); gl_Position = projectionMatrix * mv;
        gl_PointSize = aSize * uPx * clamp(pow(D, 0.6), 0.4, 2.2); }`,
    fragmentShader: `varying vec3 vC; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard; float a = (exp(-r*r*7.0) + 0.2 * exp(-r*r*2.0)) * (1.0 - r * r); gl_FragColor = vec4(vC * a, 1.0); }` });
  const p = new THREE.Points(geo, mat); p.frustumCulled = false; p.renderOrder = -5;
  p.userData.mat = mat; p.userData.set = (beta, fwd) => { mat.uniforms.uBeta.value = beta; if (fwd) mat.uniforms.uFwd.value.copy(fwd).normalize(); };
  return p;
}
// faint milky-way band + nebula colour on a big sphere
export function nebula(strength = 1) {
  return new THREE.Mesh(new THREE.SphereGeometry(70, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, toneMapped: false, uniforms: { uS: { value: strength } },
    vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform float uS; varying vec3 vP;
      float h(vec3 p){ p = fract(p*0.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
      float n(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y), mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
      float fb(vec3 p){ float a=0., s=.5; for(int i=0;i<5;i++){ a+=s*n(p); p*=2.1; s*=.5; } return a; }
      void main(){ vec3 p = vP; float bd = dot(p, normalize(vec3(0.3, 1.0, 0.4))) * 3.2; float band = exp(-bd * bd);
        float f = fb(p * 3.0 + 2.0), f2 = fb(p * 6.0 - 1.0);
        vec3 c = mix(vec3(0.05, 0.02, 0.12), vec3(0.12, 0.05, 0.22), f) * band * (0.6 + f2);
        c += vec3(0.02, 0.06, 0.12) * pow(f, 3.0) * 2.0; c += vec3(0.14, 0.11, 0.09) * band * pow(f2, 4.0) * 3.0;
        gl_FragColor = vec4(c * uS + vec3(0.002, 0.002, 0.006), 1.); }` }));
}
export function space(makeStage, H, { sunDir = [-4, 2, 3], sun = 3.2, neb = 1 } = {}) {
  const s = makeStage({ sunDir, sun }); s.userData.sky.visible = false; noShadowFloor(s); s.background = new THREE.Color(0x010104);
  s.traverse(o => { if (o.isHemisphereLight) o.intensity = 0.12; if (o.isDirectionalLight && o !== s.userData.key) { o.intensity = 0.5; o.color.set(0x6688ff); } });
  s.environmentIntensity = 0.35; s.userData.ao = 0;
  const st = starfield(H); s.add(st); const nb = nebula(neb); s.add(nb); s.userData.stars = st; s.userData.neb = nb;
  s.userData.follow = c => { st.position.copy(c.position); nb.position.copy(c.position); };
  return s;
}
// streaks rushing past the camera (attach to camera; camera must be in scene)
export function warpLines(n = 220, seed = 7) {
  const R = rng(seed), pos = new Float32Array(n * 6), col = new Float32Array(n * 6), base = [];
  for (let i = 0; i < n; i++) { const a = R() * 6.283, r = 0.6 + Math.pow(R(), 0.7) * 6; base.push([Math.cos(a) * r, Math.sin(a) * r, R(), 0.6 + R() * 0.8, R() < 0.3]); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const L = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  L.frustumCulled = false;
  L.userData.update = (t, speed, amt) => { base.forEach(([x, y, ph, sp, blue], i) => { const z = -40 + ((ph * 40 + t * speed * sp * 20) % 40); const len = 0.2 + speed * sp * 2.5;
      pos.set([x, y, z, x, y, z - len], i * 6); const c = blue ? [0.5, 0.75, 1.6] : [1.3, 1.3, 1.5], k = amt * clamp((z + 40) / 10) * clamp(-z / 2);
      col.set([c[0] * k, c[1] * k, c[2] * k, 0, 0, 0], i * 6); });
    geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; L.visible = amt > 0.01; };
  return L;
}

// ---------- spaceship (nose along +z) ----------
export function ship() {
  const g = new THREE.Group();
  const white = new THREE.MeshPhysicalMaterial({ color: 0xf2f4f7, roughness: 0.32, metalness: 0.1, clearcoat: 0.6, clearcoatRoughness: 0.2 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x2a2f38, roughness: 0.45, metalness: 0.7 });
  const red = new THREE.MeshStandardMaterial({ color: 0xd83a2a, roughness: 0.4 });
  const prof = []; for (let i = 0; i <= 40; i++) { const u = i / 40; const y = lerp(-0.55, 0.62, u);
    const r = u < 0.08 ? lerp(0.1, 0.15, u / 0.08) : u < 0.6 ? 0.15 + 0.012 * Math.sin(u * 3) : 0.155 * Math.sqrt(Math.max(0, 1 - Math.pow((u - 0.6) / 0.4, 2.2))); prof.push(new THREE.Vector2(Math.max(r, 0.001), y)); }
  const body = new THREE.Mesh(new THREE.LatheGeometry(prof, 64), white); body.rotation.x = Math.PI / 2; g.add(body);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.158, 0.158, 0.05, 64, 1, true), red); band.rotation.x = Math.PI / 2; band.position.z = -0.3; g.add(band);
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0x0a1830, roughness: 0.05, metalness: 0.2, clearcoat: 1, envMapIntensity: 2.5 }));
  canopy.scale.set(0.95, 0.75, 1.9); canopy.position.set(0, 0.11, 0.24); g.add(canopy);
  for (const a of [0, 2.094, 4.189]) { const fin = new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(0.12, 0.02), new THREE.Vector2(0.34, -0.14), new THREE.Vector2(0.36, -0.3), new THREE.Vector2(0.12, -0.24)]), { depth: 0.014, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2 }), red);
    fin.geometry.translate(0, 0, -0.007); fin.rotation.x = Math.PI / 2; fin.position.z = -0.28; const holder = new THREE.Group(); holder.add(fin); holder.rotation.z = a + Math.PI / 2; g.add(holder); }
  const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 0.14, 48, 1, true), dark); bell.rotation.x = Math.PI / 2; bell.position.z = -0.6; bell.material.side = THREE.DoubleSide; g.add(bell);
  for (let i = 0; i < 5; i++) for (const sd of [-1, 1]) { const w = new THREE.Mesh(new THREE.CircleGeometry(0.016, 20), new THREE.MeshStandardMaterial({ color: 0x9fd8ff, emissive: 0x4aa8ff, emissiveIntensity: 1.2 }));
    w.position.set(sd * 0.153, 0.03, 0.08 - i * 0.075); w.rotation.y = sd * Math.PI / 2; g.add(w); }
  // exhaust
  const exMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide, uniforms: { uT: { value: 0 }, uA: { value: 0 }, uBlue: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
    fragmentShader: `uniform float uT, uA, uBlue; varying vec2 vUv; void main(){ float y = clamp(vUv.y, 0.0, 1.0); float fl = 0.75 + 0.25 * sin(vUv.y * 40.0 - uT * 60.0) * sin(vUv.x * 31.0 + uT * 23.0);
      float a = pow(1.0 - y, 1.6) * fl * uA; vec3 c = mix(vec3(1.0, 0.55, 0.15), vec3(0.4, 0.7, 1.6), uBlue); c = mix(c, vec3(1.6, 1.5, 1.4), pow(1.0 - y, 6.0));
      gl_FragColor = vec4(c * a * 2.0, 1.0); }` });
  const ex = new THREE.Mesh(new THREE.ConeGeometry(0.1, 1, 32, 1, true), exMat); ex.geometry.translate(0, 0.5, 0); ex.rotation.x = -Math.PI / 2; ex.position.z = -0.64; g.add(ex);
  const glow = glowSprite(0xffb070, 0.7); glow.position.z = -0.66; g.add(glow);
  g.userData.thrust = (t, a, len = 1, blue = 0) => { exMat.uniforms.uT.value = t; exMat.uniforms.uA.value = a; exMat.uniforms.uBlue.value = blue; ex.scale.set(1 + 0.3 * a, Math.max(0.01, len * a), 1 + 0.3 * a); ex.visible = a > 0.01;
    glow.material.opacity = a; glow.scale.setScalar(0.3 + 0.6 * a); glow.material.color.set(blue > 0.5 ? 0x88bbff : 0xffb070); };
  g.userData.thrust(0, 0);
  const nav = [[0xff2a2a, -1], [0x2aff5a, 1]].map(([c, sd]) => { const l = glowSprite(c, 0.12); l.position.set(sd * 0.155, 0.02, -0.35); g.add(l); return l; });
  const beacon = glowSprite(0xffffff, 0.1); beacon.position.set(0, 0.17, -0.45); g.add(beacon);
  g.userData.blink = T => { const on = (T % 1.2) < 0.12 ? 1 : 0.15; nav.forEach(l => l.material.opacity = 0.9); beacon.material.opacity = on; beacon.scale.setScalar(0.06 + 0.1 * on); };
  const _th = g.userData.thrust; g.userData.thrust = (t, a, len, blue) => { _th(t, a, len, blue); g.userData.blink(t); };
  g.userData.white = white;
  return g;
}

// ---------- cockpit (person seated facing +z, nose of ship along -z behind camera...) ----------
// The pilot faces +z; the view out of the canopy is +z.
export function cockpit(scene) {
  const g = new THREE.Group();
  const shell = new THREE.MeshStandardMaterial({ color: 0x6a7484, roughness: 0.5, metalness: 0.35 });
  const pad = new THREE.MeshStandardMaterial({ color: 0x1b1e24, roughness: 0.9 });
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.5), pad); seat.position.set(0, 0.42, -0.02); g.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.85, 0.1), pad); back.position.set(0, 0.85, -0.3); back.rotation.x = -0.12; g.add(back);
  const rest = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.2, 0.08), pad); rest.position.set(0, 1.38, -0.37); rest.rotation.x = -0.12; g.add(rest);
  const con = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.22, 0.42), shell); con.position.set(0, 0.86, 0.68); con.rotation.x = 0.5; g.add(con);
  const screens = [];
  for (const [x, w] of [[-0.33, 0.3], [0, 0.26], [0.33, 0.3]]) { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 300; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const sc = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.58), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); sc.position.set(x, 0.99, 0.6); sc.rotation.set(0, Math.PI, 0); sc.rotateX(0.55); g.add(sc); screens.push({ cv, tex, sc }); }
  const R = rng(12), btnCols = [0xff4a3a, 0x3aff8a, 0xffc83a, 0x4ab8ff];
  for (let i = 0; i < 26; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.012, 0.025), new THREE.MeshStandardMaterial({ color: 0x222831, emissive: btnCols[i % 4], emissiveIntensity: R() < 0.6 ? 1.4 : 0.15 }));
    b.position.set(-0.48 + (i % 13) * 0.08, 0.0, -0.12 + Math.floor(i / 13) * 0.24); con.add(b); b.position.y = 0.112; }
  for (const sd of [-1, 1]) { const strip = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.01, 0.01), new THREE.MeshBasicMaterial({ color: 0x4ab8ff, toneMapped: false })); strip.position.set(0, sd * 0.1, 0.212); con.add(strip); const st2 = strip.clone(); st2.position.z = -0.212; con.add(st2); }
  const lever = new THREE.Group(); const lb = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 12), shell); lb.position.y = 0.11; lever.add(lb);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.03, 16, 12), new THREE.MeshStandardMaterial({ color: 0xd83a2a, roughness: 0.4 })); knob.position.y = 0.23; lever.add(knob);
  lever.position.set(0.3, 0.86, 0.38); g.add(lever);
  // canopy frame arcs
  for (const z of [0.95, 0.2, -0.55]) { const a = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.035, 10, 48, Math.PI), shell); a.position.set(0, 0.8, z); g.add(a); }
  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 1.6), shell); spine.position.set(0, 1.64, 0.2); g.add(spine);
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.84, 1.5, 48, 1, true, -Math.PI / 2, Math.PI), new THREE.MeshPhysicalMaterial({ color: 0x88aacc, transparent: true, opacity: 0.08, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 1.5 }));
  glass.rotation.set(Math.PI / 2, 0, 0); glass.position.set(0, 0.8, 0.2); g.add(glass);
  const floor = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.1, 1.8), shell); floor.position.set(0, 0.3, 0.2); g.add(floor);
  const under = new THREE.PointLight(0x9fc4ff, 1.2, 2.5, 1.5); under.position.set(0, 1.3, 1.3); g.add(under);
  const blueL = new THREE.PointLight(0x5aa8ff, 1.6, 2.5, 1.5); blueL.position.set(0, 1.05, 0.5); g.add(blueL);
  const alarm = new THREE.PointLight(0xff2a1a, 0, 3, 1.5); alarm.position.set(0, 1.6, 0.4); g.add(alarm);
  g.userData = { screens, lever, blueL, alarm, back, rest };
  g.userData.draw = (i, fn) => { const s = screens[i], c = s.cv.getContext('2d'); c.fillStyle = '#04121e'; c.fillRect(0, 0, 512, 300); c.strokeStyle = '#2b7bd6'; c.lineWidth = 6; c.strokeRect(8, 8, 496, 284); fn(c); s.tex.needsUpdate = true; };
  scene.add(g); return g;
}
export function scr(c, big, small, col = '#7fe0ff') { c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#5aa8d6'; c.font = '700 46px Cap'; c.fillText(small, 256, 70); c.fillStyle = col; c.font = '700 110px Cap'; c.fillText(big, 256, 180); }

// ---------- dynamic text label ----------
export function dynLabel(size = 0.22, { color = '#ffffff', subColor = '#ffd34d', pill = null, sub = false } = {}) {
  const cv = document.createElement('canvas'), ctx = cv.getContext('2d'); cv.width = 1024; cv.height = sub ? 400 : 256;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size * 4, size * cv.height / 256), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }));
  m.renderOrder = 6; let last = null;
  m.setText = (a, b = '', p = pill) => { const key = a + '|' + b + '|' + p; if (key === last) return; last = key; ctx.clearRect(0, 0, cv.width, cv.height); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    if (p) { ctx.fillStyle = p; ctx.beginPath(); ctx.roundRect(40, 20, 944, cv.height - 40, 60); ctx.fill(); }
    const draw = (s, y, px, col) => { ctx.font = `700 ${px}px Cap`; const w = ctx.measureText(s).width; if (w > 900) { px = px * 900 / w; ctx.font = `700 ${px}px Cap`; } ctx.lineWidth = px * 0.16; ctx.strokeStyle = 'rgba(0,0,0,0.85)'; ctx.strokeText(s, 512, y); ctx.fillStyle = col; ctx.fillText(s, 512, y); };
    if (sub) { draw(a, 120, 120, color); draw(b, 285, 150, subColor); } else draw(a, 128, 150, color); tex.needsUpdate = true; };
  return m;
}
// analogue clock (faces +z)
export function clock(R = 0.3, rim = 0x3a6fd8) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.04, 64).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xfaf8f2, roughness: 0.6 })));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(R, R * 0.09, 16, 64), new THREE.MeshStandardMaterial({ color: rim, roughness: 0.35, metalness: 0.3 })); g.add(ring);
  const tm = new THREE.MeshStandardMaterial({ color: 0x222222 });
  for (let i = 0; i < 12; i++) { const tk = new THREE.Mesh(new THREE.BoxGeometry(R * 0.04, R * (i % 3 ? 0.1 : 0.18), 0.01), tm); const a = i / 12 * 6.283; tk.position.set(Math.sin(a) * R * 0.8, Math.cos(a) * R * 0.8, 0.025); tk.rotation.z = -a; g.add(tk); }
  const hand = (L, w, col) => { const p = new THREE.Group(); const h = new THREE.Mesh(new THREE.BoxGeometry(w, L, 0.012), new THREE.MeshStandardMaterial({ color: col })); h.position.y = L * 0.42; p.add(h); p.position.z = 0.03; g.add(p); return p; };
  const hr = hand(R * 0.5, R * 0.07, 0x222222), mn = hand(R * 0.78, R * 0.045, 0x222222), sc = hand(R * 0.85, R * 0.02, 0xd83a2a);
  g.add(new THREE.Mesh(new THREE.SphereGeometry(R * 0.06, 12, 8), tm));
  g.userData.set = hours => { hr.rotation.z = -hours / 12 * 6.283; mn.rotation.z = -hours * 6.283; sc.rotation.z = -hours * 60 * 6.283; };
  return g;
}
// fireball / nuke
export function fireball() {
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, uniforms: { uT: { value: 0 }, uA: { value: 0 }, uHeat: { value: 1 } },
    vertexShader: `varying vec3 vN, vV, vP; void main(){ vP = position; vec4 mv = modelViewMatrix * vec4(position,1.); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uT, uA, uHeat; varying vec3 vN, vV, vP;
      float h(vec3 p){ p = fract(p*0.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
      float n(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y), mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
      float fb(vec3 p){ float a=0., s=.5; for(int i=0;i<5;i++){ a+=s*n(p); p*=2.07; s*=.5; } return a; }
      void main(){ vec3 p = normalize(vP); float f = fb(p * 3.5 + vec3(0., -uT * 1.5, uT * 0.7)); float rim = clamp(abs(dot(vN, vV)), 0., 1.);
        float k = clamp(f * 1.4 * rim + rim * 0.5 - 0.15, 0., 1.5) * uHeat;
        vec3 c = mix(vec3(0.5, 0.05, 0.0), vec3(1.0, 0.45, 0.05), smoothstep(0.2, 0.6, k)); c = mix(c, vec3(1.8, 1.5, 1.1), smoothstep(0.7, 1.1, k));
        gl_FragColor = vec4(c * k * uA * 1.6, 1.0); }` });
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), mat);
  m.userData.set = (t, a, heat = 1) => { mat.uniforms.uT.value = t; mat.uniforms.uA.value = a; mat.uniforms.uHeat.value = heat; m.visible = a > 0.01; };
  return m;
}
export function shockRing(col = 0xffd9a0) {
  const m = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 96), new THREE.MeshBasicMaterial({ color: col, transparent: true, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  m.userData.set = (r, a) => { m.scale.setScalar(Math.max(r, 1e-3)); m.material.opacity = a; m.visible = a > 0.01; }; return m;
}
// particle stream flowing along -z towards an object (used for interstellar gas)
export function stream(n = 400, { r = 0.6, len = 6, col = [0.6, 0.8, 1.6], size = 0.03, seed = 4 } = {}) {
  const R = rng(seed), pos = new Float32Array(n * 3), c = new Float32Array(n * 3), base = [];
  for (let i = 0; i < n; i++) { const a = R() * 6.283, rr = Math.sqrt(R()) * r; base.push([Math.cos(a) * rr, Math.sin(a) * rr, R(), 0.8 + R() * 0.4]); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const p = new THREE.Points(geo, new THREE.PointsMaterial({ size, map: glowTexture(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  p.frustumCulled = false;
  p.userData.update = (t, speed, amt, colFn) => { base.forEach(([x, y, ph, sp], i) => { const z = len - ((ph * len + t * speed * sp) % len); pos.set([x, y, z], i * 3); const cc = colFn ? colFn(z) : col; c.set([cc[0] * amt, cc[1] * amt, cc[2] * amt], i * 3); });
    geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; };
  return p;
}
export { V };
