import * as THREE from 'three';
import { makeHuman } from './human.js';
import { upgradeFace } from './face.js';
import { glowSprite, sparks } from './props.js';
import { materials } from './materials.js';
import { rng, glowTexture, woodTexture } from './textures.js';
import { kf, lerp, smooth, easeOut, easeIn, easeInOut, range, clamp, V, cam, place, shake, ikArm } from './anim.js';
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

function flames() {
  const R = rng(9), g = new THREE.Group(), list = [];
  for (let i = 0; i < 46; i++) { const m = glowSprite(i % 3 ? 0xff5a10 : 0xffb030, 0.03); m.material.opacity = 0; g.add(m); list.push({ m, a: R() * 6.28, d: R(), sp: 0.6 + R() * 0.6, s: 0.03 + R() * 0.05 }); }
  g.userData.update = (t, amt) => list.forEach(o => { const k = ((t * o.sp + o.d) % 1); o.m.position.set(Math.sin(o.a + t) * 0.015 * (1 + k * 2), k * 0.12, 0.05 + k * 0.04 + Math.cos(o.a) * 0.01); o.m.scale.setScalar(o.s * 0.55 * (1 - k * 0.6) * (0.4 + amt)); o.m.material.opacity = amt * Math.sin(k * Math.PI) * 0.45; });
  return g;
}

function thermometer() {
  const g = new THREE.Group();
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.16, 20), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transparent: true, opacity: 0.45, clearcoat: 1 })); tube.position.y = 0.08; g.add(tube);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 20, 14), new THREE.MeshPhysicalMaterial({ color: 0xd01a14, roughness: 0.15, clearcoat: 1 })); g.add(bulb);
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.0028, 0.0028, 1, 12), new THREE.MeshStandardMaterial({ color: 0xd01a14 })); g.add(col);
  g.userData.level = v => { col.scale.y = 0.15 * v; col.position.y = col.scale.y / 2; };
  g.userData.level(0.3); return g;
}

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

function caseinBlob(R) { const g = new THREE.Group(), m = new THREE.MeshPhysicalMaterial({ color: 0xfdfcf6, roughness: 0.45, sheen: 1, sheenColor: new THREE.Color(0xffffff), clearcoat: 0.3 });
  for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.06 + R() * 0.05, 16, 12), m); b.position.set((R() - 0.5) * 0.18, (R() - 0.5) * 0.14, (R() - 0.5) * 0.18); b.castShadow = true; g.add(b); } return g; }

const HINT = V(0, 0, 1);
function handTo(man, rel, side = 'r') { man.root.updateMatrixWorld(true); const h = wpos(man.j.head); ikArm(man, side, h.clone().add(rel), h.clone().add(side === 'r' ? V(-0.5, -0.6, -0.3) : V(0.5, -0.6, -0.3)), HINT); }
export { W3, wpos, STAND, person, headCam, label, popIn, NOISE, noShadowFloor, skyCols, ghostPepper, jalapeno, glass, kitchen, bowlOfPeppers, flames, thermometer, tongueField, capsaicinMol, makeBrain, nervePulses, caseinBlob, HINT, handTo };
