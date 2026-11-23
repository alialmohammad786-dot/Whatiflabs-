// "What if you ate a ghost pepper?"
import * as THREE from 'three';
import { makeHuman } from './human.js';
import { upgradeFace } from './face.js';
import { glowSprite, sparks } from './props.js';
import { materials } from './materials.js';
import { rng, glowTexture, woodTexture } from './textures.js';
import { kf, lerp, smooth, easeOut, easeIn, easeInOut, range, clamp, V, cam, place, shake, ikArm } from './anim.js';

export const CAPTIONS = [
  [0.00, 'What if you'],
  [0.32, 'ate a *ghost*'],
  [0.88, '*pepper?*'],
  [1.60, 'It\'s over a'],
  [2.16, '*million* Scoville units'],
  [3.60, 'more than a'],
  [4.16, '*hundred times hotter*'],
  [5.20, 'than a jalapeño'],
  [6.80, 'Within seconds'],
  [7.68, 'your mouth feels'],
  [8.56, 'like it\'s on'],
  [9.20, '*fire*'],
  [10.00, 'But nothing is'],
  [10.80, 'actually *burning*'],
  [11.92, 'A chemical called'],
  [12.80, '*capsaicin* locks onto'],
  [14.32, 'your *heat sensors*'],
  [15.28, 'and tricks your'],
  [16.00, '*brain* into thinking'],
  [16.88, 'you\'re being *scalded*'],
  [18.24, 'So you *sweat*'],
  [19.04, 'your eyes water'],
  [19.84, 'and your nose'],
  [20.40, 'runs'],
  [21.20, '*Water* won\'t help'],
  [22.16, 'Capsaicin is *oily*'],
  [23.68, 'so water just'],
  [24.40, 'slides right over'],
  [25.52, 'it'],
  [26.08, '*Milk* works'],
  [26.96, 'A protein called'],
  [27.84, '*casein* pulls it'],
  [28.64, 'off'],
  [28.88, 'like *soap*'],
  [29.84, 'Then your brain'],
  [30.56, 'floods you with'],
  [31.28, 'its own *painkillers*'],
  [32.48, 'and you feel'],
  [32.96, '*weirdly good*'],
  [34.24, 'Which is why'],
  [34.96, 'some people go'],
  [35.76, 'back for another'],
  [36.40, '*one*', 37.14],
];
export const DURATION = 37.4;
export const FADES = [[9.82, 9.98, 10.05, 10.2], [37.0, 37.3, 37.4, 37.5]];

// ---------------- helpers ----------------
const W3 = () => new THREE.Vector3();
const wpos = (o, off = [0, 0, 0]) => o.getWorldPosition(W3()).add(new THREE.Vector3(...off));
const STAND = { lSh: [0.05, 0, 0.16], rSh: [0.05, 0, -0.16], lEl: [-0.25, 0, 0], rEl: [-0.25, 0, 0], lHip: [0, 0, 0.07], rHip: [0, 0, -0.07], lAn: [0, 0, -0.07], rAn: [0, 0, 0.07] };
function person() {
  const M = materials(), man = makeHuman('plain');
  const legs = new Set(); for (const k of ['lHip', 'rHip']) man.j[k].traverse(o => legs.add(o));
  const shirt = M.cloth.clone(); shirt.color.set(0x2f8a6a); shirt.roughness = 0.85;
  const jeans = M.cloth.clone(); jeans.color.set(0x2d4a78);
  man.root.traverse(o => { if (o.isMesh && o.material === M.cloth) o.material = legs.has(o) ? jeans : shirt; });
  upgradeFace(man, { iris: [96, 66, 38] });
  man.setPose(STAND);
  return man;
}
// face shot helper: camera framing the head
function headCam(c, man, { dist = 0.75, dx = 0.12, dy = 0.06, ty = 0.06, tx = 0, t = 0, amp = 1, roll = 0 } = {}) {
  man.root.updateMatrixWorld(true); const h = wpos(man.j.head); const s = shake(t, amp);
  place(c, [h.x + dx + s[0], h.y + ty + dy + s[1], h.z + dist + s[2]], [h.x + tx, h.y + ty, h.z], roll);
}
function label(str, { size = 0.22, color = '#ffffff', sub = null, subColor = '#ffd34d', pill = null } = {}) {
  const cv = document.createElement('canvas'), ctx = cv.getContext('2d'); cv.width = 1024; cv.height = sub ? 400 : 256;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  if (pill) { ctx.fillStyle = pill; ctx.beginPath(); ctx.roundRect(40, 20, 944, cv.height - 40, 60); ctx.fill(); }
  const draw = (s, y, px, col) => { ctx.font = `700 ${px}px Cap`; const w = ctx.measureText(s).width; if (w > 900) { px = px * 900 / w; ctx.font = `700 ${px}px Cap`; }
    ctx.lineWidth = px * 0.16; ctx.strokeStyle = 'rgba(0,0,0,0.85)'; ctx.strokeText(s, 512, y); ctx.fillStyle = col; ctx.fillText(s, 512, y); };
  if (sub) { draw(str, 120, 120, color); draw(sub, 285, 150, subColor); } else draw(str, 128, 150, color);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size * 4, size * cv.height / 256), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }));
  m.renderOrder = 5; m.userData.cv = cv; m.userData.tex = tex; return m;
}
const popIn = (m, k) => { m.visible = k > 0; m.scale.setScalar(k <= 0 ? 0.0001 : k < 1 ? Math.max(0.0001, easeOut(k) * (1 + 0.18 * Math.sin(k * Math.PI))) : 1); };
const NOISE = `float hh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hh(i), hh(i+vec2(1,0)), f.x), mix(hh(i+vec2(0,1)), hh(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++){ s += a * vn(p); p = p * 2.03 + 17.1; a *= .5; } return s; }`;
function noShadowFloor(scene) { scene.traverse(o => { if (o.material && o.material.isShadowMaterial) o.visible = false; }); }
function skyCols(scene, top, mid, hor, floor = hor) { const u = scene.userData.sky.material.uniforms; u.top.value.set(top); u.mid.value.set(mid); u.horizon.value.set(hor); u.floorC.value.set(floor); }

