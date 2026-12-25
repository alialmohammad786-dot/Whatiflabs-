import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { SHOTS, CAPTIONS, DURATION, FADES } from './shots.js';

const W = 720, H = 1280;
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
const DPR = window.devicePixelRatio || 1;
renderer.setPixelRatio(DPR);
renderer.setSize(W, H);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true; renderer.localClippingEnabled = true; window.__R = renderer;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('stage').prepend(renderer.domElement);

// ---------- shared environment (reflections for the metal) ----------
const SKY_FRAG = `
  uniform vec3 top, mid, horizon, floorC; varying vec3 vDir;
  void main(){
    vec3 d = normalize(vDir);
    float y = d.y;
    vec3 c = y > 0.0 ? mix(mix(horizon, mid, smoothstep(0.0,0.12,y)), top, smoothstep(0.1,0.8,y))
                     : mix(horizon, floorC, smoothstep(0.0,-0.08,y));
    gl_FragColor = vec4(c,1.0);
    #include <colorspace_fragment>
  }`;
export function skyMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      top: { value: new THREE.Color(0x2b78d6) }, mid: { value: new THREE.Color(0x5b9fea) },
      horizon: { value: new THREE.Color(0x92c3f2) }, floorC: { value: new THREE.Color(0xa9cdf1) },
    },
    vertexShader: `varying vec3 vDir; void main(){ vDir = (modelMatrix*vec4(position,1.)).xyz - cameraPosition; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position.z = gl_Position.w; }`,
    fragmentShader: SKY_FRAG, side: THREE.BackSide, depthWrite: false, toneMapped: false,
  });
}
const pmrem = new THREE.PMREMGenerator(renderer);
const envScene = new THREE.Scene();
{
  const s = new THREE.Mesh(new THREE.SphereGeometry(20, 64, 32), skyMaterial());
  s.material.toneMapped = true; envScene.add(s);
  const u = s.material.uniforms;
  u.top.value.set(0x9aa6b6); u.mid.value.set(0xb7c2cf); u.horizon.value.set(0xe2e6ea); u.floorC.value.set(0x5c6066);
  const panel = (w, h, pos, inten) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(inten, inten, inten), side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(0, 0, 0); envScene.add(m);
  };
  panel(8, 4, [-6, 8, 6], 3.2);   // key softbox
  panel(4, 10, [9, 3, -2], 1.6); // rim strip
  panel(10, 3, [0, 4, -9], 1.0);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshBasicMaterial({ color: 0x7d8fa6 }));
  fl.rotation.x = -Math.PI / 2; fl.position.y = -1.2; fl.material.color.set(0x55595f); envScene.add(fl);
}
const envTex = pmrem.fromScene(envScene, 0.02).texture;

export function makeStage({ shadowSize = 3, sunDir = [-3, 6, 4], sun = 2.3 } = {}) {
  const scene = new THREE.Scene();
  scene.environment = envTex;
  scene.environmentIntensity = 1.0;
  const sky = new THREE.Mesh(new THREE.SphereGeometry(80, 48, 24), skyMaterial());
  sky.frustumCulled = false; sky.renderOrder = -10;
  scene.add(sky); scene.userData.sky = sky;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ color: 0x1a3a66, opacity: 0.32 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const hemi = new THREE.HemisphereLight(0xcfe4ff, 0x7f93ad, 0.75); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff3e6, sun);
  key.position.set(...sunDir); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  const c = key.shadow.camera; c.left = c.bottom = -shadowSize; c.right = c.top = shadowSize; c.near = 0.5; c.far = 30;
  key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.radius = 4;
  scene.add(key, key.target);
  const rim = new THREE.DirectionalLight(0xdbe9ff, 1.2); rim.position.set(4, 3, -5); scene.add(rim);
  scene.userData.key = key;
  return scene;
}

// ---------- post ----------
const rt = new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType });
const composer = new EffectComposer(renderer, rt);
composer.setPixelRatio(DPR); composer.setSize(W, H);
const dummyScene = new THREE.Scene(), dummyCam = new THREE.PerspectiveCamera();
const renderPass = new RenderPass(dummyScene, dummyCam);
const bokeh = new BokehPass(dummyScene, dummyCam, { focus: 2, aperture: 0.002, maxblur: 0.01 });
const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.25, 0.4, 1.6);
const gtao = new GTAOPass(dummyScene, dummyCam, W, H);
gtao.updateGtaoMaterial({ radius: 0.35, distanceExponent: 1.5, thickness: 1.0, scale: 1.0, samples: 12 });
gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 });
gtao.blendIntensity = 0.8;
// leave out lines, points, sprites, see-through and unlit things (labels, glows, sky) from the AO depth pass
gtao.overrideVisibility = function () { const cache = this._visibilityCache; this.scene.traverse(o => { cache.set(o, o.visible); const m = o.material;
  if (o.isPoints || o.isLine || o.isSprite || (m && (m.transparent || m.isShaderMaterial || m.isMeshBasicMaterial || m.isShadowMaterial || m.depthWrite === false))) o.visible = false; }); };
