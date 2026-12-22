// fx3 — engine v3 (22 Dec 2026): three r169 + N8AO ambient occlusion with MSAA, depth-aware lens blur (bokeh), two-scene
// rendering (outside world -> HDR texture -> seen through the interior), bloom, film grade, eyelids, real rigged people
// (Microsoft Rocketbox, MIT) and rigged hands (WebXR generic-hand), pose helpers, word-by-word captions.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { N8AOPass } from 'n8ao';
export const W = 1080, H = 1920, $ = (i) => document.getElementById(i);
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, u) => a + (b - a) * u;
export const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export function mul(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export function keys(K, t, f = smooth) { if (t <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (t <= K[i][0]) { const [a, p] = K[i - 1], [b, q] = K[i]; return p + (q - p) * f((t - a) / (b - a)); } return K[K.length - 1][1]; }
export function canvasTex(w, h, draw, srgb = true) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), c); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }

const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }';
const DofShader = { uniforms: { tDiffuse: { value: null }, tDepth: { value: null }, near: { value: 0.03 }, far: { value: 60 }, focus: { value: 1 }, ap: { value: 4 }, maxR: { value: 14 } }, vertexShader: VS,
  fragmentShader: `uniform sampler2D tDiffuse, tDepth; uniform float near, far, focus, ap, maxR; varying vec2 vUv;
  float Z(vec2 u){ float d = texture2D(tDepth, u).r; if (d > 0.99999) return 900.; float n = d*2.-1.; return 2.*near*far/(far+near-n*(far-near)); }
  float C(float z){ return clamp(abs(1./focus - 1./z)*ap, 0., maxR); }
  void main(){ float z0 = Z(vUv), c0 = C(z0); vec3 col = texture2D(tDiffuse, vUv).rgb; float tot = 1.; float rot = 6.2832*fract(52.9829189*fract(dot(floor(gl_FragCoord.xy), vec2(.06711056,.00583715)))); vec2 px = 1./vec2(1080.,1920.);
    for (int i = 1; i < 34; i++) { float fi = float(i), r = sqrt(fi/34.)*maxR, a = fi*2.39996 + rot; vec2 u = vUv + vec2(cos(a), sin(a))*r*px; float z = Z(u), c = C(z); if (z > z0) c = min(c, c0*2.); float m = smoothstep(r-1., r+1., c); vec3 s = min(texture2D(tDiffuse, u).rgb, vec3(14.)); col += mix(col/tot, s, m); tot += 1.; }
    gl_FragColor = vec4(col/tot, 1.); }` };