// ---------------- props ----------------
function ghostPepper(scale = 1, seed = 3) {
  const R = rng(seed), g = new THREE.Group(), pts = [];
  for (let i = 0; i <= 40; i++) { const k = i / 40; const r = 0.018 * Math.pow(Math.sin(Math.PI * Math.min(1, k * 1.05 + 0.02)), 0.7) * (1 - 0.55 * k) + 0.001; pts.push(new THREE.Vector2(r, -k * 0.085)); }
  const geo = new THREE.LatheGeometry(pts, 48), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x);
    const wr = 1 + 0.12 * Math.sin(a * 5 + y * 140) * Math.sin(y * 230 + a * 2) + 0.06 * Math.sin(a * 11 - y * 300);
    const bend = y * y * 6; p.setXYZ(i, x * wr + bend, y, z * wr); }
  geo.computeVertexNormals();
  const skin = new THREE.MeshPhysicalMaterial({ color: 0xb3100c, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.12, sheen: 0.3, sheenColor: new THREE.Color(0xff6040), emissive: 0x280000 });
  const body = new THREE.Mesh(geo, skin); body.castShadow = body.receiveShadow = true; g.add(body);
  const cal = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.019, 0.008, 6), new THREE.MeshStandardMaterial({ color: 0x3f7a2a, roughness: 0.55 })); cal.position.y = 0.003; g.add(cal);
  const stem = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, 0.004, 0), V(0.002, 0.02, 0), V(0.012, 0.03, 0)]), 12, 0.0032, 8), new THREE.MeshStandardMaterial({ color: 0x5a8a34, roughness: 0.6 })); g.add(stem);
  g.scale.setScalar(scale); g.userData.skin = skin; g.userData.body = body;
  return g;
}
function jalapeno(scale = 1) {
  const pts = []; for (let i = 0; i <= 30; i++) { const k = i / 30; pts.push(new THREE.Vector2(0.016 * Math.pow(Math.sin(Math.PI * Math.min(1, k * 1.0 + 0.03)), 0.5) * (1 - 0.25 * k) + 0.001, -k * 0.08)); }
  const g = new THREE.Group(), body = new THREE.Mesh(new THREE.LatheGeometry(pts, 40), new THREE.MeshPhysicalMaterial({ color: 0x2f6e1c, roughness: 0.25, clearcoat: 1 })); body.castShadow = true; g.add(body);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.004, 0.025, 8), new THREE.MeshStandardMaterial({ color: 0x6a8a3a })); stem.position.y = 0.012; g.add(stem);
  g.scale.setScalar(scale); return g;
}
function glass(fill = 0x9fd3ff, fillOp = 0.55) {
  const g = new THREE.Group();
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.03, 0.12, 40, 1, true), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.04, transparent: true, opacity: 0.22, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false }));
  wall.position.y = 0.06; wall.renderOrder = 3; g.add(wall);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.008, 40), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.4, roughness: 0.05 })); base.position.y = 0.004; g.add(base);
  const liq = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.028, 1, 40), new THREE.MeshPhysicalMaterial({ color: fill, roughness: 0.1, transparent: fillOp < 1, opacity: fillOp, clearcoat: 1 }));
  g.add(liq); g.userData.level = v => { liq.visible = v > 0.01; liq.scale.y = Math.max(0.001, v * 0.105); liq.position.y = 0.009 + liq.scale.y / 2; };
  g.userData.level(0.85); return g;
}
function kitchen(makeStage, { warm = 1 } = {}) {
  const scene = makeStage({ shadowSize: 1.5, sunDir: [-2.5, 4, 5], sun: 2.4 }); noShadowFloor(scene);
  skyCols(scene, 0x2b2420, 0x3b3029, 0x4a3b30);
  const wallM = new THREE.MeshStandardMaterial({ color: 0x6e5a4a, roughness: 0.9 });
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(12, 6), wallM); wall.position.set(0, 2, -1.6); wall.receiveShadow = true; scene.add(wall);
  const tiles = new THREE.Mesh(new THREE.PlaneGeometry(12, 0.9), new THREE.MeshStandardMaterial({ color: 0xd8d0c2, roughness: 0.35 })); tiles.position.set(0, 1.3, -1.59); scene.add(tiles);
  for (let i = -20; i <= 20; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.9, 0.004), new THREE.MeshStandardMaterial({ color: 0xa89c8c })); l.position.set(i * 0.15, 1.3, -1.585); scene.add(l); }
  const lamp = new THREE.PointLight(0xffb070, 3 * warm, 6, 2); lamp.position.set(1.2, 2.6, 0.5); scene.add(lamp);
  const table = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.06, 0.9), new THREE.MeshStandardMaterial({ map: woodTexture(5), roughness: 0.6 })); table.position.set(0, 0.9, 0.62); table.receiveShadow = true; table.castShadow = true; scene.add(table);
  return scene;
}
function bowlOfPeppers() {
  const g = new THREE.Group();
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.12, 40, 20, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0xf1ede6, roughness: 0.25, clearcoat: 1, side: THREE.DoubleSide })); bowl.scale.y = 0.55; bowl.position.y = 0.066; bowl.castShadow = true; g.add(bowl);
  const R = rng(4); for (let i = 0; i < 9; i++) { const p = ghostPepper(1.25, 10 + i); const a = R() * 6.28, r = R() * 0.07; p.position.set(Math.cos(a) * r, 0.055 + R() * 0.03, Math.sin(a) * r); p.rotation.set(1.4 + R() * 0.4, R() * 6, R() * 0.6); g.add(p); }
  return g;
}

export const SHOTS = [];
const S = (start, end, build, extra = {}) => SHOTS.push({ start, end, build, ...extra });
const HAND_POLE = V(0.6, -0.6, -0.4), HINT = V(0, 0, 1);
// right hand (fist centre) to a point relative to the head
function handTo(man, rel, side = 'r') { man.root.updateMatrixWorld(true); const h = wpos(man.j.head); ikArm(man, side, h.clone().add(rel), h.clone().add(side === 'r' ? V(-0.5, -0.6, -0.3) : V(0.5, -0.6, -0.3)), HINT); }