gtao.setSceneClipBox(new THREE.Box3(new THREE.Vector3(-20, -2, -20), new THREE.Vector3(20, 12, 20)));
const smaa = new SMAAPass(W * DPR, H * DPR);
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uTexel: { value: new THREE.Vector2(1 / (W * DPR), 1 / (H * DPR)) }, uTime: { value: 0 }, uVig: { value: 0.28 }, uAberr: { value: 0 }, uFlash: { value: 0 }, uHaze: { value: 0 }, uTint: { value: new THREE.Vector3(1, 1, 1) } },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 uTexel; uniform float uTime, uVig, uAberr, uFlash, uHaze; uniform vec3 uTint; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)) + uTime*7.13) * 43758.5453); }
    void main(){ vec2 uv = vUv;
      uv += vec2(sin(uv.y * 38. + uTime * 11.) + 0.5 * sin(uv.y * 91. - uTime * 17.), cos(uv.x * 29. + uTime * 9.)) * uHaze * 0.0035;
      vec2 dd = (uv - 0.5) * uAberr * 0.014;
      vec4 c = vec4(texture2D(tDiffuse, uv + dd).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv - dd).b, 1.);
      // gentle sharpen, filmic S-curve, cool shadows / warm highlights
      vec3 bl = (texture2D(tDiffuse, uv + vec2(uTexel.x, 0.)).rgb + texture2D(tDiffuse, uv - vec2(uTexel.x, 0.)).rgb + texture2D(tDiffuse, uv + vec2(0., uTexel.y)).rgb + texture2D(tDiffuse, uv - vec2(0., uTexel.y)).rgb) * 0.25;
      c.rgb = max(c.rgb + (c.rgb - bl) * 0.45, 0.0);
      vec3 cc = clamp(c.rgb, 0., 1.); c.rgb = mix(c.rgb, cc * cc * (3. - 2. * cc), 0.22);
      float lu = dot(c.rgb, vec3(0.299, 0.587, 0.114));
      c.rgb *= mix(vec3(0.97, 1.0, 1.05), vec3(1.035, 1.0, 0.965), smoothstep(0.15, 0.75, lu));
      c.rgb *= uTint; c.rgb += uFlash;
      vec2 q = vUv - 0.5; q.x *= 0.5625;
      c.rgb *= 1.0 - uVig * smoothstep(0.18, 0.62, length(q));
      c.rgb += (h(vUv*1920.0) - 0.5) * 0.014;
      gl_FragColor = c; }`,
});
composer.addPass(renderPass);
composer.addPass(new ShaderPass({ uniforms: { tDiffuse: { value: null } }, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform sampler2D tDiffuse; varying vec2 vUv; float s(float x){ return (isnan(x) || isinf(x)) ? 0. : clamp(x, 0., 60.); } void main(){ vec4 c = texture2D(tDiffuse, vUv); gl_FragColor = vec4(s(c.r), s(c.g), s(c.b), 1.); }' }));
composer.addPass(gtao);
composer.addPass(bokeh);
composer.addPass(bloom);
composer.addPass(new OutputPass());
composer.addPass(smaa);
composer.addPass(grade);

// ---------- timeline ----------
const capEl = document.getElementById('cap');
const fadeEl = document.getElementById('fade');
const hud = document.getElementById('hud');
const built = new Map();
function getShot(i) {
  if (!built.has(i)) built.set(i, SHOTS[i].build({ makeStage, W, H }));
  return built.get(i);
}

window.DURATION = DURATION;
const plateEl = document.createElement('img'); plateEl.style.cssText = `position:absolute;left:0;top:0;width:${W}px;height:${H}px;display:none`; document.getElementById('stage').insertBefore(plateEl, document.getElementById('fade')); window.plateReady = () => plateEl.style.display === 'none' ? true : plateEl.decode().then(() => true);
const mbCanvas = document.createElement('canvas');
mbCanvas.width = W * DPR; mbCanvas.height = H * DPR;
mbCanvas.style.cssText = `position:absolute;left:0;top:0;width:${W}px;height:${H}px;display:none`;
document.getElementById('stage').insertBefore(mbCanvas, document.getElementById('fade'));
const mbCtx = mbCanvas.getContext('2d');
// renderAtMB(t, fps): averages sub-frames over a 180-degree shutter on shots that set `mb` (sample count)
window.renderAtMB = (t, fps = 30) => {
  let idx = SHOTS.findIndex(s => t >= s.start && t < s.end);
  if (idx < 0) idx = SHOTS.length - 1;
  const lt0 = t - SHOTS[idx].start, win = SHOTS[idx].mbWin;
  const n = (!win || win.some(([a, b]) => lt0 >= a && lt0 < b)) ? (SHOTS[idx].mb || 1) : 1;
  if (n <= 1) { mbCanvas.style.display = 'none'; return window.renderAt(t); }
  const def = SHOTS[idx], open = 0.5 / fps;
  for (let k = 0; k < n; k++) {
    let ts = t + (k / (n - 1) - 0.5) * open;
    ts = Math.min(Math.max(ts, def.start), def.end - 1e-4);
    window.renderAt(ts);
    mbCtx.globalAlpha = 1 / (k + 1);
    mbCtx.drawImage(renderer.domElement, 0, 0);
  }
  mbCtx.globalAlpha = 1;
  window.renderAt(t, true);  // captions/fades at the true time, canvas left from last sample hidden
  mbCanvas.style.display = 'block';
  return idx;
};
window.renderAt = (t, overlayOnly = false) => {
  let idx = SHOTS.findIndex(s => t >= s.start && t < s.end);
  if (idx < 0) idx = SHOTS.length - 1;
  const def = SHOTS[idx];
  const shot = getShot(idx);
  plateEl.style.display = def.plate ? 'block' : 'none'; if (def.plate) { overlayOnly = true; const n = def.plate.n0 + Math.floor((t - def.start) * 30 + 1e-3); const u = `${def.plate.dir}/${String(n).padStart(4, '0')}.jpg`; if (!plateEl.src.endsWith(u)) plateEl.src = u; }
  const lt = t - def.start;
  const r = shot.update(lt, t) || {};
  const cam = shot.camera;
  cam.aspect = W / H; cam.updateProjectionMatrix();
  shot.scene.userData.sky.position.copy(cam.position);
  renderPass.scene = bokeh.scene = shot.scene;
  renderPass.camera = bokeh.camera = cam;
  const ao = r.ao ?? shot.scene.userData.ao ?? 0.8; gtao.enabled = ao > 0; if (ao > 0) { gtao.scene = shot.scene; gtao.camera = cam; gtao.blendIntensity = ao; if (gtao.gtaoMaterial) { gtao.gtaoMaterial.uniforms.cameraNear.value = cam.near; gtao.gtaoMaterial.uniforms.cameraFar.value = cam.far; gtao.gtaoMaterial.uniforms.cameraProjectionMatrix.value.copy(cam.projectionMatrix); gtao.gtaoMaterial.uniforms.cameraProjectionMatrixInverse.value.copy(cam.projectionMatrixInverse); gtao.gtaoMaterial.uniforms.cameraWorldMatrix && gtao.gtaoMaterial.uniforms.cameraWorldMatrix.value.copy(cam.matrixWorld); } }
  const dof = r.dof || { focus: 3, aperture: 0, maxblur: 0 };
  bokeh.enabled = dof.aperture > 0;
  bokeh.uniforms.focus.value = dof.focus;
  bokeh.uniforms.aperture.value = dof.aperture;
  bokeh.uniforms.maxblur.value = dof.maxblur ?? 0.012;
  bokeh.uniforms.nearClip.value = cam.near; bokeh.uniforms.farClip.value = cam.far;
  bloom.strength = (r.bloom ?? 0.35) * 0.6;
  renderer.toneMappingExposure = r.exposure ?? 1.0;
  grade.uniforms.uTime.value = t; grade.uniforms.uAberr.value = r.aberr ?? 0; grade.uniforms.uFlash.value = r.flash ?? 0; grade.uniforms.uHaze.value = r.haze ?? 0; grade.uniforms.uTint.value.set(...(r.tint || [1, 1, 1]));
  if (!overlayOnly) composer.render();
  // captions + fades
  const c = CAPTIONS.filter(c => t >= c[0]).pop();
  const on = c && (c[2] == null || t < c[2]);
  const html = on ? c[1].replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\*([^*]+)\*/g, '<span style="color:#ffd23f">$1</span>') : '';
  if (capEl.innerHTML !== html) capEl.innerHTML = html;
  const age = on ? t - c[0] : 1; capEl.style.transform = `scale(${(1 + 0.16 * Math.exp(-age * 16) * Math.cos(age * 22)).toFixed(4)})`;
  let f = 0;
  for (const [a, b, c2, d] of FADES) if (t >= a && t < d) f = Math.max(f, t < b ? (t - a) / (b - a) : t < c2 ? 1 : (d - t) / (d - c2));
  fadeEl.style.opacity = f;
  hud.textContent = `t=${t.toFixed(2)} shot ${idx}`;
  return idx;
};

// interactive preview: ?t=12.3 for a still, otherwise realtime playback
const qs = new URLSearchParams(location.search);
window.ready = Promise.all([document.fonts.load('700 40px Cap'), document.fonts.ready]).then(() => true);
if (qs.has('t')) window.ready.then(() => window.renderAt(parseFloat(qs.get('t'))));
else if (!qs.has('render')) {
  const audio = new Audio('./audio.m4a');
  let t0 = null;
  document.body.addEventListener('click', () => { audio.currentTime = 0; audio.play(); t0 = performance.now(); });
  const loop = () => { const t = t0 ? ((performance.now() - t0) / 1000) % DURATION : 0; window.renderAt(t); requestAnimationFrame(loop); };
  window.ready.then(loop);
}