const Grade = { uniforms: { tDiffuse: { value: null }, ca: { value: 0.3 }, grain: { value: 0.012 }, time: { value: 0 }, sat: { value: 1.1 }, con: { value: 1.05 }, vig: { value: 0.22 }, lid: { value: 1 }, soft: { value: 0 }, red: { value: 0 }, warm: { value: 0 } }, vertexShader: VS,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float ca, grain, time, sat, con, vig, lid, soft, red, warm; varying vec2 vUv;
  float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)) + time)*43758.5453); }
  vec3 S(vec2 u, vec2 d){ return vec3(texture2D(tDiffuse, u + d).r, texture2D(tDiffuse, u).g, texture2D(tDiffuse, u - d).b); }
  void main(){ vec2 d = vUv - .5; float r = length(d); vec2 k = d*ca*.006*r; vec3 c;
    if (soft > .01) { c = vec3(0.); for (int i = 0; i < 20; i++) { float f = float(i), a = f*2.4; c += S(vUv + vec2(cos(a), sin(a)*.5625)*sqrt(f/20.)*soft*.022, k); } c /= 20.; } else c = S(vUv, k);
    float l = dot(c, vec3(.299,.587,.114)); c = mix(vec3(l), c, sat); c = (c - .5)*con + .5; c *= 1. - vig*smoothstep(.35,.85,r); c = mix(c, c*vec3(1.22,.74,.66), red*smoothstep(.2,.75,r)); c *= mix(vec3(1.), vec3(1.05,1.,.93), warm);
    float x = (vUv.x - .5)*2.; float open = lid*1.25; float up = .5 + open*.62*(1. - .30*x*x) - (1. - lid)*.10, lo = .5 - open*.62*(1. - .22*x*x) - (1. - lid)*.10; float e = .015 + .05*(1. - lid);
    float m = smoothstep(up, up - e, vUv.y)*smoothstep(lo, lo + e, vUv.y); m = lid > .995 ? 1. : m*smoothstep(0., .06, lid); c = mix(vec3(.022,.006,.004), c, m);
    c += (h(vUv*1000.) - .5)*grain; gl_FragColor = vec4(clamp(c, 0., 1.), 1.); }` };
const Blur = { uniforms: { tDiffuse: { value: null }, k: { value: 0 }, c: { value: new THREE.Vector2(.5, .5) } }, vertexShader: VS, fragmentShader: `uniform sampler2D tDiffuse; uniform float k; uniform vec2 c; varying vec2 vUv; void main(){ vec2 d = vUv - c; vec3 s = vec3(0.); for (int i = 0; i < 10; i++) s += min(texture2D(tDiffuse, vUv - d*k*(float(i)/9.)).rgb, vec3(12.)); gl_FragColor = vec4(s/10., 1.); }` };

export function engine(inner, cam, { pr = 1 } = {}) {
  const R = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true }); R.setPixelRatio(pr); R.setSize(W, H); $('stage').appendChild(R.domElement);
  R.toneMapping = THREE.ACESFilmicToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  const hf = { type: THREE.HalfFloatType }; const ext = new THREE.WebGLRenderTarget(W * pr, H * pr, { ...hf, samples: 4 }), ext2 = new THREE.WebGLRenderTarget(W * pr, H * pr, { ...hf, depthBuffer: false });
  const comp = new EffectComposer(R, new THREE.WebGLRenderTarget(W * pr, H * pr, hf));
  const ao = new N8AOPass(inner, cam, W * pr, H * pr); ao.beautyRenderTarget.samples = 4; Object.assign(ao.configuration, { aoRadius: 0.22, distanceFalloff: 0.35, intensity: 3.2, aoSamples: 14, denoiseSamples: 8, denoiseRadius: 8, halfRes: true, gammaCorrection: false }); comp.addPass(ao);
  const dof = new ShaderPass(DofShader); dof.uniforms.near.value = cam.near; dof.uniforms.far.value = cam.far; comp.addPass(dof);
  const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.32, 0.6, 1.0); comp.addPass(bloom); comp.addPass(new OutputPass());
  const grade = new ShaderPass(Grade); comp.addPass(grade); if (pr !== 1) { comp.setPixelRatio(pr); comp.setSize(W, H); }
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ ...Blur, uniforms: THREE.UniformsUtils.clone(Blur.uniforms), depthTest: false, toneMapped: false })), qs = new THREE.Scene(), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); q.frustumCulled = false; qs.add(q);
  function outside(scene, c, k = 0, cx = .5, cy = .5) { R.setRenderTarget(ext); R.render(scene, c); let out = ext; if (k > .001) { q.material.uniforms.tDiffuse.value = ext.texture; q.material.uniforms.k.value = k; q.material.uniforms.c.value.set(cx, cy); R.setRenderTarget(ext2); R.render(qs, qc); out = ext2; } R.setRenderTarget(null); inner.background = out.texture; }
  function draw() { dof.uniforms.tDepth.value = ao.beautyRenderTarget.depthTexture; comp.render(1 / 30); }
  return { R, comp, ao, dof: dof.uniforms, bloom, grade: grade.uniforms, outside, draw };
}
export function gradSky({ zen, mid, hor, low, sun, sunC = [1, .9, .72], r = 40000 }) { const u = { zen: { value: new THREE.Color(...zen) }, mid: { value: new THREE.Color(...mid) }, hor: { value: new THREE.Color(...hor) }, low: { value: new THREE.Color(...(low || hor)) }, sun: { value: sun.clone().normalize() }, sunC: { value: new THREE.Color(...sunC) } };
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: u, vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform vec3 zen, mid, hor, low, sun, sunC; varying vec3 p; float H(vec2 q){ return fract(sin(dot(q, vec2(127.1,311.7)))*43758.5453); } float N(vec2 q){ vec2 i = floor(q), f = fract(q); f = f*f*(3.-2.*f); return mix(mix(H(i),H(i+vec2(1,0)),f.x),mix(H(i+vec2(0,1)),H(i+vec2(1,1)),f.x),f.y); }
    void main(){ vec3 d = normalize(p); float y = d.y; vec3 c = mix(hor, mid, smoothstep(0.,.2,y)); c = mix(c, zen, smoothstep(.12,.75,y)); if (y < 0.) c = mix(hor, low, smoothstep(0.,-.12,y));
      if (y > .02) { vec2 q = d.xz/(y+.12)*vec2(1.1,2.6); float n = N(q)*.5 + N(q*2.1+3.)*.25 + N(q*4.3)*.125 + N(q*9.)*.06; c = mix(c, vec3(1.)*max(hor.r,.9), smoothstep(.48,.8,n)*.42*smoothstep(.02,.2,y)); }
      float m = max(dot(d, sun), 0.); c += sunC*(pow(m,2200.)*40. + pow(m,90.)*.7 + pow(m,8.)*.22); gl_FragColor = vec4(c, 1.); }` })); m.renderOrder = -10; m.frustumCulled = false; return m; }