// ===== 1. hook: he eyes the pepper, then bites (0-1.72) =====
S(0, 1.72, ({ makeStage }) => {
  const scene = kitchen(makeStage), man = person(); scene.add(man.root);
  const pep = ghostPepper(1.5); man.j.rWr.add(pep); pep.position.set(0.0, -0.1, 0.03); pep.rotation.set(-1.9, 0, 0.25);
  const bite = new THREE.Mesh(new THREE.SphereGeometry(0.03, 16, 12), new THREE.MeshBasicMaterial({ color: 0x000000 })); bite.visible = false;
  const c = cam(30);
  return { scene, camera: c, update(t, T) {
    const toMouth = kf(t, [[0.55, 0], [0.95, 1], [1.25, 1], [1.5, 0.35]]);
    man.setPose({ ...STAND, neck: [0.06 - 0.12 * toMouth, 0.1, 0], head: [0.04, 0, 0] });
    handTo(man, V(lerp(-0.02, -0.04, toMouth), lerp(-0.05, 0.02, toMouth), lerp(0.28, 0.11, toMouth)));
    const chomp = t > 0.95 && t < 1.25;
    man.face({ t: T, look: t < 0.55 ? [-0.3, -0.35] : [-0.1, -0.5], brow: t < 0.55 ? 0.6 : 0.2, open: t > 0.75 && t < 0.98 ? 0.7 : chomp ? 0.05 : t > 1.25 ? 0.15 + 0.12 * Math.abs(Math.sin(T * 14)) : 0, smile: t < 0.55 ? 0.35 : 0, blink: Math.max(0, 1 - Math.abs(t - 0.3) * 14) });
    pep.scale.setScalar(t > 1.0 ? 1.5 * 0.75 : 1.5); pep.position.y = t > 1.0 ? -0.075 : -0.1;
    headCam(c, man, { dist: lerp(0.95, 0.72, easeOut(t / 1.72)), dx: 0.14, dy: 0.02, ty: 0.03, t: T, amp: 0.8 + (t > 0.95 ? 3 * Math.exp(-(t - 0.95) * 8) : 0) });
    return { bloom: 0.35, dof: { focus: lerp(0.95, 0.72, easeOut(t / 1.72)), aperture: 0.0016, maxblur: 0.008 } };
  } };
});

// ===== 2. over a million Scoville units (1.72-3.60) =====
S(1.72, 3.6, ({ makeStage }) => {
  const scene = makeStage({ sun: 1.2 }); noShadowFloor(scene); skyCols(scene, 0x0d0606, 0x220a08, 0x3a120c);
  const pep = ghostPepper(9); pep.position.set(0, 1.25, 0); pep.rotation.set(0.2, 0, 0.35); scene.add(pep);
  const glow = glowSprite(0xff3a12, 2.4); glow.position.set(0.05, 0.95, -0.3); glow.material.opacity = 0.5; scene.add(glow);
  const counter = label('0', { size: 0.24, color: '#ffffff' }); counter.position.set(0, 0.18, 0.5); scene.add(counter);
  const unit = label('SCOVILLE HEAT UNITS', { size: 0.1, color: '#ffb347' }); unit.position.set(0, -0.12, 0.5); scene.add(unit);
  const embers = sparks(120, { speed: 0.6, spread: 1.8, gravity: 0.6, life: 2, size: 0.04, color: [1, 0.4, 0.1], dir: V(0, 1, 0), seed: 5 }); embers.position.set(0, 0.5, 0); scene.add(embers);
  const c = cam(38); let last = -1;
  return { scene, camera: c, update(t, T) {
    pep.rotation.y = T * 0.6;
    const n = Math.round(1000000 * easeOut(range(t, 0.2, 1.5)) ** 1.5 / 1000) * 1000;
    if (n !== last) { last = n; const cv = counter.userData.cv, ctx = cv.getContext('2d'); ctx.clearRect(0, 0, 1024, 256); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
      ctx.font = '700 170px Cap'; ctx.lineWidth = 26; ctx.strokeStyle = 'rgba(0,0,0,0.85)'; const s = (n >= 1000000 ? '1,000,000+' : n.toLocaleString('en-GB')); ctx.strokeText(s, 512, 128); ctx.fillStyle = n >= 1000000 ? '#ffd23f' : '#ffffff'; ctx.fillText(s, 512, 128); counter.userData.tex.needsUpdate = true; }
    counter.scale.setScalar(1 + (t > 1.5 ? 0.2 * Math.exp(-(t - 1.5) * 10) : 0));
    embers.update(t);
    const k = easeInOut(t / 1.88), s = shake(T, 1 + (t > 1.5 ? 4 * Math.exp(-(t - 1.5) * 6) : 0));
    place(c, [s[0], lerp(1.0, 0.85, k) + s[1], lerp(3.2, 2.8, k) + s[2]], [0, 0.82, 0]);
    return { bloom: 1.0 };
  } };
});

// ===== 3. more than a hundred times hotter than a jalapeño (3.60-6.84) =====
S(3.6, 6.84, ({ makeStage }) => {
  const scene = makeStage({ shadowSize: 2, sunDir: [-2, 6, 4], sun: 2.4 }); noShadowFloor(scene); skyCols(scene, 0x101418, 0x1a2028, 0x262e38, 0x101418);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.MeshStandardMaterial({ color: 0x1c2026, roughness: 0.3, metalness: 0.3 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const barM = (c1) => new THREE.MeshPhysicalMaterial({ color: c1, roughness: 0.3, clearcoat: 0.6, emissive: c1, emissiveIntensity: 0.25 });
  const jb = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1, 0.3), barM(0x3f9a3a)); jb.position.x = -0.38; scene.add(jb);
  const gb = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1, 0.3), barM(0xd0201a)); gb.position.x = 0.38; scene.add(gb);
  [jb, gb].forEach(b => { b.castShadow = true; b.receiveShadow = true; });
  const jp = jalapeno(4); scene.add(jp); const gp = ghostPepper(4); scene.add(gp);
  const jl = label('JALAPEÑO', { size: 0.13, sub: '8,000', subColor: '#8ef08a' }); scene.add(jl);
  const gl = label('GHOST PEPPER', { size: 0.13, sub: '1,000,000+', subColor: '#ff6a4a' }); scene.add(gl);
  const x = label('×125', { size: 0.3, color: '#ffd23f' }); scene.add(x);
  const H_J = 0.12, H_G = 6.2;
  const c = cam(36);
  return { scene, camera: c, update(t, T) {
    const gj = easeOut(range(t, 0.1, 0.6)), gg = easeInOut(range(t, 0.7, 2.4));
    jb.scale.y = Math.max(0.001, H_J * gj); jb.position.y = jb.scale.y / 2; gb.scale.y = Math.max(0.001, 0.12 + (H_G - 0.12) * gg); gb.position.y = gb.scale.y / 2;
    jp.position.set(-0.38, jb.scale.y + 0.33, 0); jp.rotation.set(0.3, T * 0.8, 0.5);
    gp.position.set(0.38, gb.scale.y + 0.36, 0); gp.rotation.set(0.3, T * 0.8, 0.5);
    jl.position.set(-0.38, jb.scale.y + 0.66, 0.1); gl.position.set(0.3, gb.scale.y + 0.7, 0.1);
    popIn(jl, range(t, 0.4, 0.7)); popIn(gl, range(t, 2.2, 2.5));
    const camY = lerp(0.42, H_G + 0.2, easeInOut(range(t, 0.7, 2.5)));
    x.position.set(-0.2, camY - 0.05, 0.4); popIn(x, range(t, 2.4, 2.75));
    const s = shake(T, 1);
    place(c, [0.08 + s[0], camY + 0.25 + s[1], 3.9 + s[2]], [0.05, camY + 0.05, 0]);
    [jl, gl, x].forEach(m => m.quaternion.copy(c.quaternion));
    return { bloom: 0.6 };
  } };
});

