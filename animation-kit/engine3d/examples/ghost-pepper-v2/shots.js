// "What if you ate a ghost pepper?" — v2: slower voice, bigger VFX.
import * as THREE from 'three';
import { glowSprite, sparks } from './props.js';
import { rng, glowTexture } from './textures.js';
import { kf, lerp, smooth, easeOut, easeIn, easeInOut, range, clamp, V, cam, place, shake, ikArm } from './anim.js';
import { wpos, STAND, person, headCam, label, popIn, NOISE, noShadowFloor, skyCols, ghostPepper, jalapeno, glass, kitchen, bowlOfPeppers,
  thermometer, tongueField, capsaicinMol, makeBrain, nervePulses, caseinBlob, HINT, handTo } from './lib7.js';

export const CAPTIONS = [
  [0.00, 'What if you'],
  [0.56, 'ate'],
  [1.04, 'a *ghost pepper?*'],
  [2.80, 'This little thing'],
  [3.60, 'is over one'],
  [4.40, '*million* Scoville units'],
  [6.24, 'That\'s more than'],
  [7.01, 'a *hundred times*'],
  [7.76, '*hotter*'],
  [8.40, 'than a jalapeño!'],
  [10.32, 'Within seconds'],
  [11.60, 'your mouth feels'],
  [12.48, 'like it\'s on'],
  [13.20, '*FIRE!*'],
  [14.16, 'But here\'s the'],
  [14.80, '*crazy* part'],
  [16.16, 'Nothing is actually'],
  [17.12, '*burning*'],
  [18.24, 'A chemical called'],
  [19.12, '*capsaicin*'],
  [20.24, 'latches onto your'],
  [21.04, '*heat sensors*'],
  [22.16, 'and tricks your'],
  [22.96, '*brain* into thinking'],
  [24.00, 'you\'re being *scalded!*'],
  [25.76, 'So you *sweat*'],
  [26.96, 'Your *eyes water*'],
  [28.24, 'And your nose'],
  [28.88, 'starts *running*'],
  [30.16, '*Water* won\'t help'],
  [31.52, 'Capsaicin is *oily*'],
  [33.28, 'so water just'],
  [34.08, 'slides right over it'],
  [35.92, 'But *milk* works!'],
  [37.28, 'A protein in it'],
  [38.24, 'called *casein*'],
  [39.20, 'pulls the capsaicin off'],
  [40.72, 'like *soap*'],
  [41.84, 'Then your brain'],
  [42.72, 'floods you with'],
  [43.52, 'its own natural'],
  [44.32, '*painkillers*'],
  [45.60, 'and you feel...'],
  [46.80, '*weirdly good*'],
  [48.56, 'Which is why'],
  [49.28, 'some people'],
  [50.16, 'go back for'],
  [50.88, '*another one*', 51.9],
];
export const DURATION = 52.3;
export const FADES = [[14.0, 14.14, 14.2, 14.36], [52.0, 52.28, 52.3, 52.5]];

