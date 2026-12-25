// Higgsfield library loader for three.js (tested with three@0.169). Free to use: no API, no credits.
// import { hf, tick } from './hf.js';  const shark = await hf('shark', { size: 4 }); scene.add(shark);
// Every model comes back centred on x/z, standing on y=0, longest side = size, FACING +Z (towards a default camera).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
// raw files face +X; the exceptions are listed here (extra turn in radians)
const TURN = { submarine: Math.PI, helicopter: Math.PI, bomb: 0, mosquito: 0, whale: 0, eyeball: -Math.PI / 2 + 0.87 };
const cache = new Map();
export async function hf(name, { size = 1, base = 'higgsfield-library/models', ground = true, turn } = {}) {
  const url = `${base}/${name}.glb`;
  if (!cache.has(url)) cache.set(url, new GLTFLoader().loadAsync(url).then(g => g.scene));
  const m = (await cache.get(url)).clone(true);
  m.rotation.y = turn ?? TURN[name] ?? -Math.PI / 2;
  const g = new THREE.Group(); g.add(m); g.updateMatrixWorld(true);
  let b = new THREE.Box3().setFromObject(g); const s = b.getSize(new THREE.Vector3());
  m.scale.multiplyScalar(size / Math.max(s.x, s.y, s.z)); g.updateMatrixWorld(true);
  b = new THREE.Box3().setFromObject(g); const c = b.getCenter(new THREE.Vector3());
  m.position.set(m.position.x - c.x, m.position.y - (ground ? b.min.y : c.y), m.position.z - c.z);
  m.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } });
  g.name = name; return g;
}
// simple life for things that should move: call every frame with t in seconds
export function tick(o, t, kind = 'float') {
  if (kind === 'beat') { const p = t * 1.2 % 1, k = 1 + .09 * Math.exp(-((p - .12) ** 2) / .002) + .05 * Math.exp(-((p - .34) ** 2) / .003); o.scale.setScalar(k); }
  else if (kind === 'swim') { o.rotation.y = Math.sin(t * 2.2) * .12; o.position.y = (o.userData.y ??= o.position.y) + Math.sin(t * 1.1) * .05; }
  else if (kind === 'spin') o.rotation.y = t * .6;
  else o.position.y = (o.userData.y ??= o.position.y) + Math.sin(t * 1.4) * .04;
}