// ===== 4. within seconds your mouth feels like it's on fire (6.84-10.0) =====
function flames() {
  const R = rng(9), g = new THREE.Group(), list = [];
  for (let i = 0; i < 46; i++) { const m = glowSprite(i % 3 ? 0xff5a10 : 0xffb030, 0.03); m.material.opacity = 0; g.add(m); list.push({ m, a: R() * 6.28, d: R(), sp: 0.6 + R() * 0.6, s: 0.03 + R() * 0.05 }); }
  g.userData.update = (t, amt) => list.forEach(o => { const k = ((t * o.sp + o.d) % 1); o.m.position.set(Math.sin(o.a + t) * 0.015 * (1 + k * 2), k * 0.12, 0.05 + k * 0.04 + Math.cos(o.a) * 0.01); o.m.scale.setScalar(o.s * 0.55 * (1 - k * 0.6) * (0.4 + amt)); o.m.material.opacity = amt * Math.sin(k * Math.PI) * 0.45; });
  return g;
}
S(6.84, 10.0, ({ makeStage }) => {
  const scene = kitchen(makeStage), man = person(); scene.add(man.root);
  const fire = flames(); scene.add(fire);
  const c = cam(30);
  return { scene, camera: c, update(t, T) {
    const hit = smooth(range(t, 0.7, 1.6)), panic = smooth(range(t, 1.6, 2.2));
    man.setPose({ ...STAND, neck: [0.04 - 0.1 * hit, 0, Math.sin(T * 7) * 0.03 * panic], head: [-0.1 * panic, Math.sin(T * 5) * 0.05 * panic, 0], lSh: [-1.0 * panic, 0, 0.2], lEl: [-1.8 * panic - 0.25, 0, 0] });
    if (panic > 0.01) handTo(man, V(0.16 + Math.sin(T * 16) * 0.04 * panic, -0.12, 0.2), 'l');
    const chew = hit < 0.5 ? 0.12 + 0.12 * Math.abs(Math.sin(T * 9)) : 0;
    man.face({ t: T, red: hit, open: chew + hit * (0.55 + 0.3 * Math.abs(Math.sin(T * 6))), brow: lerp(0, 1.1, hit), lids: lerp(1, 1.4, hit), look: [0, 0], sweat: panic * 0.6, tongue: panic });
    man.root.updateMatrixWorld(true); const m = wpos(man.j.head, [0, 0.085, 0.11]); fire.position.copy(m); fire.userData.update(T, smooth(range(t, 1.2, 2.0)));
    headCam(c, man, { dist: lerp(0.8, 0.55, easeInOut(t / 3.16)), dx: 0.06, dy: 0.0, ty: 0.05, t: T, amp: 1 + 2.5 * panic });
    return { bloom: 0.4 + 0.3 * hit, dof: { focus: lerp(0.8, 0.55, easeInOut(t / 3.16)), aperture: 0.0018, maxblur: 0.008 } };
  } };
});

// ===== 5. but nothing is actually burning (10.0-11.92) =====
function thermometer() {
  const g = new THREE.Group();
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.16, 20), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transparent: true, opacity: 0.45, clearcoat: 1 })); tube.position.y = 0.08; g.add(tube);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 20, 14), new THREE.MeshPhysicalMaterial({ color: 0xd01a14, roughness: 0.15, clearcoat: 1 })); g.add(bulb);
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.0028, 0.0028, 1, 12), new THREE.MeshStandardMaterial({ color: 0xd01a14 })); g.add(col);
  g.userData.level = v => { col.scale.y = 0.15 * v; col.position.y = col.scale.y / 2; };
  g.userData.level(0.3); return g;
}
S(10.0, 11.92, ({ makeStage }) => {
  const scene = kitchen(makeStage), man = person(); scene.add(man.root);
  const th = thermometer(); scene.add(th);
  const read = label('37°C', { size: 0.022, sub: 'NORMAL', subColor: '#5dff8a', pill: 'rgba(0,0,0,0.55)' }); scene.add(read);
  const c = cam(30);
  return { scene, camera: c, update(t, T) {
    man.setPose({ ...STAND, neck: [-0.05, 0, 0], head: [-0.06, 0, 0] });
    man.face({ t: T, red: 0.85, open: 0.45, brow: 0.9, lids: 1.25, look: [-0.25, -0.55], sweat: 0.5 });
    man.root.updateMatrixWorld(true); const m = wpos(man.j.head, [0.0, 0.035, 0.08]);
    th.position.copy(m); th.rotation.set(1.15, 0, 0.35); th.userData.level(lerp(0.1, 0.38, smooth(range(t, 0.2, 0.9))));
    read.position.copy(m).add(V(0.115, 0.0, 0.12)); popIn(read, range(t, 0.85, 1.1)); read.quaternion.copy(c.quaternion);
    headCam(c, man, { dist: 0.68, dx: 0.18, dy: -0.04, ty: 0.05, tx: 0.03, t: T });
    return { bloom: 0.35, dof: { focus: 0.68, aperture: 0.0016, maxblur: 0.008 } };
  } };
});

