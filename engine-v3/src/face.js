// Expressive head for makeHuman(): one smooth skull mesh with a skinned jaw, look-able eyes with lids,
// rebuildable brows and lips, mouth interior, ears, hair, and sweat / tears / redness.
// Usage: const f = upgradeFace(man, opts); man.face({ open, smile, brow, furrow, look:[x,y], lids, squint, red, ... })
import * as THREE from 'three';
import { materials } from './materials.js';

const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const C0 = new THREE.Vector3(0, 0.095, 0);
function eyeTexture(iris = [120, 78, 40]) {
  const W = 512, H = 256, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
  const id = c.createImageData(W, H);
  let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const streak = new Float32Array(W); for (let x = 0; x < W; x++) streak[x] = 0.7 + 0.3 * Math.sin(x * 0.31) * Math.sin(x * 0.13 + 1) + (R() - 0.5) * 0.35;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = y / H, i = (y * W + x) * 4; let r, g, b;
    if (v < 0.072) { r = g = b = 8; }
    else if (v < 0.165) { const k = (v - 0.072) / 0.093, st = streak[x];
      const dark = 0.55 + 0.45 * k; r = iris[0] * st * (1.25 - 0.5 * k); g = iris[1] * st * (1.25 - 0.5 * k); b = iris[2] * st * (1.2 - 0.4 * k);
      if (k > 0.82) { const e = (k - 0.82) / 0.18; r *= 1 - 0.65 * e; g *= 1 - 0.65 * e; b *= 1 - 0.65 * e; }
      if (k < 0.18) { r *= 0.7; g *= 0.7; b *= 0.7; } void dark; }
    else { const k = Math.min(1, (v - 0.165) / 0.5); r = 246 - 14 * k; g = 241 - 18 * k; b = 236 - 18 * k; }
    id.data[i] = r; id.data[i + 1] = g; id.data[i + 2] = b; id.data[i + 3] = 255;
  }
  c.putImageData(id, 0, 0);
  c.strokeStyle = 'rgba(190,60,60,0.35)'; c.lineWidth = 1.2;
  for (let k = 0; k < 26; k++) { let x = R() * W, y = H * (0.55 + R() * 0.4); c.beginPath(); c.moveTo(x, y); for (let q = 0; q < 6; q++) { x += (R() - 0.5) * 30; y -= 8 + R() * 10; c.lineTo(x, y); } c.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
export function upgradeFace(man, { iris = [120, 78, 40], hairColor = 0x2a1a10, skin = 0xd9a07e, beard = false } = {}) {
  const M = materials(), head = man.j.head;
  while (head.children.length) head.remove(head.children[0]);
  head.scale.setScalar(1.1); head.position.y = 0.05;
  const skinM = M.skin.clone(); skinM.color.set(skin); skinM.emissive = new THREE.Color(0x000000); skinM.sheen = 0.5; skinM.side = THREE.FrontSide;
  const skinBase = skinM.color.clone();
  man.j.neck.traverse(o => { if (o.isMesh && o.material === M.skin) o.material = skinM; });
  for (const k of ['lWr', 'rWr']) man.j[k].traverse(o => { if (o.isMesh && o.material === M.skin) o.material = skinM; });
  const lipM = new THREE.MeshPhysicalMaterial({ color: 0xa65f55, roughness: 0.5, clearcoat: 0.25 });
  const darkM = new THREE.MeshStandardMaterial({ color: 0x2a0806, roughness: 0.9, side: THREE.DoubleSide });
  const hairM = M.hair.clone(); hairM.color.set(hairColor);
  const shadow = o => { o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; };

  // ---- skull ----
  const geo = new THREE.SphereGeometry(1, 96, 72), P = geo.attributes.position, base = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), ax = Math.abs(x), front = Math.max(0, z);
    const jy = sm(0.05, -0.9, y);
    let X = x * 0.084 * (1 - 0.13 * jy - 0.13 * jy * jy * jy) * (1 + 0.04 * sm(-0.1, -0.5, y) * (1 - sm(-0.6, -0.95, y))), Y = y * 0.121 - 0.008 * jy, Z = z * 0.1 * (z > 0 ? 1 - 0.06 * jy : (1 - 0.5 * jy) * (y > -0.25 ? 1.1 : 1));
    Z += 0.012 * jy * front * sm(0.2, 0.9, front);
    const cheek = Math.exp(-(((y + 0.02) / 0.16) ** 2) - (((ax - 0.66) / 0.2) ** 2)) * front; X += Math.sign(x) * 0.006 * cheek; Z += 0.007 * cheek; const hol = Math.exp(-(((y + 0.3) / 0.14) ** 2) - (((ax - 0.6) / 0.2) ** 2)) * front; Z -= 0.004 * hol;
    const sock = Math.exp(-(((ax - 0.4) / 0.19) ** 2) - (((y - 0.13) / 0.15) ** 2)) * front; Z -= 0.011 * sock;
    const ridge = Math.exp(-(((y - 0.33) / 0.09) ** 2)) * Math.exp(-(((ax - 0.38) / 0.35) ** 2)) * front; Z += 0.004 * ridge;
    const temple = Math.exp(-(((y - 0.2) / 0.25) ** 2)) * Math.exp(-(((ax - 0.92) / 0.12) ** 2)); X -= Math.sign(x) * 0.004 * temple;
    base[i * 3] = X; base[i * 3 + 1] = Y + C0.y; base[i * 3 + 2] = Z;
  }
  P.array.set(base); geo.computeVertexNormals();
  const skull = new THREE.Mesh(geo, skinM); head.add(skull);
  // surface lookup (before jaw motion)
  const ray = new THREE.Raycaster(), tmp = new THREE.Mesh(geo.clone(), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  const surfZ = (x, y) => { ray.set(new THREE.Vector3(x, y, 0.3), new THREE.Vector3(0, 0, -1)); const h = ray.intersectObject(tmp)[0]; return h ? h.point.z : 0.08; };
  const YM = 0.036, JPIV = new THREE.Vector3(0, 0.072, -0.012);
  const jw = new Float32Array(P.count);
  for (let i = 0; i < P.count; i++) { const y = base[i * 3 + 1], z = base[i * 3 + 2]; jw[i] = sm(YM + 0.004, YM - 0.022, y) * sm(-0.07, 0.0, z); }

  // ---- ears ----
  for (const s of [-1, 1]) {
    const earM = skinM.clone(); earM.emissive = new THREE.Color(0x3a1a10); const e = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), earM); e.scale.set(0.008, 0.026, 0.016); e.position.set(s * 0.086, 0.1, -0.012); e.rotation.set(0, s * 0.25, s * 0.08); head.add(e);
    const ein = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshStandardMaterial({ color: 0xb87a64, roughness: 0.8 })); ein.scale.set(0.003, 0.013, 0.008); ein.position.set(s * 0.083, 0.098, -0.008); ein.rotation.y = s * 0.35; head.add(ein);
  }
  // ---- eyes ----
  const ER = 0.0168, eyeTex = eyeTexture(iris);
  const eyeM = new THREE.MeshPhysicalMaterial({ map: eyeTex, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 });
  const lidM = skinM.clone(); lidM.side = THREE.DoubleSide; const lidBase = lidM.color.clone();
  const lashM = new THREE.MeshStandardMaterial({ color: 0x1a110c, roughness: 0.9 });
  const eyes = [];
  for (const s of [-1, 1]) {
    const ex = s * 0.032, ey = 0.111, ez = surfZ(ex, ey) - ER * 0.55;
    const g = new THREE.Group(); g.position.set(ex, ey, ez); head.add(g);
    const look = new THREE.Group(); g.add(look);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(ER, 48, 32), eyeM); ball.rotation.x = Math.PI / 2; look.add(ball);
    const cl = new THREE.Mesh(new THREE.CircleGeometry(0.0016, 12), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, transparent: true, opacity: 0.9 }));
    cl.position.set(-0.0045, 0.0055, ER + 0.0004); g.add(cl);
    const mk = (up) => { const G = new THREE.Group(); g.add(G);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(ER * 1.07, 40, 16, 0, Math.PI * 2, 0, 1.2), lidM); if (!up) cap.rotation.x = Math.PI; G.add(cap);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(ER * 1.07 * Math.sin(1.2), up ? 0.0017 : 0.0011, 6, 40), up ? lashM : lidM);
      rim.rotation.x = Math.PI / 2; rim.position.y = (up ? 1 : -1) * ER * 1.07 * Math.cos(1.2); G.add(rim);
      return G; };
    const upL = mk(true), loL = mk(false);
    eyes.push({ s, g, look, upL, loL, cl });
  }
  // ---- nose ----
  const nz = surfZ(0, 0.075);
  const nose = new THREE.Group(); head.add(nose);
  const bridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.0085, 0.04, 8, 16), skinM); bridge.position.set(0, 0.098, surfZ(0, 0.098) - 0.002); bridge.rotation.x = -0.28; nose.add(bridge);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.0108, 24, 16), skinM); tip.position.set(0, 0.071, nz + 0.01); tip.scale.set(1, 0.9, 0.95); nose.add(tip);
  for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.SphereGeometry(0.0068, 20, 14), skinM); w.position.set(s * 0.0115, 0.067, nz + 0.002); w.scale.set(1, 0.85, 1); nose.add(w);
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.0042, 12, 8), darkM); h.position.set(s * 0.0062, 0.0618, nz + 0.0085); h.scale.set(1.2, 0.5, 1); nose.add(h); }
  // ---- hair ----
  const hairG = new THREE.SphereGeometry(1, 64, 32, 0, Math.PI * 2, 0, 1.55), hp = hairG.attributes.position;
  for (let i = 0; i < hp.count; i++) { const x = hp.getX(i), y = hp.getY(i), z = hp.getZ(i); const n = 1 + 0.035 * Math.sin(x * 23 + z * 17) * Math.sin(y * 19) + 0.06 * Math.max(0, y);
    hp.setXYZ(i, x * 0.088 * n, y * 0.1 * n, z * 0.103 * n); }
  hairG.computeVertexNormals();
  const hair = new THREE.Mesh(hairG, hairM); hair.position.set(0, 0.128, -0.012); hair.rotation.x = -0.5; head.add(hair);
  for (let k = 0; k < 9; k++) { const a = -0.9 + k * 0.22; const cl2 = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), hairM);
    cl2.scale.set(0.022, 0.012, 0.03); cl2.position.set(Math.sin(a) * 0.06, 0.2 + Math.cos(a * 1.4) * 0.008, 0.035 + Math.cos(a) * 0.025); cl2.rotation.set(0.4, a, 0.2 * a); head.add(cl2); }
  for (const s of [-1, 1]) { const sb = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), hairM); sb.scale.set(0.006, 0.02, 0.012); sb.position.set(s * 0.078, 0.115, 0.012); head.add(sb); }
  if (beard) { const bm = M.beard.clone(); bm.transparent = true; bm.opacity = 0.35; const st = new THREE.Mesh(geo, bm); st.scale.setScalar(1.012); st.position.y = -0.0011; head.add(st); }
  // ---- cheeks (raise on smile) ----
  const cheeks = [-1, 1].map(s => { const c = new THREE.Mesh(new THREE.SphereGeometry(0.02, 24, 16), skinM); c.scale.set(1.2, 0.8, 0.6); head.add(c); c.userData.s = s; return c; });
  // ---- mouth ----
  const mouthG = new THREE.Group(); head.add(mouthG);
  const cav = new THREE.Mesh(new THREE.BufferGeometry(), darkM); mouthG.add(cav);
  const teethM = new THREE.MeshStandardMaterial({ color: 0xf2ede2, roughness: 0.35 });
  const teethU = new THREE.Mesh(new THREE.CapsuleGeometry(0.004, 0.032, 6, 12), teethM); teethU.rotation.z = Math.PI / 2; teethU.scale.set(1, 1, 0.55); mouthG.add(teethU);
  const teethL = teethU.clone(); mouthG.add(teethL);
  const tongue = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), new THREE.MeshPhysicalMaterial({ color: 0xc4505a, roughness: 0.35, clearcoat: 0.6 })); tongue.scale.set(0.016, 0.006, 0.012); mouthG.add(tongue);
  const lipU = new THREE.Mesh(new THREE.BufferGeometry(), lipM), lipL = new THREE.Mesh(new THREE.BufferGeometry(), lipM); mouthG.add(lipU, lipL);
  // ---- brows ----
  const browM = hairM.clone(); browM.bumpScale = 1;
  const brows = [-1, 1].map(s => { const b = new THREE.Mesh(new THREE.BufferGeometry(), browM); head.add(b); b.userData.s = s; return b; });
  // ---- droplets (sweat / tears / nose) ----
  const dropM = new THREE.MeshPhysicalMaterial({ color: 0xcfe4ff, roughness: 0.02, metalness: 0.2, clearcoat: 1, transparent: true, opacity: 0.38, envMapIntensity: 2 });
  const drops = []; for (let i = 0; i < 26; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), dropM); d.visible = false; head.add(d); drops.push(d); }
  const streakM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.18, depthWrite: false });
  shadow(head); drops.forEach(d => { d.castShadow = false; });

  const zf = (x, y, off = 0) => surfZ(x, y) + off;
  const ZCACHE = new Map(); const zc = (x, y) => { const k = (x * 2000 | 0) + ',' + (y * 2000 | 0); if (!ZCACHE.has(k)) ZCACHE.set(k, surfZ(x, y)); return ZCACHE.get(k); };
  const tube = (mesh, pts, r) => { mesh.geometry.dispose(); mesh.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, r, 8, false); };
  // drop paths (head-local start points)
  const R = (() => { let a = 99; return () => (a = (a * 16807) % 2147483647) / 2147483647; })();
  const dropDef = drops.map((d, i) => { const kind = i < 14 ? 'sweat' : i < 22 ? 'tear' : 'nose';
    const sx = kind === 'sweat' ? (R() - 0.5) * 0.12 : kind === 'tear' ? (i % 2 ? 1 : -1) * (0.02 + R() * 0.03) : (i % 2 ? 1 : -1) * 0.007;
    const sy = kind === 'sweat' ? 0.15 + R() * 0.06 : kind === 'tear' ? 0.1 : 0.058;
    return { kind, sx, sy, ph: R(), sp: kind === 'sweat' ? 0.03 + R() * 0.03 : kind === 'tear' ? 0.05 + R() * 0.03 : 0.012, r: kind === 'sweat' ? 0.002 + R() * 0.002 : kind === 'tear' ? 0.0026 : 0.003 }; });

  let state = {};
  function set(e = {}) {
    const E = { open: 0, smile: 0, oo: 0, brow: 0, furrow: 0, look: [0, 0], lids: 1, squint: 0, blink: 0, red: 0, sweat: 0, tears: 0, nose: 0, t: 0, tongue: 0, sneer: 0, ...e };
    // life: automatic blinks, tiny eye darts and breathing unless the shot drives them
    { const t = E.t, seed = (man.root.id % 7) * 0.37;
      if (e.blink === undefined) { const per = 3.3 + seed, ph = (t + seed * 2) % per; E.blink = ph < 0.16 ? Math.sin(ph / 0.16 * Math.PI) : 0; }
      const sx = Math.floor(t * 1.7 + seed * 5), hs = n => (Math.sin(n * 12.9898 + seed * 78.233) * 43758.5453) % 1;
      E.look = [E.look[0] + 0.04 * hs(sx), E.look[1] + 0.03 * hs(sx + 17)];
      const br = Math.sin(t * 1.55 + seed * 3); man.j.chest.scale.set(1 + 0.008 * br, 1 + 0.012 * br, 1 + 0.014 * br); }
    state = E;
    // skin redness
    skinM.color.copy(skinBase).lerp(new THREE.Color(0xe2554a), E.red * 0.6); skinM.emissive.setRGB(0.35 * E.red, 0.02 * E.red, 0); lidM.color.copy(skinM.color); lidM.emissive.copy(skinM.emissive);
    // jaw
    const a = E.open * 0.32; const cA = Math.cos(a), sA = Math.sin(a);
    for (let i = 0; i < P.count; i++) { const w = jw[i]; if (!w) { P.array[i * 3 + 1] = base[i * 3 + 1]; P.array[i * 3 + 2] = base[i * 3 + 2]; continue; }
      const y = base[i * 3 + 1] - JPIV.y, z = base[i * 3 + 2] - JPIV.z, aa = a * w, c = Math.cos(aa), s2 = Math.sin(aa);
      P.array[i * 3 + 1] = JPIV.y + y * c - z * s2; P.array[i * 3 + 2] = JPIV.z + y * s2 + z * c; }
    P.needsUpdate = true; geo.computeVertexNormals();
    const jawPt = (y, z) => { const yy = y - JPIV.y, zz = z - JPIV.z; return [JPIV.y + yy * cA - zz * sA, JPIV.z + yy * sA + zz * cA]; };
    // lips
    const w = 0.0235 * (1 + 0.22 * E.smile - 0.4 * E.oo + 0.12 * E.open), cy = YM + 0.007 * E.smile - 0.004 * Math.max(0, -E.smile);
    const up = (x, y) => new THREE.Vector3(x, y, zc(x, YM) + 0.0035 - Math.abs(x) * 0.05);
    const uY = YM + 0.004 + 0.003 * E.open + 0.003 * E.sneer;
    const U = [up(-w, cy), up(-w * 0.55, uY + 0.0005), up(-w * 0.12, uY + 0.0025), up(0, uY + 0.0012), up(w * 0.12, uY + 0.0025), up(w * 0.55, uY + 0.0005), up(w, cy)];
    const ld = (x, k) => { const [y, z] = jawPt(YM - 0.003 - 0.0015 * k, zc(x, YM) + 0.0035 - Math.abs(x) * 0.05); return new THREE.Vector3(x, y + (E.oo * 0.006 * k), z); };
    const Lp = [up(-w, cy), ld(-w * 0.55, 1), ld(0, 1.4), ld(w * 0.55, 1), up(w, cy)];
    if (E.smile > 0) { Lp[1].y += 0.004 * E.smile; Lp[3].y += 0.004 * E.smile; }
    tube(lipU, U, 0.0024); tube(lipL, Lp, 0.0032);
    // cavity polygon between lips
    const cu = new THREE.CatmullRomCurve3(U).getPoints(20), cl = new THREE.CatmullRomCurve3(Lp).getPoints(20).reverse();
    const ring = [...cu, ...cl], pos = [], idx = []; const ctr = ring.reduce((s, p) => s.add(p), new THREE.Vector3()).multiplyScalar(1 / ring.length);
    pos.push(ctr.x, ctr.y, ctr.z - 0.006); ring.forEach(p => pos.push(p.x, p.y, p.z - 0.0015));
    for (let i = 1; i < ring.length; i++) idx.push(0, i, i + 1);
    cav.geometry.dispose(); cav.geometry = new THREE.BufferGeometry(); cav.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); cav.geometry.setIndex(idx); cav.geometry.computeVertexNormals();
    const gap = U[3].y - Lp[2].y; cav.visible = gap > 0.002;
    teethU.visible = gap > 0.004; teethU.position.set(0, uY - 0.003, zc(0, YM) - 0.003); teethU.scale.set(1, 0.7 + 0.25 * E.smile, 0.55);
    teethL.visible = gap > 0.012; teethL.position.set(0, Lp[2].y + 0.004, Lp[2].z - 0.007); teethL.scale.set(1, 0.6, 0.55);
    tongue.visible = gap > 0.008; tongue.position.set(0, Lp[2].y + 0.006 + E.tongue * 0.004, Lp[2].z - 0.008 + E.tongue * 0.012); tongue.scale.set(0.016, 0.006, 0.012 + E.tongue * 0.008);
    // cheeks
    cheeks.forEach(c => { const s = c.userData.s, k = Math.max(0, E.smile) * 0.8 + E.squint * 0.4; c.visible = false; c.position.set(s * 0.042, 0.072 + 0.006 * k, zc(s * 0.042, 0.072) - 0.016 + 0.007 * k); c.scale.set(1.1, 0.75, 0.55); });
    // eyes
    const lx = E.look[0], ly = E.look[1], open = Math.max(0, E.lids * (1 - E.blink));
    eyes.forEach(o => { o.look.rotation.set(-ly * 0.35, lx * 0.5, 0);
      const eUp = -0.12 + (0.62 + 0.12 * E.brow) * Math.min(1.5, open) - 0.18 * E.squint - 0.08 * E.furrow; o.upL.rotation.x = 0.37 - eUp;
      const eLo = -0.12 - 0.36 * Math.min(1.3, open) + 0.2 * E.squint + 0.1 * Math.max(0, E.smile); o.loL.rotation.x = -(0.37 + eLo);
      o.cl.visible = open > 0.15; });
    // brows
    brows.forEach(b => { const s = b.userData.s, raise = 0.008 * E.brow, inner = -0.006 * E.furrow + 0.005 * Math.max(0, E.brow) * 0.6 + 0.004 * E.tears;
      const pts = [[0.011, 0.131 + raise + inner, 0], [0.024, 0.136 + raise + inner * 0.4], [0.04, 0.137 + raise * 0.8], [0.054, 0.131 + raise * 0.5 - 0.002 * E.furrow]].map(([x, y]) => new THREE.Vector3(s * (x - 0.002 * E.furrow * (x < 0.02 ? 1 : 0)), y, zc(s * x, y) + 0.0022));
      tube(b, pts, 0.0034); });
    // droplets
    drops.forEach((d, i) => { const D = dropDef[i], amt = D.kind === 'sweat' ? E.sweat : D.kind === 'tear' ? E.tears : E.nose;
      if (amt <= 0.02 || i % 14 > amt * 14 && D.kind === 'sweat') { d.visible = false; return; }
      const k = ((E.t * D.sp / 0.08 + D.ph) % 1); let x = D.sx, y;
      if (D.kind === 'sweat') y = D.sy - k * 0.12; else if (D.kind === 'tear') { y = D.sy - 0.012 - k * 0.075; x = D.sx + Math.sign(D.sx) * k * 0.006; } else y = D.sy - k * 0.02;
      const z = D.kind === 'nose' ? zc(x * 1.5, 0.06) + 0.003 : zc(x, y) + 0.002;
      d.visible = amt > 0.02 && y > -0.06; d.position.set(x, y, z); const r = D.r * (0.6 + 0.7 * Math.min(1, k * 3)) * Math.min(1, amt * 2); d.scale.set(r, r * 1.35, r * 0.7); });
  }
  set({});
  man.face = set; man.setMouth = v => set({ ...state, open: v });
  return { set, skin: skinM };
}