export function bakeEnv(R, sky, inten = 1) { const s = new THREE.Scene(), k = sky.clone(); k.scale.setScalar(.002); s.add(k); const pm = new THREE.PMREMGenerator(R); const t = pm.fromScene(s, 0, .1, 1000).texture; pm.dispose(); return t; }

// ---------- real people: Rocketbox ----------
const PIX = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
const mg = new THREE.LoadingManager(); mg.setURLModifier((u) => (/\.(tga|jpg|tif|psd|bmp)$/i.test(u) ? PIX : u)); const fbx = new FBXLoader(mg), TL = new THREE.TextureLoader();
export async function person(file, id) { const o = await fbx.loadAsync(`assets/rb/${file}.fbx`); o.scale.setScalar(.01); const tx = async (n, srgb, ext = 'jpg') => { try { const t = await TL.loadAsync(`assets/rb/${id}_${n}.${ext}`); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; } catch (e) { return null; } };
  const B = {}, meshes = []; o.traverse((m) => { if (m.isBone && !B[m.name]) B[m.name] = m; if (m.isMesh) meshes.push(m); });
  for (const m of meshes) { const arr = []; for (const old of [].concat(m.material)) { const part = old.name.split('_').pop(); if (part === 'opacity') { const t = await tx('opacity_color', true, 'png'); arr.push(new THREE.MeshStandardMaterial({ name: part, map: t, transparent: false, alphaTest: .4, roughness: .55, side: THREE.DoubleSide })); continue; }
      const [c, n] = [await tx(part + '_color', true), await tx(part + '_normal', false)]; const hd = part === 'head'; arr.push(new THREE.MeshPhysicalMaterial({ name: part, map: c, normalMap: n, normalScale: new THREE.Vector2(.9, .9), roughness: hd ? .5 : .82, sheen: hd ? .35 : .15, sheenRoughness: .5, sheenColor: new THREE.Color(hd ? 0xff9a80 : 0xffffff), specularIntensity: hd ? .55 : .3 })); }
    m.material = Array.isArray(m.material) ? arr : arr[0]; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; }
  const mesh = meshes[0], dict = mesh.morphTargetDictionary || {}; o.updateMatrixWorld(true); const rest = new Map(); for (const k in B) rest.set(B[k], B[k].quaternion.clone());
  const P = { o, B, mesh, reset() { rest.forEach((q, b) => b.quaternion.copy(q)); o.updateMatrixWorld(true); },
    aim(b, c, dir) { b = B[b]; c = B[c]; const a = b.getWorldPosition(V()), e = c.getWorldPosition(V()); rotW(b, new THREE.Quaternion().setFromUnitVectors(e.sub(a).normalize(), dir.clone().normalize())); },
    turn(b, axis, ang) { rotW(B[b], new THREE.Quaternion().setFromAxisAngle(axis.clone().normalize(), ang)); },
    morph(n, v) { const k = Object.keys(dict).find((x) => x.endsWith(n)); if (k) mesh.morphTargetInfluences[dict[k]] = v; } }; return P; }
export function rotW(b, dq) { const p = b.parent.getWorldQuaternion(new THREE.Quaternion()), w = p.clone().multiply(b.quaternion); b.quaternion.copy(p.invert().multiply(dq.clone().multiply(w))); b.updateMatrixWorld(true); }