// ===== shared macro: tongue surface with heat-sensor receptors =====
function tongueField(makeStage, { glowCol = 0x3a0a10 } = {}) {
  const scene = makeStage({ shadowSize: 3, sunDir: [-2, 6, 3], sun: 2.0 }); noShadowFloor(scene); skyCols(scene, 0x1a0508, 0x3a0c14, 0x5a1520, 0x1a0508);
  scene.fog = new THREE.Fog(0x3a0c14, 4, 14);
  const surf = new THREE.Mesh(new THREE.PlaneGeometry(14, 14, 160, 160), new THREE.MeshPhysicalMaterial({ color: 0xd46a7a, roughness: 0.35, clearcoat: 0.9, clearcoatRoughness: 0.2, sheen: 0.6, sheenColor: new THREE.Color(0xffb0b8) }));
  const sp = surf.geometry.attributes.position; for (let i = 0; i < sp.count; i++) { const x = sp.getX(i), y = sp.getY(i); sp.setZ(i, 0.06 * Math.sin(x * 2.1) * Math.sin(y * 1.7) + 0.03 * Math.sin(x * 5.3 + y * 3.1)); }
  surf.geometry.computeVertexNormals(); surf.rotation.x = -Math.PI / 2; surf.receiveShadow = true; scene.add(surf);
  const R = rng(3), pap = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 10), new THREE.MeshPhysicalMaterial({ color: 0xe88a96, roughness: 0.3, clearcoat: 0.9 }), 700), mtx = new THREE.Matrix4();
  for (let i = 0; i < 700; i++) { const x = (R() - 0.5) * 12, z = (R() - 0.5) * 12 - 2; if (Math.abs(x) < 1.6 && z > -1.4 && z < 1.4) { mtx.makeScale(0, 0, 0); pap.setMatrixAt(i, mtx); continue; } const s = 0.08 + R() * 0.1; mtx.compose(V(x, 0.02, z), new THREE.Quaternion(), V(s, s * 1.4, s)); pap.setMatrixAt(i, mtx); }
  pap.castShadow = pap.receiveShadow = true; scene.add(pap);
  const recs = [], ringM = () => new THREE.MeshPhysicalMaterial({ color: 0x4a7ab8, roughness: 0.3, clearcoat: 0.8, emissive: 0x000000 });
  for (const [x, z] of [[-0.9, -0.5], [0, -0.7], [0.9, -0.45], [-0.55, 0.5], [0.45, 0.55]]) {
    const m = ringM(), g = new THREE.Group(); g.position.set(x, 0.05, z); g.scale.setScalar(1.5); scene.add(g);
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2, sub = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.12, 6, 12), m); sub.position.set(Math.cos(a) * 0.1, 0.05, Math.sin(a) * 0.1); sub.castShadow = true; g.add(sub); }
    const pore = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 20), new THREE.MeshBasicMaterial({ color: 0x100206 })); pore.position.y = 0.13; g.add(pore);
    const gl = glowSprite(0xff3a1a, 0.9); gl.position.y = 0.2; gl.material.opacity = 0; g.add(gl);
    recs.push({ g, m, gl, x, z });
  }
  const setHeat = (r, v, cool = 0) => { r.m.emissive.setRGB(0.9 * v, 0.12 * v, 0.02 * v + 0.25 * cool); r.m.color.setRGB(lerp(0.29, 0.9, v), lerp(0.48, 0.3, v), lerp(0.72, 0.25, v)); r.gl.material.opacity = v * 0.8; };
  recs.forEach(r => setHeat(r, 0));
  return { scene, recs, setHeat };
}
function capsaicinMol(R) {
  const g = new THREE.Group(), m = new THREE.MeshPhysicalMaterial({ color: 0xff9a1a, roughness: 0.25, clearcoat: 1, emissive: 0x501800 });
  const n = 6; for (let i = 0; i < n; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.035 - i * 0.002, 16, 12), m); b.position.set(i * 0.045 - 0.11, Math.sin(i * 1.3) * 0.02, Math.cos(i * 1.7) * 0.02); b.castShadow = true; g.add(b); }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.014, 8, 6), m); ring.position.x = -0.15; ring.rotation.y = Math.PI / 2; g.add(ring);
  g.userData.spin = R() * 6; return g;
}
// ===== 6. capsaicin locks onto your heat sensors (11.92-15.28) =====
S(11.92, 15.28, ({ makeStage }) => {
  const F = tongueField(makeStage), R = rng(8), mols = F.recs.map(() => capsaicinMol(R)); mols.forEach(m => F.scene.add(m));
  const free = Array.from({ length: 10 }, () => capsaicinMol(R)); free.forEach(m => F.scene.add(m));
  const lc = label('CAPSAICIN', { size: 0.13, color: '#ffb347', pill: 'rgba(0,0,0,0.5)' }); F.scene.add(lc);
  const lr = label('HEAT SENSOR', { size: 0.13, color: '#9fd0ff', pill: 'rgba(0,0,0,0.5)' }); F.scene.add(lr);
  const c = cam(38);
  return { scene: F.scene, camera: c, update(t, T) {
    F.recs.forEach((r, i) => { const m = mols[i], d = 0.5 + i * 0.32, k = easeInOut(range(t, d - 0.5, d + 0.4));
      const from = V(r.x + 1.6 * Math.sin(i * 2.1), 1.7 + i * 0.12, r.z + 1.2 * Math.cos(i * 1.3));
      m.position.copy(from).lerp(V(r.x, 0.3, r.z), k); m.scale.setScalar(1.5); m.rotation.set(T * (1 - k) + m.userData.spin, T * 0.7 * (1 - k) + i, Math.PI / 2 * k);
      F.setHeat(r, smooth(range(t, d + 0.35, d + 0.6)) * (0.85 + 0.15 * Math.sin(T * 12 + i))); });
    free.forEach((m, i) => { m.position.set(Math.sin(i * 2.7 + T * 0.4) * 2.2, 1.0 + 0.5 * Math.sin(i + T * 0.6), Math.cos(i * 1.9 + T * 0.3) * 1.4 - 0.5); m.rotation.set(T + i, T * 0.8, i); });
    lc.position.copy(mols[1].position).add(V(0.0, 0.32, 0)); popIn(lc, range(t, 0.2, 0.45) * (t < 2.0 ? 1 : 0));
    lr.position.set(0.0, 0.62, -0.7); popIn(lr, range(t, 2.1, 2.35));
    const k = easeInOut(t / 3.36), s = shake(T, 1);
    place(c, [lerp(-0.5, 0.3, k) + s[0], lerp(1.5, 0.95, k) + s[1], lerp(2.1, 1.55, k) + s[2]], [0, 0.25, -0.2]);
    [lc, lr].forEach(m => m.quaternion.copy(c.quaternion));
    return { bloom: 0.9, dof: { focus: lerp(2.4, 1.8, k), aperture: 0.0008, maxblur: 0.007 } };
  } };
});