// ---------------- VFX ----------------
function fireBillboard(w = 0.3, h = 0.5, normal = false) {
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: true, blending: normal ? THREE.NormalBlending : THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 }, uAmt: { value: 0 }, uNorm: { value: normal ? 1 : 0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform float uTime, uAmt, uNorm; varying vec2 vUv; ${NOISE}
      void main(){ float y = vUv.y, nx = (vUv.x - 0.5) * 2.0;
        float n = fbm(vec2(nx * 4.5, y * 4.0 - uTime * 4.2)) * 0.65 + fbm(vec2(nx * 9.0 + 3.1, y * 8.0 - uTime * 6.5)) * 0.35;
        float wdt = 0.62 * (1.0 - 0.7 * y) + 0.04;
        float base = (1.0 - y) * exp(-pow((nx + (n - 0.5) * 0.5 * y) / wdt, 2.0) * 2.2);
        float f = clamp(base * 1.9 - (1.0 - n) * 1.25, 0., 1.) * smoothstep(0.0, 0.05, y);
        if (f < 0.015) discard;
        f = smoothstep(0.0, 0.65, f);
        vec3 col = mix(vec3(0.7, 0.06, 0.0), vec3(1.0, 0.45, 0.05), smoothstep(0.1, 0.5, f));
        col = mix(col, vec3(1.0, 0.85, 0.4), smoothstep(0.55, 0.9, f));
        gl_FragColor = uNorm > 0.5 ? vec4(col * (0.85 + 0.35 * f), clamp(f * 1.3 * uAmt, 0., 1.)) : vec4(col * f * 0.95 * uAmt, 1.); }` });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.geometry.translate(0, h / 2, 0); m.renderOrder = 4;
  m.userData.set = (t, a) => { mat.uniforms.uTime.value = t; mat.uniforms.uAmt.value = a; m.visible = a > 0.01; };
  return m;
}
let _puff;
function puffTex() { if (_puff) return _puff; const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d'), R = rng(2);
  for (let i = 0; i < 26; i++) { const x = 64 + (R() - 0.5) * 50, y = 64 + (R() - 0.5) * 50, r = 14 + R() * 30, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(255,255,255,0.25)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); }
  _puff = new THREE.CanvasTexture(cv); return _puff; }
// steam jets out of both ears (cartoon), driven per frame from the head
function earSteam(n = 40) {
  const g = new THREE.Group(), R = rng(5), list = [];
  for (let i = 0; i < n; i++) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex(), color: 0xf4f6f8, transparent: true, depthWrite: false, opacity: 0 }));
    g.add(m); list.push({ m, side: i % 2 ? 1 : -1, ph: R(), sp: 0.9 + R() * 0.6, jit: (R() - 0.5) * 0.4, rot: R() * 6 }); }
  g.userData.update = (t, amt, man) => {
    man.root.updateMatrixWorld(true); const q = man.j.head.getWorldQuaternion(new THREE.Quaternion());
    list.forEach(o => { const k = ((t * o.sp + o.ph) % 1), s = o.side;
      const ear = wpos(man.j.head, [s * 0.1, 0.11, -0.01]); const out = V(s, 0.45 + o.jit, o.jit * 0.5).applyQuaternion(q).normalize();
      o.m.position.copy(ear).addScaledVector(out, k * 0.22 * (0.6 + amt * 0.6));
      o.m.scale.setScalar((0.02 + k * 0.1) * (0.5 + amt)); o.m.material.opacity = amt * Math.sin(k * Math.PI) * 0.75; o.m.material.rotation = o.rot + k; });
  };
  return g;
}
function juiceBurst(seed = 3) {
  const g = new THREE.Group();
  const drops = sparks(90, { speed: 1.0, spread: 1.4, gravity: -3.2, life: 0.8, size: 0.028, color: [1, 0.18, 0.05], dir: V(0, 0.5, 1), seed }); g.add(drops);
  const mist = sparks(60, { speed: 0.6, spread: 1.8, gravity: -1.0, life: 0.6, size: 0.05, color: [1, 0.5, 0.2], dir: V(0, 0.3, 1), seed: seed + 1 }); g.add(mist);
  const R = rng(seed), seeds = [], sm = new THREE.MeshStandardMaterial({ color: 0xf2e2a0, roughness: 0.5 });
  for (let i = 0; i < 10; i++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.0012, 10), sm); s.userData.v = V((R() - 0.5) * 0.8, 0.3 + R() * 0.6, 0.4 + R() * 0.6); s.userData.w = R() * 20; g.add(s); seeds.push(s); }
  g.userData.update = q => { drops.update(q); mist.update(q); seeds.forEach(s => { s.visible = q > 0 && q < 1.0; const v = s.userData.v; s.position.set(v.x * q, v.y * q - 1.6 * q * q, v.z * q); s.rotation.set(q * s.userData.w, q * 9, 0); }); };
  g.userData.update(-1); return g;
}
// slow drifting specks (dust / bokeh) for the macro shots
function motes(n = 160, box = [6, 2.5, 5], col = 0xffd8e0, seed = 6) {
  const R = rng(seed), pos = new Float32Array(n * 3), base = []; for (let i = 0; i < n; i++) base.push([(R() - 0.5) * box[0], 0.2 + R() * box[1], (R() - 0.5) * box[2], R() * 6, 0.05 + R() * 0.1]);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const p = new THREE.Points(geo, new THREE.PointsMaterial({ color: col, size: 0.03, map: glowTexture(), transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending }));
  p.frustumCulled = false;
  p.userData.update = t => { base.forEach(([x, y, z, ph, sp], i) => { pos.set([x + Math.sin(t * sp * 3 + ph) * 0.15, y + Math.sin(t * sp * 2 + ph * 2) * 0.1, z + Math.cos(t * sp * 2.5 + ph) * 0.15], i * 3); }); geo.attributes.position.needsUpdate = true; };
  return p;
}
function sparkleRing(n = 14, col = 0xfff0a0) { const g = new THREE.Group(), list = []; for (let i = 0; i < n; i++) { const s = glowSprite(col, 0.03); g.add(s); list.push(s); }
  g.userData.update = (t, amt, c, r = 0.2) => list.forEach((s, i) => { const a = i / n * 6.28 + t * 0.8, k = (t * 0.7 + i * 0.37) % 1; s.position.set(c.x + Math.cos(a) * r, c.y + 0.12 + Math.sin(a * 2) * 0.05 + k * 0.08, c.z + Math.sin(a) * r * 0.6); s.scale.setScalar((0.02 + 0.03 * Math.sin(k * Math.PI)) * amt); s.material.opacity = amt * Math.sin(k * Math.PI); }); return g; }
const hit = (t, at, d = 6) => t >= at ? Math.exp(-(t - at) * d) : 0;

export const SHOTS = [];
const S = (start, end, build, extra = {}) => SHOTS.push({ start, end, build, ...extra });

// ===== 1. hook (0-2.75): he eyes the pepper, smirks, bites — juice bursts =====
S(0, 2.75, ({ makeStage }) => {
  const scene = kitchen(makeStage), man = person(); scene.add(man.root);
  const pep = ghostPepper(1.5); man.j.rWr.add(pep); pep.position.set(0.0, -0.1, 0.03); pep.rotation.set(-1.9, 0, 0.25);
  const juice = juiceBurst(4); scene.add(juice);
  const c = cam(30), TB = 2.28;
  return { scene, camera: c, update(t, T) {
    const toMouth = kf(t, [[1.55, 0], [2.15, 1], [2.45, 1], [2.75, 0.5]]);
    const lookAt = kf(t, [[0, 0], [0.4, 1], [1.3, 1], [1.6, 0]]);
    man.setPose({ ...STAND, neck: [0.06 - 0.12 * toMouth, 0.12 * lookAt, 0], head: [0.04, 0.05 * lookAt, 0.06 * lookAt] });
    handTo(man, V(lerp(-0.02, -0.04, toMouth), lerp(-0.06, 0.02, toMouth) + 0.04 * Math.sin(t * 3) * (1 - toMouth), lerp(0.3, 0.11, toMouth)));
    const bitten = t > TB;
    man.face({ t: T, look: t < 1.4 ? [-0.25, -0.35] : [0.05, 0.05], brow: t < 1.0 ? 0.9 : t < 1.6 ? 0.4 : 0.2, smile: t > 0.6 && t < 1.7 ? 0.7 : 0, lids: t > 1.2 && t < 1.7 ? 0.8 : 1,
      open: t > 1.95 && t < TB ? 0.85 : bitten ? 0.08 + 0.12 * Math.abs(Math.sin(T * 12)) : 0, blink: Math.max(0, 1 - Math.abs(t - 0.25) * 14) });
    if (bitten) { pep.scale.setScalar(1.5 * 0.72); pep.position.y = -0.072; }
    man.root.updateMatrixWorld(true); juice.position.copy(wpos(man.j.head, [0.0, 0.035, 0.11])); juice.userData.update(t - TB);
    const h = hit(t, TB, 7);
    headCam(c, man, { dist: lerp(1.0, 0.66, easeOut(t / 2.75)) - 0.08 * h, dx: 0.14, dy: 0.02, ty: 0.03, t: T, amp: 0.8 + 6 * h });
    return { bloom: 0.35 + 0.6 * h, flash: 0.18 * h, aberr: 2.5 * h, dof: { focus: lerp(1.0, 0.66, easeOut(t / 2.75)), aperture: 0.0016, maxblur: 0.008 } };
  } };
});

// ===== 2. over one million Scoville units (2.75-6.2) =====
S(2.75, 6.2, ({ makeStage }) => {
  const scene = makeStage({ sun: 1.4 }); noShadowFloor(scene); skyCols(scene, 0x0d0404, 0x260806, 0x3c0f08);
  const pep = ghostPepper(9); pep.position.set(0, 1.25, 0); pep.rotation.set(0.2, 0, 0.35); scene.add(pep);
  const fire = fireBillboard(1.6, 2.6); fire.position.set(0, 0.3, -0.9); scene.add(fire);
  const glow = glowSprite(0xff3a12, 2.4); glow.position.set(0.05, 0.95, -0.3); glow.material.opacity = 0.45; scene.add(glow);
  const counter = label('0', { size: 0.19, color: '#ffffff' }); counter.position.set(0, 0.18, 0.5); scene.add(counter);
  const unit = label('SCOVILLE HEAT UNITS', { size: 0.1, color: '#ffb347' }); unit.position.set(0, -0.12, 0.5); scene.add(unit);
  const embers = sparks(160, { speed: 0.6, spread: 1.8, gravity: 0.6, life: 2.4, size: 0.04, color: [1, 0.4, 0.1], dir: V(0, 1, 0), seed: 5 }); embers.position.set(0, 0.5, 0); scene.add(embers);
  const c = cam(38); let last = -1; const TM = 1.85;
  return { scene, camera: c, update(t, T) {
    pep.rotation.y = T * 0.6;
    fire.userData.set(T, 0.7 * smooth(range(t, 0.3, 1.2)) * (1 + 0.5 * hit(t, TM, 3)));
    const n = Math.round(1000000 * easeOut(range(t, 0.25, TM)) ** 1.6 / 1000) * 1000;
    if (n !== last) { last = n; const cv = counter.userData.cv, ctx = cv.getContext('2d'); ctx.clearRect(0, 0, 1024, 256); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
      ctx.font = '700 170px Cap'; ctx.lineWidth = 26; ctx.strokeStyle = 'rgba(0,0,0,0.85)'; const s = (n >= 1000000 ? '1,000,000+' : n.toLocaleString('en-GB')); ctx.strokeText(s, 512, 128); ctx.fillStyle = n >= 1000000 ? '#ffd23f' : '#ffffff'; ctx.fillText(s, 512, 128); counter.userData.tex.needsUpdate = true; }
    const h = hit(t, TM, 5); counter.scale.setScalar(1 + 0.25 * h);
    embers.update(t);
    const k = easeInOut(t / 3.45), s = shake(T, 1 + 6 * h);
    place(c, [s[0], lerp(1.0, 0.85, k) + s[1], lerp(3.3, 2.7, k) + s[2]], [0, 0.82, 0]);
    return { bloom: 0.7 + 0.5 * h, flash: 0.12 * h, aberr: 2 * h, haze: 0.5 };
  } };
});

// ===== 3. a hundred times hotter... than a jalapeño (6.2-10.3) =====
S(6.2, 10.3, ({ makeStage }) => {
  const scene = makeStage({ shadowSize: 2, sunDir: [-2, 6, 4], sun: 2.4 }); noShadowFloor(scene); skyCols(scene, 0x101418, 0x1a2028, 0x262e38, 0x101418);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.MeshStandardMaterial({ color: 0x1c2026, roughness: 0.3, metalness: 0.3 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const barM = c1 => new THREE.MeshPhysicalMaterial({ color: c1, roughness: 0.3, clearcoat: 0.6, emissive: c1, emissiveIntensity: 0.25 });
  const jb = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1, 0.3), barM(0x3f9a3a)); jb.position.x = -0.38; scene.add(jb);
  const gb = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1, 0.3), barM(0xd0201a)); gb.position.x = 0.38; scene.add(gb);
  [jb, gb].forEach(b => { b.castShadow = true; b.receiveShadow = true; });
  const jp = jalapeno(4); scene.add(jp); const gp = ghostPepper(4); scene.add(gp);
  const fire = fireBillboard(0.4, 0.7); scene.add(fire);
  const jl = label('JALAPEÑO', { size: 0.13, sub: '8,000', subColor: '#8ef08a' }); scene.add(jl);
  const gl = label('GHOST PEPPER', { size: 0.13, sub: '1,000,000+', subColor: '#ff6a4a' }); scene.add(gl);
  const x = label('×125', { size: 0.3, color: '#ffd23f' }); scene.add(x);
  const H_J = 0.12, H_G = 6.2, c = cam(36);
  return { scene, camera: c, update(t, T) {
    const gj = easeOut(range(t, 0.05, 0.4)), gg = easeInOut(range(t, 0.25, 2.0));
    jb.scale.y = Math.max(0.001, H_J * gj); jb.position.y = jb.scale.y / 2; gb.scale.y = Math.max(0.001, 0.12 + (H_G - 0.12) * gg); gb.position.y = gb.scale.y / 2;
    jp.position.set(-0.38, jb.scale.y + 0.33, 0); jp.rotation.set(0.3, T * 0.8, 0.5);
    gp.position.set(0.38, gb.scale.y + 0.36, 0); gp.rotation.set(0.3, T * 0.8, 0.5);
    fire.position.set(0.38, gb.scale.y, 0.18); fire.userData.set(T, smooth(range(t, 1.6, 2.1)));
    jl.position.set(-0.38, jb.scale.y + 0.66, 0.1); gl.position.set(0.3, gb.scale.y + 0.7, 0.1);
    popIn(gl, range(t, 1.8, 2.05)); popIn(jl, range(t, 2.55, 2.8));
    const up = easeInOut(range(t, 0.25, 2.0)), down = easeInOut(range(t, 2.15, 2.6));
    const camY = lerp(lerp(0.42, H_G + 0.2, up), 0.42, down);
    x.position.set(-0.2, H_G + 0.15, 0.4); popIn(x, range(t, 1.9, 2.15));
    const h = hit(t, 2.6, 6), s = shake(T, 1 + 5 * h);
    place(c, [0.08 + s[0], camY + 0.25 + s[1], 3.9 + s[2]], [0.05, camY + 0.05, 0]);
    [jl, gl, x].forEach(m => m.quaternion.copy(c.quaternion)); fire.quaternion.copy(c.quaternion);
    return { bloom: 0.6, aberr: 1.5 * h + 1.2 * (down > 0 && down < 1 ? 1 : 0) };
  } };
}, { mb: 3, mbWin: [[2.15, 2.6]] });

// ===== 4. within seconds your mouth feels like it's on FIRE (10.3-14.15) =====
S(10.3, 14.15, ({ makeStage }) => {
  const scene = kitchen(makeStage), man = person(); scene.add(man.root);
  const fire = fireBillboard(0.42, 0.62); scene.add(fire);
  const steam = earSteam(44); scene.add(steam);
  const c = cam(30), TF = 2.9;
  return { scene, camera: c, update(t, T) {
    const burn = smooth(range(t, 1.35, 2.1)), boom = hit(t, TF, 4), onFire = smooth(range(t, 2.2, 2.9));
    const jump = t > TF ? Math.max(0, Math.sin((t - TF) * 7)) * Math.exp(-(t - TF) * 2.5) * 0.06 : 0;
    man.root.position.y = jump;
    man.setPose({ ...STAND, neck: [0.04 - 0.14 * burn, 0, Math.sin(T * 9) * 0.04 * onFire], head: [-0.12 * onFire, Math.sin(T * 6) * 0.06 * onFire, 0], lSh: [-1.0 * burn, 0, 0.2], lEl: [-1.8 * burn - 0.25, 0, 0] });
    if (burn > 0.01) handTo(man, V(0.17 + Math.sin(T * 18) * 0.05 * burn, -0.12, 0.2), 'l');
    const chew = burn < 0.3 ? 0.12 + 0.14 * Math.abs(Math.sin(T * 9)) : 0;
    man.face({ t: T, red: burn, open: chew + burn * (0.6 + 0.35 * Math.abs(Math.sin(T * 6))), brow: burn < 0.3 ? 0.2 : lerp(0.2, 1.25, burn), lids: lerp(1, 1.5, burn), smile: burn < 0.3 ? 0.4 : 0,
      look: burn < 0.3 ? [0.1, 0] : [0, 0.1], sweat: onFire * 0.7, tongue: onFire });
    man.root.updateMatrixWorld(true); fire.position.copy(wpos(man.j.head, [0, 0.16, -0.06])); fire.quaternion.copy(c.quaternion);
    fire.userData.set(T, onFire * (1.1 + 0.6 * boom)); fire.scale.set(1.0 + 0.3 * boom, 1.0 + 0.5 * boom, 1);
    steam.userData.update(T, smooth(range(t, 1.8, 2.5)) * (1 + 0.5 * boom), man);
    const pull = easeOut(range(t, 2.75, 3.1)), camD = lerp(lerp(0.9, 0.62, easeInOut(t / 2.75)), 1.05, pull);
    headCam(c, man, { dist: camD, dx: 0.06, dy: 0.02 * pull, ty: lerp(0.06, 0.13, pull), t: T, amp: 1 + 3 * onFire + 8 * boom });
    return { bloom: 0.4 + 0.25 * onFire, haze: 1.2 * onFire, flash: 0.1 * boom, aberr: 3 * boom + 0.4 * onFire, tint: [1, 1 - 0.06 * onFire, 1 - 0.12 * onFire], dof: { focus: camD, aperture: 0.0018, maxblur: 0.008 } };
  } };
});

// ===== 5. but here's the crazy part — nothing is actually burning (14.15-18.2) =====
S(14.15, 18.2, ({ makeStage }) => {
  const scene = kitchen(makeStage), man = person(); scene.add(man.root);
  const th = thermometer(); scene.add(th);
  const read = label('37°C', { size: 0.022, sub: 'NORMAL', subColor: '#5dff8a', pill: 'rgba(0,0,0,0.55)' }); scene.add(read);
  const steam = earSteam(20); scene.add(steam);
  const c = cam(30), TT = 1.75;
  return { scene, camera: c, update(t, T) {
    const inT = smooth(range(t, TT, TT + 0.35));
    man.setPose({ ...STAND, neck: [-0.05, 0, 0], head: [-0.06, 0.05 * Math.sin(T), 0] });
    man.face({ t: T, red: 0.85, open: t < TT ? 0.55 : 0.45, brow: t < TT ? 1.1 : 0.9, lids: t < TT ? 1.3 : 1.2, look: t < TT ? [0.5 * Math.sin(T * 2), 0] : [-0.25, -0.55], sweat: 0.6 });
    steam.userData.update(T, 0.5, man);
    man.root.updateMatrixWorld(true); const m = wpos(man.j.head, [0.0, 0.035, 0.08]);
    th.visible = inT > 0.01; th.position.copy(m).add(V(0.2 * (1 - inT), 0.15 * (1 - inT), 0)); th.rotation.set(1.15, 0, 0.35); th.userData.level(lerp(0.1, 0.38, smooth(range(t, TT + 0.3, TT + 1.0))));
    read.position.copy(m).add(V(0.115, 0.0, 0.12)); popIn(read, range(t, TT + 0.9, TT + 1.15)); read.quaternion.copy(c.quaternion);
    headCam(c, man, { dist: lerp(0.8, 0.66, easeInOut(t / 4)), dx: lerp(0.0, 0.18, easeInOut(t / 4)), dy: -0.04, ty: 0.05, tx: 0.03, t: T });
    return { bloom: 0.35, dof: { focus: 0.7, aperture: 0.0016, maxblur: 0.008 }, tint: [1, 1, 1] };
  } };
});

// ===== 6. capsaicin latches onto your heat sensors (18.2-22.2) =====
S(18.2, 22.2, ({ makeStage }) => {
  const F = tongueField(makeStage), R = rng(8), mols = F.recs.map(() => capsaicinMol(R)); mols.forEach(m => F.scene.add(m));
  const free = Array.from({ length: 10 }, () => capsaicinMol(R)); free.forEach(m => F.scene.add(m));
  const dust = motes(180); F.scene.add(dust);
  const lc = label('CAPSAICIN', { size: 0.13, color: '#ffb347', pill: 'rgba(0,0,0,0.5)' }); F.scene.add(lc);
  const lr = label('HEAT SENSOR', { size: 0.13, color: '#9fd0ff', pill: 'rgba(0,0,0,0.5)' }); F.scene.add(lr);
  const c = cam(38);
  return { scene: F.scene, camera: c, update(t, T) {
    let hits = 0;
    F.recs.forEach((r, i) => { const m = mols[i], d = 2.2 + i * 0.3, k = easeInOut(range(t, d - 0.6, d + 0.3));
      const from = V(r.x + 1.6 * Math.sin(i * 2.1), 1.7 + i * 0.12, r.z + 1.2 * Math.cos(i * 1.3));
      m.position.copy(from).lerp(V(r.x, 0.3, r.z), k); m.scale.setScalar(1.5); m.rotation.set(T * (1 - k) + m.userData.spin, T * 0.7 * (1 - k) + i, Math.PI / 2 * k);
      F.setHeat(r, smooth(range(t, d + 0.25, d + 0.5)) * (0.85 + 0.15 * Math.sin(T * 12 + i))); hits += hit(t, d + 0.3, 8); });
    free.forEach((m, i) => { m.position.set(Math.sin(i * 2.7 + T * 0.4) * 2.2, 1.0 + 0.5 * Math.sin(i + T * 0.6), Math.cos(i * 1.9 + T * 0.3) * 1.4 - 0.5); m.rotation.set(T + i, T * 0.8, i); });
    dust.userData.update(T);
    lc.position.copy(mols[1].position).add(V(0.0, 0.34, 0)); popIn(lc, range(t, 0.9, 1.15) * (t < 2.3 ? 1 : 0));
    lr.position.set(0.0, 0.66, -0.7); popIn(lr, range(t, 2.85, 3.1));
    const k = easeInOut(t / 4), s = shake(T, 1 + 2 * hits);
    place(c, [lerp(-0.5, 0.3, k) + s[0], lerp(1.5, 0.95, k) + s[1], lerp(2.1, 1.55, k) + s[2]], [0, 0.25, -0.2]);
    [lc, lr].forEach(m => m.quaternion.copy(c.quaternion));
    return { bloom: 0.9, aberr: 0.8 * hits, dof: { focus: lerp(2.4, 1.8, k), aperture: 0.0008, maxblur: 0.007 } };
  } };
});

// ===== 7. ...tricks your brain into thinking you're being scalded (22.2-25.75) =====
S(22.2, 25.75, ({ makeStage }) => {
  const scene = makeStage({ sun: 1.6, sunDir: [-2, 4, 5] }); noShadowFloor(scene); skyCols(scene, 0x07040c, 0x120a1c, 0x1c1028, 0x07040c);
  const brain = makeBrain(); brain.position.set(0, 2.1, 0); brain.scale.setScalar(0.62); scene.add(brain);
  const curve = new THREE.CatmullRomCurve3([V(0.9, -0.6, 0.6), V(0.6, 0.3, 0.6), V(0.2, 1.0, 0.4), V(0.05, 1.6, 0.1)]);
  const nerve = new THREE.Mesh(new THREE.TubeGeometry(curve, 64, 0.03, 10), new THREE.MeshPhysicalMaterial({ color: 0xf2d6a0, roughness: 0.4, clearcoat: 0.6, emissive: 0x000000 })); scene.add(nerve);
  const pulses = nervePulses(curve, 9, 0xff5a2a); scene.add(pulses);
  const alarm = label('HOT!', { size: 0.26, color: '#ff3b30', pill: 'rgba(255,255,255,0.92)' }); alarm.position.set(0, 2.66, 0.55); scene.add(alarm);
  const red = new THREE.PointLight(0xff2a10, 0, 6, 2); red.position.set(0, 2.3, 1.2); scene.add(red);
  const sp = sparks(120, { speed: 1.6, spread: 2, gravity: -1, life: 0.9, size: 0.05, color: [1, 0.3, 0.1], dir: V(0, 0.3, 1), seed: 9 }); sp.position.set(0, 2.1, 0.3); scene.add(sp);
  const c = cam(36), TH = 1.8;
  return { scene, camera: c, update(t, T) {
    pulses.userData.update(T * 1.8, 1); nerve.material.emissive.setRGB(0.35 * (0.5 + 0.5 * Math.sin(T * 14)), 0.08, 0);
    const on = smooth(range(t, TH - 0.1, TH + 0.15)), fl = on * (0.6 + 0.4 * Math.abs(Math.sin(T * 10))), h = hit(t, TH, 4);
    brain.userData.mat.emissive.setRGB(0.55 * fl, 0.06 * fl, 0.02 * fl); red.intensity = 6 * fl;
    brain.rotation.y = -0.4 + t * 0.15; brain.position.x = Math.sin(T * 40) * 0.012 * on; brain.scale.setScalar(0.62 * (1 + 0.06 * h));
    sp.update(t - TH);
    popIn(alarm, range(t, TH, TH + 0.25)); alarm.rotation.z = Math.sin(T * 18) * 0.06 * on;
    const k = easeInOut(t / 3.55), s = shake(T, 1 + 3 * on + 8 * h);
    place(c, [0.05 + s[0], lerp(1.85, 2.1, k) + s[1], lerp(4.4, 3.6, k) + s[2]], [0.05, lerp(1.9, 2.15, k), 0]);
    alarm.quaternion.copy(c.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, alarm.rotation.z)));
    return { bloom: 0.8 + 0.6 * on, flash: 0.2 * h, aberr: 3 * h + 0.5 * on, tint: [1, 1 - 0.15 * fl, 1 - 0.2 * fl] };
  } };
});

// ===== 8. so you sweat. your eyes water. and your nose starts running (25.75-30.1) =====
S(25.75, 30.1, ({ makeStage }) => {
  const scene = kitchen(makeStage), man = person(); scene.add(man.root);
  const c = cam(30), B = [0.15, 1.25, 2.55];
  return { scene, camera: c, update(t, T) {
    const fan = Math.sin(T * 18);
    man.setPose({ ...STAND, neck: [0.02, Math.sin(T * 3) * 0.05, 0], head: [0, 0, Math.sin(T * 2.3) * 0.04], lSh: [-0.9, 0, 0.3], lEl: [-1.9, 0, 0] });
    handTo(man, V(0.13 + fan * 0.035, -0.06, 0.18), 'l');
    man.face({ t: T * 2.2, red: 1, open: 0.45 + 0.25 * Math.abs(Math.sin(T * 7)), squint: t > B[1] ? 0.9 : 0.4, furrow: 0.9, brow: 0.4, lids: t > B[1] ? 0.7 : 0.95,
      sweat: smooth(range(t, B[0], B[0] + 0.5)), tears: smooth(range(t, B[1], B[1] + 0.5)), nose: smooth(range(t, B[2], B[2] + 0.5)), look: [0, 0.1] });
    const step = B.reduce((s, b) => s + (t > b ? 1 : 0), 0), pun = B.reduce((s, b) => s + hit(t, b, 9), 0);
    const tgt = [[0, 0.06], [0, 0.06], [0.0, 0.1], [0.0, 0.03]][step];
    headCam(c, man, { dist: [0.66, 0.6, 0.48, 0.44][step] - 0.03 * pun, dx: [-0.08, -0.08, 0.06, 0.02][step], dy: 0.0, ty: tgt[1], t: T, amp: 1.5 + 4 * pun });
    return { bloom: 0.4, aberr: 1.5 * pun, dof: { focus: 0.52, aperture: 0.002, maxblur: 0.009 } };
  } };
});

// ===== 9a. water won't help — he chugs it (30.1-31.55) =====
S(30.1, 31.55, ({ makeStage }) => {
  const scene = kitchen(makeStage), man = person(); scene.add(man.root);
  const gl = glass(0xa8dcff, 0.45); man.j.rWr.add(gl); gl.position.set(0, -0.09, 0.035);
  const c = cam(30);
  return { scene, camera: c, update(t, T) {
    const up = kf(t, [[0.0, 0.3], [0.25, 1], [1.45, 1]]);
    man.setPose({ ...STAND, neck: [0.08 - 0.45 * up, 0, 0], head: [-0.15 * up, 0, 0] });
    handTo(man, V(0.0, lerp(-0.12, 0.0, up), lerp(0.25, 0.1, up)));
    gl.rotation.set(-Math.PI / 2 + lerp(0, -0.9, up), 0, 0); gl.userData.level(lerp(0.85, 0.15, smooth(range(t, 0.2, 1.4))));
    man.face({ t: T * 2, red: 1, open: 0.35, lids: 0.25, furrow: 0.6, sweat: 0.8, tears: 0.6, look: [0, 0] });
    headCam(c, man, { dist: 0.85, dx: 0.25, dy: -0.06, ty: 0.02, t: T });
    return { bloom: 0.35, dof: { focus: 0.85, aperture: 0.0014, maxblur: 0.007 } };
  } };
});
// ===== 9b. capsaicin is oily, so water just slides right over it (31.55-35.85) =====
S(31.55, 35.85, ({ makeStage }) => {
  const F = tongueField(makeStage), R = rng(18);
  F.recs.forEach(r => { const m = capsaicinMol(R); m.position.set(r.x, 0.3, r.z); m.rotation.z = Math.PI / 2; m.scale.setScalar(1.5); F.scene.add(m); });
  const oil = new THREE.MeshPhysicalMaterial({ color: 0xffb020, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.55, emissive: 0x3a1800 });
  const blobs = F.recs.map(r => { const o = new THREE.Mesh(new THREE.SphereGeometry(0.3, 32, 16), oil); o.scale.set(1.3, 0.45, 1.3); o.position.set(r.x, 0.28, r.z); F.scene.add(o); return o; });
  const waterM = new THREE.MeshPhysicalMaterial({ color: 0x7fc8ff, roughness: 0.02, clearcoat: 1, transparent: true, opacity: 0.42, envMapIntensity: 2 });
  const drops = []; for (let i = 0; i < 26; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.12 + R() * 0.14, 24, 16), waterM); d.userData = { z: (R() - 0.5) * 2.4, d: 1.6 + R() * 1.6, sp: 1.6 + R() * 1.4, y: 0.45 + R() * 0.25 }; F.scene.add(d); drops.push(d); }
  const splash = sparks(140, { speed: 1.0, spread: 1.5, gravity: -3, life: 0.7, size: 0.035, color: [0.7, 0.9, 1], dir: V(1, 0.6, 0), seed: 4 }); splash.position.set(-1.2, 0.4, 0); F.scene.add(splash);
  const dust = motes(140); F.scene.add(dust);
  const lab = label('OILY', { size: 0.2, color: '#ffb020', pill: 'rgba(0,0,0,0.5)' }); lab.position.set(0, 0.85, -0.5); F.scene.add(lab);
  const c = cam(38);
  return { scene: F.scene, camera: c, update(t, T) {
    F.recs.forEach((r, i) => F.setHeat(r, 0.85 + 0.15 * Math.sin(T * 12 + i)));
    blobs.forEach((b, i) => { const w = 1 + 0.04 * Math.sin(T * 5 + i); b.scale.set(1.3 * w, 0.45 / w, 1.3 * w); });
    drops.forEach(d => { const u = d.userData, k = (t - u.d) * u.sp; d.visible = k > -2.5 && k < 3.5; const x = -3 + k; d.position.set(x, u.y + 0.08 * Math.sin(k * 3), u.z); d.scale.set(1.25, 0.8, 1); });
    splash.update(t - 1.7); dust.userData.update(T);
    popIn(lab, range(t, 0.55, 0.8));
    const s = shake(T, 1);
    place(c, [s[0] + 0.25, 1.1 + s[1], lerp(2.1, 1.8, t / 4.3) + s[2]], [0, 0.25, -0.2]); lab.quaternion.copy(c.quaternion);
    return { bloom: 0.9, dof: { focus: 2.0, aperture: 0.0007, maxblur: 0.006 } };
  } };
});

// ===== 10a. but milk works! (35.85-37.2) =====
S(35.85, 37.2, ({ makeStage }) => {
  const scene = kitchen(makeStage, { warm: 1.4 }), man = person(); scene.add(man.root);
  const gl = glass(0xfbfaf4, 1); man.j.rWr.add(gl); gl.position.set(0, -0.09, 0.035);
  const spk = sparkleRing(16); scene.add(spk);
  const c = cam(30);
  return { scene, camera: c, update(t, T) {
    const up = kf(t, [[0.0, 0.2], [0.25, 1], [0.85, 1], [1.15, 0.3]]);
    man.setPose({ ...STAND, neck: [0.08 - 0.45 * up, 0, 0], head: [-0.15 * up, 0, 0] });
    handTo(man, V(0.0, lerp(-0.12, 0.0, up), lerp(0.25, 0.1, up)));
    gl.rotation.set(-Math.PI / 2 + lerp(0, -0.9, up), 0, 0); gl.userData.level(lerp(0.85, 0.25, smooth(range(t, 0.25, 0.85))));
    const relief = smooth(range(t, 0.85, 1.2));
    man.face({ t: T * 2, red: lerp(1, 0.6, relief), open: up > 0.5 ? 0.35 : 0.15, lids: up > 0.5 ? 0.2 : 0.6, brow: 0.5 * relief, smile: 0.5 * relief, sweat: 0.5, look: [0, 0.2] });
    man.root.updateMatrixWorld(true); spk.userData.update(T, relief, wpos(man.j.head, [0, 0.1, 0]), 0.16);
    headCam(c, man, { dist: 0.85, dx: -0.22, dy: -0.06, ty: 0.02, t: T });
    return { bloom: 0.4 + 0.3 * relief, flash: 0.1 * hit(t, 0.85, 6), dof: { focus: 0.85, aperture: 0.0014, maxblur: 0.007 } };
  } };
});
// ===== 10b. a protein called casein pulls the capsaicin off, like soap (37.2-41.8) =====
S(37.2, 41.8, ({ makeStage }) => {
  const F = tongueField(makeStage), R = rng(28);
  const mols = F.recs.map(() => { const m = capsaicinMol(R); m.scale.setScalar(1.5); F.scene.add(m); return m; });
  const blobs = F.recs.map(() => { const b = caseinBlob(R); F.scene.add(b); return b; });
  const bubbles = sparks(200, { speed: 0.5, spread: 2, gravity: 0.4, life: 2.5, size: 0.05, color: [0.9, 0.95, 1], dir: V(0, 1, 0), seed: 12 }); bubbles.position.set(0, 0.3, 0); F.scene.add(bubbles);
  const dust = motes(140, [6, 2.5, 5], 0xffffff); F.scene.add(dust);
  const lab = label('CASEIN', { size: 0.17, color: '#ffffff', pill: 'rgba(0,0,0,0.5)' }); F.scene.add(lab);
  const c = cam(38);
  return { scene: F.scene, camera: c, update(t, T) {
    F.recs.forEach((r, i) => { const d = 0.6 + i * 0.12, arrive = easeOut(range(t, d, d + 0.5)), lift = easeIn(range(t, 2.1 + i * 0.25, 3.0 + i * 0.25));
      const b = blobs[i], from = V(r.x - 1.5, 1.3, r.z + 1.0), at = V(r.x, 0.45, r.z);
      b.scale.setScalar(1.5); b.position.copy(from).lerp(at, arrive).add(V(0, lift * 2.2, -lift * 0.4)); b.rotation.set(T * 0.5 + i, T * 0.3, 0);
      mols[i].position.set(r.x, 0.3 + lift * 2.2, r.z - lift * 0.4); mols[i].rotation.set(0, 0, Math.PI / 2 + lift * 2);
      const cool = smooth(range(t, 2.3 + i * 0.25, 2.7 + i * 0.25)); F.setHeat(r, (1 - cool) * (0.85 + 0.15 * Math.sin(T * 12 + i)), cool); });
    bubbles.update(t - 2.2); dust.userData.update(T);
    lab.position.copy(blobs[1].position).add(V(0, 0.32, 0)); popIn(lab, range(t, 1.05, 1.3));
    const k = easeInOut(t / 4.6), s = shake(T, 1);
    place(c, [lerp(0.35, -0.15, k) + s[0], lerp(1.05, 1.35, k) + s[1], lerp(1.9, 2.3, k) + s[2]], [0, lerp(0.3, 0.6, k), -0.2]); lab.quaternion.copy(c.quaternion);
    return { bloom: 0.7, dof: { focus: 2.1, aperture: 0.0007, maxblur: 0.006 } };
  } };
});

// ===== 11a. your brain floods you with its own natural painkillers (41.8-45.5) =====
S(41.8, 45.5, ({ makeStage }) => {
  const scene = makeStage({ sun: 1.6, sunDir: [-2, 4, 5] }); noShadowFloor(scene); skyCols(scene, 0x0a0604, 0x1c1206, 0x2c1e0a, 0x0a0604);
  const brain = makeBrain(); brain.scale.setScalar(0.62); scene.add(brain);
  const gold = sparks(260, { speed: 1.4, spread: 2.2, gravity: -0.3, life: 2.6, size: 0.05, color: [1, 0.8, 0.35], dir: V(0, 0.2, 1), seed: 7 }); scene.add(gold);
  const gold2 = sparks(240, { speed: 1.1, spread: 2.2, gravity: -0.2, life: 2.8, size: 0.04, color: [1, 0.9, 0.55], dir: V(0, -0.2, 1), seed: 9 }); scene.add(gold2);
  const rays = new THREE.Group(); for (let i = 0; i < 12; i++) { const r = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 3.2), new THREE.MeshBasicMaterial({ color: 0xffd070, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); r.geometry.translate(0, 1.6, 0); r.rotation.z = i / 12 * Math.PI * 2; rays.add(r); } rays.position.z = -0.5; scene.add(rays);
  const halo = glowSprite(0xffc060, 3.4); halo.position.set(0, 0, -0.6); scene.add(halo);
  const lab = label('ENDORPHINS', { size: 0.2, color: '#ffd23f' }); lab.position.set(0, 0.95, 0.3); scene.add(lab);
  const c = cam(36);
  return { scene, camera: c, update(t, T) {
    const w = smooth(range(t, 0.3, 1.2)), pulse = 0.75 + 0.25 * Math.sin(T * 5);
    brain.userData.mat.emissive.setRGB(0.22 * w * pulse, 0.12 * w * pulse, 0.0); halo.material.opacity = 0.55 * w;
    rays.rotation.z = T * 0.2; rays.children.forEach(r => { r.material.opacity = 0.12 * w; }); rays.scale.setScalar(0.6 + 0.4 * w);
    brain.rotation.y = 0.5 - t * 0.2;
    gold.update(t - 0.4); gold2.update(t - 1.0);
    popIn(lab, range(t, 2.5, 2.75));
    const k = easeInOut(t / 3.7), s = shake(T, 0.8);
    place(c, [lerp(-0.5, 0.2, k) + s[0], 0.25 + s[1], lerp(3.0, 2.6, k) + s[2]], [0, 0.1, 0]); lab.quaternion.copy(c.quaternion); rays.quaternion.copy(c.quaternion);
    return { bloom: 0.9, tint: [1.04, 1.0, 0.92] };
  } };
});
// ===== 11b. and you feel... weirdly good (45.5-48.5) =====
S(45.5, 48.5, ({ makeStage }) => {
  const scene = kitchen(makeStage, { warm: 1.7 }), man = person(); scene.add(man.root);
  const spk = sparkleRing(20, 0xffe090); scene.add(spk);
  const c = cam(30), TG = 1.4;
  return { scene, camera: c, update(t, T) {
    const k = smooth(range(t, 0.1, 1.2)), g = smooth(range(t, TG, TG + 0.3));
    const sway = Math.sin(T * 1.6) * 0.08 * g;
    man.setPose({ ...STAND, neck: [-0.12 * k, 0, 0.06 * k + sway], head: [-0.08 * k, 0, 0.05 * k + sway], spine: [-0.05 * k, 0, sway * 0.5] });
    man.face({ t: T, red: lerp(0.6, 0.15, k), smile: lerp(0.1, 1.0, Math.max(k * 0.5, g)), lids: lerp(1, 0.38, k), brow: lerp(0, 0.6, g), sweat: 0.2, look: [0, 0.3 * k] });
    man.root.updateMatrixWorld(true); spk.userData.update(T, g, wpos(man.j.head, [0, 0.12, 0]), 0.2);
    headCam(c, man, { dist: lerp(0.72, 0.58, k), dx: 0.14, dy: -0.04, ty: 0.06, t: T, amp: 0.6, roll: sway * 0.3 });
    return { bloom: 0.6 + 0.3 * g, exposure: 1.05, tint: [1.05, 1.0, 0.9], dof: { focus: 0.62, aperture: 0.0016, maxblur: 0.008 } };
  } };
});
// ===== 12. which is why some people go back for another one (48.5-end) — and BITE =====
S(48.5, 52.5, ({ makeStage }) => {
  const scene = kitchen(makeStage), man = person(); scene.add(man.root);
  const bowl = bowlOfPeppers(); bowl.position.set(0.18, 0.93, 0.42); scene.add(bowl);
  const pick = ghostPepper(1.5, 77); scene.add(pick);
  const fire = fireBillboard(0.42, 0.62); scene.add(fire);
  const juice = juiceBurst(9); scene.add(juice);
  const c = cam(32), TB = 3.2;
  return { scene, camera: c, update(t, T) {
    const look = smooth(range(t, 0.1, 0.5)), reach = easeInOut(range(t, 0.7, 1.5)), lift = easeInOut(range(t, 1.7, 2.3)), toMouth = easeInOut(range(t, 2.8, 3.15));
    man.setPose({ ...STAND, neck: [0.35 * look - 0.25 * lift, -0.25 * look * (1 - lift), 0], head: [0.15 * look, -0.1 * look * (1 - lift), 0], spine: [0.12 * reach * (1 - lift), 0, 0] });
    man.root.updateMatrixWorld(true);
    const bowlTop = wpos(bowl, [0.0, 0.1, 0.02]), h = wpos(man.j.head);
    let target = bowlTop.clone().lerp(h.clone().add(V(0.13, -0.1, 0.26)), lift);
    target.lerp(h.clone().add(V(-0.02, 0.0, 0.12)), toMouth);
    const rest = h.clone().add(V(-0.25, -0.55, 0.1));
    ikArm(man, 'r', rest.clone().lerp(target, Math.max(reach, lift > 0 ? 1 : 0)), h.clone().add(V(-0.6, -0.7, -0.2)), HINT);
    man.root.updateMatrixWorld(true);
    pick.visible = reach > 0.95; if (pick.visible) { pick.position.copy(wpos(man.j.rWr, [0, -0.1, 0.03])); pick.rotation.set(-1.4 + lift * 0.6 - toMouth * 0.5, 0.3, 0.3); }
    const bit = t > TB, b = hit(t, TB, 4);
    man.face({ t: T, smile: bit ? 0 : lerp(0.1, 0.9, smooth(range(t, 0.4, 0.9))), brow: bit ? 1.3 : lift > 0.3 ? 0.9 : 0.2, lids: bit ? 1.5 : lift > 0.3 ? 1.15 : 0.85,
      look: lift > 0.3 && !bit ? [0.4, 0.15] : bit ? [0, 0] : [-0.15, -0.8 * look], red: bit ? smooth(range(t, TB, TB + 0.3)) : 0.25, open: t > 2.9 && t < TB ? 0.8 : bit ? 0.95 : 0 });
    fire.position.copy(wpos(man.j.head, [0, 0.16, -0.06])); fire.quaternion.copy(c.quaternion); fire.userData.set(T, bit ? smooth(range(t, TB, TB + 0.15)) * 1.3 : 0); fire.scale.set(1.0 + 0.3 * b, 1.0 + 0.6 * b, 1);
    juice.position.copy(wpos(man.j.head, [0, 0.035, 0.11])); juice.userData.update(t - TB);
    const k = easeInOut(t / 3.0), s = shake(T, 0.8 + 8 * b), hc = wpos(man.j.head);
    const pb = easeOut(range(t, TB, TB + 0.35));
    place(c, [hc.x + 0.45 * (1 - 0.5 * toMouth) + s[0], hc.y - lerp(0.15, 0.0, k) + 0.05 * pb + s[1], hc.z + lerp(2.2, 1.35, k) - 0.45 * toMouth + 0.5 * pb + s[2]], [hc.x + 0.08 * (1 - toMouth), hc.y + lerp(-0.3, -0.06, k) + 0.08 * toMouth + 0.08 * pb, hc.z + 0.15]);
    return { bloom: 0.4 + 0.8 * b, flash: 0.25 * b, aberr: 3 * b, haze: bit ? 1 : 0, dof: { focus: lerp(2.15, 1.35, k) - 0.4 * toMouth + 0.5 * pb, aperture: 0.0012, maxblur: 0.007 } };
  } };
});