// ---------- first-person hands: normalised so fingers = -Z, back of hand = +Y, wrist at origin ----------
export async function hand(side, skin) { const g = (await new GLTFLoader().loadAsync(`assets/hands/${side}.glb`)).scene; const J = {}; let mesh; g.traverse((o) => { if (o.isSkinnedMesh || o.isMesh) mesh = o; J[o.name] = o; }); mesh.material = skin; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
  g.updateMatrixWorld(true); const wp = (n) => J[n].getWorldPosition(V()); const w = wp('wrist'), f = wp('middle-finger-phalanx-proximal').sub(w), ix = wp('index-finger-phalanx-proximal').sub(wp('pinky-finger-phalanx-proximal')); const L = f.length(); f.normalize(); const x = ix.multiplyScalar(side === 'right' ? -1 : 1); x.addScaledVector(f, -x.dot(f)).normalize(); const z = f.clone().negate(), y = z.clone().cross(x);
  const m = new THREE.Matrix4().makeBasis(x, y, z); const inv = new THREE.Quaternion().setFromRotationMatrix(m).invert(); const k = .098 / L; const n = new THREE.Group(); n.quaternion.copy(inv); n.scale.setScalar(k); n.position.copy(w.clone().applyQuaternion(inv).multiplyScalar(-k)); n.add(g); const root = new THREE.Group(); root.add(n);
  const F = ['index', 'middle', 'ring', 'pinky'], rest = {}; for (const a in J) if (/phalanx|metacarpal/.test(a)) rest[a] = J[a].quaternion.clone(); const s = side === 'right' ? 1 : -1;
  const cache = {}; function pose(c, spread = 0, th = .4) { const key = [c, spread, th].flat().map((v) => v.toFixed(2)).join(); const sp = root.position.clone(), sq = root.quaternion.clone(), par = root.parent; if (!cache[key]) { if (par) par.remove(root); root.position.set(0, 0, 0); root.quaternion.identity(); for (const a in rest) J[a].quaternion.copy(rest[a]); root.updateMatrixWorld(true); const X = V(1, 0, 0), cv = Array.isArray(c) ? c : [c, c, c, c];
      F.forEach((n, i) => { const q = (ax, an) => new THREE.Quaternion().setFromAxisAngle(ax, an); rotW(J[n + '-finger-phalanx-proximal'], q(V(0, 1, 0), s * (1.5 - i) * -spread)); rotW(J[n + '-finger-phalanx-proximal'], q(X, -cv[i] * 1.25)); rotW(J[n + '-finger-phalanx-intermediate'], q(X, -cv[i] * 1.5)); rotW(J[n + '-finger-phalanx-distal'], q(X, -cv[i] * .8)); });
      rotW(J['thumb-metacarpal'], new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), s * -th * .8)); rotW(J['thumb-phalanx-proximal'], new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), s * -th * .7)); rotW(J['thumb-phalanx-distal'], new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), s * -th * .8));
      cache[key] = {}; for (const a in rest) cache[key][a] = J[a].quaternion.clone(); if (par) par.add(root); } root.position.copy(sp); root.quaternion.copy(sq); for (const a in rest) J[a].quaternion.copy(cache[key][a]); }
  return { root, pose, side: s, J }; }
// ---------- captions: 2-3 words at a time, current word highlighted ----------
export function wordCaps(lines) { const out = []; for (const l of lines) { const ws = l.text.split(' '); const wt = ws.map((w) => w.length + 1.6 + (/[.,?]$/.test(w) ? 3.5 : 0)); const sum = wt.reduce((a, b) => a + b, 0); let t = l.t; const W2 = ws.map((w, i) => { const a = t; t += l.d * wt[i] / sum; return { w, a, b: t }; }); let g = []; W2.forEach((x, i) => { g.push(x); const n = W2[i + 1]; const len = g.reduce((a, y) => a + y.w.length + 1, 0); const n2 = W2[i + 2], lone = n && (!n2 || /[.,?]$/.test(n.w)) && g.length < 4 && len + n.w.length < 19; if (!n || /[.,?]$/.test(x.w) || (!lone && (g.length >= 3 || len + n.w.length > 15))) { out.push({ g, a: g[0].a, b: n ? n.a : x.b + .25 }); g = []; } }); }
  return (t) => { const c = out.find((x) => t >= x.a && t < x.b); const el = $('wc'); if (!c) { el.innerHTML = ''; return; } el.innerHTML = c.g.map((x) => (t >= x.a && t < x.b ? `<b>${x.w}</b>` : x.w)).join(' '); el.style.transform = `scale(${.9 + .1 * smooth((t - c.a) / .1)})`; }; }