// ===== brain =====
function makeBrain() {
  const geo = new THREE.SphereGeometry(1, 160, 120), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const n = Math.sin(x * 9 + Math.sin(y * 7) * 2) * Math.sin(z * 8 + Math.sin(x * 6) * 1.5) * Math.sin(y * 10 + z * 3);
    let r = 1 + 0.045 * n + 0.02 * Math.sin(x * 23 + y * 17) * Math.sin(z * 19);
    r *= 1 - 0.1 * Math.exp(-((x / 0.08) ** 2)) * Math.max(0, y + 0.2);               // midline fissure
    p.setXYZ(i, x * r * 0.82, y * r * 0.68 - (y < -0.3 && z < 0 ? 0.08 : 0), z * r * 1.05); }
  geo.computeVertexNormals();
  const mat = new THREE.MeshPhysicalMaterial({ color: 0xe9a3a8, roughness: 0.38, clearcoat: 0.7, sheen: 0.6, sheenColor: new THREE.Color(0xffd0d4), emissive: 0x000000 });
  const b = new THREE.Mesh(geo, mat); b.castShadow = true;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.08, 0.6, 20), mat); stem.position.set(0, -0.7, -0.2); stem.rotation.x = 0.3; b.add(stem);
  const cere = new THREE.Mesh(new THREE.SphereGeometry(0.35, 40, 24), mat); cere.scale.set(1.5, 0.7, 1); cere.position.set(0, -0.45, -0.55); b.add(cere);
  b.userData.mat = mat; return b;
}
function nervePulses(curve, n = 6, col = 0xffd04a) { const g = new THREE.Group(), list = []; for (let i = 0; i < n; i++) { const s = glowSprite(col, 0.35); g.add(s); list.push(s); }
  g.userData.update = (t, on) => list.forEach((s, i) => { const k = ((t * 0.9 + i / n) % 1); s.position.copy(curve.getPoint(k)); s.material.opacity = on * Math.sin(k * Math.PI); }); return g; }
// ===== 7. ...and tricks your brain into thinking you're being scalded (15.28-18.24) =====
S(15.28, 18.24, ({ makeStage }) => {
  const scene = makeStage({ sun: 1.6, sunDir: [-2, 4, 5] }); noShadowFloor(scene); skyCols(scene, 0x07040c, 0x120a1c, 0x1c1028, 0x07040c);
  const brain = makeBrain(); brain.position.set(0, 2.1, 0); brain.scale.setScalar(0.62); scene.add(brain);
  const curve = new THREE.CatmullRomCurve3([V(0.9, -0.6, 0.6), V(0.6, 0.3, 0.6), V(0.2, 1.0, 0.4), V(0.05, 1.6, 0.1)]);
  const nerve = new THREE.Mesh(new THREE.TubeGeometry(curve, 64, 0.03, 10), new THREE.MeshPhysicalMaterial({ color: 0xf2d6a0, roughness: 0.4, clearcoat: 0.6 })); scene.add(nerve);
  const pulses = nervePulses(curve, 7, 0xff5a2a); scene.add(pulses);
  const alarm = label('HOT!', { size: 0.26, color: '#ff3b30', pill: 'rgba(255,255,255,0.92)' }); alarm.position.set(0, 2.66, 0.55); scene.add(alarm);
  const red = new THREE.PointLight(0xff2a10, 0, 6, 2); red.position.set(0, 2.3, 1.2); scene.add(red);
  const c = cam(36);
  return { scene, camera: c, update(t, T) {
    pulses.userData.update(T * 1.6, 1);
    const hit = smooth(range(t, 0.9, 1.2)), fl = hit * (0.6 + 0.4 * Math.abs(Math.sin(T * 10)));
    brain.userData.mat.emissive.setRGB(0.55 * fl, 0.06 * fl, 0.02 * fl); red.intensity = 6 * fl;
    brain.rotation.y = -0.4 + t * 0.15; brain.position.x = Math.sin(T * 40) * 0.01 * hit;
    popIn(alarm, range(t, 1.1, 1.35)); alarm.rotation.z = Math.sin(T * 18) * 0.06 * hit;
    const k = easeInOut(t / 2.96), s = shake(T, 1 + 3 * hit);
    place(c, [lerp(0.6, 0.2, k) + s[0], lerp(1.85, 2.1, k) + s[1], lerp(4.4, 3.5, k) + s[2]], [0.05, lerp(1.85, 2.15, k), 0]);
    alarm.quaternion.copy(c.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, alarm.rotation.z)));
    return { bloom: 0.8 + 0.6 * hit };
  } };
});

// ===== 8. so you sweat, your eyes water, and your nose runs (18.24-21.2) =====
S(18.24, 21.2, ({ makeStage }) => {
  const scene = kitchen(makeStage), man = person(); scene.add(man.root);
  const c = cam(30);
  return { scene, camera: c, update(t, T) {
    const fan = Math.sin(T * 18);
    man.setPose({ ...STAND, neck: [0.02, Math.sin(T * 3) * 0.05, 0], head: [0, 0, Math.sin(T * 2.3) * 0.04], lSh: [-0.9, 0, 0.3], lEl: [-1.9, 0, 0] });
    handTo(man, V(0.12 + fan * 0.035, -0.03, 0.16), 'l');
    man.face({ t: T * 2.2, red: 1, open: 0.45 + 0.25 * Math.abs(Math.sin(T * 7)), squint: 0.8, furrow: 0.9, brow: 0.4, lids: 0.8, sweat: smooth(range(t, 0, 0.8)), tears: smooth(range(t, 0.7, 1.4)), nose: smooth(range(t, 1.5, 2.1)), look: [0, 0.1] });
    headCam(c, man, { dist: lerp(0.62, 0.5, t / 2.96), dx: -0.08, dy: 0.0, ty: 0.06, t: T, amp: 1.5 });
    return { bloom: 0.4, dof: { focus: 0.55, aperture: 0.002, maxblur: 0.009 } };
  } };
});

// ===== 9a. water won't help — he chugs it (21.2-23.6) =====
S(21.2, 23.6, ({ makeStage }) => {
  const scene = kitchen(makeStage), man = person(); scene.add(man.root);
  const gl = glass(0xa8dcff, 0.45); man.j.rWr.add(gl); gl.position.set(0, -0.09, 0.035); gl.rotation.set(-Math.PI / 2, 0, 0);
  const c = cam(30);
  return { scene, camera: c, update(t, T) {
    const up = kf(t, [[0.05, 0], [0.4, 1], [1.5, 1], [1.8, 0.2]]);
    man.setPose({ ...STAND, neck: [0.08 - 0.45 * up, 0, 0], head: [-0.15 * up, 0, 0] });
    handTo(man, V(0.0, lerp(-0.12, 0.0, up), lerp(0.25, 0.1, up)));
    gl.rotation.set(-Math.PI / 2 + lerp(0, -0.9, up), 0, 0); gl.userData.level(lerp(0.85, 0.15, smooth(range(t, 0.4, 1.5))));
    man.face({ t: T * 2, red: 1, open: up > 0.5 ? 0.35 : 0.4, lids: up > 0.5 ? 0.25 : 0.9, furrow: 0.6, sweat: 0.8, tears: 0.6, look: [0, 0] });
    headCam(c, man, { dist: 0.85, dx: 0.25, dy: -0.06, ty: 0.02, t: T });
    return { bloom: 0.35, dof: { focus: 0.85, aperture: 0.0014, maxblur: 0.007 } };
  } };
});
// ===== 9b. capsaicin is oily, water slides over it (23.6-26.08) =====
S(23.6, 26.08, ({ makeStage }) => {
  const F = tongueField(makeStage), R = rng(18);
  const mols = F.recs.map(r => { const m = capsaicinMol(R); m.position.set(r.x, 0.3, r.z); m.rotation.z = Math.PI / 2; m.scale.setScalar(1.5); F.scene.add(m); return m; });
  const oil = new THREE.MeshPhysicalMaterial({ color: 0xffb020, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.55, emissive: 0x3a1800 });
  F.recs.forEach(r => { const o = new THREE.Mesh(new THREE.SphereGeometry(0.3, 32, 16), oil); o.scale.set(1.3, 0.45, 1.3); o.position.set(r.x, 0.28, r.z); F.scene.add(o); });
  const waterM = new THREE.MeshPhysicalMaterial({ color: 0x7fc8ff, roughness: 0.02, clearcoat: 1, transparent: true, opacity: 0.42, envMapIntensity: 2 });
  const drops = []; for (let i = 0; i < 26; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.12 + R() * 0.14, 24, 16), waterM); d.userData = { z: (R() - 0.5) * 2.4, d: R() * 1.6, sp: 1.6 + R() * 1.4, y: 0.45 + R() * 0.25 }; F.scene.add(d); drops.push(d); }
  const lab = label('OILY', { size: 0.2, color: '#ffb020', pill: 'rgba(0,0,0,0.5)' }); lab.position.set(0, 0.85, -0.5); F.scene.add(lab);
  const c = cam(38);
  return { scene: F.scene, camera: c, update(t, T) {
    F.recs.forEach((r, i) => F.setHeat(r, 0.85 + 0.15 * Math.sin(T * 12 + i)));
    drops.forEach(d => { const u = d.userData, k = (t - u.d) * u.sp; d.visible = k > -2.5 && k < 3.5; const x = -3 + k; d.position.set(x, u.y + 0.08 * Math.sin(k * 3), u.z); d.scale.set(1.25, 0.8, 1); });
    popIn(lab, range(t, 0.3, 0.55));
    const s = shake(T, 1);
    place(c, [s[0] + 0.25, 1.1 + s[1], 1.9 + s[2]], [0, 0.25, -0.2]); lab.quaternion.copy(c.quaternion);
    return { bloom: 0.9, dof: { focus: 2.8, aperture: 0.0007, maxblur: 0.006 } };
  } };
});

// ===== 10a. milk works — he drinks milk (26.08-27.6) =====
S(26.08, 27.6, ({ makeStage }) => {
  const scene = kitchen(makeStage), man = person(); scene.add(man.root);
  const gl = glass(0xfbfaf4, 1); man.j.rWr.add(gl); gl.position.set(0, -0.09, 0.035);
  const c = cam(30);
  return { scene, camera: c, update(t, T) {
    const up = kf(t, [[0.05, 0], [0.4, 1], [1.2, 1], [1.45, 0.3]]);
    man.setPose({ ...STAND, neck: [0.08 - 0.45 * up, 0, 0], head: [-0.15 * up, 0, 0] });
    handTo(man, V(0.0, lerp(-0.12, 0.0, up), lerp(0.25, 0.1, up)));
    gl.rotation.set(-Math.PI / 2 + lerp(0, -0.9, up), 0, 0); gl.userData.level(lerp(0.85, 0.25, smooth(range(t, 0.4, 1.2))));
    const relief = smooth(range(t, 1.15, 1.5));
    man.face({ t: T * 2, red: lerp(1, 0.7, relief), open: up > 0.5 ? 0.35 : 0.1, lids: up > 0.5 ? 0.2 : 0.7, brow: 0.3 * relief, smile: 0.2 * relief, sweat: 0.6, look: [0, 0] });
    headCam(c, man, { dist: 0.85, dx: -0.22, dy: -0.06, ty: 0.02, t: T });
    return { bloom: 0.35, dof: { focus: 0.85, aperture: 0.0014, maxblur: 0.007 } };
  } };
});
// ===== 10b. casein pulls it off like soap (27.6-29.84) =====
function caseinBlob(R) { const g = new THREE.Group(), m = new THREE.MeshPhysicalMaterial({ color: 0xfdfcf6, roughness: 0.45, sheen: 1, sheenColor: new THREE.Color(0xffffff), clearcoat: 0.3 });
  for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.06 + R() * 0.05, 16, 12), m); b.position.set((R() - 0.5) * 0.18, (R() - 0.5) * 0.14, (R() - 0.5) * 0.18); b.castShadow = true; g.add(b); } return g; }
S(27.6, 29.84, ({ makeStage }) => {
  const F = tongueField(makeStage), R = rng(28);
  const mols = F.recs.map(r => { const m = capsaicinMol(R); m.scale.setScalar(1.5); F.scene.add(m); return m; });
  const blobs = F.recs.map(() => { const b = caseinBlob(R); F.scene.add(b); return b; });
  const lab = label('CASEIN', { size: 0.17, color: '#ffffff', pill: 'rgba(0,0,0,0.5)' }); F.scene.add(lab);
  const c = cam(38);
  return { scene: F.scene, camera: c, update(t, T) {
    F.recs.forEach((r, i) => { const d = 0.15 + i * 0.18, arrive = easeOut(range(t, d, d + 0.45)), lift = easeIn(range(t, d + 0.55, d + 1.4));
      const b = blobs[i], from = V(r.x - 1.5, 1.3, r.z + 1.0), at = V(r.x, 0.45, r.z); b.scale.setScalar(1.5);
      b.position.copy(from).lerp(at, arrive).add(V(0, lift * 2.2, -lift * 0.4)); b.rotation.set(T * 0.5 + i, T * 0.3, 0);
      mols[i].position.set(r.x, 0.3 + lift * 2.2, r.z - lift * 0.4); mols[i].rotation.set(0, 0, Math.PI / 2 + lift * 2);
      const cool = smooth(range(t, d + 0.6, d + 1.0)); F.setHeat(r, (1 - cool) * (0.85 + 0.15 * Math.sin(T * 12 + i)), cool); });
    lab.position.copy(blobs[1].position).add(V(0, 0.32, 0)); popIn(lab, range(t, 0.45, 0.7));
    const k = easeInOut(t / 2.24), s = shake(T, 1);
    place(c, [lerp(0.35, -0.15, k) + s[0], lerp(1.05, 1.35, k) + s[1], lerp(1.9, 2.3, k) + s[2]], [0, lerp(0.3, 0.6, k), -0.2]); lab.quaternion.copy(c.quaternion);
    return { bloom: 0.7, dof: { focus: 2.8, aperture: 0.0007, maxblur: 0.006 } };
  } };
});

// ===== 11a. your brain floods you with its own painkillers (29.84-32.48) =====
S(29.84, 32.48, ({ makeStage }) => {
  const scene = makeStage({ sun: 1.6, sunDir: [-2, 4, 5] }); noShadowFloor(scene); skyCols(scene, 0x0a0604, 0x1c1206, 0x2c1e0a, 0x0a0604);
  const brain = makeBrain(); brain.position.set(0, 0, 0); brain.scale.setScalar(0.62); scene.add(brain);
  const gold = sparks(220, { speed: 1.4, spread: 2.2, gravity: -0.3, life: 2.4, size: 0.05, color: [1, 0.8, 0.35], dir: V(0, 0.2, 1), seed: 7 }); scene.add(gold);
  const gold2 = sparks(200, { speed: 1.1, spread: 2.2, gravity: -0.2, life: 2.6, size: 0.04, color: [1, 0.9, 0.55], dir: V(0, -0.2, 1), seed: 9 }); scene.add(gold2);
  const halo = glowSprite(0xffc060, 3.4); halo.position.set(0, 0, -0.6); scene.add(halo);
  const lab = label('ENDORPHINS', { size: 0.2, color: '#ffd23f' }); lab.position.set(0, 0.95, 0.3); scene.add(lab);
  const c = cam(36);
  return { scene, camera: c, update(t, T) {
    const w = smooth(range(t, 0.2, 1.0)), pulse = 0.75 + 0.25 * Math.sin(T * 5);
    brain.userData.mat.emissive.setRGB(0.22 * w * pulse, 0.12 * w * pulse, 0.0); halo.material.opacity = 0.55 * w;
    brain.rotation.y = 0.5 - t * 0.2;
    gold.update(t - 0.3); gold2.update(t - 0.9);
    popIn(lab, range(t, 1.2, 1.45));
    const k = easeInOut(t / 2.64), s = shake(T, 0.8);
    place(c, [lerp(-0.5, 0.2, k) + s[0], 0.25 + s[1], lerp(3.0, 2.6, k) + s[2]], [0, 0.1, 0]); lab.quaternion.copy(c.quaternion);
    return { bloom: 0.8 };
  } };
});
// ===== 11b. ...and you feel weirdly good (32.48-34.24) =====
S(32.48, 34.24, ({ makeStage }) => {
  const scene = kitchen(makeStage, { warm: 1.6 }), man = person(); scene.add(man.root);
  const c = cam(30);
  return { scene, camera: c, update(t, T) {
    const k = smooth(range(t, 0.1, 0.9));
    man.setPose({ ...STAND, neck: [-0.12 * k, 0, 0.06 * k], head: [-0.08 * k, 0, 0.05 * k], spine: [-0.05 * k, 0, 0] });
    man.face({ t: T, red: lerp(0.6, 0.2, k), smile: lerp(0.1, 1.0, k), lids: lerp(1, 0.4, k), brow: lerp(0, 0.5, k), sweat: 0.3, look: [0, 0.3 * k] });
    headCam(c, man, { dist: lerp(0.7, 0.6, k), dx: 0.14, dy: -0.04, ty: 0.06, t: T, amp: 0.6 });
    return { bloom: 0.6, exposure: 1.05, dof: { focus: 0.65, aperture: 0.0016, maxblur: 0.008 } };
  } };
});
// ===== 12. which is why some people go back for another one (34.24-end) =====
S(34.24, 37.5, ({ makeStage }) => {
  const scene = kitchen(makeStage), man = person(); scene.add(man.root);
  const bowl = bowlOfPeppers(); bowl.position.set(0.18, 0.93, 0.42); scene.add(bowl);
  const pick = ghostPepper(1.5, 77); scene.add(pick);
  const c = cam(32);
  return { scene, camera: c, update(t, T) {
    const look = smooth(range(t, 0.2, 0.6)), reach = easeInOut(range(t, 0.9, 1.7)), lift = easeInOut(range(t, 1.9, 2.5));
    man.setPose({ ...STAND, neck: [0.35 * look - 0.25 * lift, -0.25 * look * (1 - lift), 0], head: [0.15 * look, -0.1 * look * (1 - lift), 0], spine: [0.12 * reach * (1 - lift), 0, 0] });
    man.root.updateMatrixWorld(true);
    const bowlTop = wpos(bowl, [0.0, 0.1, 0.02]), h = wpos(man.j.head);
    const target = bowlTop.clone().lerp(h.clone().add(V(0.13, -0.1, 0.26)), lift);
    const rest = h.clone().add(V(-0.25, -0.55, 0.1));
    const goal = rest.clone().lerp(target, Math.max(reach, lift > 0 ? 1 : 0));
    ikArm(man, 'r', goal, h.clone().add(V(-0.6, -0.7, -0.2)), HINT);
    man.root.updateMatrixWorld(true);
    pick.visible = reach > 0.95; if (pick.visible) { pick.position.copy(wpos(man.j.rWr, [0, -0.1, 0.03])); pick.rotation.set(-1.4 + lift * 0.6, 0.3, 0.3); }
    man.face({ t: T, smile: lerp(0.1, 0.85, smooth(range(t, 0.5, 1.0))), brow: lift > 0.3 ? 0.9 : 0.2, lids: lift > 0.3 ? 1.15 : 0.85, look: lift > 0.3 ? [0.4, 0.15] : [-0.15, -0.8 * look], red: 0.25 });
    const k = easeInOut(t / 3.26), s = shake(T, 0.8);
    const hc = wpos(man.j.head);
    place(c, [hc.x + 0.45 + s[0], hc.y - lerp(0.15, 0.0, k) + s[1], hc.z + lerp(2.2, 1.35, k) + s[2]], [hc.x + 0.08, hc.y + lerp(-0.3, -0.06, k), hc.z + 0.15]);
    return { bloom: 0.4, dof: { focus: lerp(2.15, 1.35, k), aperture: 0.0012, maxblur: 0.007 } };
  } };
});
